'use client';
import {useEffect,useState} from 'react';

export default function BackToTop(){
 const [visible,setVisible]=useState(false),[obstructed,setObstructed]=useState(false),[raised,setRaised]=useState(false);
 useEffect(()=>{
  const scroll=()=>setVisible(window.scrollY>480);
  const check=()=>{setObstructed(!!document.querySelector('.cookie-notice,.consent-banner,.cookie-banner,[aria-modal="true"],.panel-session-gate'));setRaised(!!document.querySelector('.help-launcher,.whatsapp-float'));};
  const observer=new MutationObserver(check);
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-modal']});
  window.addEventListener('scroll',scroll,{passive:true});scroll();check();
  return()=>{observer.disconnect();window.removeEventListener('scroll',scroll);};
 },[]);
 return <button type="button" className="back-to-top" data-raised={raised} hidden={!visible||obstructed} aria-label="Sayfanın başına dön" onClick={()=>{
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const target=document.querySelector<HTMLElement>('main h1,main,[role="main"],h1');
  if(target){if(!target.hasAttribute('tabindex')){target.setAttribute('tabindex','-1');target.addEventListener('blur',()=>target.removeAttribute('tabindex'),{once:true});}target.focus({preventScroll:true});}
  window.scrollTo({top:0,behavior:reduced?'instant':'smooth'});
 }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 12 6-6 6 6M12 6v14"/></svg></button>;
}
