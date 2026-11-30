"use client";
import {useEffect,useState} from 'react';
const greeting='Merhaba! Sana nasıl yardımcı olabilirim? Son sınavının sonucunu mu arıyorsun, hangi konularda eksiğin olduğunu mu merak ediyorsun?';
export default function StudentAssistantGreeting(){
 const [length,setLength]=useState(0);
 useEffect(()=>{const media=matchMedia('(prefers-reduced-motion: reduce)');let timer:ReturnType<typeof setInterval>|undefined;const start=()=>{if(timer)clearInterval(timer);if(media.matches){setLength(greeting.length);return;}setLength(0);let count=0;timer=setInterval(()=>{count=Math.min(greeting.length,count+2);setLength(count);if(count===greeting.length)clearInterval(timer);},24);};start();media.addEventListener('change',start);return()=>{clearInterval(timer);media.removeEventListener('change',start);};},[]);
 return <p className="student-typed-greeting"><span className="sr-only">{greeting}</span><span aria-hidden="true">{greeting.slice(0,length)}{length<greeting.length&&<i className="student-type-caret"/>}</span></p>;
}
