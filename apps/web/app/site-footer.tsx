import BrandMark from "./brand-mark";
import ConsentPreferences from "./consent-preferences";
import ReleaseMark from "./release-mark";
import Link from "next/link";

import {buildId} from "../config/site";

export default function SiteFooter({home=false}:{home?:boolean}) {
  return (
    <footer className={`site-footer ${home?"home-brand-finale":""}`}>
      <div className="footer-identity"><Link className="brand" href="/" aria-label="Kurumsal Sınav ana sayfa">
        <BrandMark/>
        <span>kurumsal<span className="brand-light">sinav.com</span></span>
      </Link>
      <p>© 2026 Kurumsal Sınav · <ReleaseMark academicYear={home ? "2026–2027" : undefined}/>

      </p>
      {home && buildId && <details className="footer-build-details"><summary>Derleme ayrıntıları</summary><code>{buildId}</code></details>}
      </div>
      <nav aria-label="Alt menü">
        <div className="footer-link-column">
        <Link href="/cevap-anahtarlari">Cevap Anahtarları</Link>
        <Link href="/sinav-degerlendir">Sınav Değerlendir</Link>
        <Link href="/demo">Etkileşimli Demo</Link><Link href="/net-hesaplama">Net Hesaplama</Link><Link href="/rehberler">Eğitim Bilgi Merkezi</Link>
        <Link href="/sinav-sozlugu">Sınav Sözlüğü</Link><Link href="/blog">Blog</Link><Link href="/sinav-takvimi">Sınav Takvimi</Link>
        </div><div className="footer-link-column">
        <Link href="/gizlilik-basvurusu">Gizlilik Başvurusu</Link><Link href="/verilerinizin-guvenligi">Verilerinizin Güvenliği</Link>
        <Link href="/pdf-duzenleyici">PDF ve Belge Araçları</Link>
        <Link href="/kurumsal-sinav-degerlendirme">Kurumsal Sınav Değerlendirme</Link>
        <Link href="/lgs-sinav-degerlendirme">LGS Değerlendirme</Link>
        <Link href="/yks-sinav-degerlendirme">YKS Değerlendirme</Link>
        <Link href="/optik-form-degerlendirme">Optik Form ve FMT</Link>
        <Link href="/sinav-sonuc-analizi">Sınav Sonuç Analizi</Link>
        </div><div className="footer-link-column">
        <Link href="/hakkimizda">Kurumsal Sınav Hakkında</Link><Link href="/yayinevleri">Yayınevi Dizini</Link><Link href="/kullanim-kosullari">Kullanım Koşulları</Link><Link href="/contact">İletişim</Link>
        <a href="/contact#contact-form">destek@kurumsalsinav.com</a>
        <a className="footer-maker" href="https://burakweb.com" target="_blank" rel="noopener noreferrer">burakweb.com</a><ConsentPreferences/>
        {home && <a href="/seasonal/music-credit.txt">Noel müziği: Musicphrase</a>}
        </div>
      </nav>
    </footer>
  );
}
