import Link from 'next/link';
import type { Metadata } from "next";
import ToolsDashboard from "../tools-dashboard";
import SiteFooter from "../site-footer";
import { SITE_URL } from "../../config/site";
import { pdfToolCatalog } from "./tool-catalog";
import {pdfGuides} from '../../lib/pdf-guides';

const pageTitle = "PDF Araçları: Birleştir, Böl ve Dönüştür";
const pageDescription = "Çevrimiçi PDF birleştirme, bölme ve düzenleme; PDF–Excel ve PDF–görsel dönüşümü, resim kırpma ve boyutlandırma araçları. Kullanım için giriş gerekir.";

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: { canonical: "/pdf-duzenleyici" },
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: "Kurumsal Sınav",
    title: pageTitle,
    description: pageDescription,
    url: "/pdf-duzenleyici",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Kurumsal Sınav PDF ve görsel araçları" }],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: pageDescription,
    images: ["/opengraph-image"],
  },
};

const structuredData = [
  {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: pageTitle,
    description: pageDescription,
    url: `${SITE_URL}/pdf-duzenleyici`,
    inLanguage: "tr-TR",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: pdfToolCatalog.length,
      itemListElement: pdfToolCatalog.map((tool, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Thing",
          name: tool.title,
          description: tool.seoDescription,
          url: `${SITE_URL}/pdf-duzenleyici#pdf-tool-${tool.id}`,
        },
      })),
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Ana sayfa", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "PDF araçları", item: `${SITE_URL}/pdf-duzenleyici` },
    ],
  },
];

export default function PdfEditorPage() {
  return (
    <div className="public-answer-page">
      <ToolsDashboard />
      <section className="pdf-tools-seo" aria-labelledby="pdf-tools-seo-title">
        <h2 id="pdf-tools-seo-title">PDF, belge ve görsel düzenleme araçları</h2>
        <p>PDF ve görsel dosyalarınızı tarayıcıda düzenleyin, dönüştürün ve dışa aktarın. Araçları kullanmak için uygun bir hesapla giriş yapmanız gerekir.</p>
        <nav aria-label="PDF kullanım rehberleri"><h3>PDF araçlarını kullanma rehberleri</h3><ul>{pdfGuides.map(g=><li key={g.slug}><Link href={'/pdf-araclari/'+g.slug}>{g.title}</Link></li>)}</ul></nav>
        <div className="pdf-tools-seo-group">
          <h3>PDF ve belge araçları</h3>
          <div className="pdf-tools-seo-grid">
            {pdfToolCatalog.filter((tool) => tool.group === "pdf").map((tool) => (
              <article id={`pdf-tool-${tool.id}`} key={tool.id}>
                <h4>{tool.title}</h4>
                <p>{tool.seoDescription}</p>
              </article>
            ))}
          </div>
        </div>
        <div className="pdf-tools-seo-group">
          <h3>Görsel araçları</h3>
          <div className="pdf-tools-seo-grid">
            {pdfToolCatalog.filter((tool) => tool.group === "image").map((tool) => (
              <article id={`pdf-tool-${tool.id}`} key={tool.id}>
                <h4>{tool.title}</h4>
                <p>{tool.seoDescription}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <p><Link href="/optik-form-degerlendirme">Optik TXT ve FMT dosyalarının farkını öğrenin</Link></p><SiteFooter />
    </div>
  );
}
