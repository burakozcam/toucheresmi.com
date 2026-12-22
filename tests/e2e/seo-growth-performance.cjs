'use strict';
const fs=require('node:fs');
const {chromium}=require(process.env.KS_PLAYWRIGHT_MODULE||'/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const label=process.argv[2];
if(!['before','after'].includes(label))throw Error('Use before or after');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 const runs=[];
 try{
  for(const width of [1366,390])for(const path of ['/','/cevap-anahtarlari','/sinav-sozlugu'])for(let run=1;run<=3;run++){
   const context=await browser.newContext({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390});
   await context.addInitScript(()=>{
    localStorage.setItem('kurumsal-theme','light');localStorage.setItem('ks-analytics-consent','denied');
    window.lab={lcpMs:null,cls:0,longTaskMs:0,eventDurations:[]};
    for(const type of ['largest-contentful-paint','layout-shift','longtask','event']){
     try{new PerformanceObserver(list=>{for(const e of list.getEntries()){
      if(type==='largest-contentful-paint')window.lab.lcpMs=e.startTime;
      if(type==='layout-shift'&&!e.hadRecentInput)window.lab.cls+=e.value;
      if(type==='longtask')window.lab.longTaskMs+=e.duration;
      if(type==='event'&&e.interactionId)window.lab.eventDurations.push(e.duration);
     }}).observe({type,buffered:true,...(type==='event'?{durationThreshold:16}:{})});}catch{}
    }
   });
   const page=await context.newPage();
   await page.goto('http://127.0.0.1:3213'+path,{waitUntil:'load'});
   await page.waitForTimeout(1500);
   const beforeInteraction=await page.evaluate(()=>({...window.lab}));
   let interactionMs=null;
   if(path==='/sinav-sozlugu'){
    const count=await page.locator('[role=status]').textContent();
    const start=performance.now();await page.getByRole('searchbox').fill('FMT şablonu');
    await page.waitForFunction(previous=>document.querySelector('[role=status]')?.textContent!==previous,count);
    interactionMs=performance.now()-start;
   }
   const metrics=await page.evaluate(()=>{
    const n=performance.getEntriesByType('navigation')[0],r=performance.getEntriesByType('resource');
    return{ttfbMs:n.responseStart-n.requestStart,requests:r.length,scriptTransferBytes:r.filter(v=>v.initiatorType==='script').reduce((s,v)=>s+v.transferSize,0),scriptDecodedBytes:r.filter(v=>v.initiatorType==='script').reduce((s,v)=>s+v.decodedBodySize,0),apiRequests:r.filter(v=>v.name.startsWith('http://127.0.0.1:4213/')).length,labEventDurationMs:Math.max(0,...window.lab.eventDurations)};
   });
   runs.push({width,path,run,...beforeInteraction,...metrics,interactionMs});
   await context.close();
  }
  fs.writeFileSync(`test-results/seo-growth/performance-${label}.json`,JSON.stringify({scope:'Local production Chrome; synthetic API; cold contexts; light theme; 1366/390×900; 3 runs; 1.5s observation; no throttling. Interaction timing includes Playwright overhead. Not field CWV or INP.',runs},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
