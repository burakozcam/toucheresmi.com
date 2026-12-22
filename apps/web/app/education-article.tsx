import Link from 'next/link';
import BrandMark from './brand-mark';
import ThemeToggle from './theme-toggle';
import SiteFooter from './site-footer';
import Breadcrumbs from './breadcrumbs';
import type {EducationArticle as Article} from '../lib/education-content';
import {educationUpdatedAt} from '../lib/education-content';
import {SITE_URL} from '../config/site';
import {structuredJson} from '../lib/site-identity';
export default function EducationArticle({article,path,parent}:{article:Article;path:string;parent:{path:string;name:string}}){
 const schema={'@context':'https://schema.org','@type':'Article',headline:article.title,description:article.description,inLanguage:'tr-TR',url:SITE_URL+path,dateModified:educationUpdatedAt,mainEntityOfPage:SITE_URL+path,publisher:{'@id':SITE_URL+'/#organization'}};
 return <main className="public-answer-page"><header className="landing-header"><Link className="brand" href="/"><BrandMark/><span>Kurumsal Sınav</span></Link><nav className="header-actions"><Link href={parent.path}>{parent.name}</Link><ThemeToggle/></nav></header><article className="answer-detail"><Breadcrumbs items={[{name:'Ana sayfa',path:'/'},parent,{name:article.title,path}]}/><h1>{article.title}</h1><p>{article.description}</p><p><small>Güncelleme: <time dateTime={educationUpdatedAt}>20 Aralık 2026</time></small></p><nav aria-label="Bu sayfada"><ul>{article.sections.map((s,i)=><li key={s.title}><a href={'#bolum-'+(i+1)}>{s.title}</a></li>)}</ul></nav>{article.sections.map((s,i)=><section id={'bolum-'+(i+1)} key={s.title}><h2>{s.title}</h2>{s.paragraphs.map(p=><p key={p}>{p}</p>)}{s.formula&&<p className="ks-guided-note"><strong>{s.formula}</strong></p>}</section>)}{article.sources&&<aside><h2>Kaynak ve kapsam</h2><p>Örnekler öğretici amaçla hazırlanmıştır. Resmî sınav kuralları için ilgili yılın güncel kılavuzunu esas alın.</p><ul>{article.sources.map(s=><li key={s.href}><a href={s.href}>{s.label}</a></li>)}</ul></aside>}<nav aria-label="İlgili içerikler"><h2>İlgili içerikler</h2><ul>{article.related.map(l=><li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul></nav></article><script type="application/ld+json" dangerouslySetInnerHTML={{__html:structuredJson(schema)}}/><SiteFooter/></main>;
}
