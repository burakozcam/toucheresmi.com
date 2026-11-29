import ConsentPreferences from "./consent-preferences";
import ReleaseMark from "./release-mark";
import Link from "next/link";

const commitPrefix = process.env.NEXT_PUBLIC_BUILD_COMMIT ?? "";
const buildId = /^[0-9a-f]{32}$/i.test(commitPrefix)
  ? commitPrefix.toUpperCase().match(/.{8}/g)?.join("-")
  : undefined;

export default function SiteFooter({home=false}:{home?:boolean}) {
  return (
    <footer className={`site-footer ${home?"home-brand-finale":""}`}>
      <Link className="brand" href="/" aria-label="Kurumsal Sınav ana sayfa">
        <span className="brand-mark">K</span>
        <span>kurumsal<span className="brand-light">sinav.com</span></span>
      </Link>
      <p>© 2026 Kurumsal Sınav · <ReleaseMark academicYear={home ? "2026–2027" : undefined}/>
        {home && buildId && <span className="footer-build">Derleme <code>{buildId}</code></span>}
      </p>
      <nav aria-label="Alt menü">
        <Link href="/cevap-anahtarlari">Cevap Anahtarları</Link>
        <Link href="/sinav-degerlendir">Sınav Değerlendir</Link>
        <Link href="/sinav-takvimi">Sınav Takvimi</Link>
        <Link href="/verilerinizin-guvenligi">Verilerinizin Güvenliği</Link>
        <Link href="/pdf-duzenleyici">PDF ve Belge Araçları</Link>
        <Link href="/contact">İletişim</Link>
        <a href="/contact#contact-form">destek@kurumsalsinav.com</a>
        <ConsentPreferences/>
      </nav>
    </footer>
  );
}
