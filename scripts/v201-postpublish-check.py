"""Read-only public smoke checks. No credentials, form submissions or configuration writes."""
import argparse,json,re,urllib.request,urllib.parse,urllib.error,xml.etree.ElementTree as ET
from html.parser import HTMLParser
class HTML(HTMLParser):
 def __init__(self):super().__init__();self.canon=[];self.robots='';self.schemas=[];self.schema=False;self.text=''
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='link' and a.get('rel')=='canonical':self.canon.append(a.get('href'))
  if tag=='meta' and a.get('name')=='robots':self.robots=a.get('content','')
  if tag=='script' and a.get('type')=='application/ld+json':self.schema=True;self.text=''
 def handle_data(self,d):
  if self.schema:self.text+=d
 def handle_endtag(self,tag):
  if tag=='script' and self.schema:self.schemas.append(json.loads(self.text));self.schema=False
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args):return None
def request(url):
 try:r=urllib.request.build_opener(NoRedirect).open(urllib.request.Request(url,headers={'User-Agent':'KurumsalSinav-v201-ReadOnly-Check','Cache-Control':'no-cache'}),timeout=20)
 except urllib.error.HTTPError as e:r=e
 body=r.read(8*1024*1024+1)
 if len(body)>8*1024*1024:raise ValueError('Public response exceeds bounded checker limit')
 return r.status,dict((k.lower(),v) for k,v in r.headers.items()),body.decode('utf-8','replace')
def main():
 p=argparse.ArgumentParser();p.add_argument('--web',required=True);p.add_argument('--api',required=True);p.add_argument('--canonical',default='https://kurumsalsinav.com');p.add_argument('--version',default='2.0.1');p.add_argument('--commit');p.add_argument('--redirects',action='store_true');p.add_argument('--local-outage-probe',action='store_true');a=p.parse_args();checks=[];failures=[];skipped=[]
 web=a.web.rstrip('/');api=a.api.rstrip('/');canonical=a.canonical.rstrip('/')
 def check(ok,name):checks.append({'check':name,'ok':bool(ok)});failures.extend([] if ok else [name])
 if a.local_outage_probe:
  if urllib.parse.urlparse(web).hostname not in ['127.0.0.1','localhost','::1']:raise ValueError('Outage probe is only for an isolated localhost Web')
  s,h,b=request(web+'/yayinevleri/v201-synthetic-unavailable');check(s==503 and h.get('retry-after')=='15','isolated API unavailable produces 503 / Retry-After');print(json.dumps({'checks':checks,'failures':failures},ensure_ascii=False,indent=2));return bool(failures)
 s,h,b=request(api+'/api/health');health=json.loads(b);check(s==200 and health.get('version')==a.version and health.get('database')=='ok','API version and database health')
 s,h,b=request(web+'/api/release');release=json.loads(b);check(s==200 and release.get('version')=='v'+a.version,'Web version')
 if a.commit:check(health.get('commit')==a.commit and release.get('commit','').lower()==a.commit[:32].lower(),'API/Web expected release commit')
 s,h,b=request(web+'/sitemap.xml');check(s==200 and 'xml' in h.get('content-type',''),'sitemap HTTP/MIME');root=ET.fromstring(b);urls=[e.text for e in root.findall('.//{*}loc')];check(bool(urls) and len(urls)==len(set(urls)),'sitemap nonempty and unique')
 check(all(u.startswith(canonical+'/') or u==canonical for u in urls),'sitemap canonical origin');check(not any(re.search(r'/(panel|login|sonuclar|sonuclarim|.*paylasim)(/|\?|$)',u) for u in urls),'sitemap excludes private routes')
 s,h,b=request(web+'/robots.txt');check(s==200 and 'Sitemap: '+canonical+'/sitemap.xml' in b,'robots and sitemap declaration')
 paths=['/','/kurumsal-sinav-degerlendirme','/lgs-sinav-degerlendirme','/yks-sinav-degerlendirme','/optik-form-degerlendirme','/sinav-sonuc-analizi','/hakkimizda','/yayinevleri']
 samples=[u for u in urls if '/cevap-anahtarlari/' in u][:1]+[u for u in urls if '/yayinevleri/' in u][:1]+[u for u in urls if '/blog/' in u][:1]
 paths+=list(dict.fromkeys(urllib.parse.urlparse(u).path for u in samples))
 for path in paths:
  s,h,b=request(web+path);d=HTML();d.feed(b);check(s==200 and len(d.canon)==1 and d.canon[0].rstrip('/')==(canonical+path).rstrip('/'),'public canonical '+path)
  check('noindex' not in d.robots,'public index policy '+path)
  if path=='/':
   nodes=[v for item in d.schemas for v in (item if isinstance(item,list) else [item])];check({'Organization','WebSite'}.issubset({v.get('@type') for v in nodes}),'home Organization and WebSite JSON-LD')
  if path.startswith('/cevap-anahtarlari/'):check(any(v.get('@type')=='LearningResource' for v in d.schemas if isinstance(v,dict)),'published key LearningResource')
 for path in ['/login','/panel','/sonuclar','/eposta-tercihleri','/pdf-paylasim/v201-public-probe','/dosya-paylasim/v201-public-probe']:
  s,h,b=request(web+path);d=HTML();d.feed(b);check('noindex' in d.robots and 'noindex' in h.get('x-robots-tag',''),'private shell noindex '+path)
 for path in ['/v201-nonexistent-probe','/blog/v201-nonexistent-probe','/cevap-anahtarlari/v201-nonexistent-probe','/yayinevleri/v201-nonexistent-probe','/blog?page=99999','/cevap-anahtarlari?page=99999']:
  s,h,b=request(web+path);check(s==404,'actual 404 '+path)
 s,h,b=request(web+'/araclar/pdf-tools.html');check(s==401,'PDF tool anonymous authorization preserved')
 if a.redirects:
  host=urllib.parse.urlparse(canonical).netloc
  for origin in ['http://'+host,'http://www.'+host,'https://www.'+host]:
   url=origin+'/cevap-anahtarlari?ks_release_probe=201';first=True;chain=[]
   for _ in range(4):
    s,h,b=request(url);chain.append(s)
    if s not in [301,302,307,308]:break
    if first:check(s in [301,308],'permanent initial redirect '+origin)
    first=False;url=urllib.parse.urljoin(url,h.get('location',''))
   check(url==canonical+'/cevap-anahtarlari?ks_release_probe=201' and s==200,'canonical HTTPS/www destination and query '+origin)
 else:skipped.append('edge redirects not exercised; add --redirects only for published public hosts')
 skipped.append('503 is not induced against production; use --local-outage-probe on the isolated test Web with only its test API stopped')
 print(json.dumps({'version':a.version,'sitemapUrls':len(urls),'checks':checks,'failures':failures,'skipped':skipped},ensure_ascii=False,indent=2));return bool(failures)
if __name__=='__main__':
 try:raise SystemExit(1 if main() else 0)
 except Exception as e:print(json.dumps({'error':type(e).__name__,'message':'Read-only verification could not complete; inspect HTTP/TLS/connectivity without printing private credentials.'}));raise SystemExit(1)
