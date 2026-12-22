import Breadcrumbs from '../../breadcrumbs';
import {answerKeyLevel} from '../../../lib/answer-key';
import ExamPublisherLogo from "../../exam-publisher-logo";
import {Illustration} from '../../experience';
import BrandMark from "../../brand-mark";
import UiIcon from "../../ui-icon";
import PublisherLogo from "../../publisher-logo";
import CatalogReturn from "../catalog-return";
import AnswerPdfOptions from "../../answer-pdf-options";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { API_URL } from "../../../lib/api";
import { answerKeyPath,answerKeyTitle } from "../../../lib/answer-key";
import { SITE_NAME, SITE_URL } from "../../../config/site";
import ThemeToggle from "../../theme-toggle";
import ExamCover from "../../exam-cover";
import SiteFooter from "../../site-footer";
import { cache } from "react";

type AnswerKeyDetails = {
  coverImage?:string|null;examDate?:string|null;
  questionCount?:number;lessonCount?:number;booklets?:string[];
  id: string;
  grade: number;educationLevel?:string;examType?:string|null;gradeLevels?:number[];
  examName: string;
  publishedAt: string;
  publisher: { id: string; name: string;publicSlug?:string;logo?:{updatedAt:string}|null };
  files: Array<{ id: string; category: "ANSWER_KEY" | "LEARNING_OUTCOMES"; generated?:boolean; originalFileName: string }>;
};

const getAnswerKey = cache(async (id: string): Promise<AnswerKeyDetails | null> => {
  const response = await fetch(`${API_URL}/api/answer-keys/${encodeURIComponent(id)}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Cevap anahtarı yüklenemedi (${response.status}).`);
  return response.json() as Promise<AnswerKeyDetails>;
});

