'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {graphemes} from '../lib/student-conversation';
/** A single finite clock for reveals, writing and SVG strokes, preserving elapsed time on pause. */
export default function ScenePlayer({children,duration,label,className='',replayLabel='Tekrar izle'}:{children:ReactNode;duration:number;label:string;className?:string;replayLabel?:string}){
 const root=useRef<HTMLDivElement>(null),[replay,setReplay]=useState(0),[done,setDone]=useState(false);
 useEffect(()=>{
  const node=root.current!,motion=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
  let visible=false,disposed=false,prepared=false,animations:Animation[]=[],clock:Animation|undefined,typeFrame=0,pointerFrame=0,px=0,py=0;
  const writers=[...node.querySelectorAll<HTMLElement>('[data-type]')].map(el=>({el,parts:graphemes(el.textContent??''),at:Number(el.dataset.type),rate:Number(el.dataset.rate??25),last:-1}));
  node.dataset.ready='true';delete node.dataset.finished;node.querySelectorAll<HTMLElement>('[data-window]').forEach(el=>el.style.removeProperty('opacity'));setDone(false);
  const write=()=>{const t=Number(clock?.currentTime??0);for(const w of writers){const count=motion.matches?w.parts.length:Math.max(0,Math.min(w.parts.length,Math.floor((t-w.at)/w.rate)));if(count!==w.last){w.el.textContent=w.parts.slice(0,count).join('');w.last=count}}};
  const finish=()=>{node.dataset.finished='true';node.dataset.playing='false';node.dataset.reduced=String(motion.matches);node.querySelectorAll<HTMLElement>('[data-window]').forEach(el=>{el.style.opacity=motion.matches||Number(el.dataset.window!.split(':')[1])>=duration?'1':'0'});setDone(true);if(typeFrame)cancelAnimationFrame(typeFrame);typeFrame=0;for(const w of writers)w.el.textContent=w.parts.join('')};
  const trackText=()=>{typeFrame=0;write();if(!disposed&&clock?.playState==='running'&&!document.hidden&&visible)typeFrame=requestAnimationFrame(trackText)};
  const add=(a:Animation)=>{a.pause();animations.push(a)};
  const prepare=()=>{prepared=true;node.dataset.reduced=String(motion.matches);if(motion.matches){finish();return}
   node.querySelectorAll<HTMLElement>('[data-reveal]').forEach(el=>add(el.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0)'}],{duration:450,delay:Number(el.dataset.reveal),fill:'both',easing:'ease-out'})));
   node.querySelectorAll<HTMLElement>('[data-pulse]').forEach(el=>add(el.animate([{borderColor:'#365b9c44',background:'#365b9c06'},{borderColor:'#4267ad',background:'#4267ad18'},{borderColor:'#365b9c44',background:'#365b9c06'}],{duration:1100,delay:Number(el.dataset.pulse)})));
   node.querySelectorAll<HTMLElement>('[data-packet]').forEach(el=>add(el.animate([{opacity:0,transform:'translateX(0)'},{opacity:1,offset:.15},{opacity:0,transform:'translateX(25px)'}],{duration:650,delay:Number(el.dataset.packet),fill:'both'})));
   node.querySelectorAll<SVGPathElement>('[data-draw]').forEach(el=>{const length=el.getTotalLength();el.style.strokeDasharray=String(length);add(el.animate([{strokeDashoffset:length},{strokeDashoffset:0}],{duration:Number(el.dataset.drawDuration??650),delay:Number(el.dataset.draw),fill:'both',easing:'ease-out'}))});
   node.querySelectorAll<HTMLElement>('[data-window]').forEach(el=>{const [start,end]=el.dataset.window!.split(':').map(Number),keys:Keyframe[]=[{opacity:0,offset:0},{opacity:0,offset:start/duration},{opacity:1,offset:Math.min(1,(start+180)/duration)}];if(end<duration)keys.push({opacity:1,offset:(end-180)/duration},{opacity:0,offset:end/duration},{opacity:0,offset:1});else keys.push({opacity:1,offset:1});add(el.animate(keys,{duration,fill:'both'}))});
   clock=node.animate([{outlineOffset:'0px'},{outlineOffset:'0px'}],{duration,fill:'forwards'});add(clock);void clock.finished.then(()=>{if(!disposed)finish()}).catch(()=>{});write();
  };
  const sync=()=>{if(motion.matches&&!prepared)prepare();if(visible&&!document.hidden&&!prepared)prepare();const play=visible&&!document.hidden&&!motion.matches&&!node.dataset.finished;node.dataset.playing=String(play);animations.forEach(a=>{if(a.playState==='finished')return;play?a.play():a.pause()});cancelAnimationFrame(typeFrame);typeFrame=0;if(play&&writers.length)typeFrame=requestAnimationFrame(trackText)};
  const resetPointer=()=>{cancelAnimationFrame(pointerFrame);pointerFrame=0;delete node.dataset.pointer;node.style.removeProperty('--material-x');node.style.removeProperty('--material-y')};
  const pointer=(e:PointerEvent)=>{if(e.pointerType!=='mouse'||motion.matches||!fine.matches)return;px=e.clientX;py=e.clientY;if(!pointerFrame)pointerFrame=requestAnimationFrame(()=>{pointerFrame=0;const r=node.getBoundingClientRect();node.style.setProperty('--material-x',`${px-r.left}px`);node.style.setProperty('--material-y',`${py-r.top}px`);node.dataset.pointer='true'})};
  const preference=()=>{resetPointer();if(motion.matches){animations.forEach(a=>a.cancel());animations=[];prepared=false;prepare()}else if(node.dataset.finished)finish();sync()};
  const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()},{threshold:.15});observer.observe(node);motion.addEventListener('change',preference);fine.addEventListener('change',resetPointer);document.addEventListener('visibilitychange',sync);node.addEventListener('pointermove',pointer,{passive:true});node.addEventListener('pointerleave',resetPointer);sync();
  return()=>{disposed=true;observer.disconnect();animations.forEach(a=>a.cancel());cancelAnimationFrame(typeFrame);resetPointer();motion.removeEventListener('change',preference);fine.removeEventListener('change',resetPointer);document.removeEventListener('visibilitychange',sync);node.removeEventListener('pointermove',pointer);node.removeEventListener('pointerleave',resetPointer);for(const w of writers)w.el.textContent=w.parts.join('')};
 },[duration,replay]);
 return <div ref={root} className={`story-glass ${className}`} role="group" aria-label={label}>{children}<button className="story-replay" hidden={!done} onClick={()=>setReplay(n=>n+1)} type="button">{replayLabel} <span aria-hidden="true">↻</span></button></div>
}
export function SceneText({text,at,rate=25}:{text:string;at:number;rate?:number}){return <><span className="sr-only">{text}</span><span aria-hidden="true" data-type={at} data-rate={rate}>{text}</span></>}
