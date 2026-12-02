"""Chromium workflow tests with synthetic API interception. Never writes to a database."""
import asyncio, json, pathlib, random, time
from urllib.parse import urlparse, parse_qs
from PIL import Image
from playwright.async_api import async_playwright, expect
ROOT=pathlib.Path(__file__).resolve().parents[2];OUT=ROOT/'test-results/v164';OUT.mkdir(parents=True,exist_ok=True)
checks=[];errors=[];calls=[];fail_visibility=False;slow_catalog=False
pubs=[{'id':f'p{i}','name':f'Yayınevi {i:03d}','active':True,'createdAt':'2026-12-01','updatedAt':'2026-12-01'} for i in range(1,76)]
records=[{'id':f'key{i}','publisherId':f'p{i}','grade':8,'examName':f'Deneme {i}','published':False,'showInEvaluation':False,'createdAt':'2026-12-01','updatedAt':'2026-12-01','publishedAt':'2026-12-01','publisher':pubs[i-1],'files':[{'id':f'file{i}','category':'ANSWER_KEY','mimeType':'application/pdf','createdAt':'2026-12-01','originalFileName':'anahtar.pdf','size':100}],'opticalKey':{'id':f'opt{i}','penalty':3,'active':True}} for i in range(1,4)]
allowed=['edit','scan','text-edit','merge','cutter','split','pdf-image','image-pdf','image-image','excel-pdf','pdf-excel','split-text']
profile={'id':'synthetic-admin','firstName':'Test','lastName':'Yönetici','email':'synthetic@example.invalid','role':'SUPER_ADMIN','active':True,'canPlayGames':True,'mustChangePassword':False}
def check(name,**details):
 checks.append({'name':name,**details});print('PASS',name,json.dumps(details,ensure_ascii=False),flush=True)
