"use client";
import {useEffect,useState} from 'react';
const seen=new Set<string>();
export function TypedSentence({text,identity}:{text:string;identity:string}){
 const [length,setLength]=useState(()=>seen.has(identity)?text.length:0);
 useEffect(()=>{const media=matchMedia('(prefers-reduced-motion: reduce)');let timer:ReturnType<typeof setInterval>|undefined;const finish=()=>{clearInterval(timer);setLength(text.length);seen.add(identity);};if(media.matches||seen.has(identity)){finish();return;}seen.add(identity);let count=0;timer=setInterval(()=>{count=Math.min(text.length,count+1);setLength(count);if(count===text.length)clearInterval(timer);},22);const change=()=>{if(media.matches)finish();};media.addEventListener('change',change);return()=>{clearInterval(timer);media.removeEventListener('change',change);};},[identity,text]);
 return <><span className="sr-only">{text}</span><span aria-hidden="true">{text.slice(0,length)}{length<text.length&&<i className="student-type-caret"/>}</span></>;
}
export default function StudentAssistantGreeting({name,session='public'}:{name?:string;session?:string}){const first=name?.trim().split(/\s+/)[0];const text=first?`Merhaba, ${first}! Bugün neye bakalım?`:'Merhaba! Bugün neye bakalım?';return <p className="student-typed-greeting"><TypedSentence text={text} identity={`greeting:${session}`}/></p>;}
