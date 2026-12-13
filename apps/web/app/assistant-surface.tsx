'use client';
import {Illustration} from './experience';
import BrandMark from "./brand-mark";
import {useEffect,useState,type ReactNode} from 'react';
import {assistantPresentation} from '../lib/assistant-presentation';

/** Shared identity, welcome and surface for the live assistant and the labelled home example. */
export default function AssistantSurface({children,name,role='STUDENT',demo=false,conversation=false}:{children:ReactNode;name?:string;role?:string;demo?:boolean;conversation?:boolean}){
 const [now,setNow]=useState<Date>();
 useEffect(()=>{if(demo)return;const read=()=>setNow(new Date());read();const timer=window.setInterval(read,60000);window.addEventListener('focus',read);return()=>{clearInterval(timer);window.removeEventListener('focus',read);};},[demo]);
 const presentation=assistantPresentation(name,role,now);
 return <div className={`assistant-surface assistant-v172${demo?' assistant-surface-demo':''}`} data-conversation={conversation}>
  <header className="assistant-surface-heading">
   <span className="assistant-logo"><Illustration name="assistant"/><BrandMark/></span>
   <div><div className="ks-coach-identity"><i/> KİŞİSEL ÖĞRENME ALANIN</div><span className="assistant-eyebrow">{demo?'ÖRNEK GÖRÜNÜM · CANLI SOHBET DEĞİLDİR':'KURUMSALSINAV · ÖĞRENCİ ASİSTANI'}</span><h3>{conversation?'Bir sonraki adımı birlikte bulalım.':presentation.greeting}</h3><p>{presentation.prompt}</p></div>
  </header>{children}
 </div>;
}
