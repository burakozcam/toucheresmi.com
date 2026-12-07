'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import {graphemes} from '../lib/student-conversation';
/** Per mounted message, never keyed by session secrets or a module-level seen set. */
export function TypedSentence({text,identity,animate=true,onComplete}:{text:string;identity:string;animate?:boolean;onComplete?:()=>void}){
 const parts=useMemo(()=>graphemes(text),[text]),[length,setLength]=useState(animate?0:parts.length),done=useRef(!animate),callback=useRef(onComplete);callback.current=onComplete;
 useEffect(()=>{const motion=matchMedia('(prefers-reduced-motion: reduce)');let timer:ReturnType<typeof setTimeout>|undefined,disposed=false,count=0;
  const finish=()=>{clearTimeout(timer);done.current=true;setLength(parts.length);callback.current?.()};
  if(!animate||done.current||motion.matches){finish();return}
  setLength(0);const tick=()=>{if(disposed)return;count++;setLength(count);if(count>=parts.length)finish();else timer=setTimeout(tick,25)};timer=setTimeout(tick,25);
  const preference=()=>{if(motion.matches)finish()};motion.addEventListener('change',preference);
  return()=>{disposed=true;clearTimeout(timer);motion.removeEventListener('change',preference)};
 },[identity,text,animate,parts]);
 return <><span className="sr-only">{text}</span><span aria-hidden="true">{parts.slice(0,length).join('')}{length<parts.length&&<i className="student-type-caret"/>}</span></>;
}
export default function StudentAssistantGreeting({name}:{name?:string;session?:string}){return <p className="student-typed-greeting">{name?`Merhaba, ${name.trim().split(/\s+/)[0]}. Bugün hangi sonucuna bakalım?`:'Merhaba. Bugün hangi sonucuna bakalım?'}</p>}
