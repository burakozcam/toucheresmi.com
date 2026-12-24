'use client';
import {useEffect,useRef,useState} from 'react';
import UiIcon from './ui-icon';
import {createPortal} from 'react-dom';
import '../public/araclar/tool-floating.css';
export type FloatingAction={id:string;label:string;disabled?:boolean;primary?:boolean};
export default function FloatingToolbar({actions,onAction,label='Belge araçları'}:{actions:FloatingAction[];onAction:(id:string)=>void;label?:string}){
 const bar=useRef<HTMLDivElement>(null),spacer=useRef<HTMLDivElement>(null),[mounted,setMounted]=useState(false);
 useEffect(()=>setMounted(true),[]);
 useEffect(()=>{const element=bar.current;if(!element)return;const resize=new ResizeObserver(()=>{if(spacer.current)spacer.current.style.height=element.getBoundingClientRect().height+36+'px'});resize.observe(element);return()=>resize.disconnect()},[mounted]);
 return <><div ref={spacer} aria-hidden="true"/>{mounted&&createPortal(<div className="ks-floating-toolbar" role="toolbar" aria-label={label} ref={bar} onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;const buttons=Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')),index=buttons.indexOf(document.activeElement as HTMLButtonElement);e.preventDefault();buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:(index+(e.key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length]?.focus()}}>{actions.map(action=><button type="button" key={action.id} disabled={action.disabled} data-primary={action.primary||undefined} title={action.label} aria-label={action.label} onClick={()=>onAction(action.id)}><UiIcon name={/download|export/.test(action.id)?'download':/undo/.test(action.id)?'undo':/prev|before/.test(action.id)?'chevron-left':/next|after/.test(action.id)?'chevron-right':/reset|cancel/.test(action.id)?'refresh':'document'}/><span>{action.label}</span></button>)}</div>,document.body)}</>;
}
