import Link from 'next/link';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import BrandMark from '../brand-mark';
import ThemeToggle from '../theme-toggle';
import SiteFooter from '../site-footer';
import Breadcrumbs from '../breadcrumbs';
import {serviceGuides} from '../../lib/service-guides';
import {publicPageMetadata} from '../../lib/seo';
import {structuredJson} from '../../lib/site-identity';
import {SITE_URL} from '../../config/site';
export const dynamicParams=false;
export function generateStaticParams(){return serviceGuides.map(g=>({service:g.slug}));}
export async function generateMetadata({params}:{params:Promise<{service:string}>}):Promise<Metadata>{const {service}=await params,g=serviceGuides.find(g=>g.slug===service);if(!g)notFound();return publicPageMetadata({path:'/'+g.slug,title:g.title,description:g.description});}
export default async function ServicePage({params}:{params:Promise<{service:string}>}){
 const {service}=await params,g=serviceGuides.find(g=>g.slug===service);if(!g)notFound();
 const schema={'@context':'https://schema.org','@type':'WebPage',name:g.title,description:g.description,url:SITE_URL+'/'+g.slug,inLanguage:'tr-TR',isPartOf:{'@id':SITE_URL+'/#website'},about:{'@type':'Thing',name:g.title}};
 return <main className="public-answer-page"><header className="landing-header"><Link className="brand" href="/" aria-label="Kurumsal Sınav ana sayfa"><BrandMark/><span>Kurumsal Sınav</span></Link><nav className="header-actions"><Link className="header-link" href="/cevap-anahtarlari">Cevap Anahtarları</Link><ThemeToggle/><Link className="button button-navy" href="/contact">İletişim</Link></nav></header><article className="answer-detail"><Breadcrumbs items={[{name:'Ana sayfa',path:'/'},{name:g.title,path:'/'+g.slug}]}/><h1>{g.title}</h1><p>{g.intro}</p>{g.sections.map((s,i)=><section key={s.title} id={'bolum-'+(i+1)}><h2>{s.title}</h2>{s.paragraphs.map(p=><p key={p}>{p}</p>)}{s.links&&<ul>{s.links.map(l=><li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul>}</section>)}<aside><h2>İlgili rehberler</h2><ul>{serviceGuides.filter(other=>other.slug!==g.slug).map(other=><li key={other.slug}><Link href={'/'+other.slug}>{other.title}</Link></li>)}</ul></aside></article><script type="application/ld+json" dangerouslySetInnerHTML={{__html:structuredJson(schema)}}/><SiteFooter/></main>;
}
