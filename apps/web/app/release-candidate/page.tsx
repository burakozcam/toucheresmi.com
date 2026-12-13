import {Illustration} from '../experience';
import Link from "next/link";
import type { Metadata } from "next";
import ReleaseMark from "../release-mark";
import { SITE_VERSION } from "../../config/site";

export const metadata: Metadata = {
  title: `Ürün Güncellemesi ${SITE_VERSION}`,
  description: "Kurumsal Sınav güncellemesindeki sınav yönetimi ve değerlendirme yeniliklerini inceleyin.",
  alternates: { canonical: "/release-candidate" },
  robots: { index: false, follow: false, noarchive: true },
};

// Keep existing bookmarks working after leaving the release candidate phase.
export default function ReleasePage() {
  return <main className="rc-page"><article className="rc-card">
    <p className="hero-tag">KURUMSAL SINAV · {SITE_VERSION}</p>
    <p className="rc-kicker">Ürün güncellemesi</p>
    <div className="ks-route-intro"><div><h1>Sınavdan sonraki adım daha kolay</h1></div><Illustration name="report"/></div>
    <p>Bu güncelleme ortak sınav ve cevap anahtarı yönetimi, sade rapor ayarları, TXT önerileri ve standart il/ilçe seçimleri sunar.</p>
    <p>Mevcut sınav değerlendirme kuralları ve kurumsal tasarım korunur. Hesap ayarlarından oturumlarınızı ve güvenilir cihazlarınızı yönetebilirsiniz.</p>
    <div className="rc-actions"><Link className="button button-navy" href="/">Ana sayfa</Link><Link className="button button-quiet" href="/panel">Panele dön</Link><ReleaseMark/></div>
  </article></main>;
}
