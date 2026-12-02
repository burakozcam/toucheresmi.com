"""Real local Chromium acceptance for the homepage-only K campus. No API fixtures."""
import json, pathlib, time
from playwright.sync_api import sync_playwright, expect
ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'test-results/k-campus'
OUT.mkdir(parents=True, exist_ok=True)
checks, errors = [], []
def check(name):
    checks.append(name)
    print('PASS', name, flush=True)
def data(page, key):
    return float(page.locator('.k-campus-canvas').get_attribute('data-' + key) or 0)
def until(page, expression, timeout=60000):
    page.wait_for_function(expression, timeout=timeout)
def start(page):
    page.goto('http://127.0.0.1:3000', wait_until='networkidle')
    consent = page.get_by_role('button', name='Yalnızca Gerekli Olanlar', exact=True)
    if consent.is_visible(): consent.click()
    page.get_by_role('button', name='Sistemin nasıl çalıştığını gör', exact=True).click()
    page.locator('.k-campus-canvas[data-x]').wait_for(timeout=60000)
def walk(page, stop, key='ArrowRight'):
    page.locator('.k-campus-canvas').focus()
    page.keyboard.down(key)
    try: until(page, f"Number(document.querySelector('.k-campus-canvas').dataset.x) {'>=' if key == 'ArrowRight' else '<='} {stop}")
    finally: page.keyboard.up(key)
    page.wait_for_timeout(700)
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    context=browser.new_context(viewport={'width':1440,'height':1050},device_scale_factor=1.5)
    page=context.new_page(); requests=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('request',lambda r:requests.append(r.url))
    page.goto('http://127.0.0.1:3000',wait_until='networkidle')
    assert not [u for u in requests if 'k-campus-scene' in u or 'three' in u]
    assert page.locator('.k-campus canvas').count()==0
    check('Tıklama öncesinde 3D motoru/sahnesi yüklenmedi')
    expect(page.locator('.k-guide')).to_be_visible()
    assert page.locator('.christmas-santa svg').bounding_box()['height']==58
    assert page.locator('.christmas-close').bounding_box()['width']>=43.9
    assert page.locator('.christmas-music').bounding_box()['width']>=43.9
    start(page)
    expect(page.locator('.k-campus-dots')).to_have_count(0)
    assert 'K İLE KAMPÜS TURU' not in page.locator('.k-campus').inner_text()
    assert 'HER CEVAP BİR İZ BIRAKIR' not in page.locator('.k-campus').inner_text()
    assert 'Sentetik demo verileri' not in page.locator('.k-campus').inner_text()
    assert any('k-campus-scene' in u for u in requests)
    assert page.locator('.k-campus canvas').evaluate('(c)=>!!c.getContext("webgl2")')
    page.wait_for_timeout(1200)
    walk(page,4.8)
    page.locator('.k-campus').screenshot(path=str(OUT/'01-optik-okuma.png'))
    stopped=data(page,'x');page.wait_for_timeout(400);assert abs(data(page,'x')-stopped)<.02
    check('Tuş bırakılınca K durur')
    assert 1 <= data(page,'answers') < 5
    check('Tuşu basılı tutunca sürekli yürüyüş; ayakların geçtiği taşlar sırayla yandı')
    walk(page,8.2)
    assert data(page,'answers')==5
    colors=page.locator('.k-campus-canvas').get_attribute('data-results').split(',')
    assert colors[:5]==['green','red','green','green','green']
    assert colors[5:]==['pending']*10
    assert page.locator('.k-campus-canvas').get_attribute('data-letters')=='ABCDEABCDEABCDE'
    assert data(page,'total')==15
    expect(page.locator('.k-campus-story')).to_contain_text(f"{colors.count('green')} doğru · {colors.count('red')} yanlış")
    walk(page,7.4,'ArrowLeft')
    assert data(page,'answers')==5
    check('Beş optik işareti ve geri yürüyüş doğrulandı')
    walk(page,16.9)
    before=data(page,'participants')
    assert before > 0
    page.locator('.k-campus').screenshot(path=str(OUT/'02-turkiye-haritasi.png'))
    page.evaluate('window.scrollTo(0,document.body.scrollHeight)');page.wait_for_timeout(500)
    paused=data(page,'participants');page.wait_for_timeout(800);assert data(page,'participants')==paused
    page.locator('.k-campus').scroll_into_view_if_needed()
    check('Ekran dışındaki kampüste veri akışı durur; görünür olunca devam eder')
    until(page,"Number(document.querySelector('.k-campus-canvas').dataset.participants)>="+str(min(before+25,1250)))
    until(page,"Number(document.querySelector('.k-campus-canvas').dataset.participants)===1250")
    page.wait_for_timeout(300)
    assert data(page,'participants')==1250
    check('Türkiye şehirlerinden sonuç ekranına akışla sayaç arttı ve 1.250’de durdu')
    walk(page,28.4)
    assert data(page,'answers')==15
    assert page.locator('.k-campus-canvas').get_attribute('data-results')=='green,red,green,green,green,green,green,red,green,green,red,green,green,red,green'
    check('Üç ABCDE grubu sabit renk sırasıyla yürüyüşte yandı')
    page.get_by_role('button',name='Örnek Karneyi Aç',exact=True).click()
    dialog=page.get_by_role('dialog',name='Örnek öğrenci karne önizlemesi')
    expect(dialog).to_be_visible()
    expect(dialog.locator('img')).to_have_attribute('src','/home-report.webp?v=2')
    frozen=data(page,'x');page.keyboard.press('ArrowRight');assert data(page,'x')==frozen
    page.keyboard.press('Tab');expect(page.get_by_role('button',name='Matematik · 12. soruyu incele')).to_be_focused()
    page.keyboard.press('Enter');expect(dialog).to_contain_text('Seçilen: D · Doğru: C')
    page.keyboard.press('Tab');expect(page.get_by_role('button',name='Karne önizlemesini kapat')).to_be_focused()
    page.keyboard.press('Escape');expect(dialog).not_to_be_visible()
    page.get_by_role('button',name='Animasyonu Kapat',exact=True).click()
    expect(page.locator('.real-report-hero img')).to_be_visible()
    assert page.locator('.k-campus canvas').count()==0
    expect(page.get_by_role('button',name='Sistemin nasıl çalıştığını gör',exact=True)).to_be_focused()
    check('Son durak gerçek örnek karneyi açtı; Escape/fokus ve kapatınca karneye dönüş doğrulandı')
    page.get_by_role('button',name='Sistemin nasıl çalıştığını gör',exact=True).click()
    page.locator('.k-campus-canvas[data-x]').wait_for();assert data(page,'x')<2;assert data(page,'answers')==0
    page.keyboard.press('Escape')
    check('Yeniden açma sıfırdan başlar; WebGL tuvali kapatılınca kaldırılır')
    page.emulate_media(reduced_motion='reduce');assert page.locator('.k-guide-mouth').evaluate('(e)=>getComputedStyle(e).animationName')=='none'
    page.emulate_media(reduced_motion='no-preference')
    mobile=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
    phone=mobile.new_page();phone.on('pageerror',lambda e:errors.append(str(e)))
    phone.goto('http://127.0.0.1:3000',wait_until='networkidle')
    assert phone.locator('.christmas-santa svg').bounding_box()['height']==37
    assert phone.locator('.christmas-close').bounding_box()['width']>=43.9
    start(phone)
    phone.locator('.k-campus').scroll_into_view_if_needed()
    assert phone.locator('.christmas-scene').evaluate_all('(es)=>es.every(e=>getComputedStyle(e).visibility === "hidden")')
    assert phone.locator('.home-help').evaluate_all('(es)=>es.every(e=>getComputedStyle(e).visibility === "hidden" || e.hidden)')
    for i in range(14):
        if data(phone,'stage')==3:break
        rect=phone.locator('.k-campus-canvas').bounding_box()
        phone.touchscreen.tap(rect['x']+rect['width']*.88,rect['y']+rect['height']*.66)
        phone.wait_for_timeout(2300)
        if data(phone,'stage')==1 and data(phone,'participants')>0:
            phone.locator('.k-campus').screenshot(path=str(OUT/'03-mobil-turkiye.png'))
    assert data(phone,'stage')==3, data(phone,'x')
    assert data(phone,'answers')==15
    assert phone.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    phone.get_by_role('button',name='Örnek Karneyi Aç',exact=True).tap()
    expect(phone.get_by_role('dialog')).to_be_visible()
    phone.get_by_role('button',name='Karne önizlemesini kapat').tap()
    phone.get_by_role('button',name='Animasyonu Kapat',exact=True).tap()
    expect(phone.locator('.real-report-hero img')).to_be_visible()
    assert phone.locator('.christmas-scene').evaluate_all('(es)=>es.every(e=>getComputedStyle(e).visibility !== "hidden")')
    check('390px gerçek dokunma emülasyonunda zemine dokunarak dört durak ve karne tamamlandı; taşma yok')
    assert not errors,errors
    check('Masaüstü ve mobil tarayıcı JavaScript hatası yok')
    (OUT/'acceptance.json').write_text(json.dumps({'checks':checks,'pageErrors':errors,'screenshots':['01-optik-okuma.png','02-turkiye-haritasi.png','03-mobil-turkiye.png']},ensure_ascii=False,indent=2))
    browser.close()
