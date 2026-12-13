'use client';
import {usePathname,useSearchParams} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
/** URL commits and explicit panel/tool lifecycles, never invented percentages. */
export default function NavigationProgress(){
 const path=usePathname(),search=useSearchParams().toString(),[state,setState]=useState('idle'),[ready,setReady]=useState(false);
 const targetUrl=useRef<string|null>(null),pending=useRef(false),sequence=useRef(0),timers=useRef<ReturnType<typeof setTimeout>[]>([]);
 const clear=()=>{timers.current.forEach(clearTimeout);timers.current=[]};
 const finish=()=>{if(!pending.current)return;pending.current=false;const n=++sequence.current;clear();setState(s=>s==='running'?'done':'idle');timers.current.push(setTimeout(()=>{if(sequence.current===n)setState('idle')},180))};
 useEffect(()=>{const frame=requestAnimationFrame(()=>{window.dispatchEvent(new Event('ks-navigation-content-ready'))});return()=>cancelAnimationFrame(frame)},[path,search]);
 useEffect(()=>{
  let observer:MutationObserver|undefined;
  const settled=()=>{if(!pending.current||targetUrl.current&&targetUrl.current!==location.pathname+location.search)return;const loading=Array.from(document.querySelectorAll('.panel-loading,.ks-route-skeleton,.ks-tool-loading,main [aria-busy=true],.dashboard-content [aria-busy=true]')).some(el=>(el as HTMLElement).offsetParent!==null);if(!loading){const token=sequence.current;requestAnimationFrame(()=>{if(sequence.current===token)finish()})}};
  const begin=(target?:unknown)=>{targetUrl.current=typeof target==='string'?target:null;const n=++sequence.current;clear();pending.current=true;setState('idle');timers.current.push(setTimeout(()=>{if(sequence.current===n)setState('running')},100),setTimeout(()=>{if(sequence.current===n)finish()},15000));};
  const click=(e:MouseEvent)=>{if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const a=(e.target as Element)?.closest?.('a[href]') as HTMLAnchorElement|null;if(!a||a.target&&a.target!=='_self'||a.hasAttribute('download'))return;const url=new URL(a.href,location.href);if(url.origin===location.origin&&url.pathname+url.search!==location.pathname+location.search)begin(url.pathname+url.search)};
  const panelReady=()=>{observer?.disconnect();observer=new MutationObserver(settled);observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-busy','hidden']});settled()};
  const pop=()=>{begin();if(location.pathname==='/panel')panelReady()};
  setReady(true);document.addEventListener('click',click,true);window.addEventListener('popstate',pop);
  window.addEventListener('ks-panel-navigation-start',begin);window.addEventListener('ks-panel-navigation-ready',panelReady);window.addEventListener('ks-navigation-content-ready',panelReady);
  window.addEventListener('ks-tool-navigation-start',begin);window.addEventListener('ks-tool-navigation-end',finish);
  window.addEventListener('beforeunload',finish);window.addEventListener('ks-navigation-cancel',finish);window.addEventListener('error',finish);window.addEventListener('pageshow',finish);
  return()=>{clear();observer?.disconnect();document.removeEventListener('click',click,true);window.removeEventListener('popstate',pop);window.removeEventListener('ks-panel-navigation-start',begin);window.removeEventListener('ks-panel-navigation-ready',panelReady);window.removeEventListener('ks-navigation-content-ready',panelReady);window.removeEventListener('ks-tool-navigation-start',begin);window.removeEventListener('ks-tool-navigation-end',finish);window.removeEventListener('beforeunload',finish);window.removeEventListener('ks-navigation-cancel',finish);window.removeEventListener('error',finish);window.removeEventListener('pageshow',finish)};
 },[]);
 return <div className="navigation-progress" data-state={state} data-ready={ready||undefined} role="progressbar" aria-label="Sayfa açılıyor" aria-hidden={state==='idle'}><i/></div>;
}
