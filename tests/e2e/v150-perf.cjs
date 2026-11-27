const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright');
const seed=JSON.parse(fs.readFileSync('/tmp/ks-v150-fixture.json')),BASE='http://localhost:3179',API='http://localhost:4079';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 const out={label:process.argv[2]||'after',engine:browser.version(),home:[],login:[],menu:[],results:{}};
 for(let i=0;i<3;i++){
  const ctx=await browser.newContext({viewport:{width:1440,height:1000}}),page=await ctx.newPage();
  await page.addInitScript(()=>localStorage.setItem('ks-analytics-consent','denied'));
  const at=performance.now();await page.goto(BASE);await page.locator('.hero-search').first().waitFor({state:'visible'}).catch(()=>page.locator('h1').waitFor());
  await page.locator('.brand-splash').waitFor({state:'hidden'});out.home.push({usableMs:performance.now()-at,...await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {ttfbMs:n.responseStart,domMs:n.domContentLoadedEventEnd};})});await ctx.close();
 }
 for(const role of ['DEALER','SUPER_ADMIN'])for(let i=0;i<3;i++){
  const ctx=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'}),page=await ctx.newPage(),user=seed.users[role];
  if(user.cookie)await ctx.addCookies([{name:'ks-trusted',value:user.cookie,url:API+'/api',httpOnly:true,sameSite:'Strict'}]);
  await page.addInitScript(()=>{sessionStorage.setItem('kurumsal-splash-seen','1');sessionStorage.setItem('kurumsal-motivation-dismissed','1');localStorage.setItem('ks-analytics-consent','denied');});
  let loginMs=0,accountMs=0,loginEnd=0,panelRequest=0,busyLabel='';
  page.on('request',async r=>{if(r.url().endsWith('/api/auth/login'))busyLabel=await page.locator('.login-submit:visible').innerText().catch(()=>'');});
  page.on('response',async r=>{const url=r.url();if(url.endsWith('/api/auth/login')){await r.finished();loginEnd=performance.now();loginMs=r.request().timing().responseEnd;}if(url.endsWith('/api/account')){await r.finished();accountMs=r.request().timing().responseEnd;}});
  page.on('framenavigated',frame=>{if(frame===page.mainFrame()&&frame.url().includes('/panel')&&!panelRequest)panelRequest=performance.now();});
  await page.goto(BASE+'/login'+(role==='SUPER_ADMIN'?'?type=admin':''));
  const form=page.locator('form.login-form:visible');await form.locator('[name=email]').fill(user.email);await form.locator('[name=password]').fill(user.password);
  const start=performance.now();await form.getByRole('button',{name:'Giriş Yap',exact:true}).click();await page.locator('.dashboard').waitFor({state:'visible'});await page.locator('.welcome-cards').waitFor();
  assert.match(busyLabel,/Giriş yapılıyor…/,'Login button must show its busy state before the API response');
  out.login.push({role,busyLabel,totalMs:performance.now()-start,loginMs,redirectGapMs:panelRequest-loginEnd,accountMs});
  if(i===0){for(const [section,selector]of [['e-students','.e-exam-management'],['account','.account-card'],['e-students','.e-exam-management']]){
   const link=page.locator(`[data-help-variant="${section}"]`).first();
   // Read the actual sidebar buttons and click their existing labels.
   const target=section==='account'?page.locator('[data-help-id=panel-page-3]'):page.locator('[data-operation=e-students]');
   if(!await target.isVisible()){const category=page.locator('.nav-group').filter({has:target});await category.locator('button').first().click();}
   const at=performance.now();await target.click();await page.locator(selector).waitFor({state:'visible'});out.menu.push({role,section,ms:performance.now()-at});
  }}
  await ctx.close();
 }
 for(const [name,path,body]of [['number','/student-portal/lookup-number',{city:'İstanbul',district:'Kadıköy',schoolId:seed.openSchool.id,studentNo:seed.studentNo}],['code16','/public-results/resolve',{accessCode:seed.examCode}],['code24','/student-portal/login',{code:seed.personalCode}]]){
  out.results[name]=[];for(let i=0;i<3;i++){const at=performance.now(),r=await fetch(API+'/api'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal(r.status,200);await r.json();out.results[name].push(performance.now()-at);}
 }
 fs.mkdirSync('test-results/v150',{recursive:true});fs.writeFileSync(`test-results/v150/${out.label}-perf.json`,JSON.stringify(out,null,2));console.log(JSON.stringify(out,null,2));await browser.close();
})().catch(e=>{console.error(e.message);process.exit(1);});
