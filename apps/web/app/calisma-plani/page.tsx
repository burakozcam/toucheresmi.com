import BrandMark from "../brand-mark";
import Link from 'next/link';
import ThemeToggle from '../theme-toggle';
import Planner from './planner';
import './planner.css';
import { publicPageMetadata } from '../../lib/seo';

export const metadata = publicPageMetadata({ path: '/calisma-plani', title: 'Ücretsiz Haftalık Ders Çalışma Planı', description: 'Derslerini ve çalışma saatlerini haftalık takvime yerleştir. Ücretsiz, üyelik gerektirmeden çalışma planını PDF, JPG veya Excel olarak indir.' });
export default function StudyPlannerPage() {
  return <main className="study-page"><header className="landing-header"><Link className="brand" href="/"><BrandMark/><span>kurumsalsinav.com</span></Link><nav className="header-actions"><ThemeToggle/><Link className="header-link" href="/">Ana Sayfa</Link></nav></header><Planner/></main>;
}
