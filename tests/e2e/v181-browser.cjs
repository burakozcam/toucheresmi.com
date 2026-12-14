// Local HTTP fixtures only. No API server, credentials, Prisma or production build.
const fs=require('node:fs'),assert=require('node:assert/strict');
const pw='/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright';
const {chromium}=require(pw),{expect}=require(pw+'/test');
const base='http://127.0.0.1:3181';
const checks=[],errors=[],calls=[];let browser,mfa=false,portalSuccess=false;
const now='2026-12-14T09:00:00.000Z';
const admin={id:'local-admin',role:'SUPER_ADMIN',email:'admin@example.invalid',firstName:'Yerel',lastName:'Yönetici',active:true};
const school={id:'school',name:'Örnek Eğitim Kurumu',city:'İstanbul',district:'Kadıköy',active:true,logo:null};
const student={id:'local-student',role:'STUDENT',firstName:'Deniz',lastName:'Örnek',email:'student@example.invalid',academicYear:'2026-2027',schoolId:'school',schoolBranding:{...school,logo:{revision:'local',width:180,height:60}}};
const png=fs.readFileSync('apps/web/public/branding/mail-logo.png');
async function context(role){const c=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce',timezoneId:'Europe/Istanbul'});c.setDefaultTimeout(15000);await c.addInitScript(role=>{localStorage.setItem('ks-analytics-consent','denied');localStorage.setItem('kurumsal-theme','light');if(role)sessionStorage.setItem('kurumsal-auth-token','local-'+role);},role);
 await c.route('**/*',async r=>{const req=r.request(),u=new URL(req.url()),p=u.pathname;if(!['127.0.0.1','localhost'].includes(u.hostname)&&!['data:','blob:'].includes(u.protocol))return r.abort();if(!p.startsWith('/api/'))return r.continue();let body=[],status=200;let data;try{data=req.postDataJSON()}catch{}calls.push({path:p,method:req.method(),data,headers:req.headers()});
 if(p==='/api/account')body=role==='student'?student:role==='student-no-logo'?{...student,schoolBranding:{...school,logo:null}}:admin;
 else if(p==='/api/auth/human-verification')body={enabled:false};
 else if(p==='/api/auth/login'){await new Promise(resolve=>setTimeout(resolve,700));if(mfa){body={mfaRequired:true,challengeToken:'local-challenge',setupRequired:false};mfa=false;}else{status=401;body={error:'Yerel test: giriş doğrulanamadı.'};}}
 else if(p==='/api/security/mfa/login'){status=401;body={error:'Yerel test: kod doğrulanamadı.'};}
 else if(p==='/api/student-portal/login'){await new Promise(resolve=>setTimeout(resolve,700));body=portalSuccess?{token:'fixture-portal-token'}:{error:'Yerel test: işlem doğrulanamadı.'};status=portalSuccess?200:400;}
 else if(p==='/api/student-portal/session'){await new Promise(resolve=>setTimeout(resolve,700));body={schoolId:school.id,schoolName:school.name,schoolBranding:{...school,logo:{revision:'local',width:180,height:60}},academicYear:'2026-2027'};}
 else if(p==='/api/student-portal/reports'){await new Promise(resolve=>setTimeout(resolve,700));body=[{grantId:'fixture-report',schoolName:school.name,report:{data:{students:[{name:'Deniz Örnek'}]},summary:[{}]}}];}
 else if(['/api/temporary/login','/api/public-results/resolve','/api/auth/register'].includes(p)){status=400;await new Promise(resolve=>setTimeout(resolve,700));body={error:'Yerel test: işlem doğrulanamadı.'};}
 else if(/^\/api\/admin\/publishers\//.test(p)&&req.method()==='PATCH'){const pub=publishers.find(v=>v.id===p.split('/').at(-1));Object.assign(pub,data);body=pub;}
 else if(p.endsWith('/logo'))return r.fulfill({contentType:'image/png',body:png});
 else if(p==='/api/student-portal/locations')body=[{name:'İstanbul',districts:[{name:'Kadıköy'}]}];
 else if(p==='/api/my-results')body=[];
 else if(p==='/api/student-welcome'||p==='/api/student-portal/welcome')body={message:'Hoş geldin Deniz.',highlights:[],latest:null,announcements:[{id:'notice',kind:'GENERAL',title:'Yeni döneme merhaba',summary:'Sınav sonuçlarını ve çalışma önerilerini panelinden takip edebilirsin.',date:now}]};
 else if(p==='/api/student-assistant'){await new Promise(resolve=>setTimeout(resolve,700));body={text:'Çalışma önerilerini sınav sonuçlarınla birlikte takip edebilirsin.',suggestions:[]};}
 return r.fulfill({status,contentType:'application/json',body:JSON.stringify(body)});
 });const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));return p;}
