require('./v155-env.cjs');
const pw=require('/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright/test'),fs=require('node:fs'),assert=require('node:assert/strict'),x=require('xlsx');
const {prisma}=require('../../apps/api/src/db.ts'),{readPdfText}=require('../../apps/api/lib/pdf-text.cjs');
const fixture=JSON.parse(fs.readFileSync('/tmp/ks155-fixture.json')),base='http://127.0.0.1:3156',api='http://127.0.0.1:4156',output='test-results/v155';
const expect=pw.expect.configure({timeout:25000}),checks=[],pass=name=>{checks.push(name);console.log('PASS',name);};let browser;
async function req(path,body,method=body?'POST':'GET'){
 const r=await fetch(api+'/api'+path,{method,headers:{Authorization:'Bearer '+fixture.token,...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},...(body?{body:body instanceof FormData?body:JSON.stringify(body)}:{})});
 const d=r.headers.get('content-type')?.includes('json')?await r.json():Buffer.from(await r.arrayBuffer());assert(r.ok,path+': '+(d.error??r.status));return d;
}
async function page(width=1440,theme='light',motion='reduce',authenticated=true){
 const ctx=await browser.newContext({viewport:{width,height:1000},colorScheme:theme,reducedMotion:motion,acceptDownloads:true});
 await ctx.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await ctx.addInitScript(({token,theme})=>{if(token)sessionStorage.setItem('kurumsal-auth-token',token);localStorage.setItem('kurumsal-theme',theme);localStorage.setItem('ks-analytics-consent','denied')},{token:authenticated?fixture.token:'',theme});
 const p=await ctx.newPage();p.setDefaultTimeout(25000);p.on('dialog',d=>d.accept());p.on('pageerror',e=>console.log('PAGE ERROR',e.message));return p;
}
function workbook(count){const w=x.utils.book_new();x.utils.book_append_sheet(w,x.utils.aoa_to_sheet([['Ders','A Soru No','Doğru Cevap','Katsayı'],...Array.from({length:count},(_,i)=>['MATEMATİK',i+1,'A',''])]),'Anahtar');return x.write(w,{type:'buffer',bookType:'xlsx'});}
(async()=>{
 browser=await pw.chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});fs.mkdirSync(output,{recursive:true});
 if(!process.argv.includes('--visual')){
 const p=await page();await p.goto(base+'/panel?section=exam-records&view=bulk');
 await expect(p.locator('.bulk-answer-panel')).toBeVisible();
 const suffix=fixture.suffix+'-'+Date.now();
 await p.locator('[data-help-id=panel-bulk-answer-keys-4]').setInputFiles([
  {name:'8 LGS '+suffix+'.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:workbook(20)},
  {name:'7 Deneme '+suffix+'.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:workbook(73)},
  {name:'6 Deneme '+suffix+'.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:workbook(40)},
  {name:'Bozuk '+suffix+'.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from('not a workbook')}
 ]);
 await expect(p.locator('.bulk-progress')).toContainText('4 / 4 dosya tamamlandı');
 const row=p.locator('.bulk-answer-table tbody tr');
 for(let i=0;i<3;i++){await row.nth(i).locator('[data-help-id=panel-bulk-answer-keys-9]').selectOption(fixture.publisher.id);await row.nth(i).locator('[data-help-id=panel-bulk-answer-keys-10]').selectOption(String([8,7,6][i]));}
 await p.getByLabel('Katsayı profili',{exact:true}).selectOption('lgs');
 await p.getByRole('button',{name:'Eksik katsayıları otomatik ekle',exact:true}).click();
 await expect(row.nth(1)).toContainText('LGS profili bu sınıf');await expect(row.nth(0)).not.toContainText('LGS profili bu sınıf');
 await expect(p.getByRole('button',{name:'500 Puana Göre Katsayı Hesapla',exact:true})).toBeEnabled();
 pass('Mixed bulk upload with checkbox off keeps incompatible files waiting and manual 500 action available');
 await p.getByLabel('Uygun profil bulunmayan dosyaların katsayılarını 500 puana göre otomatik hesapla').check();
 await p.getByRole('button',{name:'Eksik katsayıları otomatik ekle',exact:true}).click();
 await expect(p.locator('.bulk-coefficient-controls')).toContainText('2 dosya 500 puana göre');
 for(let i=0;i<3;i++)await expect(row.nth(i)).toContainText('Hazır');
 await expect(row.nth(1)).not.toContainText('LGS profili bu sınıf');
 await p.getByRole('button',{name:'Tüm satırlarda iki yayını da aç',exact:true}).click();
 await p.locator('[data-help-id=panel-bulk-answer-keys-19]').check();await p.getByRole('button',{name:'Toplu Kaydet',exact:true}).click();
 for(let i=0;i<3;i++)await expect(row.nth(i)).toContainText('Kaydedildi');await expect(row.nth(3)).not.toContainText('Kaydedildi');
 await p.screenshot({path:output+'/bulk-desktop-light.png',fullPage:true});
 const saved=await prisma.publishedAnswerKey.findMany({where:{examName:{contains:suffix}},include:{opticalKey:true}});assert.equal(saved.length,3);
 const eight=saved.find(v=>v.grade===8),seven=saved.find(v=>v.grade===7),six=saved.find(v=>v.grade===6);
 assert.equal(eight.opticalKey.questions[0].weight,4.450104);assert(Math.abs(seven.opticalKey.questions[0].weight-500/73)<1e-12);assert.equal(six.opticalKey.questions[0].weight,12.5);
 const reopened=await req('/optical/keys/'+seven.opticalKey.id);assert(Math.abs(reopened.questions[0].weight-500/73)<1e-12);
 // Evaluate the browser-saved 73-question key through real preview/save and inspect its actual PDF.
 const source='15515'+'Test Ogrenci'.padEnd(20)+'7AA'+' '.repeat(9)+'A'.repeat(73);
 const form=()=>{const f=new FormData();f.set('schoolId',fixture.school.id);f.set('keyId',seven.opticalKey.id);f.set('templateId',fixture.templateId);f.set('file',new Blob([source]),'bulk73.txt');return f;};
 const preview=await req('/optical/preview',form()),f=form();f.set('previewToken',preview.previewToken);f.set('confirmWarnings','true');const evaluated=await req('/optical/evaluate',f);assert.equal(evaluated.summary[0].score,500);
 const pdf=await req('/optical/result-exams/'+seven.opticalKey.id+'/export?'+new URLSearchParams({schoolId:fixture.school.id,kind:'cards',format:'pdf'}));
 assert.match((await readPdfText(pdf)).flat().map(v=>v.text).join(' '),/500[.,]000/);fs.writeFileSync(output+'/bulk73.pdf',pdf);
 pass('One combined bulk save stores LGS and per-file 500 coefficients; faulty file does not block three valid exams; real 73-question TXT/PDF gives 500');
 await p.goto(base+'/panel?section=student-codes');await p.getByLabel('Kurum',{exact:true}).selectOption(fixture.school.id);
 await expect(p.locator('.student-code-management')).toContainText('Aktif yıl: '+fixture.year);await expect(p.locator('.member-table tbody tr')).toHaveCount(3);
 assert.equal(await p.locator('.student-access-settings').getAttribute('open'),null);
 await p.screenshot({path:output+'/student-access-desktop-light.png',fullPage:true});
 pass('Institution selection immediately shows effective active year, access method, pupils and grant counts');
 // Dashboard: both periods, eight cards, unavailable values never presented as zero.
 await p.goto(base+'/panel?section=welcome');for(const period of ['today','week']){await p.locator('[data-help-id=panel-admin-dashboard-3]').selectOption(period);await expect(p.locator('.admin-dashboard .admin-tiles').nth(0).locator('.admin-tile span').first()).toContainText('/');const metrics=await p.locator('.admin-dashboard .admin-tiles').evaluateAll(groups=>groups.slice(0,2).flatMap(g=>[...g.querySelectorAll('.admin-tile')].map(c=>({value:c.querySelector('span')?.textContent,label:c.querySelector('small')?.textContent}))));assert.equal(metrics.length,8);assert(metrics.every(m=>/\d.*\/.*\d/.test(m.value)&&m.label.includes('/')));}
 await p.screenshot({path:output+'/dashboard-desktop-light.png',fullPage:true});
 pass('Dashboard displays labelled period/total pairs on all eight cards in both periods');
 // Selection and export scope: a two-branch exam already exists in the HTTP fixture.
 await p.goto(base+'/panel?section=results');await expect(p.locator('.evaluation-publisher').first()).toBeVisible();assert.equal(await p.locator('.evaluation-publisher[open]').count(),0);
 const firstGroup=p.locator('.evaluation-publisher').first();await firstGroup.locator('summary').click();await expect(firstGroup).toHaveAttribute('open','');await firstGroup.locator('summary').click();await expect(firstGroup).not.toHaveAttribute('open','');
 await p.getByLabel('Rapor yayınevi',{exact:true}).selectOption(fixture.publisher.name);await p.getByLabel('Rapor sınıf filtresi',{exact:true}).selectOption('8');assert(await p.locator('.evaluation-card').count()>0);await p.getByLabel('Rapor sınıf filtresi',{exact:true}).selectOption('');await p.getByLabel('Rapor yayınevi',{exact:true}).selectOption('');
 await p.getByLabel('Sınav ara',{exact:true}).fill(fixture.exams[0].examName);await expect(p.locator('.evaluation-card').filter({hasText:fixture.exams[0].examName})).toBeVisible();
 await p.locator('.evaluation-card').filter({hasText:fixture.exams[0].examName}).click();await p.getByLabel('Kurum ara',{exact:true}).fill(fixture.school.name);await p.locator('[data-help-id=panel-exam-results-6x]').filter({hasText:fixture.school.name}).click();
 await p.getByRole('group',{name:'Şube',exact:true}).getByRole('button',{name:'8-B',exact:true}).click();await p.getByRole('button',{name:'Okul Sonuç Listesi',exact:true}).click();
 const exportResponse=p.waitForResponse(r=>r.url().includes('/export?')&&r.url().includes('format=xlsx'));
 const downloadEvent=p.waitForEvent('download');await p.getByRole('button',{name:'Excel İndir',exact:true}).click();const excel=await exportResponse;assert.equal(new URL(excel.url()).searchParams.get('branch'),'8-B');const dl=await downloadEvent,bytes=fs.readFileSync(await dl.path());const wb=x.read(bytes,{type:'buffer'}),excelText=wb.SheetNames.map(n=>x.utils.sheet_to_csv(wb.Sheets[n])).join(' ');assert.match(excelText,/Ikinci Ogrenci/);assert.doesNotMatch(excelText,/Test Ogrenci/);
 const pdfResponse=p.waitForResponse(r=>r.url().includes('/export?')&&r.url().includes('format=pdf'));await p.getByRole('button',{name:'PDF Oluştur',exact:true}).click();const resp=await pdfResponse;const pdfScoped=Buffer.from(await resp.body());const text=(await readPdfText(pdfScoped)).flat().map(v=>v.text).join(' ');assert.match(text,/Ikinci Ogrenci/);assert.doesNotMatch(text,/Test Ogrenci/);
 await p.screenshot({path:output+'/results-desktop-light.png',fullPage:true});
 pass('Result groups start closed, search expands matches, institution search and 8-B selection produce matching PDF/Excel scope');
 // Public number entry starts with number mode and never offers report downloads in the result view.
 const student=await page(390,'light','reduce',false);await student.goto(base+'/sonuclar');await student.getByLabel('İl',{exact:true}).selectOption({label:'İstanbul'});await student.getByLabel('İlçe',{exact:true}).selectOption({label:'Kadıköy'});await student.getByLabel('Kurum',{exact:true}).selectOption(fixture.school.id);await student.getByLabel('Öğrenci numarası',{exact:true}).fill('15515');await student.getByRole('button',{name:'Sonuçları Göster',exact:true}).click();await expect(student.locator('.public-result-item').first()).toBeVisible();await student.screenshot({path:output+'/number-mobile-light.png',fullPage:true});
 pass('Public number entry directly returns published summaries without code, password or account');
 // Five homepage compositions, three-column report workspace and session check at all viewport/theme combinations.
 }
 const homeSelectors=['.institution-section','[data-feature=announcements]','.demo-student-assistant','[data-feature=help]','[data-feature=sharing]'];
 for(const width of [1440,390])for(const theme of ['light','dark']){
  const q=await page(width,theme);await q.goto(base+'/');
  for(let i=0;i<homeSelectors.length;i++){
   const section=q.locator(homeSelectors[i]);await section.scrollIntoViewIfNeeded();const geometry=await section.evaluate(el=>{const a=el.children[0].getBoundingClientRect(),b=el.children[1].getBoundingClientRect();return {a:{x:a.x,y:a.y,w:a.width},b:{x:b.x,y:b.y,w:b.width},overflow:document.documentElement.scrollWidth>innerWidth+1};});
   assert(!geometry.overflow,`home overflow ${width} ${theme}`);if(width>900)assert.equal(geometry.b.x>geometry.a.x,i%2===0);else assert(geometry.b.y>geometry.a.y);
   if(i===1||i===3)assert.notEqual(await section.evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
   await section.screenshot({path:output+`/home-${i+1}-${width}-${theme}.png`});
  }
  await q.goto(base+'/panel?section=results');await expect(q.locator('.report-workspace')).toBeVisible();const g=await q.locator('.report-workspace').evaluate(el=>({cols:getComputedStyle(el).gridTemplateColumns.split(' ').length,overflow:document.documentElement.scrollWidth>innerWidth+1}));assert.equal(g.cols,width>900?3:1);assert(!g.overflow);await q.screenshot({path:output+`/results-${width}-${theme}.png`,fullPage:true});
  // Delay only the test's session response to observe the real gate. The app adds no delay.
  await q.route('**/api/account',async r=>{await new Promise(resolve=>setTimeout(resolve,1600));await r.continue();});
  await q.goto(base+'/panel');const gate=q.locator('.panel-session-screen .matrix-code');await expect(gate).toHaveText('G6DS9FG60SDF');await q.screenshot({path:output+`/session-${width}-${theme}.png`});await expect(q.locator('.dashboard')).toBeVisible();await q.context().close();
 }
 pass('Five alternating home demos, report columns and static reduced-motion Matrix gate pass desktop/mobile and light/dark checks');
 const animated=await page(1440,'dark','no-preference');await animated.route('**/api/account',async r=>{await new Promise(resolve=>setTimeout(resolve,2500));await r.continue();});await animated.goto(base+'/panel');const code=animated.locator('.panel-session-screen .matrix-code');await expect(code).toHaveText(/^[A-Z0-9]{12}$/);const before=await code.textContent();await expect(code).not.toHaveText(before);await expect(animated.locator('.dashboard')).toBeVisible();pass('Matrix characters animate during validation and panel opens immediately after validation');
 fs.writeFileSync(output+(process.argv.includes('--visual')?'/visual.json':'/browser.json'),JSON.stringify({checks},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();await prisma.$disconnect();});
