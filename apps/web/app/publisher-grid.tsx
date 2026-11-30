'use client';
import {useId,useState} from 'react';
import Link from 'next/link';
import PublisherLogo from './publisher-logo';
import UiIcon from './ui-icon';
import {publisherPath,sortedLogoPublishers,type PublisherPage} from '../lib/publisher-pages';

export default function PublisherGrid({publishers}:{publishers:PublisherPage[]}){
 const [expanded,setExpanded]=useState(false),[unavailable,setUnavailable]=useState<string[]>([]),id=useId();
 const rows=sortedLogoPublishers(publishers).filter(p=>!unavailable.includes(p.id+"|"+p.logoUpdatedAt));
 if(!rows.length)return null;
 return <section id="yayinevleri" className="home-publishers" aria-labelledby={`${id}-heading`}>
  <h2 id={`${id}-heading`}>Yayınevleri</h2>
  <div id={`${id}-grid`} className="publisher-grid" data-expanded={expanded}>
   {rows.map(p=><Link href={publisherPath(p)} className="publisher-grid-card" key={p.id}>
    <PublisherLogo id={p.id} name={p.name} version={p.logoUpdatedAt} className="publisher-grid-logo" onUnavailable={()=>setUnavailable(current=>[...current,p.id+"|"+p.logoUpdatedAt])}/>
    <strong>{p.name}</strong><span className="publisher-card-arrow" aria-hidden="true"><UiIcon name="arrow-right"/></span>
   </Link>)}
  </div>
  {rows.length>8&&<button type="button" aria-expanded={expanded} aria-controls={`${id}-grid`} className={`button button-quiet publisher-grid-toggle ${rows.length<=12?'publisher-grid-toggle-mobile':''}`} onClick={()=>setExpanded(v=>!v)}>{expanded?'Daha az göster':'Tüm yayınevlerini göster'}<UiIcon name={expanded?'arrow-left':'arrow-right'}/></button>}
 </section>;
}
