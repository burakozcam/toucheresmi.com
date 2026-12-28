'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const {chromium}=require('/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fixture=require('../../apps/web/lib/student-demo.json');
const output=path.resolve('.manual-deploy/kai-retirement'),base='http://127.0.0.1:3262';
(async()=>{
 fs.mkdirSync(output,{recursive:true});const log=fs.openSync(path.join(output,'browser-server.log'),'w');
 const server=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'start','--hostname','127.0.0.1','--port','3262'],{cwd:path.resolve('apps/web'),env:{...process.env,NODE_ENV:'production',NEXT_PUBLIC_API_URL:'http://127.0.0.1:4214',NODE_OPTIONS:'--max-old-space-size=768'},stdio:['ignore',log,log]});fs.closeSync(log);
 let browser;const errors=[],blocked=[],checks=[],timings=[];let revoked=false,hold=false,release,arrived;const held=new Promise(r=>release=r),seen=new Promise(r=>arrived=r);
 try{
  let ready=false;for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Local Web stopped');try{if((await fetch(base+'/demo/ogrenci',{signal:AbortSignal.timeout(1000)})).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,150))}assert(ready,'Local Web startup');
  browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
  const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  await context.addInitScript(()=>{
   localStorage.setItem('ks-analytics-consent','denied');window.__retiredCalls=[];
   const fail=name=>()=>{window.__retiredCalls.push(name);throw Error('Retired capability used: '+name)};
   if(navigator.mediaDevices)Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:fail('microphone')});
   for(const name of ['SpeechRecognition','webkitSpeechRecognition','AudioContext','webkitAudioContext','SpeechSynthesisUtterance','Worker'])Object.defineProperty(window,name,{configurable:true,value:fail(name)});
   Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:fail('voices'),speak:fail('tts'),cancel:fail('tts-cancel')}});
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/voice-assets|voice-engine|voice-pcm|kai-demo|\.gguf|\.onnx|3223|11434/.test(r.url()))blocked.push(r.url())});
  await page.route('**/api/**',async route=>{
   const request=route.request(),p=new URL(request.url()).pathname,headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, POST, OPTIONS'};
   if(request.method()==='OPTIONS')return route.fulfill({status:204,headers});
   let body={},status=200;
   if(p==='/api/account')body={id:'retirement-synthetic',workspaceId:'retirement-synthetic',role:'STUDENT',firstName:'Ezgi',lastName:'Örnek',schoolName:'Kurgusal okul'};
   else if(p==='/api/my-results')body=fixture.reports.map(r=>({...r,id:r.grantId,resultId:r.grantId,summary:r.report.summary[0],studentName:'Ezgi Örnek',expectedGrade:8}));
   else if(p.startsWith('/api/my-results/')){if(hold){arrived();await held}if(revoked){status=404;body={error:'Bu karne artık erişime açık değil.'}}else body=fixture.reports.find(r=>r.grantId===p.split('/').at(-1))?.report??{}}
   else if(p==='/api/student-welcome')body={message:'Sentetik test',announcements:[],highlights:[],latest:null};
   else if(p==='/api/student-insights')body=fixture.insights;
   else if(p==='/api/student-assistant'){const input=request.postDataJSON();assert(!input.conversation);body={text:'Seçili karneni açabilirsin.',context:{intent:'report',examId:fixture.insights.exams[0].id},actions:[{kind:'report',id:fixture.insights.exams[0].id,label:'Karnemi Aç'}]}}
   else {status=404;body={error:'Synthetic route not configured'}}
   await route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(body)}).catch(()=>{});
  });
  async function send(text,pattern){const field=page.getByLabel('KAI’ya sor');await field.fill(text);await page.getByRole('button',{name:'Gönder',exact:true}).click();const start=Date.now();await page.locator('.assistant-answer').last().filter({hasText:pattern}).waitFor();timings.push({question:text,responseVisibleMs:Date.now()-start});await page.getByRole('button',{name:'Gönder',exact:true}).waitFor();}
  await page.goto(base+'/demo/ogrenci',{waitUntil:'domcontentloaded'});await page.getByLabel('KAI’ya sor').waitFor();await page.locator('.assistant-orb-view').waitFor();
  await page.getByLabel('KAI’ya sor').fill('Son sınavım kaç puan?');await page.waitForFunction(()=>document.querySelector('.assistant-orb-view')?.dataset.state==='typing');
  await send('Son sınavım kaç puan?',/475/);await send('Peki matematik netim?',/MATEMATİK/);checks.push('real deterministic multi-turn fictional demo');
  assert.equal(await page.getByRole('button',{name:/Sesli başlat|KAI ile konuş|Görüşmeyi başlat|KAI ses ve görünüm ayarları/}).count(),0);
  for(const width of [360,1440])for(const theme of ['light','dark']){await page.setViewportSize({width,height:1000});await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page overflow');await page.screenshot({path:path.join(output,`assistant-${width}-${theme}.png`),fullPage:true})}
  checks.push('mobile/desktop, both themes, retained Orb, no horizontal overflow');
  const fallback=page.locator('.assistant-orb-fallback');if(await fallback.count()){
   assert.equal(await fallback.evaluate(e=>getComputedStyle(e).animationName),'none');
   await page.emulateMedia({reducedMotion:'no-preference'});
   assert.equal(await fallback.evaluate(e=>getComputedStyle(e).animationName),'kai-soft-flow');
   await page.locator('.student-workspace').evaluate(e=>e.hidden=true);
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('.assistant-orb-fallback')).animationPlayState==='paused');
   await page.locator('.student-workspace').evaluate(e=>e.hidden=false);
   await page.locator('.assistant-orb-view').scrollIntoViewIfNeeded();
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('.assistant-orb-fallback')).animationPlayState==='running');
   await page.emulateMedia({reducedMotion:'reduce'});checks.push('retained Orb animation, reduced motion and hidden-surface pause');
  }
  await page.getByRole('button',{name:'Analizim',exact:true}).click();await page.getByRole('region',{name:'Analizim',exact:true}).waitFor();assert.match(await page.locator('.assistant-answer').first().innerText(),/475/);await page.getByRole('button',{name:'Sağ paneli kapat',exact:true}).click();
  await page.getByRole('button',{name:'Yeni sohbet başlat'}).click();assert.equal(await page.locator('.assistant-conversation article').count(),0);checks.push('analysis, clear conversation, no speech API or worker calls');
  await page.evaluate(()=>sessionStorage.setItem('kurumsal-auth-token','retirement-synthetic-only'));
  await page.goto(base+'/sonuclarim',{waitUntil:'domcontentloaded'});await page.getByLabel('KAI’ya sor').waitFor();await send('Son karnemi aç',/Seçili karneni/);
  const action=page.locator('.assistant-answer').last().getByRole('button',{name:'Karnemi Aç',exact:true});await action.click();await page.locator('.kai-right-panel .student-report-view').waitFor();
  await page.getByRole('button',{name:'Sağ paneli kapat'}).click();revoked=true;await action.click();await page.waitForFunction(()=>document.querySelector('.kai-panel-body')?.textContent.includes('şu anda erişime açık değil'));assert.equal(await page.locator('.kai-right-panel .student-report-view').count(),0);
  await page.getByRole('button',{name:'Sağ paneli kapat'}).click();revoked=false;hold=true;await action.click();await seen;await page.getByRole('button',{name:'Sağ paneli kapat'}).click();release();await page.waitForTimeout(200);assert.equal(await page.locator('.kai-right-panel').count(),0);checks.push('account report final reauthorization, cached revocation, late response cancellation');
  assert.deepEqual(await page.evaluate(()=>window.__retiredCalls),[]);assert.deepEqual(blocked,[]);assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(output,'browser-results.json'),JSON.stringify({passed:true,checks,timings,retiredCapabilityCalls:[],forbiddenRequests:[],errors,liveDb:false,browser:browser.version()},null,2)+'\n');console.log(JSON.stringify({passed:true,checks,timings}));
 }catch(error){console.error(error);process.exitCode=1}finally{release();await browser?.close();if(server.exitCode===null){server.kill('SIGTERM');await new Promise(resolve=>server.once('exit',resolve))}}
})();
