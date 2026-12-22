import Link from 'next/link';
import BrandMark from '../brand-mark';
import ThemeToggle from '../theme-toggle';
import SiteFooter from '../site-footer';
import Breadcrumbs from '../breadcrumbs';
import {learningGuides} from '../../lib/learning-guides';
import {serviceGuides} from '../../lib/service-guides';
import {publicPageMetadata} from '../../lib/seo';
export const metadata=publicPageMetadata({path:'/rehberler',title:'Eğitim Bilgi Merkezi: Deneme ve Başarı Analizi',description:'Öğrenci, öğretmen ve kurumlar için LGS/YKS, optik form, kazanım analizi, öğrenci gelişimi ve sınıf başarı raporu rehberleri.'});
export default function Page(){return <main className="public-answer-page"><header className="landing-header"><Link className="brand" href="/"><BrandMark/><span>Kurumsal Sınav</span></Link><ThemeToggle/></header><article className="answer-detail"><Breadcrumbs items={[{name:'Ana sayfa',path:'/'},{name:'Eğitim bilgi merkezi',path:'/rehberler'}]}/><h1>Eğitim bilgi merkezi</h1><p>Deneme sonucunu doğru okumak, veri kalitesini kontrol etmek ve bir sonraki çalışmayı planlamak için hazırlanan rehberler. Sayısal örnekler yerel deneme örnekleridir; resmî puan veya Türkiye başarı sırası üretmez.</p><h2>Öğrenci ve öğretmen için uygulamalı rehberler</h2>{learningGuides.map(a=><section key={a.slug}><h3><Link href={'/rehberler/'+a.slug}>{a.title}</Link></h3><p>{a.description}</p></section>)}<h2>Kurum değerlendirmesi ve optik iş akışları</h2>{serviceGuides.map(a=><section key={a.slug}><h3><Link href={'/'+a.slug}>{a.title}</Link></h3><p>{a.description}</p></section>)}<h2>Bir kavramı öğrenin veya hesabınızı kontrol edin</h2><p><Link href="/sinav-sozlugu">Örnekli sınav sözlüğü</Link> · <Link href="/net-hesaplama">LGS, TYT, AYT ve YDT net hesaplama</Link> · <Link href="/blog">Mevcut blog yazıları</Link></p></article><SiteFooter/></main>;}
