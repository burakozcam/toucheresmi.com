"""Smoke the built local app, including actual lazy chunk requests and two previews."""
import json,pathlib
from playwright.sync_api import sync_playwright,expect
ROOT=pathlib.Path(__file__).resolve().parents[2];OUT=ROOT/'test-results/v164';OUT.mkdir(parents=True,exist_ok=True)
engines={p.name for p in (ROOT/'apps/web/.next/static/chunks').glob('*.js') if 'THREE.WebGLRenderer' in p.read_text()};assert engines
checks=[];errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 ctx=b.new_context(viewport={'width':1440,'height':900},device_scale_factor=1.5)
 ctx.add_init_script("localStorage.setItem('ks-analytics-consent','denied');localStorage.setItem('kurumsal-theme','light');")
 page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));requests=[];page.on('request',lambda r:requests.append(r.url))
 page.goto('http://127.0.0.1:3000',wait_until='networkidle');assert not any(u.split('/')[-1] in engines for u in requests)
 hero=page.locator('.landing-hero').bounding_box();assert hero['y']+hero['height']<900
 header=page.locator('.landing-header');height=header.bounding_box()['height'];page.evaluate('window.scrollTo(0,400)');expect(header).to_have_attribute('data-scrolled','true');assert abs(header.bounding_box()['height']-height)<1
 page.get_by_role('button',name='Sistemin nasıl çalıştığını gör',exact=True).click();page.locator('.k-campus-canvas[data-x]').wait_for();assert any(u.split('/')[-1] in engines for u in requests)
 page.locator('.k-campus-canvas').focus();page.keyboard.down('ArrowRight');page.wait_for_function("() => Number(document.querySelector('.k-campus-canvas').dataset.x)>=5.5");page.keyboard.up('ArrowRight');page.wait_for_timeout(700)
 assert page.locator('.k-campus-dots').count()==0
 page.locator('.k-campus').screenshot(path=str(OUT/'desktop-optik.png'))
 checks.append('Üretim: 3D motoru tıklamadan istenmedi; tıklayınca yüklendi ve klavyeyle yüründü')
 checks.append('1440×900 ilk bölüm ekran içinde biter; kaydırılan menü yüksekliği sabit kalır')
 page.get_by_role('button',name='Animasyonu Kapat',exact=True).click();expect(page.locator('.real-report-hero img')).to_be_visible();assert page.locator('.k-campus canvas').count()==0
 mobile=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
 mobile.add_init_script("localStorage.setItem('ks-analytics-consent','denied');localStorage.setItem('kurumsal-theme','light');")
 phone=mobile.new_page();phone.on('pageerror',lambda e:errors.append(str(e)));phone.goto('http://127.0.0.1:3000',wait_until='networkidle');assert phone.locator('.christmas-santa svg').bounding_box()['height']==37
 phone.get_by_role('button',name='Sistemin nasıl çalıştığını gör',exact=True).tap();phone.locator('.k-campus-canvas[data-x]').wait_for();phone.locator('.k-campus').scroll_into_view_if_needed()
 captured=False
 for i in range(12):
  stage=phone.locator('.k-campus-canvas');x=float(stage.get_attribute('data-x'))
  if 13<x<20 and int(stage.get_attribute('data-participants'))>0:
   phone.locator('.k-campus').screenshot(path=str(OUT/'mobile-turkiye.png'));captured=True;break
  rect=stage.bounding_box();phone.touchscreen.tap(rect['x']+rect['width']*.88,rect['y']+rect['height']*.66);phone.wait_for_timeout(2100)
 assert captured
 phone.get_by_role('button',name='Animasyonu Kapat',exact=True).tap();expect(phone.locator('.real-report-hero img')).to_be_visible()
 checks.append('Üretim: 390px dokunmatik görünümde haritaya yüründü, kapatılınca örnek karne döndü')
 assert not errors,errors
 (OUT/'production.json').write_text(json.dumps({'checks':checks,'pageErrors':errors,'lazyEngineChunks':list(engines),'screenshots':['desktop-optik.png','mobile-turkiye.png']},ensure_ascii=False,indent=2))
 print(json.dumps(checks,ensure_ascii=False,indent=2));b.close()
