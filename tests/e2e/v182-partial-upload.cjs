// Browser UI contract: local production Web and HTTP fixtures; no real account/API/DB.
const assert=require('node:assert/strict');
const {chromium}=require('/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {expect}=require('/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/test');
const {layout7108}=require('../../apps/api/src/optical-core.ts');
const admin={id:'fixture-admin',role:'SUPER_ADMIN',email:'admin@example.invalid',firstName:'Yerel',lastName:'Test',active:true};
const school={id:'school-a',name:'Yerel Örnek Kurum',city:'İstanbul',district:'Kadıköy',active:true};
const key={id:'key',publicationId:'publication',name:'Yerel Deneme',publisher:{id:'pub',name:'Örnek Yayınları'},grade:8,evaluationReady:true,booklets:['A'],lessonCounts:{TÜRKÇE:1},questionCount:1};
const student={id:'101',studentNo:'101',name:'TEST OGRENCI',school:school.name,branch:'8-A',answers:['A'],booklets:{TÜRKÇE:'A'},sourceLines:[1],missingLessons:[]};
const review={acceptedRecords:1,rejectedRecords:1,files:[{index:0,name:'scan.txt',accepted:1,rejected:[{line:2,reasons:['5 karakter var, FMT 171 bekliyor.']}]}]};
const snapshot={data:{questions:[{lesson:'TÜRKÇE',number:1,answer:'A',positions:{A:1},weight:1,column:'TÜRKÇE | 1'}],students:[student],lineCount:2,warnings:['scan.txt / satır 2: uyumsuz kayıt']},summary:[{id:'101',score:500,net:1,lessons:[]}],checks:{blockers:[],warnings:['scan.txt / satır 2: uyumsuz kayıt']},uploadReview:review,previewToken:'fixture-preview-only',resourceManagement:{enabled:true}};
(async()=>{let browser;const results=[];try{
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 for(const width of [1366,375]){
  const calls=[],errors=[];let saved=false;
  const c=await browser.newContext({viewport:{width,height:950},reducedMotion:'reduce'});await c.addInitScript(()=>{sessionStorage.setItem('kurumsal-auth-token','fixture-admin-token');localStorage.setItem('kurumsal-theme','light');localStorage.setItem('ks-analytics-consent','denied')});
  await c.route('**/*',r=>{const req=r.request(),url=new URL(req.url()),p=url.pathname;if(!['127.0.0.1','localhost'].includes(url.hostname)&&!['data:','blob:'].includes(url.protocol))return r.abort();if(!p.startsWith('/api/'))return r.continue();let body=[];let data;try{data=req.postDataJSON()}catch{}
   calls.push({path:p,data});
   if(p==='/api/account')body=admin;
   else if(p==='/api/panel-notifications')body={notifications:[]};
   else if(p==='/api/admin/contact-messages')body={items:[],unreadCount:0};
   else if(p==='/api/auth/human-verification')body={enabled:false};
   else if(p==='/api/schools')body=[school];
   else if(p==='/api/optical/evaluation-templates')body=[{id:'system-fmt-7108',name:'7108 – Ortaokul',layout:layout7108,active:true,grade:null}];
   else if(p==='/api/optical/txt-files')body={items:[{id:'txt',name:'scan.txt',size:348,createdAt:'2026-12-15T09:00:00.000Z',evaluatedAt:saved?'2026-12-15T09:10:00.000Z':null,resultId:saved?'result':null,uploadedBy:'Yerel Test'}],next:null};
   else if(p==='/api/optical/evaluation-catalog/publishers')body=[key.publisher];
   else if(p==='/api/optical/evaluation-catalog/details/key')body=key;
   else if(p==='/api/optical/evaluation-catalog/exams')body=[{id:'publication',keyId:'key',name:key.name,grade:8,documentCount:1}];
   else if(p==='/api/optical/preview')body=snapshot;
   else if(p==='/api/optical/evaluate'){assert.equal(data.templateId,'system-fmt-7108');assert.equal(data.confirmRejectedRecords,'true');assert.equal(data.previewToken,'fixture-preview-only');saved=true;body={...snapshot,id:'result',schoolId:school.id,keyId:key.id,changes:{added:1,updated:0,unchanged:0}};}
   return r.fulfill({contentType:'application/json',body:JSON.stringify(body)});
  });
  const p=await c.newPage();p.on('pageerror',e=>{errors.push(e.message);console.error('Fixture pageerror:',e.stack)});await p.goto('http://127.0.0.1:3181/panel?section=exam&keyId=key');
  await expect(p.locator('.optical-module')).toBeVisible({timeout:30000});
  await p.getByRole('button',{name:'FMT Seçiniz',exact:true}).click();await p.getByRole('option',{name:/7108/}).click();
  await p.getByLabel('İl',{exact:true}).selectOption({label:'İstanbul'});await p.getByLabel('İlçe',{exact:true}).selectOption({label:'Kadıköy'});await p.getByLabel('Kurum',{exact:true}).selectOption('school-a');
  await p.getByRole('checkbox',{name:'scan.txt dosyasını seç',exact:true}).check();
  const evaluate=p.getByRole('button',{name:'Seçili TXT’leri yükle ve değerlendir',exact:true});await expect(evaluate).toBeEnabled();await evaluate.click();
  const rejected=p.getByRole('region',{name:'Reddedilen TXT kayıtları'});await expect(rejected).toContainText('scan.txt · Satır 2');assert.equal(calls.filter(v=>v.path==='/api/optical/evaluate').length,0);
  const confirm=p.getByRole('button',{name:'Onaylanan sağlam kayıtları kaydet',exact:true});await expect(confirm).toBeDisabled();await rejected.getByRole('checkbox').check();await expect(confirm).toBeEnabled();await confirm.click();await expect(p.getByRole('dialog')).toBeVisible();assert.equal(calls.filter(v=>v.path==='/api/optical/evaluate').length,1);assert.equal(calls.filter(v=>v.path==='/api/optical/preview').length,1);assert.deepEqual(errors,[]);results.push({width,blockedUntilExplicitApproval:true,oneFMT:true,oneSave:true,pageErrors:errors});await c.close();
 }
 console.log(JSON.stringify(results,null,2));
 }catch(e){console.error(e);process.exitCode=1}finally{await browser?.close()}})();
