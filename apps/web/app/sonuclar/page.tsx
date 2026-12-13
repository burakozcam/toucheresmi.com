import LoginVisual from '../login-visual';
import BrandMark from "../brand-mark";
import Link from "next/link";
import ThemeToggle from "../theme-toggle";
import StudentPortal from "../student-portal";
import SiteFooter from "../site-footer";
export default function ResultsPage(){
 return <main className="public-results-page student-login-page"><header className="landing-header"><Link href="/" className="brand"><BrandMark/><span>Kurumsal Sınav</span></Link><nav className="header-actions"><ThemeToggle/><Link className="header-link" href="/">Ana Sayfa</Link></nav></header><div className="student-entry-layout"><section className="public-results-card"><Link href="/" className="login-brand"><BrandMark/><span>KurumsalSınav.com</span></Link><h1>Öğrenci Girişi</h1><StudentPortal/></section><LoginVisual type="student"/></div><SiteFooter/></main>;
}
