require('./v154-env.cjs');
const pw=require('/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright/test');
const chromium=pw.chromium,expect=pw.expect.configure({timeout:20000});
const fs=require('node:fs'),assert=require('node:assert/strict');
const {prisma}=require('../../apps/api/src/db.ts'),x=require('xlsx');
const fixture=JSON.parse(fs.readFileSync('/tmp/ks154-fixture.json')),base='http://127.0.0.1:3155',api='http://127.0.0.1:4155';
const output='test-results/v154';fs.mkdirSync(output,{recursive:true});
let browser;
async function req(path,body,method=body?'POST':'GET',token=fixture.token){
 const r=await fetch(api+'/api'+path,{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const d=await r.json();if(!r.ok)throw Error(path+': '+(d.error??r.status));return d;
}
async function context(token=fixture.token,width=1440,theme='light'){
 const ctx=await browser.newContext({viewport:{width,height:960},colorScheme:theme,reducedMotion:'reduce',acceptDownloads:true});
 await ctx.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await ctx.addInitScript(({token,theme})=>{if(token)sessionStorage.setItem('kurumsal-auth-token',token);localStorage.setItem('kurumsal-theme',theme);localStorage.setItem('ks-analytics-consent','denied')},{token,theme});
 const p=await ctx.newPage();p.setDefaultTimeout(20000);p.on('dialog',d=>d.accept());return p;
}
function txt(){return '15515'+'Test Ogrenci'.padEnd(20)+'8AA'+' '.repeat(9)+'A'.repeat(73);}
async function publish(p){
 await p.getByText('Öğrenci yayını ve sonuç sürümleri',{exact:true}).click();
 await p.locator('[data-help-id=panel-exam-results-21]').first().click();
 await p.getByRole('button',{name:'Yayımlama öncesi kontrol et',exact:true}).click();
 await p.locator('[data-help-id=panel-optical-revisions-4]').check();
 await p.locator('[data-help-id=panel-optical-revisions-5]').click();
 await expect(p.locator('.optical-revisions > h3')).toContainText('Yayımlanmış');
}
(async()=>{
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 const p=await context();
 p.on('response',async r=>{if(r.url().includes('/optical/')&&r.status()>=400){const d=await r.json().catch(()=>({}));console.log('Local evaluation failure',new URL(r.url()).pathname,r.status(),d.error??'');}});
 const school=await req('/schools',{name:'UI GPT Ortaokulu '+Date.now(),city:'İstanbul',district:'Kadıköy'});
 await p.goto(base+'/panel?section=student-codes');
 await p.getByLabel('Kurum',{exact:true}).selectOption(school.id);
 await p.getByLabel('Akademik Yıl',{exact:true}).fill('2026-2027');
 await p.getByRole('button',{name:'Ayarları kaydet',exact:true}).click();
 await expect(p.locator('.student-code-management')).toContainText('Erişim açık');
 for(let i=0;i<2;i++){
  await p.goto(base+'/panel?section=exam');
  await p.getByRole('button',{name:'FMT Seçiniz',exact:true}).click();await p.getByRole('combobox',{name:'FMT Seçiniz içinde ara'}).fill(fixture.suffix);
  await p.getByRole('option').filter({hasText:'QA154 FMT'}).click();
  await p.getByRole('button',{name:'Değerlendirilecek sınav'}).click();await p.getByRole('searchbox',{name:'Yayınevi veya sınav ara'}).fill(fixture.exams[i].examName);await p.locator('[data-help-id=panel-exam-picker-4]').click();
  await p.locator('[data-help-id=panel-school-location-select-1]').selectOption({label:'İstanbul'});
  await p.locator('[data-help-id=panel-school-location-select-2]').selectOption({label:'Kadıköy'});
  await p.locator('[data-help-id=panel-school-location-select-3]').selectOption(school.id);
  await p.locator('[data-help-id=panel-optical-evaluation-4]').setInputFiles({name:'ui-portal-'+i+'.txt',mimeType:'text/plain',buffer:Buffer.from(txt())});
  await p.locator('[data-help-id=panel-optical-evaluation-5]').click();
  await p.locator('[data-help-id=panel-optical-evaluation-11]').click();
  await expect(p.getByRole('dialog')).toBeVisible();
  await p.getByRole('dialog').locator('[data-help-id=panel-optical-evaluation-2]').click();
  await publish(p);
 }
 assert.equal(await prisma.studentPortal.count({where:{schoolId:school.id}}),1);
 await p.goto(base+'/panel?section=student-codes');await p.getByLabel('Kurum',{exact:true}).selectOption(school.id);
 await expect(p.getByLabel('Akademik Yıl')).toHaveValue('2026-2027');
 await p.getByRole('button',{name:'Erişim kodlarını oluştur',exact:true}).click();
 await expect(p.locator('section').filter({has:p.getByRole('heading',{name:'Yeni erişim kodları'})}).last()).toBeVisible();
 // Keep capabilities in memory. Screenshots and reports never contain them.
 const portal=await prisma.studentPortal.findFirstOrThrow({where:{schoolId:school.id}});
 const issuedCode=await p.locator('.student-code-management code').first().textContent();
 const student=await context('');
 await student.goto(base+'/sonuclar');await student.getByLabel('Öğrenciye özel erişim kodu',{exact:true}).fill(issuedCode);
 await student.getByRole('button',{name:'Kodla sonuçları göster',exact:true}).click();
 await expect(student.locator('.student-result-panel')).toBeVisible();
 await expect(student.locator('h1')).toHaveText('Ana Sayfa');
 await expect(student.locator('.student-assistant')).toBeVisible();
 let docs=0;student.on('request',r=>{if(r.resourceType()==='document')docs++;});
 await student.getByRole('button',{name:'Son sınavdan kaç aldım?',exact:true}).click();
 await expect(student.locator('.assistant-answer')).toContainText('500');
 await student.getByRole('button',{name:'Sınav Sonuçlarım',exact:true}).click();await expect(student.locator('.student-panel-content>.studio-card')).toHaveCount(2);
 await student.getByRole('button',{name:'Karnelerim',exact:true}).click();
 const download=student.waitForEvent('download');await student.getByRole('button',{name:'Karnemi PDF indir'}).first().click();const file=await download;assert.equal(await file.failure(),null);
 await student.getByRole('button',{name:'Oyunlar',exact:true}).click();for(const label of ['Kule Rotası','İz Takibi','Blok Atölyesi']){
  await student.getByRole('button',{name:label,exact:true}).click();await expect(student.locator('canvas').first()).toBeVisible();
 }
 await student.getByRole('button',{name:'Ana Sayfa',exact:true}).click();assert.equal(docs,0);
 await student.screenshot({path:output+'/student-desktop.png',fullPage:true});
 const studentToken=await student.evaluate(()=>sessionStorage.getItem('kurumsal-student-portal-token'));
 await student.setViewportSize({width:390,height:844});
 await student.getByRole('button',{name:'Öğrenci menüsü',exact:true}).click();await student.getByRole('button',{name:'Karnelerim',exact:true}).click();
 assert.equal(await student.getByRole('button',{name:'Öğrenci menüsü',exact:true}).getAttribute('aria-expanded'),'false');
 assert(await student.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await student.screenshot({path:output+'/student-mobile.png',fullPage:true});
 console.log('PASS Two TXT files recorded and published through UI; one portal; two cards; private assistant; three games; no menu document loads');

 // Mixed real upload, per-exam 500 coefficients and missing-profile continuation.
 await p.goto(base+'/panel?section=exam-records&view=bulk');
 function workbook(count){const w=x.utils.book_new();x.utils.book_append_sheet(w,x.utils.aoa_to_sheet([['Ders','A Soru No','Doğru Cevap','Katsayı'],...Array.from({length:count},(_,i)=>['MATEMATİK',i+1,'A',''])]),'Anahtar');return x.write(w,{type:'buffer',bookType:'xlsx'});}
 const publisher=fixture.exams[0].publisherId;
 const pub=await prisma.publisher.findUniqueOrThrow({where:{id:publisher}});
 await req('/optical/score-profiles',{name:'QA154 general '+Date.now(),publisher:'GENEL',grade:8,examType:'LGS',base:0,weights:{MATEMATIK:0.75}});
 await req('/optical/score-profiles',{name:'QA154 publisher '+Date.now(),publisher:pub.name,grade:8,examType:'LGS',base:0,weights:{MATEMATIK:1}});
 const names=[pub.name+' 8.Sınıf UI73 '+Date.now(),pub.name+' 8.Sınıf UI80 '+Date.now(),pub.name+' 7.Sınıf UI Katsayisiz '+Date.now()];
 await expect(p.locator('[data-help-id=panel-bulk-answer-keys-4]')).toBeEnabled();
 await p.locator('[data-help-id=panel-bulk-answer-keys-4]').setInputFiles([...names.map((name,i)=>({name:name+'.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:workbook([73,80,20][i])})),{name:pub.name+' 8.Sınıf Bozuk.xlsx',mimeType:'application/octet-stream',buffer:Buffer.from('bad')}]);
 await expect(p.locator('.bulk-progress')).toContainText('4 / 4',{timeout:40000});
 const rows=p.locator('.bulk-answer-table tbody tr');
 await p.getByRole('button',{name:'Eksik katsayıları otomatik ekle',exact:true}).click();
 await expect(p.locator('.bulk-answer-panel')).toContainText('2 dosyaya eksik katsayı eklendi.');

 await rows.nth(2).getByRole('checkbox',{name:/katsayı işlemleri için seç/}).uncheck();
 await p.getByRole('button',{name:'500 Puana Göre Katsayı Hesapla',exact:true}).click();await expect(p.getByRole('region',{name:'Toplu katsayı önizlemesi'})).toContainText('MATEMATİK · 1 →');await p.getByRole('button',{name:'Önizlemedeki katsayıları uygula',exact:true}).click();
 await p.getByRole('button',{name:/Seçili .* katsayısız devam et/}).click();
 await p.locator('[data-help-id=panel-bulk-answer-keys-19]').check();await p.locator('[data-help-id=panel-bulk-answer-keys-20]').click();
 await expect(p.locator('.bulk-answer-panel p[aria-live]')).toContainText('3 kaydedildi',{timeout:90000});
 const saved=await prisma.publishedAnswerKey.findMany({where:{examName:{in:names}},include:{opticalKey:true}});
 assert.equal(saved.length,3);
 for(const [i,n]of names.entries()){const record=saved.find(v=>v.examName===n);assert(record);if(i<2){assert(Math.abs(record.opticalKey.questions[0].weight-500/[73,80][i])<1e-12);assert.equal(record.opticalKey.questions[0].scoreBase,0);}else assert.equal(record.opticalKey.questions[0].weight,null);}
 await p.reload();await p.getByRole('button',{name:'Kayıtları görüntüle',exact:true}).click();
 const card=p.locator('.answer-key-card').filter({hasText:names[0]});
 await expect(card).toBeVisible();await card.locator('.answer-record-details > summary').click();await card.getByRole('button',{name:'Soruları ve kazanımları düzenle',exact:true}).click();
 const editor=p.locator('.stored-key-editor');
 await editor.locator('.scoring-settings').getByLabel('Başlangıç puanı',{exact:true}).fill('100');
 await editor.getByRole('button',{name:'500 Puana Göre Katsayı Hesapla',exact:true}).click();await editor.getByRole('button',{name:'Önizlemedeki katsayıları uygula',exact:true}).click();
 await editor.locator('[data-help-id=panel-stored-key-editor-2]').check();await editor.getByRole('button',{name:'Anahtarı ve PDF’yi güncelle',exact:true}).click();await expect(editor).toHaveCount(0);
 const updated=await prisma.opticalKey.findUniqueOrThrow({where:{id:saved.find(v=>v.examName===names[0]).opticalKey.id}});
 assert.equal(updated.questions[0].scoreBase,100);assert(Math.abs(updated.questions[0].weight-400/73)<1e-12);
 await card.locator('.answer-record-details > summary').click();await card.getByRole('button',{name:'Soruları ve kazanımları düzenle',exact:true}).click();await expect(p.locator('.stored-key-editor .scoring-settings').getByLabel('Başlangıç puanı',{exact:true})).toHaveValue('100');
 // Evaluate the exact key saved by the UI, including its nonzero starting score.
 const publication=saved.find(v=>v.examName===names[0]);
 const form=new FormData();
 for(const [field,value] of Object.entries({publisherId:publication.publisherId,grade:8,examName:publication.examName,published:false,showInEvaluation:true,confirmPublication:true}))form.set(field,String(value));
 const enabled=await fetch(api+'/api/admin/answer-keys/'+publication.id,{method:'PATCH',headers:{Authorization:'Bearer '+fixture.token},body:form});assert(enabled.ok);
 const raw=()=>{const f=new FormData();f.set('schoolId',school.id);f.set('keyId',updated.id);f.set('templateId',fixture.templateId);f.set('file',new Blob([txt()]),'ui-saved-key.txt');return f;};
 const previewResponse=await fetch(api+'/api/optical/preview',{method:'POST',headers:{Authorization:'Bearer '+fixture.token},body:raw()});assert(previewResponse.ok);const previewData=await previewResponse.json();
 const evaluation=raw();evaluation.set('previewToken',previewData.previewToken);evaluation.set('confirmWarnings','true');
 const evaluatedResponse=await fetch(api+'/api/optical/evaluate',{method:'POST',headers:{Authorization:'Bearer '+fixture.token},body:evaluation});assert(evaluatedResponse.ok);const evaluated=await evaluatedResponse.json();assert.equal(evaluated.summary[0].score,500);
 const publicationChecks=await req('/optical/results/'+evaluated.id+'/checks');
 await req('/optical/results/'+evaluated.id+'/publication',{published:true,reviewToken:publicationChecks.reviewToken,confirmWarnings:true},'PATCH');
 const studentRows=await req('/student-portal/reports',undefined,'GET',studentToken);
 const ownCard=studentRows.find(row=>row.examName===publication.examName);assert(ownCard);assert.equal(ownCard.report.summary[0].score,500);
 const report=await fetch(api+'/api/student-portal/pdf',{method:'POST',headers:{Authorization:'Bearer '+studentToken,'Content-Type':'application/json'},body:JSON.stringify({grantId:ownCard.grantId})});assert(report.ok);
 const reportText=(await require('../../apps/api/lib/pdf-text.cjs').readPdfText(Buffer.from(await report.arrayBuffer()))).flat().map(v=>v.text).join(' ');assert.match(reportText,/500/);
 assert.equal((await req('/student-portal-admin/codes',{schoolId:school.id,academicYear:'2026-2027'})).created,0);
 console.log('PASS Exact UI-saved 73-question key with starting score 100 evaluates to 500, PDF agrees and existing code survives the next exam');
 // Explicit reference profile preview is applied in the same bulk entry screen.
 await p.goto(base+'/panel?section=exam-records&view=bulk');
 const lgsName=pub.name+' 8.Sınıf UI LGS '+Date.now();
 const w=x.utils.book_new();x.utils.book_append_sheet(w,x.utils.aoa_to_sheet([['Ders','A Soru No','Doğru Cevap','Katsayı'],...['TÜRKÇE','MATEMATİK','FEN','SOSYAL','DİN','İNGİLİZCE'].map(lesson=>[lesson,1,'A',''])]),'Anahtar');
 await expect(p.locator('[data-help-id=panel-bulk-answer-keys-4]')).toBeEnabled();
 await p.locator('[data-help-id=panel-bulk-answer-keys-4]').setInputFiles({name:lgsName+'.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:x.write(w,{type:'buffer',bookType:'xlsx'})});
 await expect(p.locator('.bulk-progress')).toContainText('1 / 1');
 await p.getByLabel('Katsayı profili',{exact:true}).selectOption('lgs');
 await expect(p.getByRole('region',{name:'Toplu katsayı önizlemesi'})).toContainText('4,112247');
 await p.getByRole('button',{name:'Önizlemedeki katsayıları uygula',exact:true}).click();
 await p.locator('[data-help-id=panel-bulk-answer-keys-19]').check();await p.locator('[data-help-id=panel-bulk-answer-keys-20]').click();
 await expect(p.locator('.bulk-answer-panel p[aria-live]')).toContainText('1 kaydedildi');
 const storedLgs=await prisma.publishedAnswerKey.findFirstOrThrow({where:{examName:lgsName},include:{opticalKey:true}});
 assert.equal(storedLgs.opticalKey.questions[0].weight,4.112247);assert.equal(storedLgs.opticalKey.questions[0].scoreBase,203.05256);
 console.log('PASS Mixed batch persists 73/80 independent coefficients, no-score file and isolated invalid file; stored editor saves and reloads');

 for(const width of [1440,390])for(const theme of ['light','dark']){
  const home=await context('',width,theme);await home.goto(base);
  for(const feature of ['help','sharing']){
   const demo=home.locator('.feature-discovery[data-feature='+feature+']');await demo.scrollIntoViewIfNeeded();
   assert.equal(await demo.locator('.discovery-stage').evaluate(el=>getComputedStyle(el).borderTopWidth),'3px');
   assert(await demo.locator('.discovery-toolbar').evaluate(el=>getComputedStyle(el).color==='rgb(255, 255, 255)'));
   await demo.screenshot({path:output+'/'+feature+'-'+width+'-'+theme+'.png'});
  }
  assert(await home.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await home.context().close();
 }
 console.log('PASS Both lower demos have colored borders and readable toolbar at 1440/390 in both themes');
 // Closing the active year invalidates this already-open student session.
 await req('/student-portal-admin/years/close',{schoolId:school.id,academicYear:'2026-2027',confirm:true});
 const closed=await fetch(api+'/api/student-portal/reports',{headers:{Authorization:'Bearer '+studentToken}});assert.equal(closed.status,401);
 fs.writeFileSync(output+'/browser.json',JSON.stringify({twoUiResults:true,onePortal:true,cards:2,games:3,documentRequests:docs,bulkRecords:4,closedSessionStatus:closed.status},null,2));
})().catch(e=>{console.error(e.stack);process.exitCode=1;}).finally(async()=>{await browser?.close();await prisma.$disconnect();});
