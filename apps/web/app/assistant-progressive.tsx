'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import AssistantContent from './assistant-content';
import {graphemes} from '../lib/student-conversation';
/** One finite clock per response. Content remains normal-flow Markdown throughout. */
export function ProgressiveContent({text,animate,onComplete}:{text:string;animate:boolean;onComplete:()=>void}){
 const [visible,setVisible]=useState(animate?'':text),callback=useRef(onComplete);callback.current=onComplete;
 useEffect(()=>{const motion=matchMedia('(prefers-reduced-motion: reduce)'),parts=graphemes(text);let frame=0,start=0,finished=false;
  const finish=()=>{if(finished)return;finished=true;cancelAnimationFrame(frame);setVisible(text);callback.current()};
  if(!animate||motion.matches){finish();return;}
  const duration=Math.min(6500,Math.max(450,parts.length*14));
  const tick=(now:number)=>{start||=now;const count=Math.min(parts.length,Math.floor(parts.length*(now-start)/duration));setVisible(parts.slice(0,count).join(''));if(count>=parts.length)finish();else frame=requestAnimationFrame(tick)};
  frame=requestAnimationFrame(tick);const change=()=>{if(motion.matches)finish()};motion.addEventListener('change',change);
  return()=>{cancelAnimationFrame(frame);motion.removeEventListener('change',change)};
 },[text,animate]);
 return <div className="assistant-progressive" aria-busy={visible!==text}><span className="sr-only">{text}</span><div aria-hidden={visible!==text||undefined}><AssistantContent text={visible}/></div></div>;
}
/** Serializes existing detail nodes with one clock; no data fetch or duplicated render tree. */
export function SequentialDetails({children,identity,animate,onComplete}:{children:ReactNode;identity:string;animate:boolean;onComplete:()=>void}){
 const root=useRef<HTMLDivElement>(null),callback=useRef(onComplete);callback.current=onComplete;
 useEffect(()=>{
  const host=root.current!,motion=matchMedia('(prefers-reduced-motion: reduce)');let frame=0,disposed=false,finished=false,start=0;
  const stages=[...host.querySelectorAll<HTMLElement>('[data-reply-stage]')].filter(el=>!el.parentElement?.closest('[data-reply-stage]')).map(el=>{
   const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode:node=>node.textContent?.trim()&&!node.parentElement?.closest('svg,.sr-only')?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});
   const texts:{node:Node;parts:string[];original:string}[]=[];let node;while(node=walker.nextNode())texts.push({node,original:node.textContent??'',parts:graphemes(node.textContent??'')});
   return {el,texts,length:texts.reduce((n,t)=>n+t.parts.length,0),visibility:el.style.visibility,inert:el.inert};
  });
  const restore=()=>{for(const s of stages){s.el.style.visibility=s.visibility;s.el.inert=s.inert;s.el.removeAttribute('aria-hidden');for(const t of s.texts)t.node.textContent=t.original;}};
  const finish=()=>{if(finished||disposed)return;finished=true;cancelAnimationFrame(frame);restore();host.setAttribute('aria-busy','false');callback.current()};
  if(!animate||motion.matches||!stages.length){finish();return;}
  host.setAttribute('aria-busy','true');for(const s of stages){s.el.style.visibility='hidden';s.el.inert=true;s.el.setAttribute('aria-hidden','true');for(const t of s.texts)t.node.textContent='';}
  const durations=stages.map(s=>Math.min(1000,Math.max(160,s.length*14))),total=durations.reduce((a,b)=>a+b,0),speed=Math.max(1,total/6500);
  const tick=(now:number)=>{if(disposed)return;start||=now;let elapsed=(now-start)*speed;
   for(let i=0;i<stages.length;i++){const s=stages[i],fraction=Math.max(0,Math.min(1,elapsed/durations[i]));if(elapsed>=0){s.el.style.visibility=s.visibility;s.el.removeAttribute('aria-hidden');}let count=Math.floor(s.length*fraction);for(const t of s.texts){t.node.textContent=t.parts.slice(0,Math.max(0,count)).join('');count-=t.parts.length;}if(fraction===1)s.el.inert=s.inert;elapsed-=durations[i];}
   if((now-start)*speed>=total)finish();else frame=requestAnimationFrame(tick);
  };
  frame=requestAnimationFrame(tick);const change=()=>{if(motion.matches)finish()};motion.addEventListener('change',change);
  return()=>{disposed=true;cancelAnimationFrame(frame);motion.removeEventListener('change',change);restore()};
 },[identity,animate]);
 return <div ref={root} className="assistant-sequential-details">{children}</div>;
}
