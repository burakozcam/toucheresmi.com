'use client';
import {useLayoutEffect,useRef} from 'react';
import UiIcon from './ui-icon';
import {assistantPresentation} from '../lib/assistant-presentation';

/** The shared written composer; audio capture belongs to the explicit voice control. */
export default function AssistantComposer({value,onChange,onSend,onStop,busy,role='STUDENT',docked=false,placeholder}:{placeholder?:string;docked?:boolean;value:string;onChange:(value:string)=>void;onSend:()=>void;onStop:()=>void;busy:boolean;role?:string}){
 const shell=useRef<HTMLFormElement>(null),previousTop=useRef<number|null>(null);
 useLayoutEffect(()=>{const el=shell.current;if(!el)return;const top=el.getBoundingClientRect().top;if(previousTop.current!==null&&docked&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const animation=el.animate([{transform:`translateY(${previousTop.current-top}px)`},{transform:'none'}],{duration:280,easing:'cubic-bezier(.2,.7,.2,1)'});previousTop.current=top;return()=>animation.cancel()}previousTop.current=top},[docked]);
 const field=useRef<HTMLTextAreaElement>(null),composing=useRef(false);
 useLayoutEffect(()=>{const el=field.current;if(!el)return;
  const resize=()=>{if(!el.clientWidth)return;el.style.height='auto';el.style.height=Math.min(el.scrollHeight,180)+'px';};
  resize();let width=el.clientWidth;const observer=new ResizeObserver(()=>{if(el.clientWidth!==width){width=el.clientWidth;resize();}});observer.observe(el);return()=>observer.disconnect();
 },[value,role]);
 return <form ref={shell} className="assistant-form assistant-composer" aria-busy={busy} onSubmit={e=>{e.preventDefault();if(!busy&&value.trim())onSend();}}>
  <label><span className="sr-only">KAI’ya sor</span><textarea ref={field} data-help-id="student-workspace-5" rows={1} maxLength={500} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder??assistantPresentation(undefined,role).placeholder} onCompositionStart={()=>{composing.current=true;}} onCompositionEnd={()=>{composing.current=false;}} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!composing.current&&!e.nativeEvent.isComposing){e.preventDefault();if(!busy&&value.trim())onSend();}}}/></label>
  {busy?<button key="stop" data-help-id="assistant-composer-stop" type="button" className="assistant-send assistant-stop" aria-label="Yanıt beklemeyi durdur" onClick={e=>{e.preventDefault();onStop();}}><svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><rect x="5" y="5" width="10" height="10" rx="2" fill="currentColor"/></svg></button>:<button key="send" data-help-id="student-workspace-6" type="submit" className="assistant-send" aria-label="Gönder" disabled={!value.trim()}><UiIcon name="arrow-right"/></button>}
 </form>;
}
