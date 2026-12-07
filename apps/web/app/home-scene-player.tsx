'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
/** One finite WAAPI timeline; visibility pauses preserve elapsed time. No render loop. */
export default function ScenePlayer({children,duration,label}:{children:ReactNode;duration:number;label:string}){
 const root=useRef<HTMLDivElement>(null),[replay,setReplay]=useState(0),[done,setDone]=useState(false);
 useEffect(()=>{
  const node=root.current!,motion=matchMedia('(prefers-reduced-motion: reduce)');let visible=false,disposed=false,animations:Animation[]=[];
  node.dataset.ready='true';setDone(false);
  const finish=()=>{node.dataset.finished='true';node.dataset.playing='false';setDone(true)};
  const prepare=()=>{animations.forEach(a=>a.cancel());animations=[];delete node.dataset.finished;
   if(motion.matches){finish();return;}
   node.querySelectorAll<HTMLElement>('[data-reveal]').forEach(el=>{const at=Number(el.dataset.reveal);const a=el.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0)'}],{duration:450,delay:at,fill:'both',easing:'ease-out'});a.pause();animations.push(a)});
   node.querySelectorAll<HTMLElement>('[data-pulse]').forEach(el=>{const a=el.animate([{borderColor:'#41bcc644',background:'#41bcc606'},{borderColor:'#41bcc6',background:'#41bcc622'},{borderColor:'#41bcc644',background:'#41bcc606'}],{duration:1100,delay:Number(el.dataset.pulse),fill:'none'});a.pause();animations.push(a)});
   node.querySelectorAll<HTMLElement>('[data-packet]').forEach(el=>{const a=el.animate([{opacity:0,transform:'translateX(0)'},{opacity:1,offset:.15},{opacity:0,transform:'translateX(25px)'}],{duration:650,delay:Number(el.dataset.packet),fill:'both'});a.pause();animations.push(a)});
   const clock=node.animate([{outlineOffset:'0px'},{outlineOffset:'0px'}],{duration,fill:'forwards'});clock.pause();animations.push(clock);void clock.finished.then(()=>{if(!disposed)finish()}).catch(()=>{});
  };
  const sync=()=>{const play=visible&&!document.hidden&&!motion.matches;node.dataset.playing=String(play&&!node.dataset.finished);animations.forEach(a=>{if(a.playState==='finished')return;play?a.play():a.pause()})};
  prepare();const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()},{threshold:.2});observer.observe(node);
  const preference=()=>{prepare();sync()};motion.addEventListener('change',preference);document.addEventListener('visibilitychange',sync);
  return()=>{disposed=true;observer.disconnect();animations.forEach(a=>a.cancel());motion.removeEventListener('change',preference);document.removeEventListener('visibilitychange',sync)};
 },[duration,replay]);
 return <div ref={root} className="story-glass" role="group" aria-label={label}>{children}<button className="story-replay" hidden={!done} onClick={()=>setReplay(n=>n+1)} type="button">Tekrar izle <span aria-hidden="true">↻</span></button></div>
}
