"""Validate every isolated sitemap page plus linked public pages. Never uses a production API or private tokens."""
import sys,pathlib,json,urllib.parse,urllib.request,concurrent.futures,xml.etree.ElementTree as ET
sys.path.insert(0,str(pathlib.Path('scripts').resolve()))
from importlib import util
spec=util.spec_from_file_location('audit','scripts/v210-seo-audit.py');audit=util.module_from_spec(spec);spec.loader.exec_module(audit)
base='http://127.0.0.1:3190';origin='https://kurumsalsinav.com';out=pathlib.Path('test-results/v210-seo');failures=[];rows=[]
def check(v,message):
 if not v:failures.append(message)
def fetch(path):
 r,body=audit.read(base+path);audit.inspect(r,body);return r
_,xml=audit.read(base+'/sitemap.xml');root=ET.fromstring(xml);ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'};urls=[e.text for e in root.findall('.//s:loc',ns)]
check(len(urls)==len(set(urls)),'sitemap duplicate URLs');check(len(urls)>20,'unexpected empty sitemap')
for u in urls:check(u.startswith(origin),'noncanonical origin '+u);check(not any(p in u for p in ['/panel','/sonuclar','/paylasim','/fmt-paylasim','/dosya-paylasim','/pdf-paylasim','/login']),'private sitemap URL '+u)
for e in root.findall('s:url',ns):
 u=e.find('s:loc',ns).text
 if urllib.parse.urlparse(u).path in ['/','/kurumsal-sinav-degerlendirme','/hakkimizda']:check(e.find('s:lastmod',ns) is None,'fabricated static lastmod '+u)
paths=[(urllib.parse.urlparse(u).path or '/')+('?' + urllib.parse.urlparse(u).query if urllib.parse.urlparse(u).query else '') for u in urls]
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
 for r in pool.map(fetch,paths):
  rows.append(r);path=urllib.parse.urlparse(r['url']).path;expected=origin+path+('?' + urllib.parse.urlparse(r['url']).query if urllib.parse.urlparse(r['url']).query else '')
  check(r.get('status')==200,'sitemap HTTP '+r['url']+' '+str(r.get('status')));check(bool(r.get('title')),'missing title '+r['url']);check(bool(r.get('description')),'missing description '+r['url']);check(len(r.get('headings',{}).get('h1',[]))==1,'H1 count '+r['url']);check(r.get('canonical')==[expected] or (path=='/' and r.get('canonical')==[origin]),'canonical '+r['url']+' '+str(r.get('canonical')));check('noindex' not in (r.get('robots') or ''),'sitemap noindex '+r['url']);check(all(not x.get('parseError') for x in r.get('schemas',[]) if isinstance(x,dict)),'invalid JSON-LD '+r['url'])
# New service pages must be discoverable from home, not merely listed in XML.
home=next(r for r in rows if urllib.parse.urlparse(r['url']).path=='/');guides=['/kurumsal-sinav-degerlendirme','/lgs-sinav-degerlendirme','/yks-sinav-degerlendirme','/optik-form-degerlendirme','/sinav-sonuc-analizi','/hakkimizda','/yayinevleri']
for p in guides:check(p in home['links'],'orphan new page '+p)
private=['/login','/panel','/sonuclar','/sonuclarim','/gecici-giris','/eposta-tercihleri','/pdf-paylasim/synthetic','/dosya-paylasim/synthetic','/fmt-paylasim/synthetic','/uye-ol','/release-candidate'];priv=[]
for p in private:
 r=fetch(p);priv.append(r);header=next((v for k,v in r.get('headers',{}).items() if k.lower()=='x-robots-tag'),'');check('noindex' in (r.get('robots') or '') and 'noindex' in header,'private missing noindex '+p)
invalid=['/not-a-route-v210','/blog/not-a-real-blog-v210','/cevap-anahtarlari/lise-not-a-real-key-v210','/yayinevleri/not-a-real-publisher-v210','/blog?page=99999','/cevap-anahtarlari?page=99999','/yayinevleri/cap-yayinlari?page=99999'];missing=[]
for p in invalid:
 r=fetch(p);missing.append(r);check(r.get('status')==404,'missing page not 404 '+p+' '+str(r.get('status')))
# Follow ordinary relative page links across the verified public corpus. Skip auth/tools/downloads.
known={urllib.parse.urlparse(r['url']).path+('?' + urllib.parse.urlparse(r['url']).query if urllib.parse.urlparse(r['url']).query else ''):r for r in rows};extra=set()
for r in rows:
 for href in r.get('links',[]):
  if not href.startswith('/') or href.startswith('//'):continue
  u=urllib.parse.urlparse(href);p=u.path
  if p.startswith(('/api/','/araclar','/login','/panel','/sonuclar','/gecici','/eposta','/hesap','/fmt-paylasim','/dosya-paylasim','/pdf-paylasim','/uye-ol')) or '.' in p.split('/')[-1]:continue
  target=p+('?' + u.query if u.query else '')
  if target not in known:extra.add(target)
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
 for r in pool.map(fetch,sorted(extra)):
  check(r.get('status')==200,'broken public link '+r['url']+' '+str(r.get('status')))
# Metadata-only conditions on filter URLs.
filtered=fetch('/cevap-anahtarlari?educationLevel=HIGH&examType=TYT');check('noindex' in (filtered.get('robots') or ''),'filter indexable');check(filtered.get('canonical')==[origin+'/cevap-anahtarlari'],'filter canonical')
# Stable document history: two XML requests do not manufacture changing dates.
_,xml2=audit.read(base+'/sitemap.xml');check(xml==xml2,'sitemap changed without content mutation')
result={'sitemapUrls':len(urls),'publicPagesChecked':len(rows),'extraLinkedPagesChecked':len(extra),'privatePagesChecked':len(priv),'missingPagesChecked':len(missing),'newPagesLinkedFromHome':len(guides),'failures':failures,'pages':rows,'private':priv,'missing':missing};(out/'http.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print(json.dumps({k:v for k,v in result.items() if k not in ['pages','private','missing']},ensure_ascii=False));assert not failures,failures
