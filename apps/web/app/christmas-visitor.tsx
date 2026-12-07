"use client";

import { useEffect, useRef, useState } from "react";
import "./christmas-visitor.css";
import {createPortal} from "react-dom";

const DISMISSED_KEY = "ks-christmas-dismissed";
const AUDIO_CLIP = "/seasonal/jingle-bells-01-39.m4a";
let dismissedInMemory = false;
const colors = ["#d85870", "#4eaaa0", "#e8bb57", "#9083d2", "#6ba4d5", "#ef9971", "#a0c66d"];

export default function ChristmasVisitor() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let dismissed = dismissedInMemory;
    try { dismissed ||= sessionStorage.getItem(DISMISSED_KEY) === "1"; } catch { /* In-memory fallback. */ }
    try { dismissed ||= document.cookie.split(";").some(value => value.trim() === `${DISMISSED_KEY}=1`); } catch { /* Storage fallback above. */ }
    setVisible(!dismissed);
  }, []);
  function dismiss() {
    dismissedInMemory = true;
    try { sessionStorage.setItem(DISMISSED_KEY, "1"); } catch { /* In-memory fallback. */ }
    // A session cookie also covers newly opened tabs in this browser session.
    try { document.cookie = `${DISMISSED_KEY}=1; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`; } catch { /* In-memory/storage fallback. */ }
    setVisible(false);
  }
  return visible ? createPortal(<Visitor onDismiss={dismiss}/>,document.body) : null;
}

function Visitor({onDismiss}:{onDismiss:()=>void}){
 const root=useRef<HTMLElement>(null),traveler=useRef<HTMLDivElement>(null),audio=useRef<HTMLAudioElement|null>(null),requested=useRef(false);
 const [playing,setPlaying]=useState(false),[status,setStatus]=useState('');
 function stop(){requested.current=false;audio.current?.pause();setPlaying(false)}
 async function toggleMusic(){if(requested.current){stop();return}const player=audio.current??new Audio(AUDIO_CLIP);audio.current=player;player.preload='none';player.onended=()=>{requested.current=false;setPlaying(false)};requested.current=true;try{await player.play();if(document.hidden||!requested.current){stop();return}setPlaying(true);setStatus('Noel müziği çalıyor.')}catch{stop();setStatus('Müzik oynatılamadı. Yeniden deneyebilirsiniz.')}}
 useEffect(()=>{
  const scene=root.current!,actor=traveler.current!,motion=matchMedia('(prefers-reduced-motion: reduce)');let travel:Animation|null=null,blocked=false,disposed=false;
  const modalOpen=()=>!!document.querySelector('.cookie-notice,dialog[open],[aria-modal="true"],.login-page,.recovery-page,.mfa-card');
  const pause=()=>{blocked=modalOpen();scene.dataset.blocked=String(blocked);const paused=document.hidden||blocked||motion.matches;scene.dataset.paused=String(paused);if(travel)paused?travel.pause():travel.play();if((document.hidden||blocked)&&audio.current){audio.current.pause();setPlaying(false)}else if(requested.current&&audio.current)void audio.current.play().then(()=>{if(!disposed)setPlaying(true)}).catch(()=>{requested.current=false})};
  const resize=()=>{const progress=travel&&travel.effect?.getComputedTiming().progress;travel?.cancel();const distance=Math.max(0,innerWidth-actor.offsetWidth-192);travel=actor.animate([{transform:'translateX(0)'},{transform:`translateX(${distance}px)`}],{duration:Math.max(18000,distance/22*1000),direction:'alternate',iterations:Infinity,easing:'linear'});if(progress!=null)travel.currentTime=progress*Number(travel.effect?.getTiming().duration);pause()};
  const observer=new MutationObserver(pause);observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open','aria-modal']});
  motion.addEventListener('change',pause);document.addEventListener('visibilitychange',pause);window.addEventListener('resize',resize);resize();
  return()=>{disposed=true;travel?.cancel();observer.disconnect();motion.removeEventListener('change',pause);document.removeEventListener('visibilitychange',pause);window.removeEventListener('resize',resize);audio.current?.pause();audio.current=null;requested.current=false};
 },[]);
 const parts='/seasonal/santa-parts.svg';
 return <aside ref={root} className="christmas-scene" aria-label="Noel Baba" data-playing={playing}><div ref={traveler} className="christmas-traveler"><div className="christmas-facing"><img className="christmas-cart" src="/seasonal/gift-cart.svg" width="110" height="100" alt="" draggable={false}/><button className="christmas-music" type="button" aria-label={playing?'Noel müziğini durdur':'Noel müziğini başlat'} aria-pressed={playing} onClick={()=>void toggleMusic()}><span aria-hidden="true">{playing?'Ⅱ':'♫'}</span></button><div className="christmas-santa" aria-hidden="true">
          <svg viewBox="0 0 80 116" aria-hidden="true" focusable="false">
            <ellipse cx="40" cy="112" rx="28" ry="3" fill="#233b48" opacity=".14"/>
            <g className="christmas-leg christmas-leg-back"><use href={`${parts}#leg`}/></g>
            <g className="christmas-leg christmas-leg-front"><use href={`${parts}#leg`}/></g>
            <g className="christmas-body"><use href={`${parts}#body`}/><g className="christmas-head"><g className="christmas-head-side"><use href={`${parts}#head`}/></g><g className="christmas-head-front"><use href={`${parts}#front`}/></g></g><g className="christmas-arm"><use href={`${parts}#arm`}/></g></g>
          </svg>
 </div></div><button type="button" className="christmas-close" aria-label="Noel Baba animasyonunu kapat" onClick={()=>{stop();onDismiss()}}>×</button></div><span className="sr-only" role="status">{status}</span></aside>;
}
