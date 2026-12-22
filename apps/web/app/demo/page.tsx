import Link from 'next/link';
import BrandMark from '../brand-mark';
import ThemeToggle from '../theme-toggle';
import SiteFooter from '../site-footer';
import {publicPageMetadata} from '../../lib/seo';
import DemoWorkspace from './workspace';
export const metadata=publicPageMetadata({path:'/demo',title:'Üyeliksiz Sınav Değerlendirme Demosu',description:'Tamamen sentetik LGS, TYT ve AYT sonuçlarını, sınıf ve kurum raporlarını, öğrenci gelişimini ve indirilebilir örnek PDF karnesini inceleyin.'});
export default function Page(){return <main className="public-answer-page"><header className="landing-header"><Link href="/" className="brand"><BrandMark/><span>Kurumsal Sınav</span></Link><ThemeToggle/></header><article className="answer-detail"><h1>Sınav değerlendirmeyi deneyin</h1><p>Bu demodaki öğrenci, kurum, yayınevi, cevaplar ve kazanımlar tamamen sentetiktir. İşlemler tarayıcınızda çalışır; hesap veya dosya yüklemeniz gerekmez.</p><DemoWorkspace/><p><Link href="/login">Üyelik ve giriş</Link> · <Link href="/contact">Kurumunuz için iletişim</Link> · <Link href="/sinav-degerlendir">Değerlendirme rehberi</Link></p></article><SiteFooter/></main>;}