function descriptionFor(item: AnswerKeyDetails) {
  return `${answerKeyTitle(item)}${item.booklets?.length?` (${item.booklets.join(', ')} kitapçıkları)`:''}.${item.questionCount?` ${item.questionCount} aktif soru.`:''} ${item.files.some(f=>f.category==='LEARNING_OUTCOMES')?'Cevap anahtarını ve yayımlanmış kazanım dosyasını inceleyin.':'Yayımlanmış sınav bilgilerini ve indirme seçeneklerini inceleyin.'}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const separator = slug.lastIndexOf("-");
  if (separator < 1) notFound();
  const item = await getAnswerKey(slug.slice(separator + 1));
  if (!item) notFound();
  const title = answerKeyTitle(item);
  const description = descriptionFor(item);
  const canonical = answerKeyPath(item);
  return {
    title:{absolute:`${title} | Kurumsal Sınav`},
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      title,
      description,
      url: canonical,
      siteName: SITE_NAME,
      publishedTime: item.publishedAt,
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Kurumsal Sınav' }],
    },
    twitter: { card: "summary_large_image", title, description, images: ['/opengraph-image'] },
  };
}

export default async function AnswerKeyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const separator = slug.lastIndexOf("-");
  if (separator < 1) notFound();
  const item = await getAnswerKey(slug.slice(separator + 1));
  if (!item) notFound();

  const canonicalPath = answerKeyPath(item);
  if (slug !== canonicalPath.slice(canonicalPath.lastIndexOf("/") + 1)) permanentRedirect(canonicalPath);
  let related: AnswerKeyDetails[] = [];
  try {
    const response = await fetch(`${API_URL}/api/answer-keys?publisherId=${encodeURIComponent(item.publisher.id)}&${item.educationLevel==='HIGH'?'educationLevel=HIGH'+(item.examType?'&examType='+encodeURIComponent(item.examType):''):'grade='+item.grade}&limit=5`, { cache: "no-store", signal: AbortSignal.timeout(4000) });
    if (response.ok) { const data = await response.json(); if (Array.isArray(data.items)) related = data.items.filter((entry: AnswerKeyDetails) => entry.id !== item.id).slice(0, 4); }
  } catch { /* Keep downloads available when recommendations are unavailable. */ }
  const answerFile = item.files.find(file=>file.category==="ANSWER_KEY"&&file.generated)??item.files.find(file=>file.category==="ANSWER_KEY"&&/\.pdf$/i.test(file.originalFileName))??item.files.find(file=>file.category==="ANSWER_KEY");
  const learningFile = item.files.find((file) => file.category === "LEARNING_OUTCOMES");
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: answerKeyTitle(item),
    description: descriptionFor(item),
    inLanguage: "tr",
    datePublished: item.publishedAt,
    learningResourceType: "Answer key",
    url: `${SITE_URL}${canonicalPath}`,
    image: `${SITE_URL}/opengraph-image`,
    isAccessibleForFree: true,
    educationalLevel: `${answerKeyLevel(item)}`,
    provider: { "@type": "Organization", name: item.publisher.name },
  };

  return (
    <main className="public-answer-page answer-detail-page">
      <header className="landing-header answer-header">
        <Link className="brand" href="/" aria-label="Kurumsal Sınav ana sayfa">
          <BrandMark/>
          <span>kurumsal<span className="brand-light">sinav.com</span></span>
        </Link>
        <nav className="header-actions" aria-label="Ana menü">
          <CatalogReturn/>
          <ThemeToggle/><Link className="button button-navy" href="/login">Giriş Yap</Link>
        </nav>
      </header>
      <article className="answer-detail"><Breadcrumbs items={[{name:"Ana sayfa",path:"/"},{name:"Cevap anahtarları",path:"/cevap-anahtarlari"},{name:answerKeyTitle(item),path:canonicalPath}]}/>
        <p className="hero-tag">YAYIMLANMIŞ CEVAP ANAHTARI</p>
        {item.coverImage&&<img className="detail-cover" src={item.coverImage} alt={`${item.examName} kapağı`} width="225" height="300"/>}<div className="ks-route-intro"><div><h1>{answerKeyTitle(item)}</h1></div><ExamPublisherLogo publisher={item.publisher} fallback={<Illustration name="exam"/>}/></div>
        {item.educationLevel!=='HIGH'&&<AnswerPdfOptions key={item.id} id={item.id} name={item.examName} booklets={item.booklets}/>}
        {item.educationLevel==='HIGH'&&<p><a className="button button-navy" href={`${API_URL}/api/high-school-answer-keys/${item.id}/excel`}>Cevap anahtarı ve kazanımları indir (Excel)</a></p>}<dl className="answer-exam-facts"><div><dt>Yayınevi</dt><dd>{item.publisher.name}</dd></div><div><dt>Sınıf</dt><dd>{answerKeyLevel(item)}</dd></div><div><dt>Sınav</dt><dd>{item.examName}</dd></div>{item.questionCount!==undefined&&<div><dt>Aktif soru sayısı / kitapçık</dt><dd>{item.questionCount}</dd></div>}{item.lessonCount!==undefined&&<div><dt>Ders sayısı</dt><dd>{item.lessonCount}</dd></div>}{!!item.booklets?.length&&<div><dt>Kitapçık</dt><dd>{item.booklets.join(' / ')}</dd></div>}{item.examDate?<div><dt>Sınav tarihi</dt><dd>{new Date(item.examDate).toLocaleDateString('tr-TR',{timeZone:'Europe/Istanbul'})}</dd></div>:item.educationLevel==='HIGH'?<div><dt>Sınav tarihi</dt><dd>Belirtilmedi</dd></div>:null}</dl><p className="answer-detail-meta">Yayın tarihi: {new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" }).format(new Date(item.publishedAt))}</p>
        <p className="answer-detail-description">{descriptionFor(item)}</p>
        <nav aria-label="İlgili sınav içerikleri"><ul>
          {item.publisher.publicSlug&&<li><Link href={'/yayinevleri/'+encodeURIComponent(item.publisher.publicSlug)}>{item.publisher.name} yayınevinin diğer denemeleri</Link></li>}
          <li><Link href={'/cevap-anahtarlari?'+new URLSearchParams(item.educationLevel==='HIGH'?{educationLevel:'HIGH',...(item.examType?{examType:item.examType}:{})}:{grade:String(item.grade)})}>{item.educationLevel==='HIGH'?item.examType||'Lise':item.grade+'. sınıf'} cevap anahtarları</Link></li>
          <li><Link href="/net-hesaplama">Doğru ve yanlışlarınızdan net hesaplayın</Link></li>
          <li><Link href="/sinav-sozlugu/kitapcik-turu">Kitapçık türünü kontrol etme rehberi</Link></li>
        </ul></nav>
        <div className="download-actions">
          {answerFile && <a className="button button-navy" href={`${API_URL}/api/answer-key-files/${answerFile.id}`} target="_blank" rel="noreferrer">Cevap Anahtarını İndir</a>}
          {learningFile && <a className="button button-quiet" href={`${API_URL}/api/answer-key-files/${learningFile.id}`} target="_blank" rel="noreferrer">Kazanım Dosyasını İndir</a>}
        </div>
        <section><h2>Bu cevap anahtarını nasıl kullanmalısınız?</h2><p>{item.publisher.name} yayınevinin bu kaydını, elinizdeki {item.examName} denemesi ve {answerKeyLevel(item)} kapsamıyla karşılaştırın. Kitapçığınızı kontrol edin; A/B soru sıralarının aynı olduğu varsayılmaz. Tarih belirtilmemişse yalnız tarihe göre eşleştirme yapmayın.</p><p>İndirilen anahtar öğrenci sonucu değildir. Net hesabı, seçilen değerlendirme kuralına ve kaynak cevaplarına dayanır. Kazanım bilgisi yalnız belgede mevcutsa kullanılabilir.</p><p><Link href={item.educationLevel==='HIGH'?'/yks-sinav-degerlendirme':'/lgs-sinav-degerlendirme'}>İlgili değerlendirme rehberini okuyun</Link> · <Link href="/sinav-sonuc-analizi">Net ve kazanım sonuçlarını yorumlayın</Link></p></section>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      {item.educationLevel!=='HIGH'&&<section className="evaluation-promo"><div><h2>Cevaplarından bir karne oluştur.</h2><p>Excel şablonunu doldur, doğru ve yanlışlarını kontrol et; öğrenci ve şube sonuçlarını al.</p></div><Link className="button button-navy" href="/sinav-degerlendir">Sınav Değerlendir <UiIcon name="arrow-right"/></Link></section>}
      {related.length > 0 && <section className="related-exams"><div className="catalog-section-title"><h2>Aynı yayınevinden diğer denemeler</h2><Link href={`/cevap-anahtarlari?publisherId=${encodeURIComponent(item.publisher.id)}`}>Yayınevi kataloğu <UiIcon name="arrow-right"/></Link></div><div className="book-showcase">{related.map(exam => <Link className="showcase-book" href={answerKeyPath(exam)} key={exam.id}><ExamCover item={exam}/><strong>{exam.examName}</strong><span>{answerKeyLevel(exam)} · {exam.publisher.name}</span></Link>)}</div></section>}
      <SiteFooter />
    </main>
  );
}
