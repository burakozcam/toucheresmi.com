import BrandMark from "../brand-mark";
import {Suspense} from 'react';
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
export async function generateMetadata({ searchParams }: { searchParams: Params }): Promise<Metadata> {
  const params = await searchParams;
  const requestedPage = Number(queryValue(params.page) || 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage < 100000 ? requestedPage : 1;
  const filtered = ["search", "grade", "publisherId","educationLevel","examType"].some((key) => queryValue(params[key]).trim() !== "");
  const path = page > 1 && !filtered ? `/cevap-anahtarlari?page=${page}` : "/cevap-anahtarlari";
  const title = `${page > 1 ? `Sayfa ${page} · ` : ""}Deneme Sınavı Cevap Anahtarları`;
  const description = "1–12. sınıf deneme sınavı cevap anahtarlarını ve kazanım dosyalarını yayınevi, sınıf ve sınav adına göre inceleyin.";
  return { ...publicPageMetadata({ path, title, description }), ...(filtered ? { robots: { index: false, follow: true } } : {}) };
}
export default async function AnswerKeys({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  const value = (key: string) => typeof params[key] === "string" ? params[key] as string : "";
  const requestedPage = Number(value("page") || 1);
  const gradeSearch = /^(1[0-2]|[1-9])(?:\s*\.?\s*sınıf)?$/iu.exec(value("search").trim());
  const filters = { educationLevel:value("educationLevel"),examType:value("examType"),page: Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage < 100000 ? requestedPage : 1, publisherId: value("publisherId"), grade: value("grade") || gradeSearch?.[1] || "", search: gradeSearch ? "" : value("search").slice(0, 200) };
  const query = new URLSearchParams({...(filters.educationLevel?{educationLevel:filters.educationLevel}:{}),...(filters.examType?{examType:filters.examType}:{}),page: String(filters.page), limit: "30", ...(filters.publisherId ? { publisherId: filters.publisherId } : {}), ...(filters.grade ? { grade: filters.grade } : {}), ...(filters.search ? { search: filters.search } : {}) });
  return <main className="public-answer-page publication-library"><header className="landing-header answer-header"><Link className="brand" href="/"><BrandMark/><span>kurumsalsinav.com</span></Link><nav className="header-actions"><Link href="/">Ana Sayfa</Link><ThemeToggle/><Link className="button button-navy" href="/login">Giriş Yap</Link></nav></header><section className="catalog-heading"><h1>Cevap Anahtarları</h1></section><CatalogSearch initialSearch={filters.search} publisherId={filters.publisherId} grade={filters.grade} educationLevel={filters.educationLevel} examType={filters.examType}/><Suspense fallback={<section className="catalog-loading"><ListSkeleton label="Sınav ve yayınevi listeleri yükleniyor" rows={5}/></section>}><CatalogContent filters={filters} query={query.toString()}/></Suspense><SiteFooter/></main>;
}
async function CatalogContent({filters,query}:{filters:{page:number;publisherId:string;grade:string;search:string;educationLevel?:string;examType?:string};query:string}){
  const [keys, publishers] = await Promise.allSettled([
    fetch(`${API_URL}/api/answer-keys?${query}`, { cache: "no-store", signal: AbortSignal.timeout(8000) }).then(async (r) => { if (!r.ok) throw new Error("Cevap anahtarları şu anda yüklenemiyor. Lütfen tekrar deneyin."); const data=await r.json();if(!Array.isArray(data?.items))throw new Error("Cevap anahtarları şu anda yüklenemiyor.");return data as {items:AnswerKeyRecord[];totalPages:number}; }),
    fetch(`${API_URL}/api/publishers`, { cache: "no-store", signal: AbortSignal.timeout(8000) }).then(async (r) => {if(!r.ok)throw new Error("Yayınevleri yüklenemedi.");const rows=await r.json();if(!Array.isArray(rows))throw new Error("Yayınevleri yüklenemedi.");return rows as Publisher[];}),
  ]);
  const items = keys.status === "fulfilled" && Array.isArray(keys.value.items) ? keys.value.items : [];
  const list = { "@context": "https://schema.org", "@type": "CollectionPage", name: "Deneme Sınavı Cevap Anahtarları", url: `${SITE_URL}/cevap-anahtarlari`, mainEntity: { "@type": "ItemList", itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: (filters.page - 1) * 30 + index + 1, name: `${item.publisher.name} ${answerKeyLevel(item)} ${item.examName} Cevap Anahtarı`, url: `${SITE_URL}${answerKeyPath(item)}` })) } };
  return <><PublicAnswerKeysPage key={JSON.stringify(filters)} initialItems={items} initialPublishersLoaded={publishers.status === "fulfilled"} initialPublishers={publishers.status === "fulfilled" && Array.isArray(publishers.value) ? publishers.value : []} initialPages={keys.status === "fulfilled" ? keys.value.totalPages : 1} initialError={keys.status === "rejected" ? "Cevap anahtarları şu anda yüklenemiyor. Lütfen tekrar deneyin." : ""} filters={filters} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(list).replace(/</g, "\\u003c") }} /></>;
}
