import {Illustration} from '../experience';
import BrandMark from "../brand-mark";
import Link from "next/link";
import ThemeToggle from "../theme-toggle";
import SiteFooter from "../site-footer";
import ScheduleCalendar from "./schedule-calendar";
import { publicPageMetadata } from "../../lib/seo";
export const metadata = publicPageMetadata({ path: "/sinav-takvimi", title: "Deneme Sınavı Takvimi", description: "1–12. sınıf, TYT ve AYT yayınevi deneme sınavlarının tarihlerini aylık takvimde inceleyin; sınav kapsamını ve eşleşen cevap anahtarını görün." });
export default function SchedulePage() {
  return <main className="public-answer-page calendar-public-page"><header className="landing-header"><Link className="brand" href="/"><BrandMark/><span>kurumsal<span className="brand-light">sinav.com</span></span></Link><nav className="header-actions"><Link className="header-link" href="/cevap-anahtarlari">Cevap Anahtarları</Link><ThemeToggle /><Link className="header-link" href="/">Ana Sayfa</Link></nav></header><section className="answer-page-hero"><p className="hero-tag">YAYINEVLERİ · KURUMSAL DENEMELER</p><div className="ks-route-intro"><div><h1>Sınavlarını bir bakışta planla.</h1></div><Illustration name="exam"/></div><p>Sınıfını seç, aylar arasında gezin. Aynı günün tüm yayınlarını görebilir; sınava tıklayarak kapsamını ve varsa cevap anahtarını açabilirsin.</p></section><ScheduleCalendar /><SiteFooter /></main>;
}
