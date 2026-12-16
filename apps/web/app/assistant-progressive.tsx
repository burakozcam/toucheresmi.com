'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import AssistantContent from './assistant-content';
/** A single React text node grows in bounded batches. No concurrent DOM writer or partial Markdown trees. */
export function ProgressiveContent({text,animate,onComplete,children}:{text:string;animate:boolean;onComplete:()=>void;children?:ReactNode}){
 const [skip,setSkip]=useState(false);
 const [visible,setVisible]=useState(animate?0:text.length),callback=useRef(onComplete);callback.current=onComplete;
 useEffect(()=>{const motion=matchMedia('(prefers-reduced-motion: reduce)');let timer:ReturnType<typeof setTimeout>|undefined,disposed=false,start=performance.now(),finished=false;
 const finish=()=>{if(disposed||finished)return;finished=true;clearTimeout(timer);setVisible(text.length);callback.current()};
 if(!animate||motion.matches||skip){finish();return}setVisible(0);
 const duration=Math.min(3600,Math.max(360,text.length*5));
 const tick=()=>{if(disposed)return;if(document.hidden)return;const count=Math.min(text.length,Math.ceil(text.length*(performance.now()-start)/duration));const safe=count<text.length&&/[\uD800-\uDBFF]/.test(text[count-1]??'')?count-1:count;setVisible(safe);if(count>=text.length)finish();else timer=setTimeout(tick,45)};timer=setTimeout(tick,45);
 const change=()=>{if(motion.matches)finish()},visibility=()=>{clearTimeout(timer);if(!document.hidden&&!finished)tick()};motion.addEventListener('change',change);document.addEventListener('visibilitychange',visibility);return()=>{disposed=true;clearTimeout(timer);motion.removeEventListener('change',change);document.removeEventListener('visibilitychange',visibility)};
 },[text,animate,skip]);
 const writing=visible<text.length;
 return <div className="assistant-progressive" aria-busy={writing}>{writing?<><span className="sr-only">Asistan yanıtı yazılıyor.</span><p className="assistant-writing-text" aria-hidden="true">{text.slice(0,visible)}</p><button type="button" className="text-link assistant-finish-writing" data-help-id="assistant-finish-writing" onClick={()=>setSkip(true)}>Yanıtın tamamını göster</button></>:<><AssistantContent text={text}/>{children}</>}</div>;
}
/** Details remain wholly owned by React; text nodes are never emptied or restored by a second clock. */
export function SequentialDetails({children,identity,animate,onComplete,footer}:{children:ReactNode;identity:string;animate:boolean;onComplete:()=>void;footer?:ReactNode}){
 const callback=useRef(onComplete);callback.current=onComplete;const [ready,setReady]=useState(!animate);
 useEffect(()=>{const delay=animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches?180:0;const timer=setTimeout(()=>{setReady(true);callback.current()},delay);return()=>clearTimeout(timer)},[identity,animate]);
 return <div className="assistant-sequential-details" data-animate={animate}>{children}{(!animate||ready)&&footer}</div>;
}
