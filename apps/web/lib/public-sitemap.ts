import type {MetadataRoute} from 'next';
import {staticSitemapPaths,educationSitemapPaths,indexableSitemapUrl} from './seo-policy';
import {educationUpdatedAt} from './education-content';
import {API_URL} from './api';
import {answerKeyPath} from './answer-key';
import {publisherPath,type PublisherPage} from './publisher-pages';
import {SITE_URL} from '../config/site';
type Entry=MetadataRoute.Sitemap[number];
const date=(value:unknown)=>typeof value==='string'&&Number.isFinite(Date.parse(value))&&Date.parse(value)<=Date.now()?new Date(value):undefined;
// A failed dependency must not turn a published catalogue into an empty 200 sitemap.
export async function publicSitemap():Promise<MetadataRoute.Sitemap>{
 async function get(path:string){const r=await fetch(API_URL+path,{cache:'no-store',signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('Sitemap dependency unavailable');return r.json();}
 const array=(value:unknown):any[]=>{if(!Array.isArray(value))throw Error('Invalid sitemap catalogue');return value;};
 const staticPages:Entry[]=staticSitemapPaths.map(p=>({url:p==='/'?SITE_URL:SITE_URL+p,...(educationSitemapPaths.includes(p)?{lastModified:new Date(educationUpdatedAt)}:{})}));
 async function blogs():Promise<Entry[]>{
  const rows:Entry[]=[];
  for(let page=1;page<=100;page++){
   const data=await get('/api/blog?page='+page);
   if(!Number.isSafeInteger(data.pages)||data.pages<0||data.pages>100)throw Error('Invalid blog pagination');
   if(page>1)rows.push({url:SITE_URL+'/blog?page='+page});
   for(const p of array(data.items))rows.push({url:SITE_URL+'/blog/'+encodeURIComponent(p.id),lastModified:date(p.updatedAt)});
   if(page>=data.pages)return rows;
  }
  throw Error('Incomplete sitemap');
 }
 const [publishers,keys,blog,schedules,store,campus]=await Promise.all([
  get('/api/publisher-pages'),get('/api/answer-key-index'),blogs(),get('/api/exam-schedule'),get('/api/store/status'),get('/api/campus/status'),
 ]);
 const rows:Entry[]=[...staticPages,
  ...array(publishers).map((p:PublisherPage)=>({url:SITE_URL+publisherPath(p),lastModified:date(p.logoUpdatedAt&&p.logoUpdatedAt>p.updatedAt?p.logoUpdatedAt:p.updatedAt)})),
  ...array(keys).map(p=>({url:SITE_URL+answerKeyPath(p),lastModified:date(p.updatedAt)})),
  ...blog,...array(schedules).map(p=>({url:SITE_URL+'/sinav-takvimi/'+encodeURIComponent(p.id),lastModified:date(p.updatedAt)})),
 ];
 if(store.open===true){const products=await get('/api/store/products?page=1');if(array(products.items).length)rows.push({url:SITE_URL+'/magaza'});}
 if(campus.open===true)rows.push({url:SITE_URL+'/kampus'});
 if(rows.some(r=>!indexableSitemapUrl(r.url)))throw Error('Invalid canonical sitemap URL');
 return [...new Map(rows.map(row=>[row.url,row])).values()];
}
const escapeXml=(s:string)=>s.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]!));
export function sitemapXml(rows:MetadataRoute.Sitemap){return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+rows.map(row=>'<url><loc>'+escapeXml(row.url)+'</loc>'+(row.lastModified?'<lastmod>'+escapeXml(new Date(row.lastModified).toISOString())+'</lastmod>':'')+'</url>').join('')+'</urlset>';}
