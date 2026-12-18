"""Targeted layout/access/preview checks; all account/API data are synthetic."""
import asyncio, importlib.util, json, pathlib
from urllib.parse import urlparse,parse_qs
from playwright.async_api import async_playwright,expect
ROOT=pathlib.Path(__file__).resolve().parents[2];OUT=ROOT/'test-results/v164'
spec=importlib.util.spec_from_file_location('fixtures',ROOT/'tests/e2e/v164-workflows.py');f=importlib.util.module_from_spec(spec);spec.loader.exec_module(f)
checks=[];errors=[]
def passed(name):checks.append(name);print('PASS',name,flush=True)
async def route(route):
 p=urlparse(route.request.url).path;q=parse_qs(urlparse(route.request.url).query);value=None
 if p=='/api/auth/human-verification':value={'enabled':False}
 elif p=='/api/e-exam-admin/schools':value=[{'id':'s1','name':'Test Kurumu'}]
 elif p=='/api/e-exam-admin/exams':
  person={'id':'attempt1','enrollment':{'studentNo':'164','user':{'firstName':'Test','lastName':'Öğrenci'}},'startedAt':'2026-12-01','submittedAt':None,'result':None}
  value=[{'id':'d1','name':'Taslak deneme','durationMinutes':40,'allowTimed':True,'attempts':[]},{'id':'d2','name':'Açık deneme','durationMinutes':40,'allowTimed':True,'attempts':[person]},{'id':'d3','name':'Tamamlanan deneme','durationMinutes':40,'allowTimed':True,'attempts':[{**person,'submittedAt':'2026-12-01','result':{'studentPublished':True}}]}]
 elif p.endswith('/deletion-browser'):
  level=q['level'][0];value={'rows':[{'id':level+'1','name':'Test '+level,'recordCount':1,'studentCount':2,'unreadableCount':0}],'total':1}
 elif p.startswith('/araclar/pdf-tools.html'):
  await route.fulfill(content_type='text/html',body=(ROOT/'apps/web/server-assets/pdf-tools/pdf-tools.html').read_text());return
 if value is None:await f.api(route)
 else:await route.fulfill(content_type='application/json',body=json.dumps(value,ensure_ascii=False),headers={'Access-Control-Allow-Origin':'http://127.0.0.1:3000'})
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True,args=['--no-sandbox'])
  ctx=await b.new_context(viewport={'width':1440,'height':1000});await ctx.route('**/api/**',route);await ctx.add_init_script("sessionStorage.setItem('kurumsal-auth-token','synthetic');localStorage.setItem('ks-analytics-consent','denied');")
  page=await ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  await f.panel(page,'e-exams');await page.locator('select[data-help-id=panel-e-exam-management-1]').select_option('s1');await expect(page.locator('.exam-state')).to_have_count(3);assert await page.locator('.exam-state').all_text_contents()==['Taslak','Yayında','Tamamlandı'];await page.get_by_role('button',name='Öğrenciler Kayıtlar ve gruplar').click();await page.wait_for_url('**section=e-students');passed('E-Sınav durumları gerçek fixture atama/teslim verisinden türetilir; hızlı giriş çalışır')
  await f.panel(page,'data-delete')
  for i in range(3):await page.locator(f'.deletion-category[data-level="{i}"]>button').first.click()
  await expect(page.locator('.deletion-category[data-level="3"]')).to_contain_text('2 öğrenci');await page.get_by_role('button',name='TXT değerlendirmesini kaldır',exact=True).click();await expect(page.locator('.deletion-category[data-level="3"]')).to_contain_text('Test publishers');await expect(page.get_by_role('button',name='Kaldırmayı onayla')).to_be_disabled();passed('Silme akışında Yayınevi/Sınav/Kurum, kapsam, öğrenci sayısı ve mevcut onay korunur')
  await page.set_viewport_size({'width':390,'height':844});await page.evaluate("document.documentElement.dataset.theme='dark'");assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  await ctx.close()
  # Public login: no saved session, no credential submission.
  ctx=await b.new_context(viewport={'width':390,'height':844});await ctx.route('**/api/**',route);page=await ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));await page.goto('http://127.0.0.1:3000/login',wait_until='networkidle')
  colors=await page.locator('.login-type-icon').evaluate_all('(es)=>es.map(e=>getComputedStyle(e).backgroundColor)');assert len(set(colors))==len(colors)
  for theme in ['light','dark']:
   await page.evaluate('(theme)=>document.documentElement.dataset.theme=theme',theme);assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  passed('Seçilmemiş giriş türleri de ayrı renkli; 390px iki temada taşma yok')
  await ctx.close()
  ctx=await b.new_context(viewport={'width':1200,'height':1000});await ctx.route('**/api/**',route);await ctx.route('**/araclar/pdf-tools.html*',route);page=await ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  await page.goto('http://127.0.0.1:3000/araclar/pdf-tools.html?embedded=1&tool=split-text',wait_until='networkidle')
  await expect(page.locator('#tool-files')).to_be_enabled();assert await page.locator('canvas:visible').count()==0
  await page.locator('#tool-files').set_input_files(ROOT/'test-results/v160/text-source.pdf');await expect(page.locator('#text-page-layer')).to_contain_text('Eski Başlık',timeout=15000);assert await page.locator('canvas:visible').count()==1
  for theme in ['light','dark']:
   await page.evaluate('(theme)=>window.postMessage({type:"kurumsal-tool-theme",theme},location.origin)',theme);assert await page.locator('#text-page-canvas').evaluate('(c)=>{const p=c.getContext("2d").getImageData(2,2,1,1).data;return c.width>0&&p[0]>240&&p[1]>240&&p[2]>240&&p[3]===255;}')
  passed('Metne Göre Böl: dosyasız boş canvas görünmez; PDF yüklenince tek gerçek beyaz önizleme çizilir, ek siyah kutu üretilemedi')
  assert not errors,errors;(OUT/'extras.json').write_text(json.dumps({'checks':checks,'pageErrors':errors},ensure_ascii=False,indent=2));await ctx.close();await b.close()
asyncio.run(main())
