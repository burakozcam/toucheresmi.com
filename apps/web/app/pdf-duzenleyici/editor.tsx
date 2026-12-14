"use client";
import UiIcon from '../ui-icon';
import ToolCatalogue from './tool-catalogue';
import {toolExamples,toolIllustration} from './tool-guidance';
import {Illustration,WorkflowSteps} from '../experience';
import {useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
import {pdfToolCatalog} from './tool-catalog';
const PdfOpticalConverter=dynamic(()=>import('../pdf-optik-donusturucu/converter'),{ssr:false,loading:()=> <p role="status">Optik dönüştürücü yükleniyor…</p>});
const ImageTools=dynamic(()=>import('../image-tools'),{ssr:false,loading:()=> <p role="status">Görsel aracı yükleniyor…</p>});
const AudioCutter=dynamic(()=>import('../audio-cutter'),{ssr:false,loading:()=> <p role="status">Ses aracı yükleniyor…</p>});
const DocumentScanner=dynamic(()=>import('./scanner'),{ssr:false,loading:()=> <p>Tarama çalışma alanı açılıyor…</p>});
type Mode='pdf'|'image'|'scan'|'edit'|'text-edit'|'audio'|'optical-txt';
export default function PdfEditor({token,sessionKind='account',catalogOnly=false,onRequestAccess,initialTool}:{initialTool?:string;token?:string;sessionKind?:'account'|'portal';catalogOnly?:boolean;onRequestAccess?:(toolId:string)=>void}){
 const [epochs,setEpochs]=useState<Record<string,number>>({});
 const [splitState,setSplitState]=useState({ready:false,selected:false,busy:false});
 const [allowed,setAllowed]=useState<string[]>([]),[accessError,setAccessError]=useState(''),[accessReady,setAccessReady]=useState(catalogOnly);
 const [activeCard,setActiveCard]=useState(''),[mode,setMode]=useState<Mode|null>(null),[opened,setOpened]=useState<Mode[]>([]);
 const activeMode=useRef(mode);activeMode.current=mode;
 const selectedTool=useRef('merge'),frames=useRef<Record<string,HTMLIFrameElement|null>>({}),root=useRef<HTMLDivElement>(null),previousCard=useRef('');
 useEffect(()=>{setAllowed([]);setAccessError('');setAccessReady(catalogOnly);if(catalogOnly)return;let active=true;const bearer=token??sessionStorage.getItem('kurumsal-auth-token');if(!bearer){setAccessError('PDF araçları için hesabınızla giriş yapın.');setAccessReady(true);return;}void fetch('/api/tool-session',{method:'POST',credentials:'same-origin',headers:{Authorization:`Bearer ${bearer}`,'X-Tool-Session-Kind':sessionKind},cache:'no-store',signal:AbortSignal.timeout(15000)}).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error);if(active)setAllowed(d.allowed);}).catch(e=>{if(active)setAccessError(e instanceof Error?e.message:'Araç yetkisi doğrulanamadı.');}).finally(()=>{if(active)setAccessReady(true)});return()=>{active=false;};},[token,catalogOnly,sessionKind]);
 const select=(id:Mode,tool?:string)=>{if(catalogOnly){onRequestAccess?.(tool??id);return;}if(!allowed.includes(tool??(id==='image'?'image-image':id)))return;window.dispatchEvent(new Event('ks-tool-navigation-start'));setActiveCard(tool??id);if(id==='pdf'&&tool)selectedTool.current=tool;setMode(id);setOpened(v=>v.includes(id)?v:[...v,id]);if(id==='pdf'&&tool)frames.current.pdf?.contentWindow?.postMessage({type:'kurumsal-select-tool',tool},location.origin);};
 useEffect(()=>{if(initialTool==='optical-txt'&&allowed.includes(initialTool)){select('optical-txt');}},[initialTool,allowed]);
 const restart=(id:Mode)=>{if(confirm('Bu araçtaki dosyalar, indirilmemiş sonuçlar ve devam eden işlem temizlenecek. Yeniden başlansın mı?')){window.dispatchEvent(new Event('ks-tool-navigation-start'));setEpochs(v=>({...v,[id]:1+(v[id]??0)}));setSplitState({ready:false,selected:false,busy:false})}};
 const sync=()=>Object.values(frames.current).forEach(frame=>frame?.contentWindow?.postMessage({type:'kurumsal-tool-theme',theme:document.documentElement.dataset.theme==='dark'?'dark':'light',viewportHeight:window.innerHeight},location.origin));
 useEffect(()=>{const observer=new MutationObserver(sync);observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});window.addEventListener('resize',sync);const listener=(event:MessageEvent)=>{const frame=Object.values(frames.current).find(f=>f?.contentWindow===event.source);if(!frame||event.origin!==location.origin)return;if(event.data?.type==='kurumsal-tool-reset-request'){const id=activeMode.current;if(id&&frames.current[id]===frame)restart(id);return;}if(activeMode.current==='pdf'&&event.data?.type==='kurumsal-tool-ready'&&event.data.tool===selectedTool.current)window.dispatchEvent(new Event('ks-tool-navigation-end'));if(event.data?.type==='kurumsal-split-state')setSplitState({ready:!!event.data.ready,selected:!!event.data.selected,busy:!!event.data.busy});if(event.data?.type==='kurumsal-tool-modal'&&event.data.open)frame.scrollIntoView({block:'start'});if(event.data?.type==='kurumsal-tool-scroll'&&Number.isFinite(event.data.top)){window.scrollTo({top:frame.getBoundingClientRect().top+window.scrollY+event.data.top-100,behavior:'instant'});frame.focus({preventScroll:true});}if(event.data?.type==='kurumsal-tool-height'&&Number.isFinite(event.data.height))frame.style.height=`${Math.max(700,Math.min(20000,event.data.height))}px`;};window.addEventListener('message',listener);return()=>{observer.disconnect();window.removeEventListener('resize',sync);window.removeEventListener('message',listener);};},[]);
 useEffect(()=>{if(!opened.length)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[opened.length]);
 const allCards=pdfToolCatalog.filter(card=>catalogOnly||allowed.includes(card.id));
 useEffect(()=>{if(!previousCard.current)return;const target=mode?root.current?.querySelector<HTMLButtonElement>('.tool-return'):root.current?.querySelector<HTMLButtonElement>(`[data-help-variant="${previousCard.current}"]`);target?.focus({preventScroll:true});(mode?root.current:target)?.scrollIntoView({block:mode?'start':'nearest',behavior:'instant'});},[mode]);
 const renderTool=(id:Mode)=>{
  if(id==='optical-txt')return <PdfOpticalConverter/>;
  if(id==='image')return <ImageTools active={mode==='image'} initialMode={activeCard==='image-crop'?'crop':activeCard==='image-resize'?'resize':activeCard==='image-blur'?'blur':'convert'}/>;
  if(id==='audio')return <AudioCutter active={mode==='audio'}/>;
  if(id==='scan')return <DocumentScanner active={mode==='scan'}/>;
  const src=id==='edit'?'/araclar/pdf-page-editor.html':id==='text-edit'?'/araclar/pdf-text-editor.html':'/araclar/pdf-tools.html?embedded=1';
  return <iframe ref={node=>{frames.current[id]=node;}} onLoad={()=>{sync();if(id!=="pdf"&&mode===id)window.dispatchEvent(new Event("ks-tool-navigation-end"));if(id==='pdf')frames.current.pdf?.contentWindow?.postMessage({type:'kurumsal-select-tool',tool:selectedTool.current},location.origin);}} className="tool-frame" src={src} title={id==='edit'?'PDF Editörü':'PDF ve Görsel Araçları'} sandbox={id==='edit'?'allow-scripts allow-downloads allow-same-origin allow-modals':'allow-scripts allow-downloads allow-same-origin'} referrerPolicy="no-referrer"/>;
 };
 if(!catalogOnly&&!accessReady)return <div ref={root} className="pdf-editor ks-tools-loading" aria-busy="true" role="status"><span className="sr-only">Araç yetkileri ve çalışma alanı hazırlanıyor…</span><div className="ks-skeleton-toolbar"/><div className="tool-catalog">{Array.from({length:6},(_,i)=><div className="ks-tool-skeleton" aria-hidden="true" key={i}><i/><span/><span/></div>)}</div></div>;
 return <div ref={root} className="pdf-editor" data-help-id="pdf-center">
  {initialTool&&accessReady&&!catalogOnly&&allowed.length>0&&!allowed.includes(initialTool)&&<p role="alert">Bu PDF aracının yetkisi hesabınızda kapalıdır.</p>}
  {accessError&&<p role="alert">{accessError} <a data-help-id="pdf-duzenleyici-editor-1x" href="/login">Giriş yap</a></p>}{!catalogOnly&&!allowed.length&&!accessError&&<p role="status">Araç yetkileri yükleniyor…</p>}
  {mode?<div className="tool-workbar"><button data-help-id="pdf-duzenleyici-editor-1" type="button" className="button button-quiet tool-return" onClick={()=>{window.dispatchEvent(new Event('ks-tool-navigation-end'));setMode(null);setActiveCard('');}}>← Tüm Araçlar</button><button data-help-id="pdf-duzenleyici-editor-3x" className="button button-quiet" type="button" onClick={()=>restart(mode)}>Yeniden başla</button>{activeCard==='split-text'&&splitState.ready&&<button data-help-id="pdf-duzenleyici-editor-3" className="button split-host-action" disabled={splitState.busy} onClick={()=>frames.current.pdf?.contentWindow?.postMessage({type:'kurumsal-split-action'},location.origin)}>{splitState.busy?'Hazırlanıyor…':splitState.selected?'PDF’yi Böl':'Metin Seç'}</button>}</div>:<>
   <ToolCatalogue cards={allCards} onSelect={card=>{previousCard.current=card.id;select(card.mode as Mode,['pdf','image','audio'].includes(card.mode)?card.id:undefined)}}/>
   <p className="field-help">Dosyalarınız tarayıcınızda işlenir. Panelden ayrılmadan önce belgelerinizi indirin.</p>
  </>}
  {mode&&<header className="ks-tool-workspace-heading"><div><h2>{allCards.find(card=>card.id===activeCard)?.title}</h2><p>{toolExamples[activeCard]}</p></div><Illustration name={toolIllustration(activeCard)}/></header>}
  {opened.map(id=><section key={id+'-'+(epochs[id]??0)} hidden={mode!==id} aria-label={allCards.find(card=>card.id===activeCard)?.title}>{renderTool(id)}</section>)}
 </div>;
}
