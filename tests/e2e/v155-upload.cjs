require('./v155-env.cjs');
const {chromium,expect}=require('/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright/test');
const fs=require('node:fs'),assert=require('node:assert/strict'),{prisma}=require('../../apps/api/src/db.ts');
const fixture=JSON.parse(fs.readFileSync('/tmp/ks155-fixture.json')),base='http://127.0.0.1:3156',api='http://127.0.0.1:4156';let browser;
(async()=>{
 const r=await fetch(api+'/api/schools',{method:'POST',headers:{Authorization:'Bearer '+fixture.token,'Content-Type':'application/json'},body:JSON.stringify({name:'UI Ayarsiz Kurum '+Date.now(),city:'İstanbul',district:'Kadıköy'})});assert.equal(r.status,201);const school=await r.json();
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const c=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 await c.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await c.addInitScript(token=>{sessionStorage.setItem('kurumsal-auth-token',token);localStorage.setItem('ks-analytics-consent','denied')},fixture.token);
 const p=await c.newPage();p.setDefaultTimeout(25000);p.on('dialog',d=>d.accept());
 const text='15515'+'Test Ogrenci'.padEnd(20)+'8AA'+' '.repeat(9)+'A'.repeat(73);
 for(let i=0;i<2;i++){
  await p.goto(base+'/panel?section=exam');
  await p.getByRole('button',{name:'FMT Seçiniz',exact:true}).click();await p.getByRole('combobox',{name:'FMT Seçiniz içinde ara'}).fill(fixture.suffix);await p.getByRole('option').filter({hasText:'QA155 FMT'}).click();
  await p.getByRole('button',{name:'Değerlendirilecek sınav'}).click();await p.getByRole('searchbox',{name:'Yayınevi veya sınav ara'}).fill(fixture.exams[i].examName);await p.locator('[data-help-id=panel-exam-picker-4]').click();
  await p.locator('[data-help-id=panel-school-location-select-1]').selectOption({label:'İstanbul'});await p.locator('[data-help-id=panel-school-location-select-2]').selectOption({label:'Kadıköy'});await p.locator('[data-help-id=panel-school-location-select-3]').selectOption(school.id);
  await p.locator('[data-help-id=panel-optical-evaluation-4]').setInputFiles({name:'ui155-'+i+'.txt',mimeType:'text/plain',buffer:Buffer.from(text)});await p.locator('[data-help-id=panel-optical-evaluation-5]').click();
  await p.locator('[data-help-id=panel-optical-evaluation-11]').click();await expect(p.getByRole('dialog')).toBeVisible();await p.getByRole('dialog').locator('[data-help-id=panel-optical-evaluation-2]').click();await expect(p.locator('.exam-results-desk')).toBeVisible();
 }
 const portals=await prisma.studentPortal.findMany({where:{schoolId:school.id},include:{grants:true}});assert.equal(portals.length,1);assert.equal(portals[0].grants.length,2);assert.equal((await prisma.school.findUniqueOrThrow({where:{id:school.id}})).activeAcademicYear,null);
 const lookup=await fetch(api+'/api/student-portal/lookup-number',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({city:'İstanbul',district:'Kadıköy',schoolId:school.id,studentNo:'015515'})});const data=await lookup.json();assert.equal(data.results.length,2);
 assert(data.results.every(r=>r.summary.score===500&&!('lessons' in r.summary)));await p.screenshot({path:'test-results/v155/normal-upload-result.png',fullPage:true});
 fs.writeFileSync('test-results/v155/upload.json',JSON.stringify({checks:['Browser normal TXT workflow twice on a new school, no settings, no manual linking or publication, one portal and two direct number summaries']},null,2));console.log('PASS Browser normal TXT workflow twice without settings or publication');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();await prisma.$disconnect();});
