"use client";
import {useEffect,useState} from 'react';
import dynamic from 'next/dynamic';
import FmtManager from './fmt-manager';
import FmtSharing from './fmt-sharing';
const FmtAuthoring=dynamic(()=>import('./fmt-authoring'));
const TxtConverter=dynamic(()=>import('./txt-converter'),{loading:()=> <p role="status">Dönüştürücü yükleniyor…</p>});
export default function FmtWorkspace({token,manage,initialTab='library'}:{token:string;manage:boolean;initialTab?:string}){
 const [tab,setTab]=useState(initialTab),[revision,setRevision]=useState(0),[upload,setUpload]=useState(false),[templateId,setTemplateId]=useState(''),[copy,setCopy]=useState<any>(null);
 useEffect(()=>setTab(initialTab),[initialTab]);
 return <section className="fmt-workspace"><div className="workspace-section-toolbar"><p>Şablonlarını incele, TXT ile test et ve desteklenen yerleşimler arasında dönüştür.</p><button data-help-id="panel-fmt-workspace-1" type="button" className="button button-navy" onClick={()=>{setCopy(null);setUpload(true);setTab('add');}}>↑ Şablon Yükle</button></div><nav className="compact-tabs" aria-label="FMT Merkezi">{[['library','Şablonlarım'],['add','Ekle ve Test Et'],['convert','Dönüştür']].map(([id,label])=><button data-help-id="panel-fmt-workspace-2" type="button" key={id} aria-current={tab===id?'page':undefined} onClick={()=>{if(id==='add'){setUpload(false);setCopy(null);}setTab(id);}}>{label}</button>)}</nav><div hidden={tab!=='library'}>{manage?<FmtManager onCopy={value=>{setCopy(value);setUpload(false);setTab("add");}} token={token} refresh={revision}/>:<FmtSharing onCopy={value=>{setCopy(value);setUpload(false);setTab("add");}} token={token} refresh={revision}/>}</div>{tab==='add'&&<FmtAuthoring initialTemplate={copy??undefined} key={String(upload)+(copy?.name??"")} token={token} initialMode={upload?'upload':'manual'} onSaved={id=>{setTemplateId(id??'');setRevision(n=>n+1);setTab('library');}}/>}{tab==='convert'&&<TxtConverter token={token} initialSourceId={templateId}/>}</section>;
}
