'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {trSearch} from '../../lib/reading';
import styles from './filter.module.css';
// Definitions stay in server HTML. The browser only filters the existing DOM.
export default function GlossaryFilter({total,letters,children}:{total:number;letters:string[];children:ReactNode}){
 const [query,setQuery]=useState(''),[category,setCategory]=useState('Tümü'),[count,setCount]=useState(total),[visibleLetters,setVisibleLetters]=useState(letters);
 const content=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  let count=0;const visible:string[]=[];
  content.current?.querySelectorAll<HTMLElement>('[data-glossary-letter]').forEach(section=>{
   let matches=0;
   section.querySelectorAll<HTMLElement>('[data-glossary-term]').forEach(article=>{
    const text=(article.querySelector('h3')?.textContent??'')+' '+(article.querySelector('[data-term-description]')?.textContent??'');
    article.hidden=!(category==='Tümü'||article.dataset.category===category)||!trSearch(text).includes(trSearch(query.trim()));
    if(!article.hidden){count++;matches++;}
   });
   section.hidden=matches===0;if(matches)visible.push(section.dataset.glossaryLetter!);
  });
  setCount(count);setVisibleLetters(visible);
 },[query,category]);
 useEffect(()=>{const reset=()=>{if(location.hash){setQuery('');setCategory('Tümü');}};window.addEventListener('hashchange',reset);return()=>window.removeEventListener('hashchange',reset);},[]);
 return <div className={styles.explorer}><nav className="ks-tool-categories" aria-label="Kavram kategorileri">{['Tümü','Puan ve sonuç','Soru analizi','Dosya ve optik'].map(c=><button key={c} type="button" aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</nav><label className="glossary-search">Kavram ara<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Örneğin: yüzdelik, FMT, İPTAL"/></label><nav className="glossary-alphabet" aria-label="Türkçe alfabetik gezinme">{letters.map(l=>visibleLetters.includes(l)?<a key={l} href={'#harf-'+l}>{l}</a>:<span key={l} aria-label={`${l}: kavram yok`}>{l}</span>)}</nav><p role="status">{count} kavram gösteriliyor</p>{count===0&&<button type="button" className="button button-quiet" onClick={()=>{setQuery('');setCategory('Tümü');}}>Aramayı temizle</button>}<div ref={content}>{children}</div></div>;
}
