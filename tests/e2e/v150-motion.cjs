const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}),metrics=[];
 for(const width of [320,390]){
  const ctx=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'}),page=await ctx.newPage(),cdp=await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await page.addInitScript(()=>localStorage.setItem('ks-analytics-consent','denied'));
  await page.goto('http://localhost:3179');await page.locator('h1').waitFor();
  await page.evaluate(()=>document.fonts.ready);
  const sample=await page.evaluate(()=>new Promise(resolve=>{
   const frames=[];let previous=0,count=0;
   const tick=now=>{if(previous)frames.push(now-previous);previous=now;if(count%6===0)window.scrollBy({top:80,behavior:'instant'});if(++count<120)requestAnimationFrame(tick);else{frames.sort((a,b)=>a-b);resolve({p95Ms:frames[Math.floor(frames.length*.95)],maxMs:frames.at(-1),over50Ms:frames.filter(v=>v>50).length,frames:frames.length,overflow:document.documentElement.scrollWidth>innerWidth+1,touch:matchMedia('(pointer:coarse)').matches});}};requestAnimationFrame(tick);
  }));
  assert(sample.touch);assert(!sample.overflow);assert(sample.p95Ms<50,'Sustained mobile scroll frame delays');metrics.push({width,cpuSlowdown:4,...sample});await ctx.close();
 }
 await browser.close();fs.mkdirSync('test-results/v150',{recursive:true});fs.writeFileSync('test-results/v150/motion.json',JSON.stringify({scope:'Chromium touch viewport, 4x CPU slowdown; excludes physical device testing.',metrics},null,2));console.log(JSON.stringify(metrics));
})().catch(e=>{console.error(e.message);process.exit(1);});
