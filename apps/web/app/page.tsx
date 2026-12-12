import HomeStatistics from "./home-statistics";
import BrandMark from "./brand-mark";
import SketchLink from './sketch-link';
import HeroReport from './hero-report';
import {displayExamName} from '../lib/display-exam-name';
import HomeHelp from './home-help';
import ChristmasVisitor from './christmas-visitor';
import {OpticalStory,StudentStory,PrivacyStory,InstitutionStory,PdfToolsStory} from './home-scenes';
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
import { publicPageMetadata } from "../lib/seo";
import CampusCallout from "./campus-callout";
import "./home-campus.css";
import type { AnswerKeyRecord } from "./cevap-anahtarlari/library";

export const dynamic = "force-dynamic";
const homeTitle = "Deneme Sınavı Cevap Anahtarı ve Sonuçları";
const homeDescription = "Deneme sınavı cevap anahtarlarını bulun, sınav takvimini inceleyin ve sonucunuzu görüntüleyin. Kurumlar için optik okuma ve değerlendirme araçları.";
export const metadata: Metadata = {
  ...publicPageMetadata({ path: "/", title: homeTitle, description: homeDescription }),
  title: { absolute: `${homeTitle} | KurumsalSınav` },
};
async function StatisticsSection(){const data=await homePublic<any>('/api/home-statistics');return data?.enabled?<HomeStatistics data={data}/>:null;}
async function StoreLink(){
  const status=await homePublic<{open:boolean}>("/api/store/status");
  return status?.open?<Link prefetch={false} className="header-link" href="/magaza">Mağaza</Link>:null;
}
async function HomePublishers(){
  const data=await homePublic<PublisherPage[]>("/api/publisher-pages?withLogo=true");
  return <PublisherGrid publishers={Array.isArray(data)?data:[]}/>;
}
async function RecentExams(){
  const keys=await homePublic<{items:AnswerKeyRecord[]}>("/api/answer-keys?limit=10&page=1");
  const items=Array.isArray(keys?.items)?keys.items:[];
  return <section className="home-exams" aria-labelledby="recent-title"><div className="home-section-top"><div><p className="hero-tag">DENEMEDEN SONRAKİ İLK DURAK</p><h2 id="recent-title">Yeni sınavlar.<br /><span>Aradığın cevaplar.</span></h2></div><SketchLink className="text-link" href="/cevap-anahtarlari">Kütüphaneyi keşfet</SketchLink></div><div className="book-showcase home-books" tabIndex={0} role="region" aria-label="Son eklenen sınavlar, yatay kaydırılabilir">{items.map(item => <Link prefetch={false} href={answerKeyPath(item)} key={item.id} className="showcase-book"><ExamCover item={item}/><span>{item.publisher.name} · {item.grade}. Sınıf</span><strong>{displayExamName(item.examName,{publisherName:item.publisher.name,grade:item.grade})}</strong><em>Cevap anahtarına git <UiIcon name="arrow"/></em></Link>)}</div>{!items.length && <p className="home-empty">{keys ? "Henüz yayımlanmış sınav bulunmuyor." : "Sınav vitrini şu anda yüklenemedi. Cevap anahtarları kütüphanesinden tekrar deneyebilirsin."} <Link prefetch={false} href="/cevap-anahtarlari">Kütüphaneyi aç <UiIcon name="arrow-right"/></Link></p>}</section>;
}
export default function Home() {
  return <main className="landing next-generation">
    <HomeEffects/><ChristmasVisitor/><a className="skip-to-content" href="#sinav-ara">Sınav aramaya geç</a>
    <header className="landing-header"><Link prefetch={false} className="brand" href="/" aria-label="Kurumsal Sınav ana sayfa"><BrandMark/><span>kurumsal<span className="brand-light">sinav.com</span></span></Link><nav className="header-actions" aria-label="Ana menü"><Link prefetch={false} className="header-link" href="/cevap-anahtarlari">Cevap Anahtarları</Link><Link prefetch={false} className="header-link" href="/sinav-takvimi">Sınav Takvimi</Link><a className="header-link" href="#kurumlar">Kurumlar İçin</a><Suspense fallback={null}><StoreLink/></Suspense><ThemeToggle/><TurkishFlag/><Link prefetch={false} className="button button-navy" href="/login">Giriş Yap <UiIcon name="arrow"/></Link></nav></header>
    <section className="landing-hero student-hero"><div className="hero-copy"><p className="ks-hero-eyebrow"><UiIcon name="student"/> KURUMSALSINAV · ÖĞRENME YOLCULUĞUN</p><h1>Sınava girdin.<br />Şimdi sıra<br /><span>sonuçlarda!</span></h1><p className="hero-description">Cevap anahtarını kontrol et, sınav sonucunu görüntüle.</p><HomeSearch/><div className="hero-shortcuts"><Link prefetch={false} href="/cevap-anahtarlari">Cevap Anahtarlarını Bul <span><UiIcon name="arrow"/></span></Link><Link prefetch={false} href="/sonuclar">Sınav Sonucunu Öğren <span><UiIcon name="arrow"/></span></Link></div><div className="ks-hero-route" aria-label="Sınavdan sonraki adımlar"><span><b>01</b> Sonucunu gör</span><span><b>02</b> Kazanımını anla</span><span><b>03</b> Çalışmanı planla</span></div></div><CampusCallout/><div className="student-visual"><HeroReport/></div><p className="hero-proof">Kurumun için mi buradasın? <a href="#kurumlar">Çözümlerimizi keşfet <UiIcon name="arrow-right"/></a></p></section>
    <section className="home-student-tools" aria-labelledby="student-tools-title"><div className="home-student-tools-heading"><p className="hero-tag">ÖĞRENCİ ARAÇLARI</p><h2 id="student-tools-title">İhtiyacın olan araçlar, tek yerde.</h2><p>Sınav takvimine göz at, sonucunu incele veya PDF ve görsellerini düzenle.</p></div><div className="home-compact-tools"><Link prefetch={false} href="/sinav-takvimi"><UiIcon name="calendar"/><strong>Sınav takvimi</strong><span>Bir sonraki denemeni planla →</span></Link><Link prefetch={false} href="/sonuclar"><UiIcon name="check"/><strong>Sınav sonucunu öğren</strong><span>Sonuçlarına güvenli şekilde ulaş →</span></Link><Link prefetch={false} href="/pdf-duzenleyici"><UiIcon name="pdf"/><strong>PDF ve görsel araçları</strong><span>Dosyalarını düzenle, dönüştür ve hazırla →</span></Link></div></section>
    <Suspense fallback={null}><StatisticsSection/></Suspense><OpticalStory/><StudentStory/><PrivacyStory/><InstitutionStory/><PdfToolsStory/>
<Suspense fallback={<section className="home-exams" aria-busy="true"><p role="status">Son sınavlar yükleniyor…</p></section>}><RecentExams/></Suspense>
    <details className="home-development"><summary>Açık uçlu değerlendirme · Geliştirme aşamasında</summary><p>Açık uçlu yanıtlar için değerlendirme üzerinde çalışıyoruz. Mevcut sınav araçlarına kurum panelinden ulaşabilirsiniz.</p></details>
    <Suspense fallback={null}><HomePublishers/></Suspense><Suspense fallback={<p>Rehberler yükleniyor…</p>}><BlogPreview/></Suspense>
    <section className="home-glossary-band"><UiIcon name="book"/><div><h2>Sınav kavramlarını anlaşılır öğren</h2><p>Bir sayının neyi anlattığını bil, sonucunu daha rahat oku.</p><div className="glossary-tags"><span>Net</span><span>Yüzdelik</span><span>Kazanım</span></div></div><SketchLink href="/sinav-sozlugu">{glossary.length} kavramı keşfet</SketchLink></section><HomeHelp/><SiteFooter home/>
  </main>;
}
