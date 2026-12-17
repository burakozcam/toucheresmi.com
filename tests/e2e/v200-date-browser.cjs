const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {token,id}=JSON.parse(fs.readFileSync('/tmp/ks-v200-date-browser-auth.json')),base='http://127.0.0.1:3186',api='http://127.0.0.1:4186',out='test-results/v200-optional-date';
async function records(){const r=await fetch(api+'/api/admin/high-school-answer-keys',{headers:{Authorization:'Bearer '+token}});assert(r.ok);return r.json()}
(async()=>{let b;const checks=[],errors=[];try{
 b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 for(const width of [1366,390])for(const theme of ['light','dark']){
  const c=await b.newContext({viewport:{width,height:900},isMobile:width<500,hasTouch:width<500});await c.addInitScript(({token,theme})=>{sessionStorage.setItem('kurumsal-auth-token',token);localStorage.setItem('kurumsal-theme',theme);localStorage.setItem('ks-analytics-consent','denied')},{token,theme});const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
  await p.goto(base+'/cevap-anahtarlari?educationLevel=HIGH');await p.locator('.exam-date-unknown').waitFor();assert.equal(await p.locator('.exam-row time').count(),0);assert.equal(await p.locator('.exam-date-unknown').innerText(),'Sınav tarihi belirtilmedi');assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));if(width===1366&&theme==='light')await p.screenshot({path:out+'/catalog-undated.png'});
  await p.goto(base+'/cevap-anahtarlari/lise-'+id);await p.getByText('Belirtilmedi',{exact:true}).waitFor();assert(!/1970|Invalid Date/.test(await p.locator('main').innerText()));
  await p.goto(base+'/panel?section=high-school-keys');await p.getByRole('button',{name:'Elle yeni sınav',exact:true}).click();const date=p.getByLabel('Sınav tarihi (isteğe bağlı)',{exact:true});assert.equal(await date.inputValue(),'');
  if(width===390&&theme==='dark'){
   const name='Sentetik tarihsiz mobil '+Date.now(),editor=p.getByRole('group',{name:/Düzenlenebilir önizleme/});await editor.locator('select').first().selectOption('v200-date-p');await p.getByLabel('Sınav adı',{exact:true}).fill(name);await p.getByLabel('1. satır Ders',{exact:true}).fill('Matematik');await p.getByLabel('1. satır Doğru cevap',{exact:true}).selectOption('E');await date.scrollIntoViewIfNeeded();await p.screenshot({path:out+'/admin-optional-date-mobile.png'});
   await p.getByRole('checkbox',{name:/Hazır 1 dosyanın/}).check();await p.getByRole('button',{name:'Onaylananları kaydet',exact:true}).click();await p.getByText(/1 başarılı · 0 hatalı · 0 bekleyen · 0 atlanan/).waitFor();assert.equal((await records()).find(r=>r.metadata.examName===name).metadata.examDate,null);
   for(const value of ['2026-12-17','']){
    await p.reload();await p.getByRole('button',{name:'Elle yeni sınav',exact:true}).waitFor();await p.getByLabel('Sınav ara',{exact:true}).fill(name);await p.locator('section.studio-card tr').filter({hasText:name}).getByRole('button',{name:'Düzenle / yayımla',exact:true}).click();await date.fill(value);await p.getByRole('checkbox',{name:/Hazır 1 dosyanın/}).check();await p.getByRole('button',{name:'Onaylananları kaydet',exact:true}).click();await p.getByText(/1 başarılı · 0 hatalı · 0 bekleyen · 0 atlanan/).waitFor();assert.equal((await records()).find(r=>r.metadata.examName===name).metadata.examDate,value||null);
   }
   checks.push({manualCreateNull:true,dateCanBeAdded:true,dateCanBeCleared:true});
  }
  checks.push({width,theme,blankDefault:true,publicUnknownLabel:true,noFallbackExamDate:true});await c.close();
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(out+'/browser.json',JSON.stringify({checks,pageErrors:errors},null,2));console.log('optional date browser checks passed');
}finally{await b?.close()}})().catch(e=>{console.error(e);process.exitCode=1});
