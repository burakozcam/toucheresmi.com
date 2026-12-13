// Local-only visual evidence. Screenshots alone are not manual visual acceptance.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.KS_PLAYWRIGHT_MODULE||'/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const phase=process.argv[2]||'before',group=process.argv[3]||'',out='test-results/v176',inventory=require('../../docs/v176-page-inventory.json'),fixture=JSON.parse(fs.readFileSync(out+'/fixture.json')),base='http://localhost:3198';
const variants=[['desktop-light',1366,900,'light'],['mobile-light',390,850,'light'],['mobile-dark',390,850,'dark'],['desktop-dark',1366,900,'dark']];
const slug=s=>s.replace(/[^a-zA-Z0-9_-]/g,'-').replace(/-+/g,'-')||'home';
const cases=inventory.routes.map(r=>({id:'route-'+slug(r.path),url:r.path.replace(/\[[^\]]+\]/g,'synthetic-missing'),role:r.path==='/panel'?'admin':null,label:r.path,kind:'route'}));
for(const s of inventory.sections.filter(s=>s.id===s.canonical&&s.roles.includes('SUPER_ADMIN')))cases.push({id:'panel-'+s.id,url:'/panel?section='+s.id,role:'admin',label:s.title,kind:'panel'});
for(const role of Object.keys(fixture.roles).filter(r=>r!=='admin'))cases.push({id:'role-'+role,url:role==='member'?'/araclar':'/panel',role,label:role,kind:'role'});
for(const t of inventory.tools.filter(t=>t.kind==='document'))cases.push({id:'tool-'+t.id,url:'/panel?section=pdf-tools',role:'admin',label:t.title,tool:t.id,kind:'tool'});
if(group==='extra'){
 cases.length=0;
 for(const school of fixture.schools)cases.push({id:'institution-'+school.status,url:'/panel?section=institution-accounts&view='+school.id,role:'admin',label:'Kurum durumu: '+school.status,kind:'detail',prepare:'institution'});
 cases.push({id:'institution-general-edit',url:'/panel?section=school-add&view='+fixture.schools[0].id,role:'admin',label:'Kurum genel bilgileri',kind:'detail',openDetails:true});
 cases.push({id:'exam-details',url:'/panel?section=exam-records',role:'admin',label:'Seçili sınav detayları',kind:'detail',prepare:'exam'});
 for(const what of ['file','manual','bulk'])cases.push({id:'exam-create-'+what,url:'/panel?section=exam-records&view='+(what==='bulk'?'bulk':'new'),role:'admin',label:'Sınav oluştur: '+what,kind:'detail',prepare:what});
 cases.push({id:'report-selection',url:'/panel?section=results',role:'admin',label:'Gerçek karne tasarımları',kind:'detail',prepare:'reports'});
 cases.push({id:'report-preview',url:'/panel?section=results',role:'admin',label:'Gerçek PDF önizleme',kind:'detail',prepare:'report-preview'});
 cases.push({id:'tool-access-dialog',url:'/araclar',role:null,label:'Araç erişim seçimi',kind:'dialog',prepare:'access'});
 cases.push({id:'planner-event-dialog',url:'/calisma-plani',role:null,label:'Plan etkinliği düzenleme',kind:'dialog',prepare:'planner'});
 cases.push({id:'student-analysis',url:'/sonuclarim',role:'student',label:'Öğrenci gerçek analiz',kind:'detail',prepare:'student-analysis'});
 for(const role of ['temporary','grade5','grade6','grade7','grade8'])cases.push({id:'role-'+role,url:role==='temporary'?'/panel':'/sonuclarim',role,label:role,kind:'role'});
}
if(group==='dynamic'){cases.length=0;for(const e of JSON.parse(fs.readFileSync(out+'/dynamic-fixture.json')))cases.push({...e,role:null,kind:'dynamic'})}
const selectedIds=process.env.KS176_GALLERY_IDS?.split(',');if(selectedIds){for(let i=cases.length-1;i>=0;i--)if(!selectedIds.includes(cases[i].id))cases.splice(i,1);}
const record=out+'/'+phase+(group?'-'+group:'')+'-gallery.json';
fs.mkdirSync(out+'/'+phase,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']}),results=fs.existsSync(record)?JSON.parse(fs.readFileSync(record)).filter(r=>r.status==='captured'&&!(selectedIds?.includes(r.id))):[];try{
 for(const entry of cases.filter(c=>!results.some(r=>r.id===c.id))){const context=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce',timezoneId:'Europe/Istanbul'}),errors=[],requests=[];
  await context.addInitScript(({token})=>{if(window.top!==window)return;localStorage.setItem('ks-analytics-consent','denied');localStorage.setItem('kurumsal-theme','light');if(token)sessionStorage.setItem('kurumsal-auth-token',token);window.__v176Perf={lcp:0,cls:0};try{new PerformanceObserver(l=>{for(const e of l.getEntries())window.__v176Perf.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__v176Perf.cls+=e.value}).observe({type:'layout-shift',buffered:true})}catch{}},{token:entry.role?fixture.roles[entry.role]?.token:null});
  await context.route('**/*',route=>{const u=new URL(route.request().url());const saved=path.join(out,'baseline-public',u.pathname);if(phase==='before'&&['localhost','127.0.0.1'].includes(u.hostname)&&fs.existsSync(saved)&&fs.statSync(saved).isFile())return route.fulfill({body:fs.readFileSync(saved),contentType:u.pathname.endsWith('.html')?'text/html; charset=utf-8':u.pathname.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8'});return ['localhost','127.0.0.1'].includes(u.hostname)||['data:','blob:'].includes(u.protocol)?route.continue():route.abort()});
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));page.on('dialog',d=>d.dismiss());
  const result={...entry,images:[],errors,reviewed:false};
  try{const start=performance.now(),response=await page.goto(base+entry.url,{waitUntil:'domcontentloaded',timeout:25000});result.http=response.status();
   if(entry.role&&entry.url.startsWith('/panel'))await page.locator('.dashboard,.student-workspace,.student-panel,.reader-portal,.tools-dashboard').first().waitFor({timeout:12000});
   if(entry.tool){const tool=page.locator('[data-help-variant="'+entry.tool+'"]');await tool.waitFor({timeout:12000});await tool.click();await page.waitForTimeout(500);}
   if(entry.openDetails)await page.locator('details').evaluateAll(els=>els.forEach(e=>e.open=true));
   if(entry.prepare==='institution'){await page.locator('.ks-detail-header').waitFor();if(phase==='after')await page.getByRole('tab',{name:'Şifre ve güvenlik',exact:true}).click()}
   if(entry.prepare==='exam'){if(phase==='after')await page.getByRole('button',{name:'Detayı aç',exact:true}).first().click();else await page.locator('.answer-record-details summary').first().click();}
   if(entry.prepare==='manual'){const option=page.getByRole('button',{name:/elle|manuel/i}).first();if(await option.count())await option.click();}
   if(['reports','report-preview'].includes(entry.prepare)){await page.locator('[data-help-id="panel-exam-results-1x"]').fill(fixture.old.base.publication.examName);await page.locator('[data-help-id="panel-exam-results-5x"]').first().click();await page.locator('[data-help-id="panel-exam-results-6x"]').filter({hasText:fixture.old.base.school.name}).click();await page.locator('.report-type-choice summary').click();if(entry.prepare==='report-preview'){await page.getByRole('button',{name:'PDF önizle',exact:true}).click();await page.locator('.report-canvas-preview canvas[data-rendered=true]').waitFor({timeout:30000})}}
   if(entry.prepare==='access'){await page.locator('[data-help-variant="merge"]').click();await page.getByRole('dialog').waitFor()}
   if(entry.prepare==='planner'){await page.locator('.study-levels button').filter({hasText:'Ortaokul'}).click();await page.locator('.study-slot').first().click();await page.getByRole('dialog').waitFor()}
   if(entry.prepare==='student-analysis'){await page.getByRole('button',{name:'Analizim',exact:true}).click();await page.locator('.student-insights').waitFor({timeout:15000})}
   await page.waitForTimeout(500);result.readyMs=Math.round(performance.now()-start);
   result.initial=await page.evaluate(()=>({title:document.title,heading:document.querySelector('h1')?.textContent,perf:window.__v176Perf,resources:performance.getEntriesByType('resource').map(r=>({type:r.initiatorType,transfer:r.transferSize,decoded:r.decodedBodySize})),dialogs:document.querySelectorAll('dialog,[role=dialog]').length,details:document.querySelectorAll('details').length,tabs:document.querySelectorAll('[role=tab]').length}));
   for(const [name,width,height,theme] of variants){await page.setViewportSize({width,height});await page.evaluate(theme=>{document.documentElement.dataset.theme=theme;localStorage.setItem('kurumsal-theme',theme)},theme);await page.waitForTimeout(70);const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),file=phase+'/'+entry.id+'-'+name+'.png';await page.screenshot({path:out+'/'+file,fullPage:true,timeout:20000});result.images.push({name,width,theme,file,overflow});}
   result.requestCount=requests.length;result.status='captured';
  }catch(e){result.status='failed';result.reason=e.message.slice(0,300)}finally{await context.close();results.push(result);fs.writeFileSync(record,JSON.stringify(results,null,2)+'\n');if(results.length%8===0)console.log(phase,results.length+'/'+cases.length,'screens captured');}
 }
 console.log(JSON.stringify({phase,cases:results.length,captured:results.filter(r=>r.status==='captured').length,failed:results.filter(r=>r.status==='failed').map(r=>({id:r.id,reason:r.reason})),overflow:results.filter(r=>r.images.some(i=>i.overflow)).map(r=>r.id)}));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
