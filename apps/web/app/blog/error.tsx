'use client';
import Link from 'next/link';
export default function BlogError({reset}:{reset:()=>void}){return <main className="landing"><h1>Yazı hizmetine ulaşılamıyor</h1><p>Yazının güncel yayın durumunu doğrulayamadık. Lütfen yeniden deneyin.</p><button className="button button-navy" onClick={reset}>Tekrar dene</button> <Link href="/blog">Tüm yazılar</Link></main>}
