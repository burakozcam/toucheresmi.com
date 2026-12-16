require('tsx/cjs');
const fs=require('node:fs'),assert=require('node:assert/strict'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
globalThis.React=React;
const Promo=require('../../apps/web/app/promo-illustration.tsx').default;
const {chromium}=require(process.env.KS_PLAYWRIGHT_MODULE||'/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const kinds=process.argv.includes('--protected')?['pdf','assistant','optical']:['institution','privacy'];
(async()=>{fs.mkdirSync('test-results/v189/films',{recursive:true});const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});const checks=[];try{
for(const width of (process.argv.includes('--video-only')?[640]:[640,375]))for(const theme of (process.argv.includes('--video-only')?['light']:['light','dark'])){
 const context=await browser.newContext({viewport:{width,height:Math.round(width*440/640)},recordVideo:{dir:'test-results/v189/films',size:{width,height:Math.round(width*440/640)}}}),p=await context.newPage();
 for(const kind of kinds){await p.setContent(`<html data-theme="${theme}"><style>body{margin:0;--ks-surface:${theme==='dark'?'#152941':'#fff'};--ks-ink:${theme==='dark'?'#e6f2ff':'#18344e'};--ks-muted:${theme==='dark'?'#b1c4d9':'#596f82'};--ks-line:${theme==='dark'?'#3d536c':'#c8d8e5'};--ks-blue:#365b9c}${['v185','v186','v187','v188','v189'].map(n=>fs.readFileSync(`apps/web/app/${n}.css`,'utf8')).join('\n')}</style>${renderToStaticMarkup(React.createElement(Promo,{kind}))}</html>`);
 await p.locator('.ks-promo').evaluate(n=>n.dataset.playing='true');
 for(const phase of (kind==='institution'?[1500,5500,9500,13500,17500,21500,25500]:[1000,4000,7000,10000,13000])){await p.evaluate(phase=>document.getAnimations().forEach(a=>{a.pause();a.currentTime=phase}),phase);await p.screenshot({path:`test-results/v189/films/${kind}-${width}-${theme}-${phase}.png`});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));const escaped=await p.locator('.product-film').evaluate(f=>{const box=f.getBoundingClientRect();return [...f.querySelectorAll('.product-stage,.institution-scene')].filter(s=>Number(getComputedStyle(s).opacity)>.9).flatMap(s=>[...s.querySelectorAll('p,h3,code,small,.product-sheet')].filter(el=>{const r=el.getBoundingClientRect();return r.right>box.right+1||r.left<box.left-1||r.bottom>box.bottom+1}).map(e=>e.textContent))});assert.deepEqual(escaped,[],`${kind} ${width} ${phase}`);if(kind==='institution'&&phase===13500){const heights=await p.locator('.branch-comparison i').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height));assert(Math.abs(heights[0]/heights[1]-80/70)<.02,'Branch bars must reflect the displayed percentages');}checks.push({kind,width,theme,phase});}
 await p.emulateMedia({reducedMotion:'reduce'});assert.equal(await p.locator('.product-film').evaluate(n=>n.getAnimations({subtree:true}).length),0);await p.screenshot({path:`test-results/v189/films/${kind}-${width}-${theme}-reduced.png`});await p.emulateMedia({reducedMotion:'no-preference'});if(!process.argv.includes('--frames-only')&&width===640&&theme==='light'){await p.evaluate(()=>document.getAnimations().forEach(a=>{a.currentTime=0;a.play()}));await p.waitForTimeout(kind==='institution'?28500:15500)}
 }
 // Record one complete cycle at natural speed.
 await context.close();
}
fs.writeFileSync(`test-results/v189/films/checks${process.argv.includes('--protected')?'-protected':process.argv.includes('--video-only')?'-video':''}.json`,JSON.stringify(checks,null,2));console.log(`${checks.length} film frames and reduced motion checked`);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
