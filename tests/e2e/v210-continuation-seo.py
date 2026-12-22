"""Production web against the loopback synthetic fixture. No DB, cookies or private data."""
import pathlib,json,urllib.parse,urllib.request,urllib.error,concurrent.futures,xml.etree.ElementTree as ET
from importlib import util
spec=util.spec_from_file_location('audit','scripts/v210-seo-audit.py');audit=util.module_from_spec(spec);spec.loader.exec_module(audit)
base='http://127.0.0.1:3213';origin='https://kurumsalsinav.com';out=pathlib.Path('test-results/v210-continuation/seo');out.mkdir(parents=True,exist_ok=True);failures=[];rows=[]
def check(value,message):
 if not value:failures.append(message)
def fetch(path):
 r,body=audit.read(base+path);audit.inspect(r,body);return r
_,xml=audit.read(base+'/sitemap.xml');root=ET.fromstring(xml);ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'};urls=[e.text for e in root.findall('.//s:loc',ns)]
check(len(urls)==len(set(urls)),'duplicate sitemap URL')
for url in urls:
 check(url.startswith(origin+'/') or url==origin,'canonical origin '+url)
 check(not urllib.parse.urlparse(url).query,'unexpected filter in fixture sitemap '+url)
paths=[urllib.parse.urlparse(u).path or '/' for u in urls]
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
 for r in pool.map(fetch,paths):
  rows.append(r);path=urllib.parse.urlparse(r['url']).path
  check(r.get('status')==200,'sitemap status '+path+' '+str(r.get('status')))
  check(bool(r.get('title')) and bool(r.get('description')),'missing metadata '+path)
  check(len(r.get('headings',{}).get('h1',[]))==1,'H1 count '+path)
  check(r.get('canonical')==[origin+path] or path=='/' and r.get('canonical')==[origin],'canonical '+path)
  check('noindex' not in (r.get('robots') or ''),'indexability '+path)
  check(all(not s.get('parseError') for s in r.get('schemas',[]) if isinstance(s,dict)),'JSON-LD '+path)
titles=[r.get('title') for r in rows];check(len(titles)==len(set(titles)),'duplicate page titles')
linked={urllib.parse.urlparse(h).path for r in rows for h in r.get('links',[]) if h.startswith('/')}
new_paths=[p for p in paths if p.startswith(('/sinav-sozlugu/','/rehberler/','/pdf-araclari/')) or p in ['/net-hesaplama','/rehberler']]
for p in new_paths:check(p in linked,'orphan new page '+p)
for p in ['/cevap-anahtarlari?educationLevel=HIGH&examType=TYT','/yayinevleri/ornek-yayinlari?examType=TYT','/yayinevleri/ornek-yayinlari?grade=12']:
 r=fetch(p);check(r.get('status')==200 and 'noindex' in (r.get('robots') or ''),'filtered indexability '+p)
private=['/gizlilik-basvurusu','/google-ile-giris','/login','/panel','/sonuclar','/sonuclarim','/gecici-giris','/eposta-tercihleri','/pdf-paylasim/synthetic','/dosya-paylasim/synthetic','/fmt-paylasim/synthetic','/uye-ol','/release-candidate']
for p in private:
 r=fetch(p);header=next((v for k,v in r.get('headers',{}).items() if k.lower()=='x-robots-tag'),'')
 check('noindex' in (r.get('robots') or '') and 'noindex' in header,'private noindex '+p)
 if p in ['/gizlilik-basvurusu','/google-ile-giris']:
  cache=next((v for k,v in r.get('headers',{}).items() if k.lower()=='cache-control'),'');check('no-store' in cache and 'private' in cache,'private cache '+p)
missing=['/missing-seo-growth','/sinav-sozlugu/missing','/rehberler/missing','/pdf-araclari/missing','/sinav-takvimi/missing','/blog/missing','/yayinevleri/missing','/cevap-anahtarlari/not-a-key-missing','/cevap-anahtarlari?page=99999','/blog?page=99999']
for p in missing:check(fetch(p).get('status')==404,'missing status '+p)
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args):return None
opener=urllib.request.build_opener(NoRedirect)
redirects=[]
for path,target in [('/index.html','/'),('/login.html','/login')]:
 try:r=opener.open(base+path)
 except urllib.error.HTTPError as e:r=e
 redirects.append({'path':path,'status':r.status,'location':r.headers.get('Location')});check(r.status in [301,308] and r.headers.get('Location')==target,'legacy redirect '+path)
check(fetch('/cgi-sys/suspendedpage.cgi').get('status')==410,'suspended page status')
for p in ['/araclar/pdf-tools.html','/araclar/pdf-page-editor.html','/araclar/pdf-text-editor.html']:
 r=fetch(p);check(r.get('status')==401,'PDF anonymous authorization '+p)
for path in ['/','/sinav-sozlugu/net','/net-hesaplama','/cevap-anahtarlari/8-sinif-ornek-yayinlari-deneme-1-seokey1']:
 results=[]
 for ua in ['Mozilla/5.0','Googlebot']:
  response=urllib.request.urlopen(urllib.request.Request(base+path,headers={'User-Agent':ua}));p=audit.Page();p.feed(response.read().decode());results.append((p.title,p.headings,p.meta.get('description'),' '.join(p.text)))
 check(results[0]==results[1],'bot content difference '+path)
def outage(enabled):
 urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:4213/__fixture/outage?enabled='+str(int(enabled)),data=b'',method='POST')).read()
outage_paths=['/sitemap.xml','/cevap-anahtarlari','/yayinevleri','/blog','/yayinevleri/ornek-yayinlari','/sinav-takvimi/seoschedule1','/cevap-anahtarlari/8-sinif-ornek-yayinlari-deneme-1-seokey1']
try:
 outage(True)
 for p in outage_paths:
  result=fetch(p);check(result.get('status')==503,'outage not 503 '+p);
  try: raw=urllib.request.urlopen(base+p)
  except urllib.error.HTTPError as error: raw=error
  retry=raw.headers.get('Retry-After');raw.close();check(retry=='15','outage missing Retry-After '+p)
 check(fetch('/sinav-sozlugu/net').get('status')==200,'static guide depends on API')
finally:outage(False)
_,xml2=audit.read(base+'/sitemap.xml');check(xml==xml2,'sitemap dates changed without content mutation')
result={'sitemapUrls':len(urls),'newUrls':len(new_paths),'privateChecks':len(private),'missingChecks':len(missing),'outageChecks':len(outage_paths),'redirects':redirects,'failures':failures,'pages':rows}
(out/'http.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print(json.dumps({k:v for k,v in result.items() if k!='pages'},ensure_ascii=False));assert not failures,failures
