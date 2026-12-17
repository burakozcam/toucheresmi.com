const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {token,publicId}=JSON.parse(fs.readFileSync('/tmp/ks-v200-browser-auth.json'));
const api='http://127.0.0.1:4186',base='http://127.0.0.1:3186',checks=[];
(async()=>{let browser;try{
 for(const kind of ['9','10','11','12','TYT','AYT','YDT'])for(const suffix of ['bos','sentetik']){
  const file=`apps/web/public/templates/v200/${kind}-${suffix}.xlsx`,form=new FormData();form.append('file',new Blob([fs.readFileSync(file)]),`${kind}-${suffix}.xlsx`);
  const r=await fetch(api+'/api/admin/high-school-answer-keys/preview',{method:'POST',headers:{Authorization:'Bearer '+token},body:form});assert.equal(r.status,suffix==='bos'?400:200,await r.text());
 }
 checks.push('all 14 delivered workbooks tested through actual HTTP preview: 7 filled accepted, 7 blank rejected');
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const context=await browser.newContext({viewport:{width:390,height:900},isMobile:true,hasTouch:true});await context.addInitScript(token=>{sessionStorage.setItem('kurumsal-auth-token',token);localStorage.setItem('kurumsal-theme','dark');localStorage.setItem('ks-analytics-consent','denied')},token);
 const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await p.goto(base+'/panel?section=high-school-keys');await p.getByRole('button',{name:'Elle yeni sınav',exact:true}).waitFor();await p.getByRole('button',{name:'Elle yeni sınav',exact:true}).click();
 const editor=p.getByRole('group',{name:/Düzenlenebilir önizleme/});await editor.locator('select').first().selectOption('v200-p');const name='Sentetik mobil manuel '+Date.now();await editor.getByLabel('Sınav adı',{exact:true}).fill(name);
 await p.getByLabel('1. satır Ders',{exact:true}).fill('Matematik');await p.getByLabel('1. satır Doğru cevap',{exact:true}).selectOption('E');await p.getByLabel('1. satır Konu',{exact:true}).fill('Sentetik konu');await p.getByLabel('1. satır Kazanım kodu',{exact:true}).fill('MOBIL.1');
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.getByLabel('1. satır Ders',{exact:true}).scrollIntoViewIfNeeded();await p.screenshot({path:'test-results/v200/admin-390-dark.png'});
 await p.getByRole('checkbox',{name:/Hazır 1 dosyanın/}).check();await p.getByRole('button',{name:'Onaylananları kaydet',exact:true}).click();await p.getByText(/1 başarılı · 0 hatalı · 0 bekleyen · 0 atlanan/).waitFor();
 const listSearch=p.getByLabel('Sınav ara',{exact:true});await listSearch.fill(name);const saved=p.locator('section.studio-card tr').filter({hasText:name}).last();await saved.getByRole('button',{name:'Düzenle / yayımla',exact:true}).click();await p.getByLabel('1. satır Kazanım kodu',{exact:true}).fill('MOBIL.EDIT');
 await p.getByRole('checkbox',{name:/Hazır 1 dosyanın.*mevcut kayıtların üzerine/s}).check();await p.getByRole('button',{name:'Onaylananları kaydet',exact:true}).click();await p.getByText(/2 başarılı · 0 hatalı · 0 bekleyen · 0 atlanan/).waitFor();
 checks.push('real mobile manual creation and explicit existing-record edit saved, E and outcome retained, question table contained');
 const rows=await (await fetch(api+'/api/admin/high-school-answer-keys',{headers:{Authorization:'Bearer '+token}})).json(),row=rows.find(r=>r.metadata.examName===name);assert.equal(row.questions[0].answer,'E');assert.equal(row.questions[0].outcomeCode,'MOBIL.EDIT');assert.equal(row.published,false);
 const details=await (await fetch(api+'/api/answer-keys/'+publicId)).json();await p.goto(base+'/cevap-anahtarlari/lise-'+publicId);await p.getByRole('link',{name:'Cevap anahtarı ve kazanımları indir (Excel)'}).waitFor();assert.equal(await p.locator('.evaluation-promo').count(),0);assert(await p.title().then(t=>!/(?:^|[^0-9])0\. Sınıf/.test(t)));assert.equal(details.educationLevel,'HIGH');checks.push('high-school detail has Excel download and no unsupported evaluation or PDF promotion');
 assert.deepEqual(errors,[]);fs.writeFileSync('test-results/v200/final.json',JSON.stringify({checks,pageErrors:errors},null,2));console.log('v200 final templates/manual/mobile/detail checks passed');
}finally{await browser?.close()}})().catch(e=>{console.error(e);process.exitCode=1});
