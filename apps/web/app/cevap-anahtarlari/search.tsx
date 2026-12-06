'use client';
import {useEffect,useState} from 'react';
export default function CatalogSearch({initialSearch='',publisherId='',grade=''}:{initialSearch?:string;publisherId?:string;grade?:string}){
 const [selectedPublisher,setSelectedPublisher]=useState(publisherId),[selectedGrade,setSelectedGrade]=useState(grade);
 useEffect(()=>{const update=(e:Event)=>{const detail=(e as CustomEvent).detail;setSelectedPublisher(detail.publisherId);setSelectedGrade(detail.grade);};window.addEventListener('ks-catalog-filters',update);return()=>window.removeEventListener('ks-catalog-filters',update);},[]);
 return <form action="/cevap-anahtarlari" method="get" className="catalog-instant-search" role="search"><label>Sınav ara<input data-catalog-search type="search" name="search" aria-label="Cevap anahtarlarında ara" defaultValue={initialSearch} maxLength={200} placeholder="Sınav veya yayınevi adı" onChange={e=>window.dispatchEvent(new CustomEvent('ks-catalog-search',{detail:e.target.value}))}/></label>{selectedPublisher&&<input type="hidden" name="publisherId" value={selectedPublisher}/>} {selectedGrade&&<input type="hidden" name="grade" value={selectedGrade}/>}<button className="button button-navy" type="submit">Ara</button></form>;
}
