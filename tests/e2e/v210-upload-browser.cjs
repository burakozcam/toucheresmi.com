require('tsx/cjs');
const fs=require('node:fs'),assert=require('node:assert/strict'),x=require('xlsx'),{chromium}=require(process.env.KS_PLAYWRIGHT_MODULE||'/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {syntheticHighSchool}=require('../fixtures/v200-high-school.ts'),{highSchoolRows}=require('../../apps/api/lib/high-school-key.ts');
const {token}=JSON.parse(fs.readFileSync('test-results/v210/auth.json')),base='http://127.0.0.1:3190',api='http://127.0.0.1:4191',checks=[],errors=[];
const key=syntheticHighSchool('9',990001);key.metadata.publisherName='ÇAP';key.metadata.examDate=null;
const book=x.utils.book_new();x.utils.book_append_sheet(book,x.utils.aoa_to_sheet(highSchoolRows(key)),'Sorular');const bytes=x.write(book,{type:'buffer',bookType:'xlsx'});
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});try{
 for(const width of [1366,390])for(const theme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500});await context.addInitScript(({theme,token})=>{localStorage.setItem('kurumsal-theme',theme);localStorage.setItem('ks-analytics-consent','denied');sessionStorage.setItem('kurumsal-auth-token',token)},{theme,token});
  const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/panel?section=high-school-keys');await p.getByRole('button',{name:'Elle yeni sınav',exact:true}).waitFor();await p.getByRole('button',{name:'Düzenle / yayımla',exact:true}).first().waitFor();
  if(width===1366&&theme==='light'){
   let lostPreview=false,lostSave=false;
   await p.route('**/api/admin/high-school-answer-keys/preview',async route=>{if(!lostPreview){lostPreview=true;await route.abort();}else await route.continue();});
   await p.locator('input[type=file]').setInputFiles([1,2,3].map(i=>({name:'synthetic-'+i+'.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:bytes})));
   await p.getByText(/Önizleme: 3 \/ 3 istek/).waitFor();assert(await p.getByText(/Toplam 3 dosya/).innerText().then(t=>t.includes('1 hatalı')));
   await p.getByRole('button',{name:'Başarısız önizlemelere devam et'}).click();await p.getByText(/Önizleme: 1 \/ 1 istek/).waitFor();assert(await p.getByText(/Toplam 3 dosya/).innerText().then(t=>t.includes('3 kayda hazır')));
   await p.route('**/api/admin/high-school-answer-keys',async route=>{if(route.request().method()==='POST'&&!lostSave){lostSave=true;await route.fetch();await route.abort();}else await route.continue();});
   await p.getByRole('checkbox',{name:/Hazır 3 dosyanın/}).check();await p.getByRole('button',{name:'Onaylananları kaydet / kalanlara devam et'}).click();await p.getByText(/Kayıt: 3 \/ 3 istek/).waitFor();
   await p.waitForFunction(()=>{const el=[...document.querySelectorAll('input[type=checkbox]')].find(e=>e.parentElement.textContent.includes('Hazır 1 dosyanın'));return el&&!el.disabled&&!el.checked;});await p.getByRole('checkbox',{name:/Hazır 1 dosyanın/}).check();await p.getByRole('button',{name:'Onaylananları kaydet / kalanlara devam et'}).click();await p.getByText(/Kayıt: 1 \/ 1 istek/).waitFor();
   assert(await p.getByText(/Toplam 3 dosya/).innerText().then(t=>t.includes('3 atlanan')));
   const list=await (await fetch(api+'/api/admin/high-school-answer-keys',{headers:{Authorization:'Bearer '+token}})).json();assert.equal(list.filter(r=>r.metadata.examName===key.metadata.examName).length,1);
   checks.push('lost preview resumes; committed response lost; retry deduplicates three identical files to one draft');
  }
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.screenshot({path:`test-results/v210/upload-${width}-${theme}.png`});checks.push(`${width} ${theme}: no page overflow`);await context.close();
 }
 assert.deepEqual(errors,[]);fs.writeFileSync('test-results/v210/upload-browser.json',JSON.stringify({checks,errors},null,2));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
