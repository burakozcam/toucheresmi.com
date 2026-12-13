import {Illustration} from '../../experience';
import BrandMark from "../../brand-mark";
import type {Metadata} from 'next';
import {cache} from 'react';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {API_URL} from '../../../lib/api';
import {SITE_URL} from '../../../config/site';
import {answerKeyPath} from '../../../lib/answer-key';
import {publisherPath,type PublisherPage} from '../../../lib/publisher-pages';
import type {AnswerKeyRecord} from '../../cevap-anahtarlari/library';
import ContactForm from '../../contact-form';
import PublisherLogo from '../../publisher-logo';
import PublisherEvaluationDemo from '../../publisher-evaluation-demo';
import ThemeToggle from '../../theme-toggle';
import SiteFooter from '../../site-footer';
import UiIcon from '../../ui-icon';
import ExamCover from '../../exam-cover';
export const dynamic='force-dynamic';
type Props={params:Promise<{slug:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>};
const getPublisher=cache(async(slug:string):Promise<PublisherPage|null>=>{
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>500)return null;
 const r=await fetch(`${API_URL}/api/publisher-pages/${encodeURIComponent(slug)}`,{cache:'no-store',signal:AbortSignal.timeout(8000)});
 if(r.status===404)return null;if(!r.ok)throw Error('Yayınevi bilgileri alınamadı.');return r.json();
});
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {slug}=await params,p=await getPublisher(slug);
 if(!p)return {title:'Yayınevi Bulunamadı',robots:{index:false,follow:false}};
 const title=`${p.name} Kurumsal Deneme ve Ölçme Değerlendirme | KurumsalSınav`,description=p.description?.trim().slice(0,160)||`${p.name} denemelerine ait yayımlanmış sınavlar ve cevap anahtarları. Kurumsal değerlendirme, ürün ve iletişim bilgilerine ulaşın.`,canonical=publisherPath(p);
 return {title:{absolute:title},description,alternates:{canonical},openGraph:{title,description,url:canonical,type:'website'},twitter:{card:'summary',title,description}};
}
export default async function PublisherDetail({params,searchParams}:Props){
 const {slug}=await params,p=await getPublisher(slug);if(!p)notFound();
 const query=await searchParams,requested=typeof query.page==='string'?Number(query.page):1,page=Number.isSafeInteger(requested)&&requested>0&&requested<=100000?requested:1;
 let keys:{items:AnswerKeyRecord[];total:number;totalPages:number}|null=null;
 try{const r=await fetch(`${API_URL}/api/publisher-pages/${encodeURIComponent(slug)}/answer-keys?page=${page}`,{cache:'no-store',signal:AbortSignal.timeout(8000)});if(r.ok)keys=await r.json();}catch{}
 const topic=query.topic==='evaluation'||query.topic==='pricing'?query.topic:'general';
 const evaluation=`${publisherPath(p)}?topic=evaluation#contact-form`,pricing=`${publisherPath(p)}?topic=pricing#contact-form`;
 const structured={'@context':'https://schema.org','@type':'CollectionPage',name:p.name,url:SITE_URL+publisherPath(p),description:`${p.name} kurumsal deneme ve Türkiye geneli ölçme değerlendirme bilgileri`,mainEntity:{'@type':'ItemList',itemListElement:(keys?.items??[]).map((item,i)=>({'@type':'ListItem',position:(page-1)*12+i+1,name:`${item.examName} · ${item.grade}. Sınıf`,url:SITE_URL+answerKeyPath(item)}))}};
 return <main className="publisher-page"><header className="landing-header"><Link href="/" className="brand" aria-label="Kurumsal Sınav ana sayfa"><BrandMark/><span>kurumsal<span className="brand-light">sinav.com</span></span></Link><nav className="header-actions" aria-label="Ana menü"><Link className="header-link" href="/cevap-anahtarlari">Cevap Anahtarları</Link><ThemeToggle/><Link className="button button-navy" href="#contact-form">İletişim</Link></nav></header>
  <div className="publisher-page-content"><Link href="/#yayinevleri" className="text-link"><UiIcon name="arrow-left"/> Yayınevleri</Link>
   <header className="publisher-identity"><PublisherLogo id={p.id} name={p.name} version={p.logoUpdatedAt} className="publisher-identity-logo"/><div><p className="hero-tag">KURUMSAL DENEME · ÖLÇME VE DEĞERLENDİRME</p><div className="ks-route-intro"><div><h1>{p.name}</h1></div><Illustration name="institution"/></div><p>{p.description?.trim()||`${p.name} için yayımlanmış sınavları ve cevap anahtarlarını inceleyin; kurumsal değerlendirme hakkında bilgi alın.`}</p></div></header>
   <section className="publisher-service-cards" aria-label="Bilgi ve iletişim"><article className="publisher-service evaluation"><UiIcon name="results"/><h2>Türkiye Geneli Değerlendirme</h2><p>{p.name} denemelerinin Türkiye geneli değerlendirmesi için iletişime geçin.</p><Link href={evaluation} className="button button-navy">Değerlendirme Bilgisi Al <UiIcon name="arrow-right"/></Link></article><article className="publisher-service pricing"><UiIcon name="book"/><h2>Ürün ve Fiyat Bilgisi</h2><p>{p.name} kurumsal denemelerinin güncel fiyat ve temin bilgisi için iletişime geçin.</p><Link href={pricing} className="button button-quiet">Fiyat Bilgisi İste <UiIcon name="arrow-right"/></Link></article></section>
   <section className="publisher-process" aria-labelledby="publisher-process-title"><div><p className="hero-tag">TÜRKİYE GENELİ ÖLÇME DEĞERLENDİRME</p><h2 id="publisher-process-title">Optik sonuçlardan<br/>öğrenci karnesine.</h2><p>{p.name} denemelerinde kurum ve şube sonuçlarının karşılaştırılması, Türkiye geneli sıralama ve öğrenci karnesi hazırlama adımlarını keşfedin.</p><Link href={evaluation} className="button button-navy">Değerlendirme Bilgisi Al <UiIcon name="arrow-right"/></Link></div><PublisherEvaluationDemo publisher={p}/></section>
   {keys?.total? <section className="publisher-answer-keys" aria-labelledby="publisher-keys-title"><h2 id="publisher-keys-title">{p.name} Cevap Anahtarları</h2><div className="publisher-exam-grid">{keys.items.map(item=><Link href={answerKeyPath(item)} key={item.id} className="publisher-exam-card"><ExamCover item={item}/><div><h3>{item.examName}</h3><p>{item.grade}. Sınıf</p>{!!item.booklets?.length&&<p>Kitapçık: {item.booklets.join(' / ')}</p>}<span>Cevap anahtarını incele <UiIcon name="arrow-right"/></span></div></Link>)}</div>{page>keys.totalPages&&<p>Bu sayfada cevap anahtarı bulunmuyor. <Link href={publisherPath(p)}>İlk sayfaya dönün.</Link></p>}{keys.totalPages>1&&<nav className="publisher-pagination" aria-label="Yayınevi cevap anahtarı sayfaları">{page>1&&<Link className="button button-quiet" href={`${publisherPath(p)}?page=${page-1}`}>Önceki</Link>}<span>Sayfa {page} / {keys.totalPages}</span>{page<keys.totalPages&&<Link className="button button-quiet" href={`${publisherPath(p)}?page=${page+1}`}>Sonraki</Link>}</nav>}</section>:keys?<p className="publisher-empty-keys">Bu yayınevine ait yayımlanmış cevap anahtarı henüz bulunmuyor.</p>:<p role="status" className="notice">Yayınevinin cevap anahtarları şu anda alınamadı. <Link href={publisherPath(p)}>Yeniden deneyin.</Link></p>}
   <section className="publisher-inline-contact" aria-label={`${p.name} iletişim formu`}><ContactForm key={`${p.id}:${topic}`} publisherName={p.name} initialTopic={topic} heading={`${p.name} ile alakalı bilgi için bizimle iletişime geçin.`}/></section>
  </div><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structured).replace(/</g,'\\u003c')}}/><SiteFooter/>
 </main>;
}
