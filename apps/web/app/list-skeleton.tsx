'use client';
import {useEffect,useState} from 'react';
export default function ListSkeleton({rows=4,label='Liste yükleniyor'}:{rows?:number;label?:string}){
 const [shown,setShown]=useState(false);
 useEffect(()=>{const timer=setTimeout(()=>setShown(true),180);return()=>clearTimeout(timer);},[]);
 return <div className="list-skeleton" aria-label={label} role="status" data-visible={shown}><span className="sr-only">{label}…</span>{Array.from({length:rows},(_,i)=><div className="list-skeleton-row" key={i}><i/><span/><span/></div>)}</div>;
}
