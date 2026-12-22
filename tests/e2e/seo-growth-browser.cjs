'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(process.env.KS_PLAYWRIGHT_MODULE||'/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const base='http://127.0.0.1:3213';
const pages=['/','/sinav-sozlugu','/sinav-sozlugu/net','/sinav-sozlugu/ayirt-edicilik-indeksi','/sinav-sozlugu/obp','/rehberler','/rehberler/kazanim-analizi','/rehberler/sinif-basari-analizi','/net-hesaplama','/pdf-araclari/pdf-metin-duzenleme','/pdf-araclari/pdf-birlestirme','/yayinevleri/ornek-yayinlari'];
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});const checks=[],errors=[];
 try{for(const width of [1366,390])for(const theme of ['light','dark']){
  const context=await browser.newContext({viewport:{width,height:900},isMobile:width===390,hasTouch:width===390});
  await context.addInitScript(theme=>{localStorage.setItem('kurumsal-theme',theme);localStorage.setItem('ks-analytics-consent','denied');},theme);
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  for(const path of pages){
   assert.equal((await page.goto(base+path,{waitUntil:'load'})).status(),200,path);await page.waitForTimeout(100);
   assert.equal(await page.locator('h1').count(),1,path);assert.equal(await page.locator('link[rel=canonical]').count(),1,path);
   assert(await page.title().then(t=>t.includes('Kurumsal Sınav')),path);assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' horizontal overflow');
   checks.push({width,theme,path,status:200,h1:1,canonical:1,noOverflow:true});
  }
  await page.goto(base+'/sinav-sozlugu');assert.equal(await page.locator('[data-glossary-term]').count(),46);
  await page.getByRole('searchbox').fill('ŞABLONU');await page.waitForTimeout(50);assert(await page.locator('[data-glossary-term]:visible').count()>0);
  await page.getByRole('searchbox').fill('zzzzzzzz');await page.getByRole('button',{name:'Aramayı temizle'}).click();
  assert.equal(await page.locator('[data-glossary-term]:visible').count(),46);
  await page.getByRole('button',{name:'Dosya ve optik',exact:true}).click();assert.equal(await page.locator('[data-glossary-term]:visible').count(),6);
  await page.evaluate(()=>{location.hash='net';});await page.waitForTimeout(80);assert.equal(await page.getByRole('searchbox').inputValue(),'');assert(await page.locator('#net').isVisible());
  await page.goto(base+'/net-hesaplama');await page.getByLabel('Sınav türü').selectOption('CUSTOM');
  await page.getByLabel('Yanlış götürme').selectOption('4');const first=page.getByRole('group',{name:'Birinci deneme',exact:true});
  await first.getByLabel('Doğru sayısı',{exact:true}).fill('24');await first.getByLabel('Yanlış sayısı',{exact:true}).fill('8');
  await page.getByLabel('İkinci denemeyle karşılaştır').check();const second=page.getByRole('group',{name:'İkinci deneme',exact:true});
  await second.getByLabel('Doğru sayısı',{exact:true}).fill('28');await second.getByLabel('Yanlış sayısı',{exact:true}).fill('4');
  const api=[];const listener=request=>{if(request.url().startsWith('http://127.0.0.1:4213/'))api.push(request.url());};
  await page.waitForTimeout(200);page.on('request',listener);await page.getByRole('button',{name:'Netleri karşılaştır',exact:true}).click();
  await page.getByText('Net farkı (ikinci − birinci):').waitFor();assert(await page.locator('[aria-live=polite]').filter({hasText:'Net farkı'}).innerText().then(t=>t.includes('5')));
  await second.getByLabel('Geçerli soru sayısı',{exact:true}).fill('50');await page.getByRole('button',{name:'Netleri karşılaştır',exact:true}).click();
  await page.getByText('Geçerli soru sayıları farklı olduğundan',{exact:false}).waitFor();
  await first.getByLabel('Doğru sayısı',{exact:true}).fill('99');await page.getByRole('button',{name:'Netleri karşılaştır',exact:true}).click();await page.getByRole('alert').filter({hasText:'Doğru ve yanlış toplamı'}).waitFor();
  assert.deepEqual(api,[],'calculator sent API request');page.off('request',listener);
  await first.getByLabel('Doğru sayısı',{exact:true}).fill('24');await page.getByRole('button',{name:'Netleri karşılaştır',exact:true}).click();
  await page.locator('h1').scrollIntoViewIfNeeded();await page.screenshot({path:`test-results/seo-growth/calculator-${width}-${theme}.png`,fullPage:true});
  await page.goto(base+'/yayinevleri/ornek-yayinlari');await page.getByLabel('Sınav türü').selectOption('TYT');await page.getByRole('button',{name:'Filtrele',exact:true}).click();await page.waitForURL('**/yayinevleri/ornek-yayinlari?**');
  assert(await page.locator('.publisher-exam-card').count()===1);assert(await page.locator('meta[name=robots]').getAttribute('content').then(s=>s.includes('noindex')));
  await page.locator('h1').scrollIntoViewIfNeeded();await page.screenshot({path:`test-results/seo-growth/publisher-${width}-${theme}.png`,fullPage:true});
  await page.goto(base+'/sinav-sozlugu/net');await page.locator('h1').scrollIntoViewIfNeeded();await page.screenshot({path:`test-results/seo-growth/glossary-${width}-${theme}.png`,fullPage:true});
  await page.keyboard.press('Tab');assert(await page.evaluate(()=>document.activeElement?.tagName==='A'));
  await context.close();
 }
 const noJs=await browser.newContext({javaScriptEnabled:false});const p=await noJs.newPage();await p.goto(base+'/sinav-sozlugu');assert.equal(await p.locator('[data-glossary-term]').count(),46);await p.goto(base+'/sinav-sozlugu/net');assert(await p.locator('h1').innerText().then(t=>t.includes('Net')));await noJs.close();
 assert.deepEqual(errors,[]);fs.writeFileSync('test-results/seo-growth/browser.json',JSON.stringify({checks,errors,calculatorScenarios:4,glossaryScenarios:4,publisherScenarios:4,noJsPublicContent:true,calculatorApiRequests:0},null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
