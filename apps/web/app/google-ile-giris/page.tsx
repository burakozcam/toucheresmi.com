import Link from 'next/link';import BrandMark from '../brand-mark';import ThemeToggle from '../theme-toggle';import GoogleCompletion from './workspace';
export const metadata={title:'Google Giriş Doğrulaması',robots:{index:false,follow:false}};
export default function Page(){return <main className="public-answer-page"><header className="landing-header"><Link href="/" className="brand"><BrandMark/>Kurumsal Sınav</Link><ThemeToggle/></header><section className="answer-detail"><h1>Google giriş doğrulaması</h1><GoogleCompletion/></section></main>;}
