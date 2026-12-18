'use strict';
// Production Web + real local logout/auth routers; synthetic records only, no DB.
const fs=require('node:fs'),assert=require('node:assert/strict');
const pw=process.env.KS_PLAYWRIGHT_MODULE||'/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright';
const {chromium}=require(pw),{expect}=require(pw+'/test');
const {tokens}=require('../../test-results/v202/fixture.json'),base='http://127.0.0.1:3202',api='http://127.0.0.1:4202',out='test-results/v202/toast';
const checks=[],errors=[];fs.mkdirSync(out,{recursive:true});
const toast=p=>p.getByRole('status').filter({hasText:'Güvenli çıkış yapıldı.'});
async function open(browser,width,theme,motion='no-preference',flag=true){
 const c=await browser.newContext({viewport:{width,height:900},reducedMotion:motion});c.setDefaultTimeout(15000);
 await c.addInitScript(({theme,flag})=>{localStorage.setItem('kurumsal-theme',theme);localStorage.setItem('ks-analytics-consent','denied');if(flag&&!sessionStorage.getItem('toast-test-initialized')){sessionStorage.setItem('ks-logout-complete','1');sessionStorage.setItem('toast-test-initialized','1');}},{theme,flag});
 await c.route('**/*',r=>{const u=new URL(r.request().url());return ['127.0.0.1','localhost'].includes(u.hostname)||['blob:','data:'].includes(u.protocol)?r.continue():r.abort()});
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));return{c,p};
}
async function layout(p){return p.evaluate(()=>{const header=document.querySelector('.landing-header'),hero=document.querySelector('.ks-home-hero'),b=header.getBoundingClientRect();return{header:{x:b.x,y:b.y,width:b.width,height:b.height},heroTop:hero.offsetTop,heroHeight:hero.offsetHeight,mainWidth:document.querySelector('main.next-generation').offsetWidth,scrollWidth:document.documentElement.scrollWidth};});}
(async()=>{let browser;try{
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 for(const width of [1440,768,390,320])for(const theme of ['light','dark']){
  const {c,p}=await open(browser,width,theme);await p.goto(base);await expect(toast(p)).toBeVisible();
  await expect(toast(p)).toHaveCSS('opacity','1');
  const metrics=await toast(p).evaluate(el=>{const s=getComputedStyle(el),b=el.getBoundingClientRect(),icon=el.querySelector('svg'),header=document.querySelector('.landing-header').getBoundingClientRect();return{position:s.position,width:b.width,height:b.height,left:b.left,right:b.right,top:b.top,headerBottom:header.bottom,parent:el.parentElement.tagName,background:s.backgroundColor,color:s.color,iconColor:getComputedStyle(icon).color,svgHidden:icon.getAttribute('aria-hidden'),pointer:s.pointerEvents};});
  assert.equal(metrics.position,'fixed');assert.equal(metrics.parent,'BODY');assert(metrics.width<=340);assert(metrics.height<=80);assert(metrics.left>=12);assert(metrics.right<=width-12);assert.equal(metrics.pointer,'none');assert.equal(metrics.svgHidden,'true');assert(metrics.top>=metrics.headerBottom+4,JSON.stringify(metrics));
  assert.equal(await p.evaluate(()=>sessionStorage.getItem('ks-logout-complete')),null);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  const before=await layout(p);
  await toast(p).evaluate(el=>{const timing=window.__toastTiming={seen:performance.now()};const fade=new MutationObserver(()=>{if(el.dataset.leaving==='true'){timing.leaving=performance.now();setTimeout(()=>{timing.fadeOpacity=Number(getComputedStyle(el).opacity)},100);}});fade.observe(el,{attributes:true,attributeFilter:['data-leaving']});const removal=new MutationObserver(()=>{if(!el.isConnected){timing.removed=performance.now();fade.disconnect();removal.disconnect();}});removal.observe(document.body,{childList:true});});
  await p.screenshot({path:`${out}/toast-${width}-${theme}.png`});
  await p.waitForFunction(()=>window.__toastTiming?.removed,{timeout:4300,polling:20});
  const timing=await p.evaluate(()=>window.__toastTiming);assert(timing.leaving);assert(timing.fadeOpacity>0&&timing.fadeOpacity<1,'Exit must fade smoothly');assert(timing.removed-timing.seen<4000);assert(timing.removed-timing.seen>2800);await expect(toast(p)).toHaveCount(0);
  const after=await layout(p);assert.deepEqual(after,before,'Toast must not move header or page layout');
  await p.reload();await p.waitForTimeout(250);await expect(toast(p)).toHaveCount(0);
  checks.push({width,theme,...metrics,autoDismiss:true,layoutUnchanged:true,oneShot:true});console.log('PASS visual',width,theme);await c.close();
 }
 const reduced=await open(browser,320,'dark','reduce');await reduced.p.goto(base);await expect(toast(reduced.p)).toBeVisible();assert.equal(await toast(reduced.p).evaluate(el=>getComputedStyle(el).animationName),'none');await expect(toast(reduced.p)).toHaveCount(0,{timeout:4100});checks.push({reducedMotion:true,autoDismiss:true});await reduced.c.close();
 // A normal homepage visit without the existing logout marker shows no confirmation.
 const normal=await open(browser,390,'light','no-preference',false);await normal.p.goto(base);await expect(normal.p.locator('.landing-header')).toBeVisible();await normal.p.waitForTimeout(200);await expect(toast(normal.p)).toHaveCount(0);await normal.c.close();
 // Failed logout preserves session; successful logout revokes it and consumes the marker once.
 const {c,p}=await open(browser,1366,'dark','no-preference',false);await p.addInitScript(t=>{if(!sessionStorage.getItem('flow-initialized')){sessionStorage.setItem('flow-initialized','1');sessionStorage.setItem('kurumsal-auth-token',t);}},tokens.school);
 await c.route('**/api/panel-notifications*',r=>r.fulfill({json:{notifications:[]}}));
 await c.route('**/api/institution',r=>r.fulfill({json:{school:{id:'school',name:'Sentetik Kurum',capabilityOverrides:{}}}}));
 await p.goto(base+'/panel');await expect(p.locator('.dashboard')).toBeVisible();
 await c.route('**/api/security/logout',r=>r.fulfill({status:503,json:{error:'Synthetic unavailable'}}));
 await p.getByRole('button',{name:'Güvenli çıkış',exact:true}).click();await expect(p.getByText('Sunucu oturumu sonlandırılamadı. Yeniden deneyin.',{exact:true})).toBeVisible();assert.equal(await p.evaluate(()=>sessionStorage.getItem('kurumsal-auth-token')),tokens.school);await expect(toast(p)).toHaveCount(0);assert.equal(await p.evaluate(()=>sessionStorage.getItem('ks-logout-complete')),null);
 await c.unroute('**/api/security/logout');const logoutRequest=p.waitForRequest(r=>r.url()===api+'/api/security/logout');await p.getByRole('button',{name:'Güvenli çıkış',exact:true}).click();const request=await logoutRequest;assert.equal(request.method(),'POST');assert.equal(request.headers().authorization,'Bearer '+tokens.school);
 await p.waitForURL(base+'/');await expect(toast(p)).toBeVisible();for(const key of ['kurumsal-auth-token','kurumsal-auth-user','kurumsal-admin-session','ks-logout-complete'])assert.equal(await p.evaluate(k=>sessionStorage.getItem(k),key),null);
 assert.equal((await c.request.get(api+'/api/account',{headers:{authorization:'Bearer '+tokens.school}})).status(),401,'Logged-out server session must be revoked');
 // Origin/CSRF protections on the existing Web cookie bridge remain active.
 for(const method of ['POST','DELETE']){const r=await c.request.fetch(base+'/api/tool-session',{method,headers:{origin:'https://evil.example',authorization:'Bearer '+tokens['school-relogin']}});assert.equal(r.status(),403);assert.equal(r.headers()['set-cookie'],undefined);}
 assert.equal((await c.request.post(base+'/api/tool-session',{headers:{origin:base,authorization:'Bearer '+tokens['school-relogin']}})).status(),200);
 assert.equal((await c.request.delete(base+'/api/tool-session',{headers:{origin:base}})).status(),200);
 // UI login response is synthetic; follow-up account verification uses the real auth router.
 await c.route('**/api/auth/human-verification',r=>r.fulfill({json:{enabled:false}}));
 await c.route('**/api/auth/login',r=>{assert.equal(r.request().method(),'POST');assert.equal(r.request().postDataJSON().role,'SCHOOL_ADMIN');return r.fulfill({json:{token:tokens['school-relogin'],user:{id:'user-school-relogin',role:'SCHOOL_ADMIN',firstName:'Sentetik',lastName:'Hesap',email:'fixture@example.invalid'}}})});
 await p.locator('.landing-header').getByRole('link',{name:/Giriş Yap/}).click();await p.getByRole('button',{name:/Kurum Girişi/}).click();await p.getByPlaceholder('Şifrenizi girin').fill('synthetic-password-only');const email=p.locator('input[name="email"]');await email.fill('sentetik');await p.locator('button[type="submit"]').first().click();await p.waitForURL(/\/panel/);await expect(p.locator('.dashboard')).toBeVisible();assert.equal(await p.evaluate(()=>sessionStorage.getItem('kurumsal-auth-token')),tokens['school-relogin']);await expect(toast(p)).toHaveCount(0);
 checks.push({logoutFailurePreservesSession:true,logoutRevokesSession:true,credentialsCleared:true,relogin:true,csrfOriginPreserved:true});console.log('PASS logout, relogin, session revocation and Web origin guards');await c.close();assert.deepEqual(errors,[]);
 }finally{fs.writeFileSync(out+'/browser.json',JSON.stringify({checks,errors},null,2));await browser?.close();}})().catch(e=>{console.error(e);process.exitCode=1});
