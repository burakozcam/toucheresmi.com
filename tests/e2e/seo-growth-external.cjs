'use strict';
const fs=require('node:fs');
const {chromium}=require(process.env.KS_PLAYWRIGHT_MODULE||'/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});const rows=[];
 try{for(const host of ['anindasinav.com.tr','adasinav.com.tr'])for(const width of [1366,390]){
  const context=await browser.newContext({viewport:{width,height:900},isMobile:width===390});const page=await context.newPage();const row={host,width};
  await context.addInitScript(()=>{window.lab={lcpMs:null,cls:0};for(const type of ['largest-contentful-paint','layout-shift'])new PerformanceObserver(l=>{for(const e of l.getEntries()){if(type==='largest-contentful-paint')window.lab.lcpMs=e.startTime;else if(!e.hadRecentInput)window.lab.cls+=e.value;}}).observe({type,buffered:true});});
  try{const r=await page.goto('https://'+host,{waitUntil:'load',timeout:25000});await page.waitForTimeout(1500);Object.assign(row,{status:r.status(),...await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0],r=performance.getEntriesByType('resource');return {...window.lab,title:document.title,viewport:document.querySelector('meta[name=viewport]')?.content,overflow:document.documentElement.scrollWidth>innerWidth,ttfbMs:n.responseStart-n.requestStart,requests:r.length,scriptDecodedBytes:r.filter(v=>v.initiatorType==='script').reduce((s,v)=>s+v.decodedBodySize,0)};})});await page.screenshot({path:`test-results/seo-growth/external-${host}-${width}.png`});}catch(e){row.error=e.name;}rows.push(row);await context.close();
 }fs.writeFileSync('test-results/seo-growth/external-browser.json',JSON.stringify({scope:'One production Chrome navigation per site/viewport; no throttling; 1.5s observation; not field CWV/INP or search ranking. Local before/after measurements use a synthetic API and are not a ranking comparison with these external pages.',rows},null,2));}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
