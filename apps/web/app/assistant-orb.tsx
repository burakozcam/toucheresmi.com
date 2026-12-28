'use client';
import {useEffect,useRef,useState} from 'react';
import {LightForm} from '../lib/assistant-orb/light-form.js';
import './assistant-orb.css';
export type AssistantOrbState='idle'|'typing'|'waiting';

/** The retained Orb renderer follows the written assistant's actual UI state. */
export default function AssistantOrb({state,concept=0,quality='auto'}:{state:AssistantOrbState;concept?:number;quality?:'auto'|'light'|'balanced'}){
 const canvas=useRef<HTMLCanvasElement>(null),form=useRef<LightForm|null>(null),current=useRef({concept,state});current.current={concept,state};
 const [error,setError]=useState('');
 const activity=(s:AssistantOrbState)=>s==='typing'?1:s==='waiting'?2:0;
 useEffect(()=>{
  if(!canvas.current)return;const node=canvas.current;let view:LightForm|null=null;const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const watchFallback=()=>{let visible=true;const pause=()=>node.parentElement?.style.setProperty('--kai-fallback-play',document.hidden||!visible?'paused':'running');const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;pause()});observer.observe(node.parentElement??node);pause();document.addEventListener('visibilitychange',pause);return()=>{observer.disconnect();document.removeEventListener('visibilitychange',pause)}};
  // Preserve the lightweight fallback on small devices.
  if(quality==='light'||navigator.hardwareConcurrency<=2||((navigator as Navigator&{deviceMemory?:number}).deviceMemory??8)<=2){setError('Bu cihazda hafif görünüm kullanılıyor.');return watchFallback()}
  const sync=()=>{if(!view)return;const {state,concept}=current.current;view.setConcept(concept);view.setTheme(document.documentElement.dataset.theme!=='dark');view.setActivity(activity(state));view.setMotion(state==='waiting'?1.3:state==='typing'?.55:.9);view.setRunning(!motion.matches)};
  const theme=new MutationObserver(sync);
  try{setError('');view=new LightForm(canvas.current,setError,quality==='balanced'?{tier:1}:undefined);
   // Preserve the existing low-cost fallback on software renderers.
   if(/SwiftShader|llvmpipe|software/i.test(view.stats().renderer)){view.dispose();form.current=null;setError('Yazılım çizimi yerine hafif görünüm kullanılıyor.');const releaseVisibility=watchFallback();return()=>{releaseVisibility();view?.dispose();queueMicrotask(()=>{if(!node.isConnected)view?.gl.getExtension('WEBGL_lose_context')?.loseContext()})}}
   if(process.env.NODE_ENV==='development')(node as HTMLCanvasElement&{__kaiStats?:()=>unknown}).__kaiStats=()=>view?.stats();form.current=view;sync();theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});motion.addEventListener('change',sync)}catch{setError('Lütfen WebGL 2 destekleyen bir tarayıcıda önizle.');view?.dispose()}
  return()=>{theme.disconnect();motion.removeEventListener('change',sync);view?.dispose();delete (node as HTMLCanvasElement&{__kaiStats?:()=>unknown}).__kaiStats;form.current=null;queueMicrotask(()=>{if(!node.isConnected)view?.gl.getExtension('WEBGL_lose_context')?.loseContext()})};
 },[quality]);
 useEffect(()=>{const view=form.current;if(!view)return;view.setConcept(concept);view.setActivity(activity(state));view.setMotion(state==='waiting'?1.3:state==='typing'?.55:.9);view.setRunning(!matchMedia('(prefers-reduced-motion: reduce)').matches)},[concept,state]);
 return <div className="assistant-orb-view" data-state={state}><canvas ref={canvas} hidden={!!error} aria-label={`${['Gelgit','İpek','Nefes'][concept]} · Asistan Orb`}/>{error&&<div className="assistant-orb-fallback" role="img" aria-label="Asistan Orb hafif görünüm"/>}<small hidden>{error}</small></div>;
}
