import {cache} from 'react';
import {notFound} from 'next/navigation';
import Link from 'next/link';
import {blogCover} from '../../lib/blog-cover';
import type {Metadata} from 'next';
import ThemeToggle from '../theme-toggle';
import SiteFooter from '../site-footer';
import {getBlogPage} from '../../lib/blog-posts';
import {readingMinutes} from '../../lib/reading';
import {publicPageMetadata} from '../../lib/seo';
export const dynamic='force-dynamic';
const blogDescription='Optik okuma, net hesabı, madde analizi, sınav sonuçları ve çalışma alışkanlıkları için örnekli, kaynaklı rehberleri keşfedin.';
const blogPage=cache(getBlogPage);
function normalizedPage(value?:string){const page=Number(value);return Number.isFinite(page)?Math.max(1,Math.min(10000,Math.floor(page))):1;}
export async function generateMetadata({searchParams}:{searchParams:Promise<{page?:string}>}):Promise<Metadata>{const {page:query}=await searchParams,page=normalizedPage(query),data=await blogPage(page);if(!data.error&&page>Math.max(1,data.pages))notFound();const path=page>1?`/blog?page=${page}`:'/blog',title=page>1?`Sınav ve Ölçme Rehberleri · Sayfa ${page}`:'Sınav ve Ölçme Rehberleri';return publicPageMetadata({path,title,description:blogDescription});}
export default async function Blog({searchParams}:{searchParams:Promise<{page?:string}>}){const {page:query}=await searchParams,page=normalizedPage(query),data=await blogPage(page);if(!data.error&&page>Math.max(1,data.pages))notFound();return <main className="landing public-blog-page"><header className="landing-header"><Link className="brand" href="/">Kurumsal Sınav</Link><nav className="header-actions"><ThemeToggle/><Link href="/">Ana sayfa</Link></nav></header><section className="blog-section"><h1>Blog</h1><p><Link href="/sinav-sozlugu">Sınav Sözlüğü →</Link></p>{data.error&&<p role="alert">{data.error} <Link href="/blog">Tekrar dene →</Link></p>}{data.items[0]&&<Link className="ks-blog-featured" href={'/blog/'+data.items[0].id}><img src={blogCover(data.items[0])} width={400} height={230} alt=""/><div><small>ÖNE ÇIKAN REHBER · {data.items[0].category??'Sınav ve öğrenme'}</small><h2>{data.items[0].title}</h2><p>{data.items[0].summary}</p><strong>Rehberi oku →</strong></div></Link>}<div className="blog-grid">{data.items.slice(1).map(p=><article className="blog-card" key={p.id}><Link href={`/blog/${p.id}`}><img src={blogCover(p)} width={400} height={230} alt="" loading="lazy" className="blog-cover"/><small>{p.category??'Sınav rehberi'} · {p.words===undefined?readingMinutes(p.content):Math.max(1,Math.ceil(p.words/200))} dk okuma</small><h2>{p.title}</h2><p>{p.summary}</p><small>Yazıyı oku →</small></Link></article>)}</div><nav className="blog-pagination" aria-label="Blog sayfaları">{page>1&&<Link href={`/blog?page=${page-1}`} rel="prev">← Önceki</Link>}<span aria-current="page">Sayfa {page}{data.pages>0?` / ${data.pages}`:""}</span>{page<data.pages&&<Link href={`/blog?page=${page+1}`} rel="next">Sonraki →</Link>}</nav></section><SiteFooter/></main>}