async function fits(p){const w=await p.evaluate(()=>({screen:innerWidth,page:document.documentElement.scrollWidth}));assert(w.page<=w.screen+1,`overflow ${p.url()} ${JSON.stringify(w)}`);}
async function gate(p){
 await expect(p.locator('.login-session-screen')).toBeVisible();
 await expect(p.locator('.login-page')).toHaveAttribute('data-login-transition','true');
 await expect(p.locator('.login-types,.login-visual-featured,.login-watermark,.login-page form,.student-entry-methods,.student-account-link')).toHaveCount(0);
 assert(await p.locator('.cookie-notice').count()===0||!await p.locator('.cookie-notice').isVisible());
 await expect(p.locator('.login-sky')).toHaveCount(1);
 const bounds=await p.locator('.panel-session-gate').boundingBox();
 const viewport=p.viewportSize();assert(Math.abs(bounds.x+bounds.width/2-viewport.width/2)<2);assert(Math.abs(bounds.y+bounds.height/2-viewport.height/2)<2,JSON.stringify({bounds,viewport,dom:await p.locator('.login-session-screen').evaluate(e=>{const p=e.parentElement;return {scroll:scrollY,rect:e.getBoundingClientRect().toJSON(),parent:p.className,parentRect:p.getBoundingClientRect().toJSON(),parentStyle:getComputedStyle(p).display,body:getComputedStyle(document.body).paddingBottom}})}));
 const scroll=await p.evaluate(()=>({h:document.documentElement.scrollHeight,v:innerHeight}));assert(scroll.h<=scroll.v+1,JSON.stringify(scroll));
 assert(await p.evaluate(()=>window.__originalSky===document.querySelector('.login-sky')),'Sky remains mounted');
}
async function login(){
 const p=await context();await p.goto(base+'/login');await expect(p.locator('.login-type')).toHaveCount(6);
 await p.evaluate(()=>{window.__originalSky=document.querySelector('.login-sky');localStorage.removeItem('ks-analytics-consent');window.dispatchEvent(new Event('ks-open-consent'));});
 await expect(p.locator('.cookie-notice')).toBeVisible();
 // Keep the notice open to verify transitions defer it without persisting a choice.
 const frame=await p.locator('.auth-layout').boundingBox();
 for(const id of ['dealer','institution','member','temporary','student','admin']){
  await p.locator(`.login-type[data-login-type=${id}]`).click();
  await expect(p.locator('.login-page')).toHaveAttribute('data-login-transition','false');
  const box=await p.locator('.auth-layout').boundingBox();for(const key of ['x','y','width','height'])assert(Math.abs(frame[key]-box[key])<1,`Fixed frame ${id} ${key} ${JSON.stringify({frame,box})}`);
  if(id==='student'){
   await p.getByRole('button',{name:'Erişim Kodumla',exact:true}).click();await p.getByLabel('Öğrenciye özel erişim kodu',{exact:true}).fill('abcdefghijklmnop');await p.locator('.student-entry-submit').click();await gate(p);await expect(p.locator('.student-entry-card .notice.error')).toBeVisible();
   await p.locator('.student-account-link').click();await p.locator('.student-login input[name=email]').fill('student@example.invalid');await p.locator('.student-login input[name=password]').fill('Local12345!');await p.getByRole('button',{name:'Hesabımla giriş yap',exact:true}).click();await gate(p);await expect(p.locator('.student-login .notice.error')).toBeVisible();
  }else if(id==='temporary'){
   await p.getByLabel('Erişim kodu',{exact:true}).fill('abcxyz123456');await p.locator('.login-form button[type=submit]').click();await gate(p);await expect(p.locator('.login-form [role=status]')).toContainText('Yerel test');
  }else{
   await p.locator('.login-form input[name=email]').fill(id==='institution'?'ornek':id+'@example.invalid');await p.locator('.login-form input[name=password]').fill('Local12345!');
   const style=await p.locator('.login-form input[name=email]').evaluate(e=>{const s=getComputedStyle(e);return{border:s.borderLeftWidth,padding:s.paddingLeft}});assert.equal(style.border,'0px');assert.notEqual(style.padding,'0px');
   await p.locator('.login-submit').click();await gate(p);await expect(p.locator('.login-message')).toContainText('Yerel test');await expect(p.locator('.login-form input[name=password]')).toHaveValue('Local12345!');await expect(p.locator('.login-form input[name=email]')).toHaveValue(id==='institution'?'ornek':id+'@example.invalid');
  }
  await expect(p.locator('.cookie-notice')).toBeVisible();assert.equal(await p.evaluate(()=>localStorage.getItem('ks-analytics-consent')),null);
 }
 await p.getByRole('button',{name:'Yalnızca Gerekli Olanlar'}).click();
 await p.emulateMedia({reducedMotion:'no-preference'});assert.equal(await p.locator('.login-twinkle-stars i').count(),18);assert.equal(await p.locator('.login-type').first().evaluate(e=>getComputedStyle(e,':before').animationName),'ks-glass-orbit');
 await p.emulateMedia({reducedMotion:'reduce'});assert.equal(await p.locator('.login-form-area').evaluate(e=>getComputedStyle(e,':before').animationName),'none');
 for(const theme of ['light','dark']){await p.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);const bg=await p.locator('.login-page').evaluate(e=>getComputedStyle(e).backgroundImage);assert(bg.includes('linear-gradient'));}
 for(const size of [{width:1366,height:768},{width:375,height:850}]){
  await p.setViewportSize(size);await fits(p);
  const flow=await p.locator('.auth-footer').evaluate(e=>({bottom:e.getBoundingClientRect().bottom,doc:document.documentElement.scrollHeight,viewport:innerHeight,boxes:[...document.querySelectorAll('.login-page,.auth-header,.auth-layout,.auth-footer')].map(e=>({c:e.className,rect:e.getBoundingClientRect().toJSON(),h:getComputedStyle(e).height,min:getComputedStyle(e).minHeight,rows:getComputedStyle(e).gridTemplateRows,margin:getComputedStyle(e).margin,padding:getComputedStyle(e).padding}))}));assert(flow.bottom<=flow.doc+1);if(size.width>760)assert(flow.doc<=flow.viewport+1,JSON.stringify(flow));
 }
 await p.setViewportSize({width:1366,height:900});mfa=true;await p.locator('.login-form input[name=email]').fill('admin@example.invalid');await p.locator('.login-form input[name=password]').fill('Local12345!');await p.locator('.login-submit').click();await gate(p);await expect(p.locator('.mfa-card')).toBeVisible();assert(await p.evaluate(()=>window.__originalSky===document.querySelector('.login-sky')));
 await p.getByLabel('İki aşamalı doğrulama kodu').fill('123456');await p.getByRole('button',{name:'Doğrula ve giriş yap'}).click();await expect(p.locator('.mfa-card .notice.error')).toBeVisible();
 await p.getByRole('button',{name:'Giriş ekranına dön'}).click();
 portalSuccess=true;await p.locator('.login-type[data-login-type=student]').click();await p.getByRole('button',{name:'Erişim Kodumla',exact:true}).click();await p.getByLabel('Öğrenciye özel erişim kodu',{exact:true}).fill('abcdefghijklmnopqrstuvwx');await p.locator('.student-entry-submit').click();await gate(p);await expect(p.locator('.session-greeting')).toContainText('Deniz');await expect(p.locator('.login-types,.login-visual-featured,.login-watermark')).toHaveCount(0);await expect(p.locator('.student-panel-v158')).toBeVisible();await expect(p.locator('.login-visual-featured')).toBeHidden();
 await p.context().close();checks.push('Six fixed login forms, nested account/code flows, sky continuity, centered transitions, consent preservation, MFA errors, reduced motion, themes and footer');
}
async function studentPanel(){
 for(const role of ['student','student-no-logo']){
  const p=await context(role);await p.goto(base+'/sonuclarim');await expect(p.locator('.assistant-empty')).toBeVisible();await fits(p);
  if(role==='student'){
   await expect(p.locator('.student-school-logo img')).toBeVisible();assert(calls.some(v=>v.path==='/api/schools/school/logo'&&v.headers.authorization==='Bearer local-student'));
  }else{await expect(p.locator('.student-school-logo')).toHaveCount(0);await expect(p.locator('.student-sidebar-school')).toContainText(school.name);}
  const flow=await p.evaluate(()=>{const side=document.querySelector('.student-sidebar'),footer=document.querySelector('.student-panel-footer');return{sideBottom:side.getBoundingClientRect().bottom,footerBottom:footer.getBoundingClientRect().bottom,sidePosition:getComputedStyle(side).position}});assert(Math.abs(flow.sideBottom-flow.footerBottom)<2,JSON.stringify(flow));assert.equal(flow.sidePosition,'relative');
  if(role==='student'){
   await p.getByRole('textbox',{name:'Asistana sorunuz'}).fill('Son sınav sonucumu göster');await p.getByRole('button',{name:'Gönder',exact:true}).click();await expect(p.locator('.assistant-thinking .assistant-typing-dots i')).toHaveCount(3);await expect(p.locator('.assistant-answer')).toContainText('Çalışma önerilerini');await expect(p.locator('.assistant-reply-avatar')).toBeVisible();await p.getByRole('button',{name:'Yeni sohbet başlat'}).click();await expect(p.locator('.assistant-empty')).toBeVisible();await expect(p.locator('.assistant-answer')).toHaveCount(0);
   await p.setViewportSize({width:375,height:850});await fits(p);await p.getByRole('button',{name:'Öğrenci menüsü',exact:true}).click();await expect(p.locator('.student-sidebar')).toBeVisible();await fits(p);
  }
  await p.context().close();
 }
 checks.push('Student assistant send/typing/reply/new-chat, private SchoolLogo and no-logo fallback, full-height sidebar and mobile menu');
}
(async()=>{try{browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});await login();await studentPanel();assert.deepEqual(errors,[]);console.log(JSON.stringify({checks,screenshots:0,errors},null,2));}catch(e){console.error(e);process.exitCode=1;}finally{await browser?.close();}})();
