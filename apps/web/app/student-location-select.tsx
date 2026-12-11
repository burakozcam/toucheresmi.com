"use client";
import {useEffect,useId,useLayoutEffect,useRef,useState,type KeyboardEvent} from 'react';
import {createPortal} from 'react-dom';
export type LocationOption={id:string;label:string;key?:string};
const optionKey=(option:LocationOption)=>option.key??option.id;
/** Keep the trigger and open state stable while dependent requests replace options. */
export default function StudentLocationSelect({label,value,options,onChange,disabled=false,loading=false,empty='Seçenek bulunamadı.'}:{label:string;value:string;options:LocationOption[];onChange:(value:string)=>void;disabled?:boolean;loading?:boolean;empty?:string}){
 const id=useId(),root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null),panel=useRef<HTMLUListElement>(null),typed=useRef({text:'',at:0});
 const [open,setOpen]=useState(false),[active,setActive]=useState(''),[selectedKey,setSelectedKey]=useState(''),[position,setPosition]=useState({left:8,top:8,width:250,maxHeight:280});
 const selected=options.find(option=>option.id===value&&optionKey(option)===selectedKey)??options.find(option=>option.id===value),activeId=options.some(option=>optionKey(option)===active)?active:options[0]?optionKey(options[0]):undefined;
 useEffect(()=>{if(disabled)setOpen(false);},[disabled]);
 useLayoutEffect(()=>{
  if(!open)return;
  const place=()=>{const anchor=trigger.current;if(!anchor)return;const rect=anchor.getBoundingClientRect(),viewport=window.visualViewport,w=viewport?.width??innerWidth,h=viewport?.height??innerHeight,left=viewport?.offsetLeft??0,top=viewport?.offsetTop??0,below=h+top-rect.bottom-12,above=rect.top-top-12,up=below<180&&above>below,maxHeight=Math.max(70,Math.min(280,up?above:below)),height=Math.min(panel.current?.scrollHeight??maxHeight,maxHeight),next={left:Math.max(left+8,Math.min(rect.left,left+w-rect.width-8)),top:up?rect.top-height-6:rect.bottom+6,width:Math.min(rect.width,w-16),maxHeight};setPosition(previous=>JSON.stringify(previous)===JSON.stringify(next)?previous:next);};
  const outside=(e:Event)=>{if(e.target instanceof Node&&!root.current?.contains(e.target)&&!panel.current?.contains(e.target))setOpen(false);};
  place();const observer=new ResizeObserver(place);if(trigger.current)observer.observe(trigger.current);if(panel.current)observer.observe(panel.current);
  document.addEventListener('pointerdown',outside,true);document.addEventListener('focusin',outside);window.addEventListener('resize',place);window.addEventListener('scroll',place,true);window.visualViewport?.addEventListener('resize',place);
  return()=>{observer.disconnect();document.removeEventListener('pointerdown',outside,true);document.removeEventListener('focusin',outside);window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);window.visualViewport?.removeEventListener('resize',place);};
 },[open]);
 useEffect(()=>{if(open&&activeId)document.getElementById(id+'-'+activeId)?.scrollIntoView({block:'nearest'});},[open,activeId,id]);
 function choose(option:LocationOption){onChange(option.id);setOpen(false);setActive(optionKey(option));setSelectedKey(optionKey(option));trigger.current?.focus();}
 function keydown(e:KeyboardEvent<HTMLButtonElement>){
  if(e.key==='Tab'){setOpen(false);return;}if(e.key==='Escape'){e.preventDefault();setOpen(false);return;}
  if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();setOpen(true);const index=options.findIndex(option=>optionKey(option)===activeId);const next=options[e.key==='Home'?0:e.key==='End'?options.length-1:!open?Math.max(0,options.findIndex(option=>option.id===value)):Math.max(0,Math.min(options.length-1,index+(e.key==='ArrowDown'?1:-1)))];setActive(next?optionKey(next):'');return;}
  if((e.key==='Enter'||e.key===' ')&&open){e.preventDefault();const option=options.find(option=>optionKey(option)===activeId);if(option)choose(option);return;}
  if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key!==' '){e.preventDefault();const now=Date.now();typed.current={text:(now-typed.current.at<700?typed.current.text:'')+e.key,at:now};const option=options.find(option=>option.label.toLocaleLowerCase('tr-TR').startsWith(typed.current.text.toLocaleLowerCase('tr-TR')));if(option){setActive(optionKey(option));setOpen(true);}}
 }
 return <div ref={root} className="student-location-select"><label id={id+'-label'} htmlFor={id+'-trigger'}>{label}</label><button ref={trigger} id={id+'-trigger'} type="button" role="combobox" aria-labelledby={id+'-label'} aria-haspopup="listbox" aria-expanded={open} aria-controls={open?id+'-list':undefined} aria-activedescendant={open&&activeId?id+'-'+activeId:undefined} aria-required="true" disabled={disabled} onKeyDown={keydown} onClick={()=>{setActive(selected?optionKey(selected):options[0]?optionKey(options[0]):'');setOpen(v=>!v);}}><span>{selected?.label??`${label} seç`}</span><span aria-hidden="true">⌄</span></button>
 {open&&createPortal(<ul ref={panel} id={id+'-list'} role="listbox" aria-label={label} className="student-location-options" style={position}>{options.map(option=><li id={id+'-'+optionKey(option)} key={optionKey(option)} role="option" tabIndex={-1} aria-selected={selected===option} data-active={activeId===optionKey(option)} onPointerDown={e=>{if(e.pointerType==='mouse')e.preventDefault();}} onClick={()=>choose(option)}>{option.label}{selected===option&&<span aria-hidden="true">✓</span>}</li>)}{!options.length&&<li role="option" aria-disabled="true">{loading?'Yükleniyor…':empty}</li>}</ul>,trigger.current?.closest('dialog[open]')??document.body)}</div>;
}
