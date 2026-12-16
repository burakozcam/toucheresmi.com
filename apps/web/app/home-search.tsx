"use client";
import {useState} from 'react';
import {useVisualTyping} from './use-visual-typing';
const examples=['Fenomen Yayınları','Özdebir Yayınları','8. sınıf deneme sınavı','MUBA Yayınları','7. sınıf matematik','Hız Yayınları','Nartest Yayınları','LGS deneme sınavı'];
import {API_URL} from '../lib/api';
import UiIcon from './ui-icon';
export default function HomeSearch(){const [focused,setFocused]=useState(false),[value,setValue]=useState('');const typing=useVisualTyping(examples,!focused&&!value);return <form id="sinav-ara" className="hero-search" action="/cevap-anahtarlari" role="search" autoComplete="off" onSubmit={event=>{
 const term=String(new FormData(event.currentTarget).get('search')??'').trim();if(term)void fetch(`${API_URL}/api/search-history`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({term}),keepalive:true}).catch(()=>{});
 }}><label htmlFor="home-exam-search">Sınav Ara</label><div><UiIcon name="search"/><span className="home-search-input"><input onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} onChange={e=>setValue(e.target.value)} id="home-exam-search" name="search" type="search" autoComplete="off" autoCorrect="off" spellCheck={false} placeholder="Yayınevi, sınav veya sınıf ara…" maxLength={200}/><span ref={typing.root} className="search-typing" data-playing={typing.running} aria-hidden="true" hidden={focused||!!value||typing.reduced}>{typing.text}<i/></span></span><button className="button button-navy" type="submit" aria-label="Cevap anahtarlarını bul">Bul <UiIcon name="arrow"/></button></div><small className="search-privacy">Gönderilen arama ifadeleri, kişisel bilgiler filtrelenerek 30 gün saklanır. Kişisel bilgi yazmayın.</small></form>;}
