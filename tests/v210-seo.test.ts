import test from 'node:test';import assert from 'node:assert/strict';
import {homeTitle,homeDescription,siteIdentity,structuredJson} from '../apps/web/lib/site-identity';
import {publicPageMetadata} from '../apps/web/lib/seo';
test('v210 brand identity uses spaced display name and existing HTTPS domain/logo with no invented business evidence',()=>{
 assert(homeTitle.startsWith('Kurumsal Sınav |'));assert(homeDescription.includes('Kurumsal Sınav'));
 assert.deepEqual(siteIdentity.map(s=>s['@type']),['Organization','WebSite']);assert(siteIdentity.every(s=>s.name==='Kurumsal Sınav'&&s.url==='https://kurumsalsinav.com'));
 assert.equal((siteIdentity[0] as any).logo.url,'https://kurumsalsinav.com/branding/kurumsal-sinav.svg');
 for(const s of siteIdentity)for(const k of ['aggregateRating','review','address','foundingDate','sameAs'])assert(!(k in s));
 assert(!structuredJson({text:'</script><script>'}).includes('<'));
 const m=publicPageMetadata({path:'/',title:homeTitle,description:homeDescription});assert.equal((m.openGraph as any).siteName,'Kurumsal Sınav');assert.equal((m.alternates as any).canonical,'/');
});
import {listingMetadata,seoPage,indexableSitemapUrl,breadcrumbData,privateSeoPaths} from '../apps/web/lib/seo-policy';
test('v210 canonical pagination is distinct while parameter filters remain noindex',()=>{
 const meta=listingMetadata('/yayinevleri/cap','Çap Cevap Anahtarları','Yayımlanmış anahtarlar.',2);
 assert.equal((meta.alternates as any).canonical,'/yayinevleri/cap?page=2');assert(String(meta.title).includes('Sayfa 2'));assert(!meta.robots);
 assert.deepEqual(listingMetadata('/cevap-anahtarlari','Anahtarlar','Açıklama',1,true).robots,{index:false,follow:true});
 for(const v of ['bad','0','-1','1.5','100001'])assert.equal(seoPage(v),1);
 const d=breadcrumbData([{name:'Ana sayfa',path:'/'},{name:'Katalog',path:'/cevap-anahtarlari'}]);assert.equal(d.itemListElement[1].position,2);assert.equal(d.itemListElement[1].item,'https://kurumsalsinav.com/cevap-anahtarlari');
});
test('v210 sitemap accepts canonical public URLs only and includes no fabricated dates',()=>{
 for(const path of ['/','/blog','/blog?page=2','/cevap-anahtarlari/lise-tyt-key123','/yayinevleri/cap'])assert(indexableSitemapUrl('https://kurumsalsinav.com'+path));
 for(const url of ['http://kurumsalsinav.com/','https://www.kurumsalsinav.com/','https://evil.invalid/blog','https://kurumsalsinav.com/panel','https://kurumsalsinav.com/sonuclar','https://kurumsalsinav.com/pdf-paylasim/secret','https://kurumsalsinav.com/araclar/tool.html','https://kurumsalsinav.com/blog?page=0','https://kurumsalsinav.com/blog?page=2&search=student','https://kurumsalsinav.com/blog#secret'])assert(!indexableSitemapUrl(url),url);
 assert(privateSeoPaths.includes('/pdf-paylasim/:path*'));assert(privateSeoPaths.includes('/eposta-tercihleri'));
});
import {serviceGuides} from '../apps/web/lib/service-guides';
test('v210 original service guides cover distinct intents with concrete limits and canonical sitemap coverage',()=>{
 assert.equal(serviceGuides.length,5);assert.equal(new Set(serviceGuides.map(g=>g.title)).size,5);assert.equal(new Set(serviceGuides.map(g=>g.description)).size,5);
 for(const g of serviceGuides){assert(g.sections.length>=4);assert(g.sections.every(s=>s.paragraphs.length>0));assert(g.sections.flatMap(s=>s.paragraphs).join(' ').length>1200);assert(indexableSitemapUrl('https://kurumsalsinav.com/'+g.slug));}
 const yks=serviceGuides.find(g=>g.slug==='yks-sinav-degerlendirme')!;const text=JSON.stringify(yks);for(const value of ['TYT','AYT','YDT','doğrulanmış değildir','ÖSYM','PDF'])assert(text.includes(value));
 const fmt=JSON.stringify(serviceGuides.find(g=>g.slug==='optik-form-degerlendirme'));assert(fmt.includes('JSON'));assert(fmt.includes('SEKONIC'));
});
import {googleVerification} from '../apps/web/lib/seo-policy';
test('v210 Search Console token is optional, bounded and never accepts markup',()=>{
 assert.equal(googleVerification(undefined),undefined);assert.equal(googleVerification('test-verification-token_123'),'test-verification-token_123');for(const value of ['<script>bad</script>','short','a'.repeat(201),'abc defghijkl'])assert.equal(googleVerification(value),undefined);
});
import robots from '../apps/web/app/robots';
test('v210 robots lets crawlers see noindex instead of treating robots as authorization',()=>{
 const value=robots();assert.equal(value.sitemap,'https://kurumsalsinav.com/sitemap.xml');assert.deepEqual(value.rules,[{userAgent:'*',allow:'/'}]);
});
import {NextRequest} from 'next/server';
import {publicSeoGate} from '../apps/web/lib/public-seo-gate';
test('v210 public SEO preflight returns actual missing status before streaming, and fails unavailable without credentials',async()=>{
 const original=globalThis.fetch;let calls=0;
 try{
  globalThis.fetch=async(_url,init)=>{calls++;assert.equal(init?.headers,undefined);return {status:404,ok:false} as Response;};
  const missing=await publicSeoGate(new NextRequest('http://localhost/blog/nonexistent'));assert.equal(missing.status,404);assert(missing.headers.get('x-middleware-rewrite')?.endsWith('/seo-resource-not-found'));
  assert.equal((await publicSeoGate(new NextRequest('http://localhost/cevap-anahtarlari'))).status,404);assert.equal(calls,2);
  globalThis.fetch=async()=>{throw Error('PRIVATE DATABASE DETAILS');};const failed=await publicSeoGate(new NextRequest('http://localhost/yayinevleri/cap'));assert.equal(failed.status,503);assert.equal(failed.headers.get('retry-after'),'15');assert(!(await failed.text()).includes('PRIVATE'));
  globalThis.fetch=async()=>({status:200,ok:true,json:async()=>({items:[],totalPages:1})}) as Response;
  assert.equal((await publicSeoGate(new NextRequest('http://localhost/cevap-anahtarlari?page=2'))).status,404);
 }finally{globalThis.fetch=original;}
});
