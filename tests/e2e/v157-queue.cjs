require('./v157-env.cjs');
const {chromium,expect:e}=require('/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright/test');
const fs=require('node:fs'),assert=require('node:assert/strict'),x=require('xlsx');
const expect=e.configure({timeout:60000}),fixture=JSON.parse(fs.readFileSync('/tmp/ks157-fixture.json')),output='test-results/v157';let browser;
(async()=>{
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const ctx=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 await ctx.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await ctx.addInitScript(t=>{sessionStorage.setItem('kurumsal-auth-token',t);localStorage.setItem('ks-analytics-consent','denied')},fixture.token);const p=await ctx.newPage();
 await p.goto('http://127.0.0.1:3158/panel?section=exam-records&view=bulk');await expect(p.locator('.bulk-answer-panel')).toBeVisible();
 const suffix=Date.now(),workbook=count=>{const w=x.utils.book_new();x.utils.book_append_sheet(w,x.utils.aoa_to_sheet([['Ders','A Soru No','Doğru Cevap','Katsayı'],...Array.from({length:count},(_,i)=>['MATEMATİK',i+1,'A',''])]),'Anahtar');return x.write(w,{type:'buffer',bookType:'xlsx'})},buffers={20:workbook(20),73:workbook(73),40:workbook(40)};
 const files=Array.from({length:63},(_,i)=>({name:`${i<59?fixture.publisher.name:'Yayinevi bilinmiyor'} ${i%3===0?'8. sınıf LGS':i%3===1?'7. sınıf Deneme':'6. sınıf Deneme'} ${suffix}-${i+1}.xlsx`,mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:buffers[[20,73,40][i%3]]}));
 await p.locator('[data-help-id=panel-bulk-answer-keys-4]').setInputFiles(files);await expect(p.locator('.bulk-progress')).toContainText('63 / 63 dosya tamamlandı');
 for(let i=0;i<59;i++)await p.locator('.bulk-answer-table tbody tr').nth(i).locator('[data-help-id=panel-bulk-answer-keys-9]').selectOption(fixture.publisher.id);
 console.log('63 previews checked; publishers selected for first 59');
 await expect(p.locator('.bulk-coefficient-controls')).toContainText('63 dosyada katsayı eksik.');
 await p.getByRole('button',{name:'Varsayılan LGS Katsayılarını Uygula',exact:true}).click();await expect(p.locator('.bulk-coefficient-controls')).toContainText('21 dosyaya LGS katsayıları uygulandı · 42 dosya LGS profiline uygun değil.');
 await p.getByRole('button',{name:'Tavan Puan Çarpanı ile Eşleştir (500)',exact:true}).click();const summary=p.locator('.bulk-save-summary');await expect(summary).toContainText('63 dosyada katsayı tamamlandı · 59 dosya kayda hazır.');
 const blockers=await summary.locator('li').allTextContents();assert.equal(blockers.length,4);for(let i=0;i<4;i++){assert(blockers[i].startsWith('#'+(i+60)+' ·'));assert(blockers[i].endsWith('Yayınevi: seçim gerekli'));}
 await summary.screenshot({path:output+'/queue63-ready59.png'});await p.locator('[data-help-id=panel-bulk-answer-keys-19]').check();await p.getByRole('button',{name:'Toplu Kaydet',exact:true}).click();await expect(summary).toContainText('59 kaydedildi');await expect(summary).toContainText('63 dosyada katsayı tamamlandı');
 await summary.screenshot({path:output+'/queue63-saved59.png'});fs.writeFileSync(output+'/queue63.json',JSON.stringify({uploaded:63,lgs:21,fallback500:42,coefficientComplete:63,ready:59,saved:59,blockers},null,2));console.log('PASS 63 files: 21 LGS + 42 independent 500 fills; 63 coefficient complete / 59 ready / 59 saved; #60–63 show missing publisher');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>browser?.close());
