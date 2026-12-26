'use client';
import {useEffect,useRef,useState} from 'react';
import UiIcon from './ui-icon';
import {createPortal} from 'react-dom';
import '../public/araclar/tool-floating.css';
export type FloatingAction={id:string;label:string;disabled?:boolean;primary?:boolean;active?:boolean};
const navigation=/prev|next|before|after|zoom|fit|fullscreen/;
function icon(id:string){return /zoom-in/.test(id)?'zoom-in':/zoom-out/.test(id)?'zoom-out':/fit|fullscreen/.test(id)?'expand':/download|export/.test(id)?'download':/undo/.test(id)?'undo':/prev|before/.test(id)?'chevron-left':/next|after/.test(id)?'chevron-right':/reset|cancel/.test(id)?'refresh':/remove/.test(id)?'trash':/addText/.test(id)?'text':/addImage/.test(id)?'image':'document'}
export default function FloatingToolbar({actions,onAction,label='Belge araçları'}:{actions:FloatingAction[];onAction:(id:string)=>void;label?:string}){
 const bar=useRef<HTMLDivElement>(null),spacer=useRef<HTMLDivElement>(null),[mounted,setMounted]=useState(false);
 useEffect(()=>setMounted(true),[]);
 useEffect(()=>{const element=bar.current;if(!element)return;const resize=new ResizeObserver(()=>{if(spacer.current)spacer.current.style.height=element.getBoundingClientRect().height+36+'px'});resize.observe(element);return()=>resize.disconnect()},[mounted]);
 const control=(action:FloatingAction)=><button type="button" key={action.id} disabled={action.disabled} data-primary={action.primary||undefined} aria-pressed={action.active} title={action.label} aria-label={action.label} onClick={()=>onAction(action.id)}><UiIcon name={icon(action.id)}/><span>{action.label}</span></button>;
 return <><div ref={spacer} aria-hidden="true"/>{mounted&&createPortal(<div className="ks-floating-toolbar" role="toolbar" aria-label={label} ref={bar} onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;const buttons=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')),index=buttons.indexOf(document.activeElement as HTMLButtonElement);e.preventDefault();buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:(index+(e.key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length]?.focus()}}><div className="ks-toolbar-scroll">{[true,false].map(nav=>{const group=actions.filter(a=>!a.primary&&navigation.test(a.id)===nav);return group.length?<div key={String(nav)} className="ks-toolbar-group" role="group" aria-label={nav?'Görünüm ve sayfalar':'Düzenleme'}>{group.map(control)}</div>:null})}</div>{actions.some(a=>a.primary)&&<div className="ks-toolbar-group ks-toolbar-primary" role="group" aria-label="Çıktı">{actions.filter(a=>a.primary).map(control)}</div>}</div>,document.body)}</>;
}
