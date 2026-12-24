'use client';
import UiIcon from './ui-icon';
import {useEffect,useRef,useState} from 'react';
type Data={measuredAt?:string;enabled:boolean;animate:boolean;cards:{id:string;value:number;label:string;visible?:boolean}[]};
export default function HomeStatistics({data}:{data:Data}){
 const root=useRef<HTMLElement>(null),played=useRef(false),[progress,setProgress]=useState(1);
 useEffect(()=>{if(played.current){setProgress(1);return;}if(!root.current||!data.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;let frame=0,started=false;setProgress(0);const observer=new IntersectionObserver(([e])=>{if(!e.isIntersecting||started)return;started=true;played.current=true;let start=0;const tick=(t:number)=>{start||=t;const fraction=Math.min(1,(t-start)/1300);setProgress(1-Math.pow(1-fraction,3));if(fraction<1)frame=requestAnimationFrame(tick)};frame=requestAnimationFrame(tick);observer.disconnect();},{threshold:.2});observer.observe(root.current);return()=>{cancelAnimationFrame(frame);observer.disconnect();}},[data]);
 const cards=data.cards.filter(c=>c.visible!==false);
 if(!data.enabled||!cards.length)return null;
 return <section className="home-statistics" ref={root} aria-labelledby="home-statistics-title"><p className="hero-tag">BİRLİKTE ÜRETİYORUZ</p><h2 id="home-statistics-title">Rakamlarla KurumsalSınav</h2><div className="v174-grid">{cards.map(c=><article key={c.id}><span aria-hidden="true"><UiIcon name={c.id==='exams'?'document':c.id==='keys'?'key':c.id==='users'?'users':'results'}/></span><strong aria-hidden="true">{Math.round(c.value*progress).toLocaleString('tr-TR')}</strong><span className="sr-only">{c.value.toLocaleString('tr-TR')} </span><span>{c.label}</span></article>)}</div>{data.measuredAt&&<small>Son ölçüm: {new Date(data.measuredAt).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'})} · En çok beş dakika önbellek.</small>}</section>;
}
