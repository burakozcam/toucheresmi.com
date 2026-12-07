import type {MetadataRoute} from 'next';
import {API_URL} from '../lib/api';
import {answerKeyPath} from '../lib/answer-key';
import {publisherPath,type PublisherPage} from '../lib/publisher-pages';
import {SITE_URL} from '../config/site';
export const dynamic='force-dynamic';
const date=(value:string)=>Number.isFinite(Date.parse(value))?new Date(value):undefined;
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const paths=['cevap-anahtarlari','sinav-degerlendir','sinav-takvimi','calisma-plani','pdf-duzenleyici','verilerinizin-guvenligi','blog','sinav-sozlugu','contact'];
 const staticPages:MetadataRoute.Sitemap=[{url:SITE_URL,changeFrequency:'weekly',priority:1},...paths.map(p=>({url:`${SITE_URL}/${p}`,changeFrequency:'monthly' as const,priority:.7}))];
 async function publishers():Promise<MetadataRoute.Sitemap>{try{const r=await fetch(`${API_URL}/api/publisher-pages`,{cache:'no-store',signal:AbortSignal.timeout(4000)});if(!r.ok)return[];const rows=await r.json() as PublisherPage[];return rows.map(p=>({url:SITE_URL+publisherPath(p),lastModified:date(p.logoUpdatedAt&&p.logoUpdatedAt>p.updatedAt?p.logoUpdatedAt:p.updatedAt),changeFrequency:'weekly',priority:.7}))}catch{return[]}}
 async function keys():Promise<MetadataRoute.Sitemap>{try{const r=await fetch(`${API_URL}/api/answer-key-index`,{cache:'no-store',signal:AbortSignal.timeout(4000)});if(!r.ok)return[];const rows=await r.json();return rows.map((p:any)=>({url:SITE_URL+answerKeyPath(p),lastModified:date(p.updatedAt),changeFrequency:'monthly',priority:.7}))}catch{return[]}}
 async function blog():Promise<MetadataRoute.Sitemap>{const rows:MetadataRoute.Sitemap=[];try{for(let page=1;page<=100;page++){const r=await fetch(`${API_URL}/api/blog?page=${page}`,{cache:'no-store',signal:AbortSignal.timeout(2500)});if(!r.ok)throw Error();const data=await r.json();for(const p of data.items)rows.push({url:`${SITE_URL}/blog/${p.id}`,lastModified:date(p.updatedAt),changeFrequency:'monthly',priority:.6});if(page>=data.pages)return rows}return rows}catch{return rows}}
 const [p,k,b]=await Promise.all([publishers(),keys(),blog()]);const campus=await fetch(`${API_URL}/api/campus/status`,{cache:'no-store',signal:AbortSignal.timeout(2500)}).then(async r=>r.ok&&(await r.json()).open===true).catch(()=>false);if(campus)staticPages.push({url:SITE_URL+'/kampus',changeFrequency:'monthly',priority:.5});return [...new Map([...staticPages,...p,...k,...b].map(row=>[row.url,row])).values()];
}
