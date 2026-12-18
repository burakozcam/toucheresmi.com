import Link from 'next/link';
import BrandMark from '../brand-mark';
import ThemeToggle from '../theme-toggle';
import SiteFooter from '../site-footer';
import Breadcrumbs from '../breadcrumbs';
import {API_URL} from '../../lib/api';
import {publisherPath,type PublisherPage} from '../../lib/publisher-pages';
import {publicPageMetadata} from '../../lib/seo';
import {structuredJson} from '../../lib/site-identity';
import {SITE_URL} from '../../config/site';
export const dynamic='force-dynamic';
export const metadata=publicPageMetadata({path:'/yayinevleri',title:'Yayınevleri ve Deneme Sınavı Cevap Anahtarları',description:'Etkin yayınevlerini alfabetik dizinde bulun; yayımlanmış denemelerine, cevap anahtarlarına ve kitapçık bilgilerine ulaşın.'});
export default async function Publishers(){let rows:PublisherPage[]=[],failed=false;try{const r=await fetch(API_URL+'/api/publisher-pages',{cache:'no-store',signal:AbortSignal.timeout(6000)});if(!r.ok)throw Error();rows=await r.json();}catch{failed=true;}rows.sort((a,b)=>a.name.localeCompare(b.name,'tr-TR'));
 const data={'@context':'https://schema.org','@type':'CollectionPage',name:'Yayınevleri',url:SITE_URL+'/yayinevleri',mainEntity:{'@type':'ItemList',itemListElement:rows.map((p,i)=>({'@type':'ListItem',position:i+1,name:p.name,url:SITE_URL+publisherPath(p)}))}};
 return <main className="public-answer-page"><header className="landing-header"><Link className="brand" href="/" aria-label="Kurumsal Sınav ana sayfa"><BrandMark/><span>Kurumsal Sınav</span></Link><ThemeToggle/></header><section className="answer-detail"><Breadcrumbs items={[{name:'Ana sayfa',path:'/'},{name:'Yayınevleri',path:'/yayinevleri'}]}/><h1>Yayınevleri</h1><p>Bir yayınevi seçerek yayımlanmış denemelerini ve cevap anahtarlarını inceleyin. Dizin yalnız etkin katalog kayıtlarını içerir; burada yer almak resmî ortaklık iddiası değildir.</p>{failed?<p role="status">Yayınevi dizini şu anda yüklenemiyor. <Link href="/yayinevleri">Yeniden deneyin.</Link></p>:rows.length?<ul>{rows.map(p=><li key={p.id}><Link href={publisherPath(p)}>{p.name}</Link></li>)}</ul>:<p>Henüz etkin yayınevi bulunmuyor.</p>}<p><Link href="/cevap-anahtarlari">Sınıf veya sınav türüne göre cevap anahtarı arayın</Link>.</p></section><script type="application/ld+json" dangerouslySetInnerHTML={{__html:structuredJson(data)}}/><SiteFooter/></main>;
}
