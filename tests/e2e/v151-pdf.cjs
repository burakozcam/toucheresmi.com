// Local production web on localhost:3179. No API or credentials required.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {PDFDocument}=require('../../apps/web/public/vendor/pdf-lib.min.js');
const qa=fs.mkdtempSync(path.join(os.tmpdir(),'ks-v151-pdf-'));
require('node:child_process').execFileSync('python3',[path.join(__dirname,'v151-scan-fixture.py'),qa]);
console.log('Sentetik PDF ve çıktı klasörü',qa);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url());return ['localhost','127.0.0.1'].includes(u.hostname)||u.protocol==='blob:'?r.continue():r.abort()});
 await page.goto('http://localhost:3179/pdf-duzenleyici');await page.getByRole('tab',{name:/PDF Soru Kesici/}).click();
 const f=page.frameLocator('iframe[src*="pdf-tools"]');await f.locator('#tool-title').filter({hasText:'Soru Kesici'}).waitFor();
 await f.locator('#tool-files').setInputFiles(qa+'/scan.pdf');await f.locator('#run-tool').click();
 await f.getByText('Ders klasörlerini ZIP indir').waitFor({timeout:180000});
 const labels=[];
 for(let i=0;i<4;i++){await f.getByText(`Sayfa ${i+1} / 4`,{exact:true}).waitFor();
 labels.push(await f.locator('.cut-box span').allTextContents());
 if(i<3)await f.getByRole('button',{name:'Sonraki',exact:true}).click();}
 assert.deepEqual(labels,[['Türkçe · 1','Türkçe · 2','Türkçe · 3','Türkçe · 4'],['Matematik · 5'],['Fen · 6'],['Türkçe · 7']]);
 const [zip]=await Promise.all([page.waitForEvent('download'),f.getByText('Ders klasörlerini ZIP indir').click()]);
 await zip.saveAs(qa+'/crops.zip');
 await f.getByRole('button',{name:'Kutu çiz',exact:true}).click();
 const rect=await f.locator('.cut-stage').boundingBox();await page.mouse.move(rect.x+30,rect.y+40);await page.mouse.down();await page.mouse.move(rect.x+100,rect.y+120);await page.mouse.up();
 assert.equal(await f.locator('.cut-box').count(),2);await f.getByLabel('Ders adı').fill('Deneme');await f.getByLabel('Soru numarası').fill('12');
 const added=f.locator('.cut-box[aria-pressed=true]'),initial=await added.boundingBox();
 await page.mouse.move(initial.x+8,initial.y+8);await page.mouse.down();await page.mouse.move(initial.x+27,initial.y+35);await page.mouse.up();
 const moved=await added.boundingBox();assert(moved.y>initial.y+10);
 const grip=await added.locator('i').boundingBox();await page.mouse.move(grip.x+6,grip.y+6);await page.mouse.down();await page.mouse.move(grip.x+25,grip.y+35);await page.mouse.up();
 assert((await added.boundingBox()).height>moved.height+10);
 await f.getByRole('button',{name:'Kutuyu sil'}).click();assert.equal(await f.locator('.cut-box').count(),1);
 await page.getByRole('tab',{name:/PDF Birleştir/}).click();await f.locator('#tool-title').filter({hasText:'PDF dosyalarını birleştir'}).waitFor();const input=f.locator('#tool-files');
 await input.evaluate((el,base64)=>{const dt=new DataTransfer();for(const [i,name] of ['10.pdf','2.pdf'].entries())dt.items.add(new File([Uint8Array.from(atob(base64[i]),c=>c.charCodeAt(0))],name,{type:'application/pdf',lastModified:(2-i)*1000}));el.files=dt.files;el.dispatchEvent(new Event('change'));},['10.pdf','2.pdf'].map(n=>fs.readFileSync(qa+'/'+n).toString('base64')));
 const names=()=>f.locator('.file-name').allTextContents();assert.deepEqual(await names(),['10.pdf','2.pdf']);
 await f.getByRole('button',{name:/Dosya adı.*A–Z/}).click();assert.deepEqual(await names(),['2.pdf','10.pdf']);
 await f.getByRole('button',{name:/Dosya adı.*Z–A/}).click();await f.getByRole('button',{name:/Değişiklik tarihi.*Yeni/}).click();assert.deepEqual(await names(),['10.pdf','2.pdf']);
 await f.getByRole('button',{name:/Değişiklik tarihi.*Eski → yeni/i}).click();assert.deepEqual(await names(),['2.pdf','10.pdf']);
 await f.getByRole('button',{name:'Sayfaları önizle'}).click();await f.getByText('10.pdf · Sayfa 1',{exact:true}).waitFor();
 const [merged]=await Promise.all([page.waitForEvent('download'),f.locator('#run-tool').click()]);await merged.saveAs(qa+'/merged.pdf');
 await f.getByRole('button',{name:'2.pdf dosyasını kaldır'}).click();await f.getByText('10.pdf · Sayfa 1',{exact:true}).waitFor();assert.equal(await f.locator('figcaption').count(),1);
 const parsed=await PDFDocument.load(fs.readFileSync(qa+'/merged.pdf'));
 assert.deepEqual(parsed.getPages().map(page=>Object.values(page.getSize())),[[550,625],[750,425]]);
 const long=await PDFDocument.create();for(let i=0;i<64;i++)long.addPage();
 await input.setInputFiles({name:'uzun.pdf',mimeType:'application/pdf',buffer:Buffer.from(await long.save())});
 await f.getByText('uzun.pdf · Sayfa 64',{exact:true}).waitFor();
 assert.equal(await f.locator('figure:last-child canvas').evaluate(c=>c.width===0||c.width===300),true);
 assert.deepEqual(errors,[]);
 console.log('Kutu çizme/düzenleme/silme ve birleştirme geçti.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
