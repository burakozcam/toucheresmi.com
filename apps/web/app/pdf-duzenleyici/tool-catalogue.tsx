'use client';
import {useEffect,useState} from 'react';
import {Illustration} from '../experience';
import {pdfToolCatalog} from './tool-catalog';
import {toolExamples,toolIllustration,toolCategory,toolSummaries} from './tool-guidance';
import {readToolIds,writeToolIds} from '../../lib/tool-preferences';
type Tool=typeof pdfToolCatalog[number];
const favoriteKey='ks-public-tool-favorites',recentKey='ks-public-tool-recent';
const categories=[['all','Tümü'],['pdf','PDF ve belgeler'],['excel','Excel ve veri'],['image','Görseller'],['audio','Ses'],['favorites','Favorilerim'],['recent','Son kullanılanlar']];
export default function ToolCatalogue({cards,onSelect}:{cards:readonly Tool[];onSelect:(tool:Tool)=>void}){
 const [query,setQuery]=useState(''),[category,setCategory]=useState('all'),[favorites,setFavorites]=useState<string[]>([]),[recent,setRecent]=useState<string[]>([]);
 useEffect(()=>{const ids=pdfToolCatalog.map(t=>t.id);setFavorites(readToolIds(favoriteKey,ids));setRecent(readToolIds(recentKey,ids));},[]);
 const visible=cards.filter(t=>(category==='all'||category==='favorites'&&favorites.includes(t.id)||category==='recent'&&recent.includes(t.id)||toolCategory(t.id,t.mode)===category)&&`${t.title} ${t.seoDescription}`.toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr')));
 const ordered=category==='recent'?[...visible].sort((a,b)=>recent.indexOf(a.id)-recent.indexOf(b.id)):visible;
 function open(t:Tool){const next=[t.id,...recent.filter(id=>id!==t.id)].slice(0,8);setRecent(next);writeToolIds(recentKey,next);onSelect(t)}
 function favorite(id:string){const next=favorites.includes(id)?favorites.filter(v=>v!==id):[...favorites,id];setFavorites(next);writeToolIds(favoriteKey,next)}
 return <section aria-label="Araç kütüphanesi"><div className="ks-tools-filters"><label>Araç ara<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="PDF birleştir, tablo, görsel…" maxLength={100}/></label><span className="field-help">{ordered.length} araç</span></div><nav className="ks-tool-categories" aria-label="Araç kategorileri">{categories.map(([id,label])=><button type="button" key={id} aria-pressed={category===id} onClick={()=>setCategory(id)}>{label}</button>)}</nav><div className="tool-catalog" aria-label="PDF ve Belge Araçları">{ordered.map(tool=><article key={tool.id} className="ks-tool-tile" data-category={toolCategory(tool.id,tool.mode)}><Illustration name={toolIllustration(tool.id)}/><h3>{tool.title}</h3><p>{toolSummaries[tool.id]||tool.description}</p><p className="ks-tool-example"><strong>Örneğin: </strong>{toolExamples[tool.id]}</p><footer><button data-help-id="pdf-duzenleyici-editor-1xx" data-help-label={tool.title} data-help-variant={tool.id} type="button" className="tool-card" onClick={()=>open(tool)}>Aracı aç →</button><button type="button" className="ks-tool-favorite" aria-label={tool.title+(favorites.includes(tool.id)?' aracını favorilerden çıkar':' aracını favorilere ekle')} aria-pressed={favorites.includes(tool.id)} onClick={()=>favorite(tool.id)}>{favorites.includes(tool.id)?'★':'☆'}</button></footer></article>)}</div>{!ordered.length&&<div className="ks-empty"><Illustration name="empty"/><h3>Bu görünümde araç bulunamadı</h3><p>Aramayı değiştir veya favorilerine bir araç ekle.</p><button type="button" className="button button-quiet" onClick={()=>{setQuery('');setCategory('all')}}>Bütün araçları göster</button></div>}<p className="field-help">Favoriler ve son kullanılanlar yalnız bu tarayıcıda araç kodu olarak tutulur. Dosya, kullanıcı veya işlem içeriği kaydedilmez.</p></section>
}
