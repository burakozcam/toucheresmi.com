'use client';
import dynamic from 'next/dynamic';
import {useEffect,useRef,useState} from 'react';
const Journey=dynamic(()=>import('./home-journey'));
const Tools=dynamic(()=>import('./home-journey').then(m=>m.HomeStudentTools));
const Privacy=dynamic(()=>import('./home-journey').then(m=>m.HomePrivacy));
const Architecture=dynamic(()=>import('./system-architecture'));
const info={journey:['home-journey','Dosyadan karneye.','TXT, FMT, sınav ve karne adımlarını örnek cevaplarla deneyin.'],tools:['home-student-tools','Bir sonraki adımın belli olsun.','Örnek sonuç, eksik konu ve haftalık çalışma planını keşfedin.'],privacy:['home-privacy','Doğru sonuç, yetkili erişim.','Öğrenci kaydı, kurum ve oturum denetimi, yetkili karne. Gerçek veri sınırlarını inceleyin.'],architecture:['system-architecture','Kurumun iş akışları.','Değerlendirme, analiz, raporlama ve paylaşım modüllerini inceleyin.']} as const;
/** Readable server HTML is replaced by the interactive module near its viewport. */
export default function DeferredHome({kind}:{kind:keyof typeof info}){const root=useRef<HTMLDivElement>(null),[ready,setReady]=useState(false);useEffect(()=>{const node=root.current;if(!node)return;const observer=new IntersectionObserver(([e])=>{if(e.isIntersecting){setReady(true);observer.disconnect()}},{rootMargin:'180px'});observer.observe(node);return()=>observer.disconnect()},[]);const [className,title,description]=info[kind];return <div ref={root} className={'deferred-home deferred-'+kind}>{ready?(kind==='journey'?<Journey/>:kind==='tools'?<Tools/>:kind==='privacy'?<Privacy/>:<Architecture/>):<section className={className}><h2>{title}</h2><p>{description}</p><p className="field-help">Bölüme geldiğinde etkileşimli önizleme hazırlanır.</p></section>}</div>}
