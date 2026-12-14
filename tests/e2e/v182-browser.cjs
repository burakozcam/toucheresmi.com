// Production Web served locally at :3181; fixture API only, no real accounts or DB.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{let browser;const checks=[],errors=[];try{
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 for(const viewport of [{width:1366,height:900},{width:375,height:850}])for(const theme of ['light','dark']){
  const c=await browser.newContext({viewport,reducedMotion:'reduce'});
  await c.addInitScript(theme=>{localStorage.setItem('kurumsal-theme',theme);localStorage.setItem('ks-analytics-consent','denied')},theme);
  await c.route('**/*',r=>{const u=new URL(r.request().url());if(!['127.0.0.1','localhost'].includes(u.hostname)&&!['data:','blob:'].includes(u.protocol))return r.abort();if(u.pathname.startsWith('/api/'))return r.fulfill({contentType:'application/json',body:JSON.stringify(u.pathname==='/api/auth/human-verification'?{enabled:false}:u.pathname.includes('store/status')?{open:false}:[])});return r.continue()});
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:3181/',{waitUntil:'networkidle'});
  await p.waitForFunction(theme=>document.documentElement.dataset.theme===theme,theme);
  const home=await p.locator('.ks-home-hero').evaluate(e=>({sky:getComputedStyle(e).backgroundImage,header:getComputedStyle(document.querySelector('.landing-header')).backgroundColor,night:getComputedStyle(e).getPropertyValue('--ks-night-blue').trim()}));
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  fs.mkdirSync('test-results/v182',{recursive:true});await p.screenshot({path:`test-results/v182/home-${viewport.width}-${theme}.png`});
  await p.goto('http://127.0.0.1:3181/login',{waitUntil:'networkidle'});
  const login=await p.locator('.login-page').evaluate(e=>getComputedStyle(e).backgroundImage);assert.equal(login,home.sky);assert.notEqual(home.sky,'none');const hex=home.night.slice(1);assert.equal(home.header,`rgb(${parseInt(hex.slice(0,2),16)}, ${parseInt(hex.slice(2,4),16)}, ${parseInt(hex.slice(4,6),16)})`);
  assert.equal(await p.locator('.login-sky').count(),1);assert.equal(await p.locator('.login-type').count(),6);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.screenshot({path:`test-results/v182/login-${viewport.width}-${theme}.png`});checks.push({viewport:viewport.width,theme,paletteEqual:true,noHorizontalOverflow:true,skyPreserved:true});await c.close();
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({checks,errors},null,2));
 }catch(e){console.error(e);process.exitCode=1}finally{await browser?.close()}})();
