import HomeHelp from './home-help';
import ChristmasVisitor from './christmas-visitor';
import {OpticalStory,StudentStory,InstitutionStory} from './home-scenes';
import glossary from '../lib/exam-glossary.json';
import {homePublic} from "../lib/home-public-cache";

import UiIcon from "./ui-icon";
import HomeSearch from "./home-search";
import TurkishFlag from "./turkish-flag";
import type { Metadata } from "next";
import {Suspense} from "react";
import Link from "next/link";

import ExamCover from "./exam-cover";
import PublisherGrid from "./publisher-grid";
import type {PublisherPage} from "../lib/publisher-pages";
import { HomeEffects } from "./home-motion";
import ThemeToggle from "./theme-toggle";
import SiteFooter from "./site-footer";
import BlogPreview from "./blog-preview";
import { answerKeyPath } from "../lib/answer-key";
import CampusCallout from "./campus-callout";
import "./home-campus.css";
import type { AnswerKeyRecord } from "./cevap-anahtarlari/library";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { absolute: "KurumsalSınav | Ölçme ve Değerlendirme Sistemi" },
  description: "Denemeni bul, cevap anahtarlarını incele, sınav sonucunu öğren. Öğrenciler için başarı takibi, kurumlar için profesyonel optik değerlendirme.",
  alternates: { canonical: "/" },
  openGraph: { title: "Sınava girdin. Şimdi sıra sonuçlarda!", description: "Cevap anahtarını kontrol et, sınav sonucunu görüntüle.", url: "/" },
};
async function StoreLink(){
  const status=await homePublic<{open:boolean}>("/api/store/status");
  return status?.open?<Link className="header-link" href="/magaza">Mağaza</Link>:null;
}
async function HomePublishers(){
  const data=await homePublic<PublisherPage[]>("/api/publisher-pages?withLogo=true");
  return <PublisherGrid publishers={Array.isArray(data)?data:[]}/>;
}
async function RecentExams(){
  const keys=await homePublic<{items:AnswerKeyRecord[]}>("/api/answer-keys?limit=10&page=1");
  const items=Array.isArray(keys?.items)?keys.items:[];
  return <section className="home-exams" aria-labelledby="recent-title"><div className="home-section-top"><div><p className="hero-tag">DENEMEDEN SONRAKİ İLK DURAK</p><h2 id="recent-title">Yeni sınavlar.<br /><span>Aradığın cevaplar.</span></h2></div><Link className="text-link" href="/cevap-anahtarlari">Kütüphaneyi keşfet <UiIcon name="arrow"/></Link></div><div className="book-showcase home-books" tabIndex={0} role="region" aria-label="Son eklenen sınavlar, yatay kaydırılabilir">{items.map(item => <Link href={answerKeyPath(item)} key={item.id} className="showcase-book"><ExamCover item={item}/><span>{item.publisher.name} · {item.grade}. Sınıf</span><strong>{item.examName}</strong><em>Cevap anahtarına git <UiIcon name="arrow"/></em></Link>)}</div>{!items.length && <p className="home-empty">{keys ? "Henüz yayımlanmış sınav bulunmuyor." : "Sınav vitrini şu anda yüklenemedi. Cevap anahtarları kütüphanesinden tekrar deneyebilirsin."} <Link href="/cevap-anahtarlari">Kütüphaneyi aç <UiIcon name="arrow-right"/></Link></p>}</section>;
}
export default function Home() {
  return <main className="landing next-generation">
    <HomeEffects/><ChristmasVisitor/><a className="skip-to-content" href="#sinav-ara">Sınav aramaya geç</a>
    <header className="landing-header"><Link className="brand" href="/" aria-label="Kurumsal Sınav ana sayfa"><span className="brand-mark">K</span><span>kurumsal<span className="brand-light">sinav.com</span></span></Link><nav className="header-actions" aria-label="Ana menü"><Link className="header-link" href="/cevap-anahtarlari">Cevap Anahtarları</Link><Link className="header-link" href="/sinav-takvimi">Sınav Takvimi</Link><a className="header-link" href="#kurumlar">Kurumlar İçin</a><Suspense fallback={null}><StoreLink/></Suspense><ThemeToggle/><TurkishFlag/><Link className="button button-navy" href="/login">Giriş Yap <UiIcon name="arrow"/></Link></nav></header>
    <section className="landing-hero student-hero"><div className="hero-copy"><h1>Sınava girdin.<br />Şimdi sıra<br /><span>sonuçlarda!</span></h1><p className="hero-description">Cevap anahtarını kontrol et, sınav sonucunu görüntüle.</p><HomeSearch/><div className="hero-shortcuts"><Link href="/cevap-anahtarlari">Cevap Anahtarlarını Bul <span><UiIcon name="arrow"/></span></Link><Link href="/sonuclar">Sınav Sonucunu Öğren <span><UiIcon name="arrow"/></span></Link></div></div><CampusCallout/><div className="student-visual"><figure className="real-report-hero"><a href="/home-report.webp?v=2" target="_blank" rel="noreferrer" aria-label="Anonim örnek karneyi büyüt"><img src="/home-report-preview.webp?v=167" srcSet="/home-report-preview.webp?v=167 720w, /home-report.webp?v=2 1980w" sizes="(max-width: 600px) 270px, (max-width: 1000px) 340px, 400px" width="990" height="1400" alt="Sistemin ürettiği örnek öğrenci karnesi: ders performansı, sıralamalar, cevap ve kazanım analizi" fetchPriority="high"/></a><figcaption>Örnek öğrenci karnesi</figcaption></figure></div><p className="hero-proof">Kurumun için mi buradasın? <a href="#kurumlar">Çözümlerimizi keşfet <UiIcon name="arrow-right"/></a></p></section>
    <Suspense fallback={<section className="home-exams" aria-busy="true"><p role="status">Son sınavlar yükleniyor…</p></section>}><RecentExams/></Suspense>
    <OpticalStory/><StudentStory/><InstitutionStory/>
    <section className="home-compact-tools" aria-label="Öğrenci araçları"><Link href="/sinav-takvimi"><UiIcon name="calendar"/><strong>Sınav takvimi</strong><span>Bir sonraki denemeni planla →</span></Link><Link href="/sinav-degerlendir"><UiIcon name="check"/><strong>Sınav değerlendir</strong><span>Cevaplarından karneni oluştur →</span></Link><Link href="/pdf-duzenleyici"><UiIcon name="pdf"/><strong>PDF ve belge araçları</strong><span>Dosyalarını düzenle, dönüştür →</span></Link></section>
    <details className="home-development"><summary>Açık uçlu değerlendirme · Geliştirme aşamasında</summary><p>Açık uçlu yanıtlar için değerlendirme üzerinde çalışıyoruz. Mevcut sınav araçlarına kurum panelinden ulaşabilirsiniz.</p></details>
    <Suspense fallback={null}><HomePublishers/></Suspense><Suspense fallback={<p>Rehberler yükleniyor…</p>}><BlogPreview/></Suspense>
    <section className="home-glossary-band"><UiIcon name="book"/><div><h2>Sınav kavramlarını anlaşılır öğren</h2><p>Bir sayının neyi anlattığını bil, sonucunu daha rahat oku.</p><div className="glossary-tags"><span>Net</span><span>Yüzdelik</span><span>Kazanım</span></div></div><Link href="/sinav-sozlugu">{glossary.length} kavramı keşfet →</Link></section><HomeHelp/><SiteFooter home/>
  </main>;
}
