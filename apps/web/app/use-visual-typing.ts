'use client';
import {useEffect,useRef,useState} from 'react';
export function useVisualTyping(examples:readonly string[],active=true,repeat=true){
 const root=useRef<HTMLSpanElement>(null),[text,setText]=useState(''),[reduced,setReduced]=useState(false),[running,setRunning]=useState(false);
 useEffect(()=>{const media=matchMedia('(prefers-reduced-motion: reduce)');let timer:ReturnType<typeof setTimeout>|undefined,visible=false,index=0,count=0,deleting=false,done=false;
 const stop=()=>clearTimeout(timer);
 const tick=()=>{if(!active||!visible||document.hidden||media.matches||done)return;const phrase=examples[index];count+=deleting?-1:1;setText(phrase.slice(0,count));let delay=deleting?35+(count%3)*12:65+(count*17%70);if(count===phrase.length){if(!repeat){done=true;return}deleting=true;delay=1750}else if(count===0){deleting=false;index=(index+1)%examples.length;delay=450}timer=setTimeout(tick,delay)};
 const sync=()=>{stop();setReduced(media.matches);setRunning(active&&visible&&!document.hidden&&!media.matches);if(media.matches)setText(examples[0]);else if(active&&visible&&!document.hidden&&!done)timer=setTimeout(tick,180)};
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});if(root.current)observer.observe(root.current);media.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);sync();return()=>{stop();observer.disconnect();media.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync)};
 },[examples,active,repeat]);return {root,text,reduced,running};
}
