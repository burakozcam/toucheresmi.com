'use client';
import {answerKeyLevel} from '../lib/answer-key';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import Link from 'next/link';
import {catalogTerms} from '../../api/src/catalog-terms';
import {API_URL} from '../lib/api';
import PublisherLogo from './publisher-logo';
import {answerKeyPath} from '../lib/answer-key';
type RecordItem={id:string;examName:string;grade:number;educationLevel?:string;examType?:string|null;gradeLevels?:number[];publisherId:string;publisherName:string;logoVersion:string|null};
export type Suggestion={id:string;label:string;detail:string;href:string;publisherId:string;publisherName:string;logoVersion:string|null};
const cache=new Map<string,{until:number;items:Suggestion[]}>();
export function useSearchSuggestions(value:string,enabled:boolean){
 const [items,setItems]=useState<Suggestion[]>([]),[state,setState]=useState('idle');
 const current=useRef(0);
 useEffect(()=>{
  const sequence=++current.current,controller=new AbortController();setItems([]);setState('idle');
  const term=value.trim();if(!enabled||catalogTerms(term).join('').length<2)return;
  const timer=setTimeout(async()=>{
   const hit=cache.get(term);if(hit&&hit.until>Date.now()){setItems(hit.items);setState('done');return;}
   setState('loading');try{
    const response=await fetch(`${API_URL}/api/answer-key-suggestions?search=${encodeURIComponent(term)}`,{signal:controller.signal});
    if(!response.ok)throw Error();const data=await response.json();if(current.current!==sequence)return;
    const rows:RecordItem[]=Array.isArray(data.items)?data.items.slice(0,8):[],seen=new Set<string>(),next:Suggestion[]=[];
    for(const row of rows){if(!seen.has(row.publisherId)&&seen.size<2){seen.add(row.publisherId);next.push({...row,id:'publisher-'+row.publisherId,label:row.publisherName,detail:'Yayınevi',href:`/cevap-anahtarlari?publisherId=${encodeURIComponent(row.publisherId)}`})}}
    for(const row of rows)next.push({...row,label:row.examName,detail:`Sınav · ${answerKeyLevel(row)} · ${row.publisherName}`,href:answerKeyPath({...row,publisher:{name:row.publisherName}})});
    const result=next.slice(0,8);if(cache.size>=24)cache.delete(cache.keys().next().value!);cache.set(term,{until:Date.now()+60000,items:result});setItems(result);setState('done');
   }catch{if(!controller.signal.aborted&&current.current===sequence)setState('error')}
  },350);
  return()=>{clearTimeout(timer);controller.abort()};
 },[value,enabled]);
 return {items,state};
}
export function SearchSuggestions({items,active,state,choose}:{items:Suggestion[];active:number;state:string;choose:()=>void}){
 const [box,setBox]=useState<{left:number;top:number;width:number;height:number}|null>(null);
 useLayoutEffect(()=>{const sync=()=>{const r=document.querySelector('.hero-search>div')?.getBoundingClientRect();if(r)setBox({left:r.left,top:r.bottom+6,width:r.width,height:Math.max(100,innerHeight-r.bottom-18)})};sync();window.addEventListener('resize',sync);window.addEventListener('scroll',sync,{passive:true});return()=>{window.removeEventListener('resize',sync);window.removeEventListener('scroll',sync)}},[]);
 if(!box)return null;
 return createPortal(<ul style={{position:'fixed',left:box.left,top:box.top,width:box.width,maxHeight:Math.min(380,box.height),boxSizing:'border-box'}} id="home-search-options" role="listbox" aria-label="Katalog önerileri" className="home-search-options">{items.map((item,index)=><li id={`home-option-${index}`} role="option" aria-selected={active===index} key={item.id}><Link onPointerDown={e=>{if(e.pointerType==='mouse')e.preventDefault()}} href={item.href} tabIndex={-1} onClick={choose}><PublisherLogo id={item.publisherId} name={item.publisherName} version={item.logoVersion}/><span><strong>{item.label}</strong><small>{item.detail}</small></span></Link></li>)}{!items.length&&<li role="presentation"><span role="status">{state==='loading'?'Öneriler aranıyor…':state==='error'?'Öneriler yüklenemedi. Bul ile arayabilirsiniz.':'Öneri bulunamadı. Bul ile arayabilirsiniz.'}</span></li>}</ul>,document.body);
}
