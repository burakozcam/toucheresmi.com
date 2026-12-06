// Comparable synthetic service delays; this script never connects to a database.
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),{spawn}=require('node:child_process');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright');
const label=process.argv[2]||'after',BASE='http://localhost:3197';
const publisher={id:'perf-publisher',name:'Performans Yayınları'};
const item={id:'perf-key',examName:'Örnek Deneme',grade:8,publisher,published:true,publishedAt:'2026-12-01T10:00:00Z',files:[]};
const api=http.createServer((q,r)=>{const u=new URL(q.url,BASE),body=u.pathname==='/api/publishers'?[publisher]:u.pathname==='/api/answer-keys'?{items:[item],totalPages:1}:u.pathname==='/api/store/status'?{open:false}:u.pathname==='/api/blog'?{items:[],pages:1}:[];r.setHeader('Content-Type','application/json');setTimeout(()=>r.end(JSON.stringify(body)),u.pathname==='/api/publishers'?1200:40);});
let web,browser;const report={label,conditions:{catalogDelayMs:1200,archiveDelayMs:80,authDelayMs:25},public:[],panel:[]};
async function menu(page,id){if(id==='account'){await page.locator('.dashboard-header button[aria-label="Hesap ayarlarını aç"]').click();return;}const target=page.locator(`[data-operation="${id}"]`).first(),group=target.locator('xpath=ancestor::*[contains(concat(" ",normalize-space(@class)," ")," nav-group ")][1]'),name=await group.getAttribute('data-menu-group');if(await page.locator('#panel-sidebar').getAttribute('inert')!==null)await page.locator(`.sidebar-rail button[data-menu-group="${name}"]`).click();if(await group.locator('.nav-category').getAttribute('aria-expanded')!=='true')await group.locator('.nav-category').click();await target.click();}

(async()=>{try{
 await new Promise((resolve,reject)=>{api.once('error',reject);api.listen(4000,'127.0.0.1',resolve)});
 await new Promise((resolve,reject)=>{web=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'start','--hostname','127.0.0.1','--port','3197'],{cwd:path.resolve('apps/web'),env:{...process.env,NEXT_PUBLIC_API_URL:'http://localhost:4000'},stdio:['ignore','pipe','pipe']});let log='';const timer=setTimeout(()=>reject(Error(log)),15000),read=d=>{log+=d;if(log.includes('Ready')){clearTimeout(timer);resolve();}};web.stdout.on('data',read);web.stderr.on('data',read);web.once('exit',code=>{clearTimeout(timer);reject(Error('Web stopped '+code+' '+log));});});
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 for(let i=0;i<3;i++){
  const ctx=await browser.newContext({viewport:{width:1366,height:768},reducedMotion:'reduce'}),page=await ctx.newPage();await page.addInitScript(()=>{localStorage.setItem('ks-analytics-consent','denied');sessionStorage.setItem('kurumsal-auth-token','synthetic-v165-speed');sessionStorage.setItem('kurumsal-motivation-dismissed','1')});
  for(const route of ['/','/cevap-anahtarlari']){const at=performance.now();await page.goto(BASE+route,{waitUntil:'commit'});const search=page.locator(route==='/'?'.hero-search input':'input[aria-label="Cevap anahtarlarında ara"]').first();await search.waitFor();await search.focus();report.public.push({route,searchUsableMs:Math.round(performance.now()-at)});await page.waitForLoadState('networkidle');}
  const layout={lineLength:171,fields:{id:{start:11,length:5},name:{start:16,length:10},booklet:{start:51,length:1}},lessons:[{name:'TÜRKÇE',start:52,length:20}]};
  await page.route('**/api/**',async route=>{const u=new URL(route.request().url());let body=[],delay=25;
   if(u.pathname==='/api/account')body={id:'qa-dealer',role:'DEALER',firstName:'Örnek',lastName:'Bayi',email:'qa@example.invalid',canPlayGames:false};
   if(u.pathname==='/api/dealer-policy')body={capabilityOverrides:null,dailyUsed:0,dailyStudentLimit:null,dailyRemaining:null,restrictedRegions:false};
   if(u.pathname==='/api/panel-notifications')body={notifications:[]};
   if(u.pathname==='/api/optical/txt-files'){delay=80;body={items:[{id:'perf-txt',name:'ornek.txt',size:173,createdAt:'2026-12-01T10:00:00Z',evaluatedAt:null,resultId:null,uploadedBy:'Örnek Bayi',sourceAvailable:true}],next:null};}
   if(u.pathname==='/api/schools')body=[{id:'perf-school',name:'Örnek Ortaokulu',city:'İstanbul',district:'Kadıköy'}];
   if(u.pathname==='/api/optical/evaluation-templates')body=[{id:'perf-fmt',name:'7108',layout,active:true}];
   if(u.pathname==='/api/optical/evaluation-exams'){delay=1200;body=[{id:'perf-key',name:'Örnek Deneme',publisher,grade:8,questionCount:20,lessonCounts:{TÜRKÇE:20},booklets:['A'],active:true,penalty:3}];}
   if(u.pathname==='/api/optical/evaluation-catalog/publishers'){delay=25;body=[publisher];}
   if(u.pathname==='/api/optical/evaluation-catalog/exams')body=[{id:'perf-publication',keyId:'perf-key',name:'Örnek Deneme',grade:8,documentCount:1}];
   if(u.pathname==='/api/security/sessions')body={sessions:[],devices:[],twoFactorEnabled:false};
   await new Promise(resolve=>setTimeout(resolve,delay));await route.fulfill({json:body});
  });
  for(const phase of ['first','return']){
   const at=performance.now();let archive=0,selector=0;
   if(phase==='first')await page.goto(BASE+'/panel?section=exam',{waitUntil:'commit'});else await menu(page,'exam');
   const txt=page.locator('.txt-archive-row').filter({hasText:'ornek.txt'}).first();
   const archiveReady=txt.waitFor().then(()=>archive=Math.round(performance.now()-at));
   const selectionReady=(label==='before'?(async()=>{const trigger=page.getByRole('button',{name:'Değerlendirilecek sınav',exact:true});await trigger.click();await page.getByRole('button',{name:/Performans Yayınları/}).waitFor();await page.keyboard.press('Escape');})():page.getByRole('combobox',{name:'Katalog yayınevi',exact:true}).locator('option[value="perf-publisher"]').waitFor({state:'attached'})).then(()=>selector=Math.round(performance.now()-at));
   await Promise.all([archiveReady,selectionReady]);report.panel.push({phase,firstTxtRowMs:archive,examSelectorReadyMs:selector});await menu(page,'account');await page.locator('.account-card').first().waitFor();
  }await ctx.close();
 }
 fs.mkdirSync('test-results/v165',{recursive:true});fs.writeFileSync('test-results/v165/performance-'+label+'.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{if(browser)await browser.close();if(web){web.kill();await new Promise(resolve=>{if(web.exitCode!==null)resolve();else web.once('exit',resolve)});}api.closeAllConnections();await new Promise(resolve=>api.close(resolve));}})().catch(e=>{console.error(e);process.exitCode=1});
