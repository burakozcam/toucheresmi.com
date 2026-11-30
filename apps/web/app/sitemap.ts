import type { MetadataRoute } from "next";
import { API_URL } from "../lib/api";
import { answerKeyPath } from "../lib/answer-key";
import {publisherPath,type PublisherPage} from "../lib/publisher-pages";
import { SITE_URL } from "../config/site";

type SitemapAnswerKey = { id: string; publisher: { name: string }; examName: string; grade: number; publishedAt: string; updatedAt:string };

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/cevap-anahtarlari`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/sinav-degerlendir`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/sinav-takvimi`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/calisma-plani`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/pdf-duzenleyici`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/verilerinizin-guvenligi`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/blog`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/contact`, changeFrequency: "monthly", priority: 0.5 },
  ];
  let publisherEntries:MetadataRoute.Sitemap=[];
  try{const r=await fetch(`${API_URL}/api/publisher-pages`,{cache:"no-store",signal:AbortSignal.timeout(8000)});if(r.ok){const rows=await r.json() as PublisherPage[];publisherEntries=rows.map(p=>({url:SITE_URL+publisherPath(p),lastModified:new Date(Math.max(Date.parse(p.updatedAt),Date.parse(p.logoUpdatedAt??p.updatedAt))),changeFrequency:'weekly',priority:.7}));}}catch{}
  try {
  const firstResponse = await fetch(`${API_URL}/api/answer-key-index`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!firstResponse.ok) throw new Error(`Cevap anahtarı site haritası yüklenemedi (${firstResponse.status}).`);
  const items = await firstResponse.json() as SitemapAnswerKey[];
  const entries = items.map((item) => {
    return {
      url: `${SITE_URL}${answerKeyPath(item)}`,
      lastModified: new Date(item.updatedAt),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    };
  });
  const blogEntries: MetadataRoute.Sitemap=[];
  // Bounded traversal; unavailable blog service never hides the rest of the sitemap.
  try{for(let page=1;page<=100;page++){const r=await fetch(`${API_URL}/api/blog?page=${page}`,{cache:"no-store",signal:AbortSignal.timeout(4000)});if(!r.ok)break;const d=await r.json();for(const p of d.items)blogEntries.push({url:`${SITE_URL}/blog/${p.id}`,lastModified:new Date(p.updatedAt),changeFrequency:"monthly",priority:.6});if(page>=d.pages)break;}}catch{}
  return [...staticPages, ...publisherEntries, ...entries, ...blogEntries];
  } catch (error) {
    console.error("Dinamik site haritası alınamadı", error instanceof Error ? error.message : "Bağlantı hatası");
    return [...staticPages,...publisherEntries];
  }
}
