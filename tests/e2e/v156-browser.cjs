require('./v156-env.cjs');
const {chromium,expect}=require('/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright/test');
const fs=require('node:fs'),assert=require('node:assert/strict'),{prisma}=require('../../apps/api/src/db.ts');
const fixture=JSON.parse(fs.readFileSync('/tmp/ks156-fixture.json')),base='http://127.0.0.1:3157',api='http://127.0.0.1:4157',output='test-results/v156';let browser;
const checks=[],pass=name=>{checks.push(name);console.log('PASS',name);};
async function page(width,theme='light',motion='reduce'){
 const context=await browser.newContext({viewport:{width,height:1000},colorScheme:theme,reducedMotion:motion});
 await context.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await context.addInitScript(theme=>{try{localStorage.setItem('kurumsal-theme',theme);localStorage.setItem('ks-analytics-consent','denied')}catch{}},theme);
 const p=await context.newPage();p.setDefaultTimeout(25000);p.on('pageerror',e=>console.log('PAGE ERROR',e.message));return p;
}
(async()=>{
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});fs.mkdirSync(output,{recursive:true});
 for(const width of [1440,900,390])for(const theme of ['light','dark']){
  const p=await page(width,theme);await p.goto(base+'/');const section=p.locator('.home-publishers'),cards=section.locator('.publisher-grid-card');await section.scrollIntoViewIfNeeded();
  assert.equal(await section.locator('h2').textContent(),'Yayınevleri');assert.equal(await cards.filter({visible:true}).count(),width<=640?8:12);
  const grid=await p.locator('.publisher-grid').evaluate(el=>({columns:getComputedStyle(el).gridTemplateColumns.split(' ').length,overflow:document.documentElement.scrollWidth>innerWidth+1}));assert.equal(grid.columns,width>1100?6:width>640?4:2);assert(!grid.overflow);
  const names=await cards.locator('strong').allTextContents();assert.deepEqual(names,[...names].sort((a,b)=>a.localeCompare(b,'tr-TR')));
  for(const image of await cards.filter({visible:true}).locator('img').all()){await expect(image).toHaveJSProperty('complete',true);assert(await image.evaluate(el=>el.naturalWidth>0&&getComputedStyle(el).objectFit==='contain'));}
  const geometry=await cards.filter({visible:true}).evaluateAll(els=>els.map(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height})));assert(geometry.every(g=>Math.abs(g.width-geometry[0].width)<1&&Math.abs(g.height-geometry[0].height)<1));
  const order=await section.evaluate(el=>el.nextElementSibling?.classList.contains('home-exams'));assert(order);
  await section.screenshot({path:output+`/logos-${width}-${theme}-collapsed.png`});
  await p.getByRole('button',{name:'Tüm yayınevlerini göster',exact:true}).click();await expect(cards.filter({visible:true})).toHaveCount(18);await expect(p.getByRole('button',{name:'Daha az göster',exact:true})).toHaveAttribute('aria-expanded','true');
  await section.screenshot({path:output+`/logos-${width}-${theme}-expanded.png`});await p.getByRole('button',{name:'Daha az göster',exact:true}).click();await expect(cards.filter({visible:true})).toHaveCount(width<=640?8:12);
  const first=cards.first();await p.keyboard.press("Tab");await first.focus();assert(await first.evaluate(el=>getComputedStyle(el).outlineStyle!=='none'));const name=await first.locator('strong').textContent(),href=await first.getAttribute('href');assert(href.startsWith('/yayinevleri/'));await first.click();await expect(p.locator('h1')).toHaveText(name);await p.context().close();
 }
 pass('Six viewport/theme cases: 12 logos in 6×2 or 4×3, 8 in 2×4; Turkish order, equal cards, contained images, expand/collapse and direct links');
 const p=await page(1440);const path='/yayinevleri/'+fixture.publisher.publicSlug;await p.goto(base+path);
 await expect(p.locator('h1')).toHaveText(fixture.publisher.name);await expect(p.locator('.publisher-answer-keys')).toContainText(fixture.visible.examName);await expect(p.locator('.publisher-answer-keys')).not.toContainText(fixture.hidden.examName);await expect(p.locator('.publisher-answer-keys')).toContainText('A / B');assert.equal(await p.locator('.publisher-exam-card').count(),1);
 assert(await p.locator('.publisher-exam-card').getAttribute('href').then(h=>h.startsWith('/cevap-anahtarlari/')));
 let contactPosts=0;p.on('request',r=>{if(r.method()==='POST'&&r.url().includes('/api/contact'))contactPosts++;});
 for(const [label,topic,subject]of [['Değerlendirme Bilgisi Al','evaluation','Türkiye Geneli Değerlendirme'],['Fiyat Bilgisi İste','pricing','Ürün ve Fiyat Bilgisi']]){
  await p.goto(base+path);await p.getByRole('link',{name:label,exact:true}).first().click();await expect(p.locator('.publisher-contact-context')).toContainText(fixture.publisher.name);await expect(p.locator('.publisher-contact-context')).toContainText(subject);assert((await p.locator('textarea[name=message]').inputValue()).includes(fixture.publisher.name));assert.equal(new URL(p.url()).searchParams.get('topic'),topic);assert.equal(new URL(p.url()).pathname,path);await expect(p.locator('#contact-form h2')).toHaveText(`${fixture.publisher.name} ile alakalı bilgi için bizimle iletişime geçin.`);await p.locator('textarea[name=message]').fill('Mesajı kendim düzenleyebiliyorum.');await expect(p.locator('textarea[name=message]')).toHaveValue('Mesajı kendim düzenleyebiliyorum.');
 }
 assert.equal(contactPosts,0);pass('Both CTAs stay on the publisher page and fill its inline form topic/name/message; draft is editable and nothing is sent');
 await p.goto(base+'/yayinevleri/'+fixture.emptyPublisher.publicSlug);await expect(p.locator('h1')).toHaveText(fixture.emptyPublisher.name);assert.equal(await p.locator('.publisher-exam-card').count(),0);await expect(p.locator('.publisher-empty-keys')).toBeVisible();
 await expect(p.locator('#contact-form')).toBeVisible();await expect(p.locator('#contact-form h2')).toHaveText(`${fixture.emptyPublisher.name} ile alakalı bilgi için bizimle iletişime geçin.`);
 await p.goto(base+'/yayinevleri/'+fixture.noLogo.publicSlug);await expect(p.locator('#contact-form h2')).toHaveText(`${fixture.noLogo.name} ile alakalı bilgi için bizimle iletişime geçin.`);
 pass('Inline contact form exists for publishers with keys, without keys and without a logo');
 for(const width of [1440,390])for(const theme of ['light','dark']){
  const q=await page(width,theme);await q.goto(base+path);await expect(q.locator('.publisher-demo-steps li')).toHaveCount(4);await expect(q.locator('.publisher-demo-label')).toHaveText('Temsili değerlendirme');await q.locator('.publisher-process').scrollIntoViewIfNeeded();await expect(q.locator('.publisher-evaluation-demo')).toHaveAttribute('data-step','3');assert.equal(await q.locator('.publisher-demo-steps li[data-active=true]').count(),4);
  const g=await q.locator('.publisher-process').evaluate(el=>({columns:getComputedStyle(el).gridTemplateColumns.split(' ').length,overflow:document.documentElement.scrollWidth>innerWidth+1,a:el.children[0].getBoundingClientRect().y,b:el.children[1].getBoundingClientRect().y}));assert.equal(g.columns,width>800?2:1);assert(!g.overflow);if(width<800)assert(g.b>g.a);
  await q.screenshot({path:output+`/publisher-${width}-${theme}.png`,fullPage:true});await q.context().close();
 }
 const animated=await page(1440,'light','no-preference');await animated.goto(base+path);await animated.locator('.publisher-evaluation-demo').scrollIntoViewIfNeeded();await expect(animated.locator('.publisher-evaluation-demo')).toHaveAttribute('data-playing','true');const step=await animated.locator('.publisher-evaluation-demo').getAttribute('data-step');await expect(animated.locator('.publisher-evaluation-demo')).not.toHaveAttribute('data-step',step,{timeout:8000});await animated.context().close();
 pass('Reusable publisher demo advances without delaying page load; four steps remain readable with reduced motion on mobile/desktop and both themes');
 const html=await fetch(base+path,{headers:{'User-Agent':'Googlebot'}}).then(r=>r.text());assert(html.includes(fixture.publisher.name+' Kurumsal Deneme ve Ölçme Değerlendirme | KurumsalSınav'));assert(html.includes('name="description"'));assert(html.includes('rel="canonical" href="https://kurumsalsinav.com'+path+'"'));
 const home=await fetch(base+'/').then(r=>r.text());assert(home.includes('href="'+path+'"'));const sitemap=await fetch(base+'/sitemap.xml').then(r=>r.text());assert(sitemap.includes('https://kurumsalsinav.com'+path));assert(!sitemap.includes('/yayinevleri/'+fixture.inactive.publicSlug+'<'));assert(sitemap.includes('/cevap-anahtarlari/'));assert.equal((await fetch(base+'/yayinevleri/'+fixture.inactive.publicSlug)).status,404);
 pass('Production HTML has publisher-specific title/description/canonical and real HTML logo links; sitemap includes active pages and existing answer-key URLs');
 // No button when there is nothing to expand. Temporarily change only these synthetic fixtures.
 const keep=fixture.publishers.slice(0,8).map(p=>p.id),hide=fixture.publishers.slice(8).map(p=>p.id);
 try{await prisma.publisher.updateMany({where:{id:{in:hide}},data:{active:false}});for(const width of [1440,390]){const q=await page(width);await q.goto(base+'/');await expect(q.locator('.publisher-grid-card')).toHaveCount(8);assert.equal(await q.locator('.publisher-grid-toggle').count(),0);await q.context().close();}}finally{await prisma.publisher.updateMany({where:{id:{in:hide}},data:{active:true}});}
 pass('Exactly eight available logos show no redundant expansion control');
 const failure=await page(1440),broken=fixture.publishers.find(p=>p.name==='Akasya Yayınları');
 await failure.route('**/api/publishers/'+broken.id+'/logo*',r=>r.fulfill({status:404,body:''}));await failure.goto(base+'/');await failure.locator('.home-publishers').scrollIntoViewIfNeeded();
 await expect(failure.locator('.publisher-grid-card').filter({hasText:broken.name})).toHaveCount(0);await expect(failure.locator('.publisher-grid-card:visible')).toHaveCount(12);assert.equal(await failure.locator('.home-publishers .publisher-logo-fallback').count(),0);await failure.context().close();
 pass('A logo that fails in the browser removes its card and fills the visible slots with other alphabetical image cards');
 fs.writeFileSync(output+'/browser.json',JSON.stringify({checks},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();await prisma.$disconnect();});
