'use client';
import {useEffect,useState,type ReactNode} from 'react';
import {assistantPresentation} from '../lib/assistant-presentation';

/** Shared identity, welcome and surface for the live assistant and the labelled home example. */
export default function AssistantSurface({children,name,role='STUDENT',demo=false,conversation=false}:{children:ReactNode;name?:string;role?:string;demo?:boolean;conversation?:boolean}){
 const [now,setNow]=useState<Date>();
 useEffect(()=>{if(demo)return;const read=()=>setNow(new Date());read();const timer=window.setInterval(read,60000);window.addEventListener('focus',read);return()=>{clearInterval(timer);window.removeEventListener('focus',read);};},[demo]);
 const presentation=assistantPresentation(name,role,now);
 return <div className={`assistant-surface assistant-v172${demo?' assistant-surface-demo':''}`} data-conversation={conversation}>
  <header className="assistant-surface-heading">
   <span className="assistant-logo" aria-hidden="true"><svg viewBox="0 0 40 40" fill="none"><path d="M10 7v26M29 7 14 20l15 13" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/><path d="m30 4 1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z" fill="currentColor"/></svg></span>
   <div><span className="assistant-eyebrow">{demo?'ÖRNEK GÖRÜNÜM · CANLI SOHBET DEĞİLDİR':'KURUMSALSINAV · ÖĞRENCİ ASİSTANI'}</span><h3>{conversation?'Öğrenci Asistanı':presentation.greeting}</h3><p>{presentation.prompt}</p></div>
  </header>{children}
 </div>;
}
