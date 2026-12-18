import {Illustration} from '../experience';
import UiIcon from '../ui-icon';
import BrandMark from "../brand-mark";
import Link from 'next/link';
import ThemeToggle from '../theme-toggle';
import Planner from './planner';
import './planner.css';
import { publicPageMetadata } from '../../lib/seo';

export const metadata = publicPageMetadata({ path: '/calisma-plani', title: 'Ücretsiz Haftalık Ders Çalışma Planı', description: 'Derslerini ve çalışma saatlerini haftalık takvime yerleştir. Ücretsiz, üyelik gerektirmeden çalışma planını PDF, JPG veya Excel olarak indir.' });
export default function StudyPlannerPage() {
  return <main className="study-page"><header className="landing-header"><Link className="brand" href="/"><BrandMark/><span>kurumsalsinav.com</span></Link><nav className="header-actions"><ThemeToggle/><Link className="header-link" href="/">Ana Sayfa</Link></nav></header>    <section className="study-heading"><div><p className="study-eyebrow">ZAMANIN SANA AİT</p><h1>Çalışmaya da, hayata da yer aç.</h1><p>Derslerini yerleştir, molalarını unutma. Sana uyan bir hafta tasarla.</p></div><Illustration name="study"/><span className="study-privacy"><UiIcon name="check"/> Giriş gerekmez · Planın bu tarayıcıda</span></section><Planner/></main>;
}
