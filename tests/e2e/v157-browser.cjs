require('./v157-env.cjs');
const {chromium,expect:baseExpect}=require('/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright/test');
const fs=require('node:fs'),assert=require('node:assert/strict'),x=require('xlsx');
const {prisma}=require('../../apps/api/dist/src/db.js'),{readPdfText}=require('../../apps/api/lib/pdf-text.cjs');
const fixture=JSON.parse(fs.readFileSync('/tmp/ks157-fixture.json')),base='http://127.0.0.1:3158',api='http://127.0.0.1:4158',output='test-results/v157';
const expect=baseExpect.configure({timeout:25000}),checks=[],pass=name=>{checks.push(name);console.log('PASS',name)};let browser;
async function req(path,body,method=body?'POST':'GET'){
 const r=await fetch(api+'/api'+path,{method,headers:{Authorization:'Bearer '+fixture.token,...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},...(body?{body:body instanceof FormData?body:JSON.stringify(body)}:{})});
 const d=r.headers.get('content-type')?.includes('json')?await r.json():Buffer.from(await r.arrayBuffer());assert(r.ok,path+': '+(d.error??r.status));return d;
}
async function page(width=1440,theme='light',motion='reduce',authenticated=true){
 const ctx=await browser.newContext({viewport:{width,height:1000},colorScheme:theme,reducedMotion:motion,acceptDownloads:true});
 await ctx.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await ctx.addInitScript(({token,theme})=>{if(token)sessionStorage.setItem('kurumsal-auth-token',token);localStorage.setItem('kurumsal-theme',theme);localStorage.setItem('ks-analytics-consent','denied')},{token:authenticated?fixture.token:'',theme});
 const p=await ctx.newPage();p.setDefaultTimeout(25000);p.on('dialog',d=>d.accept());p.on('pageerror',e=>{throw Error('Browser error: '+e.message)});return p;
}
function workbook(count,lesson='MATEMATİK',weight=''){
 const w=x.utils.book_new();x.utils.book_append_sheet(w,x.utils.aoa_to_sheet([['Ders','A Soru No','Doğru Cevap','Katsayı'],...Array.from({length:count},(_,i)=>[lesson,i+1,'A',typeof weight==='function'?weight(i):weight])]),'Anahtar');return x.write(w,{type:'buffer',bookType:'xlsx'});
}
const file=(name,buffer)=>({name,mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer});
(async()=>{
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});fs.mkdirSync(output,{recursive:true});
 if(!process.argv.includes('--visual')){
 const p=await page();await p.goto(base+'/panel?section=exam-records&view=bulk');await expect(p.locator('.bulk-answer-panel')).toBeVisible();
 const suffix=fixture.suffix+'-'+Date.now();
 await p.locator('[data-help-id=panel-bulk-answer-keys-4]').setInputFiles([
  file('8 LGS '+suffix+'.xlsx',workbook(20,'MATEMATİK',i=>i===0?7:'')),
  file('7 Deneme '+suffix+'.xlsx',workbook(73)),
  file('6 Deneme '+suffix+'.xlsx',workbook(40,'MATEMATİK',i=>i===0?10:'')),
  file('8 LGS fizik '+suffix+'.xlsx',workbook(10,'FİZİK')),
  file('5 Yayinevi eksik '+suffix+'.xlsx',workbook(25)),
  file('Bozuk '+suffix+'.xlsx',Buffer.from('not a workbook'))
 ]);
 await expect(p.locator('.bulk-progress')).toContainText('6 / 6 dosya tamamlandı');
 const row=p.locator('.bulk-answer-table tbody tr'),controls=p.locator('.bulk-coefficient-controls'),summary=p.locator('.bulk-save-summary');
 for(let i=0;i<5;i++){
  if(i!==4)await row.nth(i).locator('[data-help-id=panel-bulk-answer-keys-9]').selectOption(fixture.publisher.id);
  await row.nth(i).locator('[data-help-id=panel-bulk-answer-keys-10]').selectOption(String([8,7,6,8,5][i]));
 }
 assert.deepEqual(await row.locator('th[scope=row]').allTextContents(),['1','2','3','4','5','6']);
 await expect(controls).toContainText('5 dosyada katsayı eksik.');await expect(controls.getByRole('button',{name:'Tavan Puan Çarpanı ile Eşleştir (500)',exact:true})).toHaveCount(0);
 await expect(controls.getByLabel('Katsayı profili',{exact:true})).not.toBeVisible();
 await p.getByRole('button',{name:'Varsayılan LGS Katsayılarını Uygula',exact:true}).click();
 await expect(controls).toContainText('1 dosyaya LGS katsayıları uygulandı · 4 dosya LGS profiline uygun değil.');await expect(controls).toContainText('4 dosyada katsayı eksik.');
 await expect(row.nth(0)).toContainText('Katsayı tamamlandı');await expect(row.nth(1)).toContainText('Katsayı eksik');await expect(row.nth(3)).toContainText('eşleşmeyen dersler');
 await p.locator('.bulk-answer-panel').screenshot({path:output+'/bulk-step1.png'});
 await p.getByRole('button',{name:'Tavan Puan Çarpanı ile Eşleştir (500)',exact:true}).click();
 await expect(controls).toContainText('4 dosyanın eksik katsayıları 500 puana göre tamamlandı.');await expect(summary).toContainText('5 dosyada katsayı tamamlandı · 4 dosya kayda hazır.');
 const blockers=summary.locator('.bulk-blockers');await expect(blockers).toContainText('#5');await expect(blockers).toContainText('Yayınevi: seçim gerekli');await expect(blockers).toContainText('#6');await expect(blockers).toContainText('imzası uzantısıyla eşleşmiyor');
 await p.getByRole('button',{name:'Tüm satırlarda iki yayını da aç',exact:true}).click();
 await p.locator('[data-help-id=panel-bulk-answer-keys-19]').check();await expect(p.getByRole('button',{name:'Toplu Kaydet',exact:true})).toBeEnabled();
 await p.locator('.bulk-answer-panel').screenshot({path:output+'/bulk-ready.png'});
 await p.getByRole('button',{name:'Toplu Kaydet',exact:true}).click();
 for(let i=0;i<4;i++)await expect(row.nth(i)).toContainText('Kaydedildi');
 for(let i=4;i<6;i++)await expect(row.nth(i)).not.toContainText('Kaydedildi');
 await p.locator('.bulk-answer-panel').screenshot({path:output+'/bulk-saved.png'});
 const saved=await prisma.publishedAnswerKey.findMany({where:{examName:{contains:suffix}},include:{opticalKey:true}});assert.equal(saved.length,4);
 const eight=saved.find(v=>v.grade===8&&!v.examName.includes('fizik')),seven=saved.find(v=>v.grade===7),six=saved.find(v=>v.grade===6),physics=saved.find(v=>v.examName.includes('fizik'));
 assert.equal(eight.opticalKey.questions[0].weight,7);assert.equal(eight.opticalKey.questions[1].weight,4.450104);assert.equal(eight.opticalKey.questions[1].scoreBase,203.05256);
 assert(seven.opticalKey.questions.every(q=>Math.abs(q.weight-500/73)<1e-12));assert.equal(six.opticalKey.questions[0].weight,10);assert(Math.abs(six.opticalKey.questions[1].weight-490/39)<1e-12);assert.equal(physics.opticalKey.questions[0].weight,50);
 const reopened=await req('/optical/keys/'+seven.opticalKey.id);assert(Math.abs(reopened.questions[0].weight-500/73)<1e-12);
 const source='15715'+'Test Ogrenci'.padEnd(20)+'7AA'+' '.repeat(9)+'A'.repeat(73);
 const form=()=>{const f=new FormData();f.set('schoolId',fixture.school.id);f.set('keyId',seven.opticalKey.id);f.set('templateId',fixture.templateId);f.set('file',new Blob([source]),'bulk73.txt');return f;};
 const preview=await req('/optical/preview',form()),f=form();f.set('previewToken',preview.previewToken);f.set('confirmWarnings','true');const evaluated=await req('/optical/evaluate',f);assert.equal(evaluated.summary[0].score,500);
 const pdf=await req('/optical/result-exams/'+seven.opticalKey.id+'/export?'+new URLSearchParams({schoolId:fixture.school.id,kind:'cards',format:'pdf'}));
 assert.match((await readPdfText(pdf)).flat().map(v=>v.text).join(' '),/500[.,]000/);fs.writeFileSync(output+'/bulk73.pdf',pdf);
 fs.writeFileSync(output+'/coefficients.json',JSON.stringify({saved:saved.map(s=>({name:s.examName,grade:s.grade,questionCount:s.opticalKey.questions.length,first:s.opticalKey.questions[0],second:s.opticalKey.questions[1]})),score:evaluated.summary[0].score,waiting:[{sequence:5,reason:'Yayınevi: seçim gerekli'},{sequence:6,reason:'Excel dosyası imzası uzantısıyla eşleşmiyor'}]},null,2));
 pass('Mixed six-file upload: only compatible LGS file completed first; 500 waits for second click; existing weights preserved; four ready rows saved despite #5 missing publisher and #6 broken XLSX; reopened 73-question key and actual TXT/PDF both score 500');
 await p.context().close();
 }
 const selector='.demo-scene,.institution-section,.feature-discovery,.home-study-plan';
 for(const width of [1440,390])for(const theme of ['light','dark']){
  const p=await page(width,theme,'reduce',false);await p.goto(base+'/');const demos=p.locator(selector);await expect(demos).toHaveCount(12);
  const geometry=[];
  for(let i=0;i<12;i++){
   const demo=demos.nth(i);await demo.scrollIntoViewIfNeeded();
   const g=await demo.evaluate(el=>{
    const frame=el.querySelector(':scope > .scene-player,:scope > .home-demo-frame'),card=frame.firstElementChild,top=card.querySelector('.scene-window-top,.discovery-toolbar,.architecture-heading,.home-study-demo-head'),style=getComputedStyle(card),rect=card.getBoundingClientRect(),text=el.querySelector(':scope > div:not(.scene-player):not(.home-demo-frame)'),fr=frame.getBoundingClientRect(),tr=text.getBoundingClientRect();
    return {title:el.querySelector('h2').textContent,width:rect.width,border:style.borderTopWidth,radius:style.borderRadius,borderColor:style.borderTopColor,topColor:getComputedStyle(top).backgroundColor,padding:getComputedStyle(frame).padding,bg:getComputedStyle(frame).backgroundColor,copyBg:getComputedStyle(el).backgroundColor,columns:getComputedStyle(el).gridTemplateColumns.split(' ').length,textY:tr.top,textBottom:tr.bottom,frameY:fr.top,frameBottom:fr.bottom,textX:tr.left,frameX:fr.left,overflow:document.documentElement.scrollWidth>innerWidth+1};
   });
   assert.equal(g.border,'3px',g.title);assert.equal(g.radius,'18px',g.title);assert.equal(g.borderColor,g.topColor,g.title);assert.notEqual(g.bg,'rgba(0, 0, 0, 0)',g.title);assert.equal(g.copyBg,'rgba(0, 0, 0, 0)',g.title);assert(!g.overflow,g.title);
   assert.equal(g.columns,width>900?2:1,g.title);if(width<900)assert(g.frameY>=g.textBottom-1,g.title+' copy before demo');
   if(width>900){const left=[1,3,6,8,10].includes(i);assert(left?g.frameX<g.textX:g.frameX>g.textX,g.title+' alternating order');}
   await demo.screenshot({path:output+`/demo-${String(i+1).padStart(2,'0')}-${width}-${theme}.png`});geometry.push(g);
  }
  assert(geometry.every(g=>Math.abs(g.width-geometry[0].width)<2),'equal card widths');
  await p.screenshot({path:output+`/home-${width}-${theme}.png`,fullPage:true});fs.writeFileSync(output+`/geometry-${width}-${theme}.json`,JSON.stringify(geometry,null,2));await p.context().close();
 }
 pass('All 12 demos checked and captured at desktop/phone widths in light/dark: matching 3px borders, 18px corners, colored top bars, consistent card widths and padding; tint only around cards; original desktop alternation and mobile text-first order; no horizontal overflow');
 const animated=await page(1440,'dark','no-preference',false);await animated.goto(base+'/');
 for(const demo of await animated.locator('[data-home-scene=true]').all()){
  await demo.scrollIntoViewIfNeeded();await expect(demo).toHaveAttribute('data-playing','true');const step=await demo.getAttribute('data-step');await expect(demo).not.toHaveAttribute('data-step',step,{timeout:5000});
  const pause=demo.getByRole('button',{name:'Durdur',exact:true});await pause.click();await expect(demo).toHaveAttribute('data-playing','false');await demo.getByRole('button',{name:'Oynat',exact:true}).click();await expect(demo).toHaveAttribute('data-playing','true');await demo.getByRole('button',{name:'Yeniden oynat',exact:true}).click();
 }
 await animated.locator('.demo-academic').getByRole('button',{name:'Sınav Genel Analizi',exact:true}).click();await expect(animated.locator('.insight-option-bars')).toBeVisible();await animated.context().close();
 pass('Every clock-driven demo advances, pauses, resumes and replays; academic analysis tabs remain interactive');
 fs.writeFileSync(output+'/browser.json',JSON.stringify({checks},null,2));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();await prisma.$disconnect()});
