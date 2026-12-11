'use client';
import {usePathname,useSearchParams} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
/** Indeterminate feedback; no fabricated completion percentages or network polling. */
export default function NavigationProgress(){
 const path=usePathname(),search=useSearchParams().toString(),[state,setState]=useState('idle'),timers=useRef<ReturnType<typeof setTimeout>[]>([]),sequence=useRef(0);
 const clear=()=>{timers.current.forEach(clearTimeout);timers.current=[]};
 const finish=()=>{const n=++sequence.current;clear();setState(s=>s==='running'?'done':'idle');timers.current.push(setTimeout(()=>{if(sequence.current===n)setState('idle')},180))};
 useEffect(()=>{finish()},[path,search]);
 useEffect(()=>{
  const begin=()=>{const n=++sequence.current;clear();setState('idle');timers.current.push(setTimeout(()=>{if(sequence.current===n)setState('running')},140),setTimeout(()=>{if(sequence.current===n)finish()},12000));};
  const click=(e:MouseEvent)=>{if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;const a=(e.target as Element)?.closest?.('a[href]') as HTMLAnchorElement|null;if(!a||a.target||a.download)return;const url=new URL(a.href,location.href);if(url.origin===location.origin&&url.pathname!==location.pathname)begin()};
  document.addEventListener('click',click,true);window.addEventListener('popstate',begin);window.addEventListener('ks-tool-navigation-start',begin);window.addEventListener('ks-tool-navigation-end',finish);window.addEventListener('error',finish);window.addEventListener('pageshow',finish);
  return()=>{clear();document.removeEventListener('click',click,true);window.removeEventListener('popstate',begin);window.removeEventListener('ks-tool-navigation-start',begin);window.removeEventListener('ks-tool-navigation-end',finish);window.removeEventListener('error',finish);window.removeEventListener('pageshow',finish)};
 },[]);
 return <div className="navigation-progress" data-state={state} aria-hidden="true"><i/></div>;
}
