require('tsx/cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {syntheticHighSchool}=require('../fixtures/v200-high-school.ts'),{highSchoolRows}=require('../../apps/api/lib/high-school-key.ts'),{answerKeyPath}=require('../../apps/web/lib/answer-key.ts');const x=require('xlsx');
const base='http://127.0.0.1:3186',api='http://127.0.0.1:4186',out='test-results/v200',auth=JSON.parse(fs.readFileSync('/tmp/ks-v200-browser-auth.json'));fs.mkdirSync(out,{recursive:true});
const repeated=process.argv.includes('--repeat');
async function request(path,options={}){const r=await fetch(api+'/api'+path,{...options,headers:{Authorization:'Bearer '+auth.token,...options.headers}});assert(r.ok,path+' '+r.status);return r.json();}
const workbook=key=>{const b=x.utils.book_new();x.utils.book_append_sheet(b,x.utils.aoa_to_sheet(highSchoolRows(key)),'Sorular');return x.write(b,{type:'buffer',bookType:'xlsx'});};
(async()=>{let browser;const checks=[],errors=[];try{
 const records=await request('/admin/high-school-answer-keys');
 for(const examType of ['TYT','AYT','YDT']){const row=records.find(r=>r.published&&r.metadata.examType===examType)??records.find(r=>r.metadata.examType===examType);await request('/admin/high-school-answer-keys/'+row.id,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:{metadata:row.metadata,questions:row.questions},publisherId:row.publisherId,published:true,confirm:true,confirmOverwrite:true,expectedUpdatedAt:row.updatedAt})});}
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 for(const width of [1366,390])for(const theme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500});await context.addInitScript(({theme,token})=>{localStorage.setItem('kurumsal-theme',theme);localStorage.setItem('ks-analytics-consent','denied');sessionStorage.setItem('kurumsal-auth-token',token)}, {theme,token:auth.token});
  const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
  await p.goto(base+'/cevap-anahtarlari?educationLevel=HIGH');await p.locator('.exam-row').first().waitFor();assert.equal(await p.getByLabel('Kademe',{exact:true}).inputValue(),'HIGH');assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert(!await p.locator('main').innerText().then(t=>/(?:^|[^0-9])0\. Sınıf/.test(t)));
  await p.screenshot({path:`${out}/catalog-${width}-${theme}.png`});await p.getByLabel('Sınav türü',{exact:true}).selectOption('TYT');await p.waitForTimeout(500);await p.waitForFunction(()=>[...document.querySelectorAll('.exam-row-copy small')].every(el=>el.textContent.includes('TYT')));assert.equal(await p.locator('.exam-row').count(),1);
  await p.getByLabel('Sınıf',{exact:true}).selectOption('13');await p.waitForTimeout(400);assert.equal(await p.locator('.exam-row').count(),1);
  const first=p.locator('.exam-row-link').first();await first.click();await p.getByRole('link',{name:'Cevap anahtarı ve kazanımları indir (Excel)'}).waitFor();assert.equal(await p.getByRole('button',{name:/PDF/}).count(),0);assert(!await p.locator('main').innerText().then(t=>/(?:^|[^0-9])0\. Sınıf/.test(t)));
  if(width===1366&&theme==='light'){
   await p.goto(base);const homeSearch=p.locator('#home-exam-search');await homeSearch.fill('TYT');await p.locator('#home-search-options [role=option]').first().waitFor();assert(await p.locator('#home-search-options').innerText().then(t=>t.includes('TYT')));
  }
  await p.goto(base+'/panel?section=high-school-keys');await p.getByRole('heading',{name:'YKS / Lise · Sınav ve Cevap Anahtarı Yönetimi',exact:true}).waitFor();await p.getByRole('heading',{name:'Kayıtlı lise sınavları',exact:true}).waitFor();await p.getByRole('button',{name:'Düzenle / yayımla'}).first().waitFor();
  if(repeated)assert.equal(await p.locator('.nav-group[data-menu-group="LGS / Ortaokul"]').count(),1);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(width===1366&&theme==='light'||width===390&&theme==='dark')await p.screenshot({path:`${out}/admin-${width}-${theme}.png`});
  if(width===1366&&theme==='light'){
   await p.getByRole('button',{name:'Düzenle / yayımla',exact:true}).first().click();await p.getByRole('group',{name:/Düzenlenebilir önizleme/}).waitFor();await p.getByRole('group',{name:/Düzenlenebilir önizleme/}).scrollIntoViewIfNeeded();await p.screenshot({path:out+'/editor-desktop.png'});
   const name=p.getByLabel('Sınav adı',{exact:true});const original=await name.inputValue();await name.fill(original+' düzenleme');assert.equal(await name.inputValue(),original+' düzenleme');
   await p.reload();await p.getByRole('button',{name:'Düzenle / yayımla'}).first().waitFor();
  }
  if(width===1366&&theme==='dark'){
   const initial=(await request('/admin/high-school-answer-keys')).length,files=[];
   for(let i=0;i<102;i++){
    const key=syntheticHighSchool(['9','TYT','AYT','YDT'][i%4],6000+i);if(i===99){key.metadata={...syntheticHighSchool('9',6000).metadata};key.questions=syntheticHighSchool('9',6000).questions;}if(i===101)key.metadata.publisherName='Bilinmeyen UI Yayınevi';
    files.push({name:`ui-${i+1}.xlsx`,mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:i===100?Buffer.from('corrupt'):workbook(key)});
   }
   const started=Date.now();await p.getByLabel('Excel dosyaları',{exact:true}).setInputFiles(files);await p.getByText('102 / 102 dosya yanıtlandı',{exact:true}).waitFor({timeout:120000});
   assert.equal((await request('/admin/high-school-answer-keys')).length,initial);await p.getByText(/0 başarılı · 1 hatalı · 101 bekleyen · 0 atlanan/).waitFor();
   await p.getByRole('checkbox',{name:/Hazır 100 dosyanın/}).check();await p.getByRole('button',{name:'Onaylananları kaydet',exact:true}).dblclick({delay:30});await p.getByText(repeated?/0 başarılı · 1 hatalı · 1 bekleyen · 100 atlanan/:/99 başarılı · 1 hatalı · 1 bekleyen · 1 atlanan/).waitFor({timeout:120000});
   assert.equal((await request('/admin/high-school-answer-keys')).length,initial+(repeated?0:99));assert.equal(await p.locator('progress').getAttribute('value'),'100');await p.locator('.management-panel h2').scrollIntoViewIfNeeded();await p.screenshot({path:out+'/bulk-102-desktop.png'});
   checks.push({ui102:true,repeated,previewsDoNotSave:true,success:repeated?0:99,error:1,waiting:1,skipped:repeated?100:1,doubleSubmitSafe:true,durationMs:Date.now()-started});
  }
  checks.push({width,theme,publicFilters:true,mezun:true,detailExcel:true,admin:true,horizontalOverflow:false});await context.close();
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(out+(repeated?'/browser-repeat.json':'/browser.json'),JSON.stringify({checks,pageErrors:errors,screenshots:8},null,2));console.log('v200 browser: 4 viewport/theme conditions and real 102-file UI workflow passed'+(repeated?' (repeat: zero new records)':''));
}finally{await browser?.close()}})().catch(e=>{console.error(e);process.exitCode=1});