async def api(route):
 global fail_visibility
 r=route.request;u=urlparse(r.url);path=u.path;q=parse_qs(u.query);calls.append({'path':path,'query':u.query,'method':r.method,'at':time.monotonic()});value=[];status=200
 if path=='/api/account':value=profile
 elif path=='/api/panel-notifications':value={'notifications':[]}
 elif path=='/api/admin/contact-messages':value={'items':[],'total':0}
 elif path=='/api/tool-session' or path=='/api/tools/authorize':value={'allowed':allowed}
 elif path.endswith('/visibility'):
  await asyncio.sleep(.3)
  if fail_visibility:fail_visibility=False;status=422;value={'error':'Test: kayıt doğrulanamadı'}
  else:
   row=next(x for x in records if x['id']==path.split('/')[-2]);row.update({k:v for k,v in r.post_data_json.items() if k!='confirm'});value={'status':'updated','id':row['id']}
 elif path.startswith('/api/admin/publishers/') and r.method=='PATCH':
  row=next(x for x in pubs if x['id']==path.split('/')[-1]);row.update(r.post_data_json);value=row
 elif path in ['/api/admin/publishers','/api/publishers']:
  if 'page' in q:
   rows=[x for x in pubs if q.get('search',[''])[0].lower() in x['name'].lower()];page=int(q['page'][0]);value={'rows':rows[(page-1)*25:page*25],'total':len(rows)}
  else:value=pubs
 elif path=='/api/admin/answer-keys':value=records
 elif path.endswith('/result-catalog'):value={'schools':[{'id':'school1','name':'Test Kurum 1','city':'İstanbul','district':'Kadıköy'}],'exams':[{'id':'exam1','name':'Seçilen Deneme','publisher':'Test Yayını','grade':8,'uploadCount':1,'schoolIds':['school1']}]}
 elif '/result-exams/' in path and not path.endswith('/report-logo'):value={'data':{'students':[],'questions':[]},'summary':[],'rankings':{},'keyName':'Seçilen Deneme','sourceResultIds':[]}
 elif path.endswith('/report-logo'):value={'logo':None}
 elif path.endswith('/txt-files'):value={'items':[{'id':'txt1','name':'sentetik-ilk-kayit.txt','size':100,'createdAt':'2026-12-01','evaluatedAt':None,'resultId':None,'uploadedBy':'Test'}],'next':None}
 elif path.endswith('/evaluation-exams') or path.endswith('/evaluation-templates'):
  if slow_catalog:await asyncio.sleep(3)
  value=[]
 elif path=='/api/shares/browser':value={'rows':[{'id':'share1','name':'Test FMT bağlantısı','category':'FMT','creator':'Test','createdAt':'2026-12-01','startsAt':None,'expiresAt':None,'status':'active','url':'https://example.invalid/test','views':0,'downloads':0,'lastAccessAt':None}],'total':1}
 elif path=='/api/student-portal/locations':value=[{'name':'Ankara','districts':[{'name':'Çankaya'}]},{'name':'İstanbul','districts':[{'name':'Kadıköy'},{'name':'Üsküdar'}]},{'name':'İzmir','districts':[{'name':'Konak'}]}]
 elif path=='/api/student-portal/session':value={'schoolName':'Test Kurumu','city':'İstanbul','district':'Kadıköy'}
 elif path=='/api/student-portal/reports':value=[]
 elif path=='/api/student-portal/welcome':value={'message':'Test öğrenci oturumu','highlights':[],'latest':None,'announcements':[{'id':'n1','kind':'RESULT','date':'2026-12-02','title':'Yeni test sonucu','summary':'Sentetik sonuç'},{'id':'n2','kind':'ANSWER_KEY','date':'2026-12-01','title':'Yeni test anahtarı','summary':'Sentetik anahtar'},{'id':'n3','kind':'GENERAL','date':'2026-11-30','title':'Test duyurusu','summary':'Sentetik duyuru'}]}
 elif path=='/api/student-portal/assistant':value={'text':'Test çalışma önerisi','suggestions':['Yanlışlarımın videolarını göster'],'context':{'intent':'study','examId':'exam1'}}
 elif path.endswith('/fmt-library'):value=[{'id':'fmt1','name':'Test FMT','code':'TEST','source':'CUSTOM','active':True,'verified':True,'kind':'FMT','downloadPath':'/templates/fmt1/download','downloadName':'test.fmt','layoutPath':None,'templateId':'fmt1','exampleCode':None,'privateTemplate':False,'aliases':[],'publisherId':'p1','publisherName':pubs[0]['name'],'grade':8,'sourceFormat':'FMT'}]
 elif path.startswith('/api/optical/templates/') and r.method=='PATCH':value={'id':'fmt1','active':r.post_data_json['active']}
 elif path.endswith('/deletion-browser'):value={'rows':[],'total':0}
 elif path.startswith('/api/e-exam-admin/'):value=[]
 elif path.endswith('/student-insights') or path.endswith('/insights'):value={'exams':[],'outcomes':[],'warnings':[],'evidence':{'examCount':0,'questionCount':0},'comparisonNote':''}
 elif path.endswith('/store/status'):value={'open':False}
 elif path=='/api/health':value={'status':'ok'}
 elif path.endswith('/dealer-policy'):value={'capabilityOverrides':{}}
 await route.fulfill(status=status,content_type='application/json',body=json.dumps(value,ensure_ascii=False),headers={'Access-Control-Allow-Origin':'http://127.0.0.1:3000','Access-Control-Allow-Headers':'*'})
async def context(browser,mobile=False,student=False):
 ctx=await browser.new_context(viewport={'width':390 if mobile else 1440,'height':900 if mobile else 1050},is_mobile=mobile,has_touch=mobile,accept_downloads=True)
 await ctx.route('**/api/**',api)
 await ctx.add_init_script("localStorage.setItem('ks-analytics-consent','denied');localStorage.setItem('kurumsal-theme','light');"+("sessionStorage.setItem('kurumsal-student-portal-token','synthetic');" if student else "sessionStorage.setItem('kurumsal-auth-token','synthetic');"))
 page=await ctx.new_page();page.on('pageerror',lambda e:(errors.append(str(e)),print('PAGE_ERROR',str(e),flush=True)))
 return ctx,page
