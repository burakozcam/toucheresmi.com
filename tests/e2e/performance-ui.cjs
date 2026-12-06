// Synthetic data only. First build with NEXT_PUBLIC_API_URL=http://localhost:4000.
// Run: node tests/e2e/performance-ui.cjs (ports 4000 and 3197 must be free).
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {spawn}=require('node:child_process');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright');
const BASE='http://localhost:3197';
const publisher={id:'speed-publisher',name:'Hız Test Yayınları'};
const item={id:'speed-key',publisherId:publisher.id,publisher,grade:8,examName:'Hız Test Denemesi',published:true,publishedAt:'2026-12-01T12:00:00Z',files:[]};
const state={pendingPublishers:0,failKeys:0,failPublishers:0};
const api=http.createServer((q,r)=>{
  r.setHeader('Access-Control-Allow-Origin',BASE);
  r.setHeader('Access-Control-Allow-Headers','authorization,content-type');
  r.setHeader('Content-Type','application/json');
  if(q.method==='OPTIONS'){r.end();return;}
  const url=new URL(q.url,BASE);let body=[];
  if(url.pathname==='/api/publishers'){
    if(state.failPublishers-->0){r.statusCode=503;body={error:'Sentetik yayınevi hatası'};}
    else body=[publisher];
  }
  if(url.pathname==='/api/answer-keys'){
    if(state.failKeys-->0||url.searchParams.get('search')==='hata'){r.statusCode=503;body={error:'Sentetik arama hatası'};}
    else body={items:[{...item,grade:Number(url.searchParams.get('grade')||8)}],totalPages:2};
  }
  if(url.pathname==='/api/store/status')body={open:false};
  if(url.pathname==='/api/blog')body={items:[],pages:1};
  const slow=url.pathname==='/api/publisher-pages';
  if(slow)state.pendingPublishers++;
  setTimeout(()=>{if(slow)state.pendingPublishers--;r.end(JSON.stringify(body));},slow?1800:20);
});
let web,browser;
const report={home:[],catalog:{},panels:[]};
const counts=()=>({keys:0,publishers:0});
const watchCatalog=page=>{
  const result=counts();
  page.on('request',q=>{const u=new URL(q.url());if(u.pathname==='/api/publishers')result.publishers++;if(u.pathname==='/api/answer-keys')result.keys++;});
  return result;
};
async function ready(){
  await new Promise((resolve,reject)=>{api.once('error',reject);api.listen(4000,'127.0.0.1',resolve);});
  await new Promise((resolve,reject)=>{
    web=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'start','--hostname','127.0.0.1','--port','3197'],{cwd:path.resolve('apps/web'),env:{...process.env,NEXT_PUBLIC_API_URL:'http://localhost:4000'},stdio:['ignore','pipe','pipe']});
    const timer=setTimeout(()=>reject(Error('Web test server did not start')),15000);
    let log='';const output=data=>{log+=data;if(log.includes('Ready')){clearTimeout(timer);resolve();}};
    web.stdout.on('data',output);web.stderr.on('data',output);
    web.once('error',reject);web.once('exit',code=>{clearTimeout(timer);reject(Error(`Web exited (${code}): ${log}`));});
  });
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
}
async function publicPages(){
  const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  await context.addInitScript(()=>localStorage.setItem('ks-analytics-consent','denied'));
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(let i=0;i<3;i++){
    const at=performance.now();await page.goto(BASE,{waitUntil:'commit'});await page.locator('h1').waitFor();
    const ms=Math.round(performance.now()-at);assert(state.pendingPublishers>0,'Hero must render before delayed publisher data');
    await page.locator('.hero-search').waitFor();await page.locator('.home-books .showcase-book').waitFor();
    await page.waitForLoadState('networkidle');report.home.push({headingMs:ms,renderedBeforePublishers:true});
  }
  const initial=watchCatalog(page);
  await page.goto(BASE+'/cevap-anahtarlari');await page.waitForLoadState('networkidle');
  assert.deepEqual(initial,counts(),'SSR data must not be fetched again on hydration');report.catalog.initialBrowserRequests={...initial};
  await page.getByRole('combobox',{name:'Sınıf',exact:true}).selectOption('7');
  await page.waitForResponse(r=>r.url().includes('/api/answer-keys?')&&new URL(r.url()).searchParams.get('grade')==='7');
  await page.waitForLoadState('networkidle');assert.equal(initial.keys,1);assert.equal(initial.publishers,0);
  await page.getByRole('button',{name:'Sonraki',exact:true}).click();
  await page.waitForResponse(r=>r.url().includes('/api/answer-keys?')&&new URL(r.url()).searchParams.get('page')==='2');
  await page.waitForLoadState('networkidle');assert.equal(initial.keys,2);
  const search=page.getByRole('searchbox',{name:'Cevap anahtarlarında ara'});
  await search.fill('hata');await page.getByRole('alert').filter({hasText:'Sentetik arama hatası'}).waitFor();
  await search.fill('');await page.waitForLoadState('networkidle');await page.locator('.exam-row').waitFor();
  await page.getByRole('alert').filter({hasText:'Sentetik arama hatası'}).waitFor({state:'hidden'});report.catalog.filterAndErrorRecovery=true;
  // Failed SSR reads still get one client recovery request each.
  const recovery=await context.newPage(),recoveryRequests=watchCatalog(recovery);
  state.failKeys=1;state.failPublishers=1;
  await recovery.goto(BASE+'/cevap-anahtarlari');await recovery.waitForLoadState('networkidle');
  await recovery.locator('.exam-row').waitFor();
  assert.deepEqual(recoveryRequests,{keys:1,publishers:1});report.catalog.failedSsrRecovery={...recoveryRequests};
  assert.deepEqual(errors,[]);await context.close();
}
async function panel(role){
  const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),page=await context.newPage();
  await page.clock.install();
  await page.addInitScript(()=>{sessionStorage.setItem('kurumsal-auth-token','synthetic-speed-token');sessionStorage.setItem('kurumsal-motivation-dismissed','1');localStorage.setItem('ks-analytics-consent','denied');});
  const requests={policy:0,notifications:0,inbox:0,account:0},errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/api/**',async route=>{
    const u=new URL(route.request().url());let body=[];
    if(u.pathname==='/api/account'){requests.account++;body={id:'synthetic-user',role,firstName:'Hız',lastName:'Testi',email:'test@example.invalid',canPlayGames:false,...(role==='TEMPORARY'?{temporary:{id:'temp',scopes:['DEALER_EXAMS'],expiresAt:'2030-01-01T00:00:00Z'}}:{})};}
    if(u.pathname==='/api/dealer-policy'){requests.policy++;body={capabilityOverrides:null,dailyUsed:7,dailyStudentLimit:100,dailyRemaining:93,restrictedRegions:false};}
    if(u.pathname==='/api/panel-notifications'){requests.notifications++;body={notifications:[]};}
    if(u.pathname==='/api/admin/contact-messages'){requests.inbox++;body={items:[],unreadCount:2};}
    if(u.pathname==='/api/announcements')body={rows:[],page:1,total:0};
    if(u.pathname==='/api/security/sessions')body={sessions:[],devices:[],twoFactorEnabled:false};
    if(u.pathname==='/api/admin/dashboard')body={counts:{},recent:[],daily:[],weekly:[]};
    await route.fulfill({json:body});
  });
  await page.goto(BASE+'/panel?section=account');await page.locator('.dashboard').waitFor();await page.waitForLoadState('networkidle');
  if(role!=='SUPER_ADMIN'){await page.locator('.dealer-status').getByText(/7 \/ 100/).waitFor();assert.equal(requests.policy,1);}
  const initial={...requests};
  await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'));});
  await page.clock.fastForward(60000);await page.waitForTimeout(200);assert.deepEqual(requests,initial);
  await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('focus'));});
  await page.waitForTimeout(200);
  for(const key of role==='TEMPORARY'?['policy','account']:role==='SUPER_ADMIN'?['notifications','inbox']:['policy','notifications'])assert.equal(requests[key],initial[key]+1,`${role} ${key} must refresh once`);
  if(role!=='SUPER_ADMIN'){
    const before=requests.policy;await page.getByRole('button',{name:'Kotayı yenile'}).click();await page.waitForTimeout(200);assert.equal(requests.policy,before+1);
  }
  assert.deepEqual(errors,[]);report.panels.push({role,initial,hiddenPollingRequests:0,resumedOnce:true,errors});await context.close();
}
(async()=>{
  try{
    await ready();await publicPages();for(const role of ['DEALER','SUPER_ADMIN','TEMPORARY'])await panel(role);
    fs.mkdirSync('test-results/performance',{recursive:true});fs.writeFileSync('test-results/performance/browser-acceptance.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
  }finally{
    if(browser)await browser.close();
    if(web){web.kill('SIGTERM');await new Promise(resolve=>{if(web.exitCode!==null)resolve();else web.once('exit',resolve);});}
    api.closeAllConnections();await new Promise(resolve=>api.close(resolve));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
