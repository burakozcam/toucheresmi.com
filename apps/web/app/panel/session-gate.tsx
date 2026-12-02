'use client';
import {useEffect,useState} from 'react';
import SecurityLock from '../security-lock';
// Visual characters only: this component never accepts credentials or session data.
const INITIAL='G6DS9FG60SDF',ALPHABET='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
export default function SessionGate({verified=false,children,message,displayName}:{verified?:boolean;children?:React.ReactNode;message?:string;displayName?:string}){
 const [code,setCode]=useState(INITIAL);
 useEffect(()=>{
  if(verified)return;
  const media=matchMedia('(prefers-reduced-motion: reduce)');let timer:ReturnType<typeof setInterval>|undefined;
  const update=()=>{if(timer)clearInterval(timer);setCode(INITIAL);if(!media.matches)timer=setInterval(()=>setCode(value=>{const i=Math.floor(Math.random()*value.length),previous=value[i];let next=previous;while(next===previous)next=ALPHABET[Math.floor(Math.random()*ALPHABET.length)];return value.slice(0,i)+next+value.slice(i+1);}),80);};
  update();media.addEventListener('change',update);return()=>{if(timer)clearInterval(timer);media.removeEventListener('change',update);};
 },[verified]);
 const hour=Number(new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Istanbul",hour:"2-digit",hourCycle:"h23"}).format(new Date())),greeting=hour<5||hour>=22?'İyi geceler':hour<11?'Günaydın':hour<18?'İyi günler':'İyi akşamlar';
 const name=displayName?.trim();
 return <div className={`panel-session-gate ${verified?'session-verified':''}`} role={verified?undefined:'status'} aria-live="polite">{verified&&name?<p className="session-greeting">Hoş geldiniz, {name}. {greeting}!</p>:null}<SecurityLock/>{!verified&&<span className="session-demo matrix-code" aria-hidden="true">{code}</span>}<p>{verified?name?'Oturum doğrulandı':message??'Oturum doğrulandı':message??'Oturum kontrol ediliyor…'}</p>{children}</div>;
}