async def panel(page,section):
 await page.goto('http://127.0.0.1:3000/panel?section='+section,wait_until='networkidle');await expect(page.locator('.dashboard')).to_be_visible()
async def download(page,button,name):
 async with page.expect_download() as info:await button.click()
 item=await info.value;await item.save_as(OUT/name);return OUT/name
async def main():
 global fail_visibility,slow_catalog
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True,args=['--no-sandbox'])
  ctx,page=await context(browser)
  await panel(page,'exam-records');row=page.locator('.answer-key-card').filter(has_text='Deneme 1');await expect(row).to_be_visible()
  gets=lambda:len([x for x in calls if x['path']=='/api/admin/answer-keys' and x['method']=='GET'])
  patches=lambda:len([x for x in calls if x['path'].endswith('/visibility')])
  before_get,before_patch=gets(),patches();box=row.get_by_label('Cevap Anahtarları sayfasında göster',exact=True);await box.check();await expect(box).to_be_disabled();await expect(box).to_be_enabled();await expect(box).to_be_checked()
  assert gets()==before_get and patches()==before_patch+1
  assert not records[0]['showInEvaluation'];check('Yayın tiki: tek PATCH, sıfır liste GET; diğer alan korunur')
  fail_visibility=True;await box.uncheck();await expect(row.get_by_role('alert')).to_contain_text('Test: kayıt doğrulanamadı');await expect(box).to_be_checked();assert gets()==before_get
  check('Yayın hatasında yalnız ilgili satırda hata ve önceki tike dönüş')
  await panel(page,'publishers');await expect(page.locator('.publisher-item').first).to_be_visible()
  await page.get_by_role('button',name='Sonraki',exact=True).click();await expect(page.locator('.publisher-item').first).to_contain_text('026')
  await page.get_by_role('button',name='Sonraki',exact=True).click();await expect(page.locator('.publisher-item').first).to_contain_text('051')
  row=page.locator('[data-publisher-id="p51"]');await row.get_by_role('button',name='Düzenle',exact=True).click();await row.get_by_label('Yayınevi adı').fill('Yayınevi 051 Güncel')
  before=len([x for x in calls if x['path']=='/api/admin/publishers' and x['method']=='GET'])
  await row.get_by_role('button',name='Kaydet',exact=True).click();await expect(row).to_contain_text('Güncel');assert before==len([x for x in calls if x['path']=='/api/admin/publishers' and x['method']=='GET'])
  await expect(page.get_by_role('navigation',name='Yayınevi sayfaları')).to_contain_text('3 / 3');check('Yayınevi üçüncü sayfada satır günceller; sayfa ve liste korunur')
  await panel(page,'results');await expect(page.locator('.evaluation-publisher')).to_have_count(0)
  assert not [x for x in calls if '/result-exams/' in x['path']]
  await page.get_by_role('button',name='Seçim listesini aç',exact=True).click();await page.locator('.evaluation-publisher summary').first.click();await page.get_by_role('button',name='Seçilen Deneme',exact=False).click()
  await page.get_by_role('button',name='Test Kurum 1',exact=False).click();await expect(page.locator('.report-selection-summary')).to_contain_text('Test Kurum 1')
  fetched=[x for x in calls if '/result-exams/' in x['path'] and not x['path'].endswith('report-logo')];assert fetched and all('/exam1' in x['path'] for x in fetched)
  check('Sonuçlar açılışta yığılmaz; yalnız açıkça seçilen sınavın raporu istenir')
  slow_catalog=True;await page.goto('http://127.0.0.1:3000/panel?section=exam',wait_until='domcontentloaded');begin=time.monotonic();await expect(page.get_by_text('sentetik-ilk-kayit.txt',exact=False)).to_be_visible(timeout=15000);elapsed=round((time.monotonic()-begin)*1000)
  assert await page.get_by_text('Sınav listesi yükleniyor…').is_visible();check('TXT ilk sayfa, üç saniye geciktirilen katalog bitmeden çizilir',visible_ms=elapsed);slow_catalog=False
  await panel(page,'share-links');await expect(page.get_by_role('button',name='FMT Paylaşımları',exact=False)).to_have_attribute('aria-pressed','true');await expect(page.get_by_label('Paylaşım bağlantısı',exact=True)).to_be_visible();check('Paylaşım ilk sekmesi ve Kopyala eylemi açık gelir')
  await panel(page,'fmt-upload');search=page.locator('.fmt-workspace input').filter(visible=True).first if False else page.locator('.fmt-workspace input[type="search"]')
  await expect(page.get_by_text('Test FMT',exact=True).first).to_be_visible();before=len([x for x in calls if x['path'].endswith('fmt-library')]);await page.get_by_role('button',name='Pasife al',exact=True).click();await expect(page.get_by_role('button',name='Etkinleştir',exact=True)).to_be_visible();assert before==len([x for x in calls if x['path'].endswith('fmt-library')]);check('FMT etkinliği listeyi yeniden çekmeden güncellenir')
  # PNG fixture includes transparent corners and compressible/noisy regions.
  rng=random.Random(164);image=Image.new('RGBA',(600,400),(0,0,0,0));pixels=image.load()
  for y in range(80,400):
   for x in range(80,600):pixels[x,y]=(rng.randrange(256),rng.randrange(256),rng.randrange(256),255)
  image.save(OUT/'source.png')
  await panel(page,'pdf-tools');await page.get_by_role('button',name='Resim Kırpıcı',exact=False).click();await page.locator('.image-tools input[type=file]').set_input_files(OUT/'source.png');await expect(page.locator('.image-crop-stage img')).to_be_visible();await page.get_by_label('Kırpma oranı').select_option('1');await page.get_by_role('button',name='Kırp ve önizle',exact=True).click();await expect(page.locator('.image-output')).to_be_visible();file=await download(page,page.get_by_role('link',name='Görseli indir'),'cropped.png');assert Image.open(file).size==(400,400)
  await page.get_by_role('button',name='Resim Boyutlandırıcı',exact=True).click();await page.get_by_label('Genişlik (piksel)').fill('300');await expect(page.get_by_label('Yükseklik (piksel)')).to_have_value('200');await page.get_by_role('button',name='Boyutlandır ve önizle').click();file=await download(page,page.get_by_role('link',name='Görseli indir'),'resized.png');assert Image.open(file).size==(300,200)
  await page.get_by_role('button',name='Resim Formatı Dönüştürücü',exact=True).click();await page.get_by_label('Çıktı formatı',exact=True).select_option('image/jpeg');await page.get_by_label('Şeffaf alanlar için arka plan').fill('#00ff00');await page.get_by_role('button',name='Dönüştür ve önizle').click();file=await download(page,page.get_by_role('link',name='Görseli indir'),'converted.jpg');out=Image.open(file);assert out.format=='JPEG';assert out.getpixel((0,0))[1]>240
  await page.get_by_role('button',name='Resim Boyutlandırıcı',exact=True).click();await page.get_by_label('Boyutlandırma yöntemi').select_option('bytes');await page.get_by_label('Çıktı formatı',exact=True).select_option('image/webp');await page.get_by_label('Dosya boyutu üst sınırı').fill('12');await page.get_by_role('button',name='Boyutlandır ve önizle').click();file=await download(page,page.get_by_role('link',name='Görseli indir'),'target.webp');assert file.stat().st_size<=12*1024 and Image.open(file).format=='WEBP';check('Gerçek PNG kırpma/oran, 300×200 piksel, JPG arka planı ve 12 KB WebP çıktıları doğrulandı',webp_bytes=file.stat().st_size)
  assert not [x for x in calls if x['method']=='POST' and 'image' in x['path']]
  await ctx.close()
  ctx,phone=await context(browser,mobile=True)
  await phone.goto('http://127.0.0.1:3000/sonuclar',wait_until='networkidle');await phone.get_by_role('combobox',name='İl',exact=True).click();options=phone.get_by_role('listbox',name='İl').get_by_role('option');assert await options.first.inner_text()=='İstanbul';istanbul=phone.get_by_role('option',name='İstanbul',exact=True);assert await istanbul.count()==2;ids=await istanbul.evaluate_all('(es)=>es.map(e=>e.id)');assert len(set(ids))==2;await istanbul.first.click();await phone.get_by_role('combobox',name='İlçe',exact=True).click();await expect(phone.get_by_role('option',name='Kadıköy',exact=True)).to_be_visible();await phone.keyboard.press('Escape');await phone.get_by_role('combobox',name='İl',exact=True).click();await phone.get_by_role('option',name='İstanbul',exact=True).last.click();await phone.get_by_role('combobox',name='İlçe',exact=True).click();await expect(phone.get_by_role('option',name='Kadıköy',exact=True)).to_be_visible();check('İstanbul kısayolu ve alfabetik seçenek ayrı kimliklerle aynı ilçeleri açar')
  await panel(phone,'bird');await expect(phone.locator('.brand-game-canvas')).to_be_visible();await phone.locator('.brand-game-canvas').tap();await expect(phone.get_by_role('button',name='Duraklat',exact=True)).to_be_visible();check('Mobil oyun alanına ilk dokunuş oyunu başlatır')
  await panel(phone,'pdf-tools');await phone.get_by_role('button',name='Resim Kırpıcı',exact=False).click();await phone.locator('.image-tools input[type=file]').set_input_files(OUT/'source.png');stage=phone.locator('.image-crop-stage');await stage.scroll_into_view_if_needed();box=await stage.bounding_box();touch=await ctx.new_cdp_session(phone);await touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+20,'y':box['y']+20}]});await touch.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':box['x']+100,'y':box['y']+100}]});await touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});await phone.get_by_role('button',name='Kırp ve önizle',exact=True).click();file=await download(phone,phone.get_by_role('link',name='Görseli indir'),'touch-crop.png');assert Image.open(file).size[0]<600;check('Mobil dokunma olaylarıyla kırpma gerçek çıktı üretir')
  for theme in ['dark','light']:
   await phone.evaluate('(theme)=>document.documentElement.dataset.theme=theme',theme);assert await phone.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  await ctx.close()
  ctx,student=await context(browser,student=True);await student.goto('http://127.0.0.1:3000/sonuclar',wait_until='networkidle');await expect(student.locator('.student-assistant')).to_be_visible();assert await student.locator('.student-quick-option').count()==3;await student.get_by_role('button',name='Çalışma önerisi al',exact=True).click();await expect(student.locator('.assistant-conversation article')).to_have_count(1);assert await student.locator('.student-quick-option').count()==3
  await student.get_by_role('button',name='Yeni Eklenen Cevap Anahtarları',exact=True).click();await expect(student.locator('.student-notice-row')).to_have_count(1);await expect(student.locator('.student-notice-row')).to_contain_text('Yeni test anahtarı');await student.get_by_role('button',name='Tüm soru örneklerini gör',exact=True).click();await expect(student.locator('.student-question-picker')).to_be_visible();assert await student.locator('.student-question-picker-list li').count()==100;check('Asistan üç ana eylemi tekrar etmez; duyuru filtresi ve 100 soru penceresi çalışır')
  await ctx.close();assert not errors,errors
  (OUT/'browser-acceptance.json').write_text(json.dumps({'checks':checks,'pageErrors':errors,'network':calls},ensure_ascii=False,indent=2))
  await browser.close()
if __name__=='__main__':asyncio.run(main())
