"""Read-only, bounded public HTML/HTTP evidence. No accounts, forms, private URLs or cookies."""
import argparse,datetime,hashlib,json,re,time,urllib.request,urllib.error,urllib.parse,pathlib,concurrent.futures
from html.parser import HTMLParser
class Page(HTMLParser):
 def __init__(self):
  super().__init__();self.meta={};self.links=[];self.assets=[];self.headings={};self.title='';self.canon=[];self.schemas=[];self.scripts=[];self.ids=[];self.images=0;self.missingAlt=0;self.text=[];self.tag='';self.hidden=0;self.schema=False;self.buf=''
 def handle_starttag(self,t,a):
  d=dict(a)
  if d.get('id'):self.ids.append(d['id'])
  if t=='meta':self.meta[d.get('name',d.get('property','')).lower()]=d.get('content','')
  if t=='link' and d.get('rel')=='canonical':self.canon.append(d.get('href',''))
  if t=='a' and d.get('href'):self.links.append(d['href'])
  if t in ['script','link']:
   if d.get('src') or d.get('href'):self.assets.append(d.get('src',d.get('href')))
  if t in ['h1','h2','h3','title']:self.tag=t;self.buf=''
  if t=='script':self.schema=d.get('type')=='application/ld+json';self.script=''
  if t in ['script','style']:self.hidden+=1
  if t=='img':self.images+=1;self.missingAlt+=int('alt' not in d)
 def handle_data(self,d):
  if self.tag:self.buf+=d
  if self.schema:self.script+=d
  if not self.hidden and d.strip():self.text.append(d.strip())
 def handle_endtag(self,t):
  if t==self.tag:
   if t=='title':self.title=self.buf.strip()
   else:self.headings.setdefault(t,[]).append(self.buf.strip())
   self.tag=''
  if t=='script' and self.schema:
   try:self.schemas.append(json.loads(self.script))
   except:self.schemas.append({'parseError':True})
   self.schema=False
  if t in ['script','style']:self.hidden=max(0,self.hidden-1)
def read(url):
 start=time.perf_counter();result={'url':url,'checkedAt':datetime.datetime.now(datetime.timezone.utc).isoformat()}
 try:
  req=urllib.request.Request(url,headers={'User-Agent':'KurumsalSinav-SEO-ReadOnly-Audit/2.1 (+https://kurumsalsinav.com)','Accept':'text/html,application/xml,text/plain;q=0.9'})
  try:r=urllib.request.urlopen(req,timeout=18)
  except urllib.error.HTTPError as e:r=e
  result.update(status=r.status,finalUrl=r.url,headersMs=round((time.perf_counter()-start)*1000,2),headers={k:v for k,v in r.headers.items() if k.lower() in ['content-type','server','x-powered-by','x-robots-tag','location','cache-control','link']})
  raw=r.read(2*1024*1024+1);result['truncated']=len(raw)>2*1024*1024;raw=raw[:2*1024*1024];result['elapsedMs']=round((time.perf_counter()-start)*1000,2);result['bodyBytes']=len(raw);result['sha256']=hashlib.sha256(raw).hexdigest();body=raw.decode('utf-8','replace');return result,body
 except Exception as e:result['error']=type(e).__name__;return result,''
def inspect(result,body):
 if '<html' not in body.lower():
  if result['url'].endswith('robots.txt'):result['robotsText']=body[:12000]
  if 'sitemap' in result['url']:result['sitemapUrls']=re.findall(r'<loc>(.*?)</loc>',body)[:50000]
  return result
 p=Page();p.feed(body);text=' '.join(p.text);result.update(title=p.title,description=p.meta.get('description'),canonical=p.canon,robots=p.meta.get('robots'),openGraph={k:v for k,v in p.meta.items() if k.startswith('og:')},twitter={k:v for k,v in p.meta.items() if k.startswith('twitter:')},headings=p.headings,schemas=p.schemas,links=list(dict.fromkeys(p.links)),assets=list(dict.fromkeys(p.assets)),ids=p.ids,images=p.images,imagesMissingAlt=p.missingAlt,visibleTextLength=len(text),brandSpaced=text.count('Kurumsal Sınav'),brandJoined=text.count('KurumsalSınav'),hasNext=bool(re.search('/_next/|__next_f',body)),fingerprints={k:bool(re.search(v,body,re.I)) for k,v in {'bootstrap':'bootstrap','jquery':'jquery','laravel':'csrf-token|livewire|laravel','wordpress':'wp-content|wp-includes','next':'/_next/'}.items()})
 return result
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--base',required=True);ap.add_argument('--out',required=True);ap.add_argument('--discover',type=int,default=0);ap.add_argument('--routes',nargs='*',default=['/','/robots.txt','/sitemap.xml']);a=ap.parse_args();out=pathlib.Path(a.out);out.mkdir(parents=True,exist_ok=True);base=a.base.rstrip('/');results=[]
 def save(route):
  url=urllib.parse.urljoin(base+'/',route);r,b=read(url);name=hashlib.sha256(url.encode()).hexdigest()[:16];(out/(name+'.txt')).write_text(b);r['bodyFile']=name+'.txt';return inspect(r,b)
 for route in a.routes:results.append(save(route))
 if a.discover and results:
  domain=urllib.parse.urlparse(base).hostname;routes=[]
  for href in results[0].get('links',[]):
   u=urllib.parse.urlparse(urllib.parse.urljoin(base+'/',href))
   if u.hostname!=domain or u.path in ['/',''] or re.search(r'login|sonuc|sonuç|panel|uye|uye|hesap|paylas|register|logout|sepet|cart',u.path,re.I) or u.query or re.search(r'\.(?:pdf|jpg|png|svg|css|js)$',u.path):continue
   if u.path not in routes:routes.append(u.path)
  for route in routes[:a.discover]:results.append(save(route))
 (out/'audit.json').write_text(json.dumps({'base':base,'pages':results},ensure_ascii=False,indent=2));print(json.dumps({'base':base,'pages':len(results),'statuses':[p.get('status',p.get('error')) for p in results]},ensure_ascii=False))
