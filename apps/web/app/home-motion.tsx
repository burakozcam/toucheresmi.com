"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import PublisherLogo from "./publisher-logo";

export function PublisherRibbon({ publishers }: { publishers: { id: string; name: string }[] }) {
  const root = useRef<HTMLElement>(null);
  const [paused,setPaused]=useState(false);
  useEffect(() => {
    const node=root.current;if(!node)return;
    let visible=false;const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const sync=()=>{node.dataset.paused=String(paused||!visible||document.hidden||motion.matches);};
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});observer.observe(node);
    document.addEventListener('visibilitychange',sync);motion.addEventListener('change',sync);sync();
    return()=>{observer.disconnect();document.removeEventListener('visibilitychange',sync);motion.removeEventListener('change',sync);};
  }, [paused,publishers.length]);
  if (!publishers.length) return null;
  return <section ref={root} className="publisher-ribbon" aria-label="Yayınevleri" data-paused="true">
    <div className="ribbon-label"><span>Yayınevini seç.<br /><strong>Denemeni bul.</strong></span><button type="button" aria-pressed={paused} onClick={()=>setPaused(v=>!v)}>{paused?"Şeridi oynat":"Şeridi durdur"}</button></div>
    <div className="ribbon-window"><div className="ribbon-track"><div className="ribbon-group">{publishers.map(p => <Link href={`/cevap-anahtarlari?publisherId=${encodeURIComponent(p.id)}`} key={p.id}><PublisherLogo id={p.id} name={p.name} /><span>{p.name}</span></Link>)}</div></div></div>
  </section>;
}

// Entrance motion changes transforms only: content is readable before hydration.
export function HomeEffects(){
 const [loggedOut,setLoggedOut]=useState(false);
 useEffect(()=>{
  const header=document.querySelector<HTMLElement>('.next-generation .landing-header');
  if(!header)return;
  let scrolled=window.scrollY>48;
  header.dataset.scrolled=String(scrolled);
  // Hysteresis keeps a small scroll around the threshold from replaying the glint.
  const sync=()=>{
   const next=scrolled?window.scrollY>8:window.scrollY>48;
   if(next===scrolled)return;
   scrolled=next;header.dataset.scrolled=String(next);
  };
  sync();window.addEventListener('scroll',sync,{passive:true});
  return()=>window.removeEventListener('scroll',sync);
 },[]);
 useEffect(()=>{
  if(sessionStorage.getItem('ks-logout-complete')){
   sessionStorage.removeItem('ks-logout-complete');
   setLoggedOut(true);
  }
 },[]);
 useEffect(()=>{
  if(!loggedOut)return;
  const timer=window.setTimeout(()=>setLoggedOut(false),8000);
  return ()=>window.clearTimeout(timer);
 },[loggedOut]);
 useEffect(()=>{
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let observer:IntersectionObserver|undefined;
  const nodes=Array.from(document.querySelectorAll<HTMLElement>('.next-generation > section, .next-generation .demo-scene'));
  const sync=()=>{
   observer?.disconnect();nodes.forEach(node=>node.removeAttribute('data-entering'));
   if(motion.matches)return;
   observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
    const node=entry.target as HTMLElement;
    if(entry.isIntersecting){node.dataset.entering='true';observer?.unobserve(node);}
   }),{threshold:.08});
   nodes.forEach(node=>observer?.observe(node));
  };
  sync();motion.addEventListener('change',sync);
  return()=>{observer?.disconnect();motion.removeEventListener('change',sync);nodes.forEach(node=>node.removeAttribute('data-entering'));};
 },[]);
 return loggedOut ? <p role="status" className="session-confirmation">Güvenli çıkış yapıldı.</p> : null;
}
