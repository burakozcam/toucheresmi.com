import BrandMark from "../brand-mark";
import {Suspense,cache} from 'react';
import {notFound} from 'next/navigation';
import Link from 'next/link';
import ThemeToggle from '../theme-toggle';
import SiteFooter from '../site-footer';
import CatalogSearch from './search';
import ListSkeleton from '../list-skeleton';
import PublicAnswerKeysPage from "./library";
import type { AnswerKeyRecord, Publisher } from "./library";
import { API_URL } from "../../lib/api";
import { SITE_URL } from "../../config/site";
import { answerKeyPath,answerKeyLevel } from "../../lib/answer-key";
import type { Metadata } from "next";
import { publicPageMetadata } from "../../lib/seo";

export const dynamic = "force-dynamic";
type Params = Promise<Record<string, string | string[] | undefined>>;
const queryValue = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] ?? "" : value ?? "";
function catalogState(params:Record<string,string|string[]|undefined>){
  const value = (key: string) => typeof params[key] === "string" ? params[key] as string : "";
  const requestedPage = Number(value("page") || 1);
  const gradeSearch = /^(1[0-2]|[1-9])(?:\s*\.?\s*sınıf)?$/iu.exec(value("search").trim());
  const filters = { dateFrom:value("dateFrom"),dateTo:value("dateTo"),educationLevel:value("educationLevel"),examType:value("examType"),page: Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage < 100000 ? requestedPage : 1, publisherId: value("publisherId"), grade: value("grade") || gradeSearch?.[1] || "", search: gradeSearch ? "" : value("search").slice(0, 200) };
  return filters;
}
const getCatalog=cache(async(query:string)=>{const r=await fetch(`${API_URL}/api/answer-keys?${query}`,{cache:'no-store',signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('Cevap anahtarları şu anda yüklenemiyor.');const data=await r.json();if(!Array.isArray(data?.items))throw Error('Cevap anahtarları şu anda yüklenemiyor.');return data as {items:AnswerKeyRecord[];totalPages:number};});
export async function generateMetadata({searchParams}:{searchParams:Params}):Promise<Metadata>{
 const params=await searchParams,filters=catalogState(params),page=filters.page;
 const filtered=['search','grade','publisherId','educationLevel','examType','dateFrom','dateTo'].some(k=>queryValue(params[k]).trim()!=='');
 if(page>1){const query=new URLSearchParams({...(filters.dateFrom?{dateFrom:filters.dateFrom}:{}),...(filters.dateTo?{dateTo:filters.dateTo}:{}),...(filters.educationLevel?{educationLevel:filters.educationLevel}:{}),...(filters.examType?{examType:filters.examType}:{}),page:String(page),limit:'30',...(filters.publisherId?{publisherId:filters.publisherId}:{}),...(filters.grade?{grade:filters.grade}:{}),...(filters.search?{search:filters.search}:{})});const data=await getCatalog(query.toString());if(page>data.totalPages)notFound();}
 const path=page>1&&!filtered?`/cevap-anahtarlari?page=${page}`:'/cevap-anahtarlari';
 return {...publicPageMetadata({path,title:`${page>1?`Sayfa ${page} · `:''}Deneme Sınavı Cevap Anahtarları`,description:'5–12. sınıf, mezun, LGS, TYT, AYT ve YDT deneme cevap anahtarlarını yayınevi, kitapçık ve sınav bilgileriyle bulun.'}),...(filtered?{robots:{index:false,follow:true}}:{})};
}
export default async function AnswerKeys({searchParams}:{searchParams:Params}){
 const filters=catalogState(await searchParams);
  const query = new URLSearchParams({...(filters.dateFrom?{dateFrom:filters.dateFrom}:{}),...(filters.dateTo?{dateTo:filters.dateTo}:{}),...(filters.educationLevel?{educationLevel:filters.educationLevel}:{}),...(filters.examType?{examType:filters.examType}:{}),page: String(filters.page), limit: "30", ...(filters.publisherId ? { publisherId: filters.publisherId } : {}), ...(filters.grade ? { grade: filters.grade } : {}), ...(filters.search ? { search: filters.search } : {}) });
  return <main className="public-answer-page publication-library"><header className="landing-header answer-header"><Link className="brand" href="/"><BrandMark/><span>kurumsalsinav.com</span></Link><nav className="header-actions"><Link href="/">Ana Sayfa</Link><ThemeToggle/><Link className="button button-navy" href="/login">Giriş Yap</Link></nav></header><section className="catalog-heading"><h1>Cevap Anahtarları</h1></section><CatalogSearch initialSearch={filters.search} publisherId={filters.publisherId} grade={filters.grade} educationLevel={filters.educationLevel} examType={filters.examType} dateFrom={filters.dateFrom} dateTo={filters.dateTo}/><Suspense fallback={<section className="catalog-loading"><ListSkeleton label="Sınav ve yayınevi listeleri yükleniyor" rows={5}/></section>}><CatalogContent filters={filters} query={query.toString()}/></Suspense><section className="answer-detail"><h2>LGS, YKS ve sınıf denemelerinin cevap anahtarları</h2><p>5–8. sınıf için LGS / Ortaokul, 9–12. sınıf ve mezun için YKS / Lise kademesini seçin. Lise genel, TYT, AYT ve YDT farklı sınav türleridir. Sınıf bilgisi tek başına sınav türünü belirlemez.</p><p>Yayınevi, sınav adı, deneme numarası ve kitapçığı birlikte kontrol edin. Tarihi bilinmeyen sınavlar da katalogda bulunabilir; bunlara tahmini tarih atanmaz. Yalnız yayımlanmış ve erişime açık kayıtlar gösterilir.</p><ul><li><Link href="/cevap-anahtarlari?educationLevel=MIDDLE">LGS / Ortaokul cevap anahtarları</Link></li><li><Link href="/cevap-anahtarlari?educationLevel=HIGH&examType=TYT">TYT cevap anahtarları</Link></li><li><Link href="/cevap-anahtarlari?educationLevel=HIGH&examType=AYT">AYT cevap anahtarları</Link></li><li><Link href="/cevap-anahtarlari?educationLevel=HIGH&examType=YDT">YDT cevap anahtarları</Link></li><li><Link href="/yayinevleri">Yayınevi dizini</Link></li></ul><p><Link href="/optik-form-degerlendirme">Optik format seçimini öğrenin</Link> · <Link href="/sinav-sonuc-analizi">Öğrenci sonuçlarına erişim ve net analizi</Link></p></section><SiteFooter/></main>;
}
async function CatalogContent({filters,query}:{filters:{page:number;publisherId:string;grade:string;search:string;educationLevel?:string;examType?:string};query:string}){
  const [keys, publishers] = await Promise.allSettled([
    getCatalog(query),
    fetch(`${API_URL}/api/publishers`, { cache: "no-store", signal: AbortSignal.timeout(8000) }).then(async (r) => {if(!r.ok)throw new Error("Yayınevleri yüklenemedi.");const rows=await r.json();if(!Array.isArray(rows))throw new Error("Yayınevleri yüklenemedi.");return rows as Publisher[];}),
  ]);
  const items = keys.status === "fulfilled" && Array.isArray(keys.value.items) ? keys.value.items : [];
  const list = { "@context": "https://schema.org", "@type": "CollectionPage", name: "Deneme Sınavı Cevap Anahtarları", url: `${SITE_URL}/cevap-anahtarlari`, mainEntity: { "@type": "ItemList", itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: (filters.page - 1) * 30 + index + 1, name: `${item.publisher.name} ${answerKeyLevel(item)} ${item.examName} Cevap Anahtarı`, url: `${SITE_URL}${answerKeyPath(item)}` })) } };
  return <><PublicAnswerKeysPage key={JSON.stringify(filters)} initialItems={items} initialPublishersLoaded={publishers.status === "fulfilled"} initialPublishers={publishers.status === "fulfilled" && Array.isArray(publishers.value) ? publishers.value : []} initialPages={keys.status === "fulfilled" ? keys.value.totalPages : 1} initialError={keys.status === "rejected" ? "Cevap anahtarları şu anda yüklenemiyor. Lütfen tekrar deneyin." : ""} filters={filters} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(list).replace(/</g, "\\u003c") }} /></>;
}
