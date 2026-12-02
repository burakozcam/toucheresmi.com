"use client";
import {useState} from 'react';
import dynamic from 'next/dynamic';
import FmtManager from './fmt-manager';
import FmtSharing from './fmt-sharing';
const FmtAuthoring=dynamic(()=>import('./fmt-authoring'));
const TxtConverter=dynamic(()=>import('./txt-converter'),{loading:()=> <p role="status">Dönüştürücü yükleniyor…</p>});
export default function FmtWorkspace({token,manage}:{token:string;manage:boolean}){
 const [tab,setTab]=useState('library'),[revision,setRevision]=useState(0);
 return <section className="fmt-workspace"><div className="workspace-choices" role="group" aria-label="FMT çalışma alanı"><button data-help-id="panel-fmt-workspace-1" className="workspace-choice" aria-pressed={tab==='library'} data-tone="blue" onClick={()=>setTab('library')}><strong>FMT Listesi</strong><small>Şablonlar, indirmeler ve paylaşım bağlantıları</small></button><button data-help-id="panel-fmt-workspace-2x" className="workspace-choice" aria-pressed={tab==='add'} data-tone="teal" onClick={()=>setTab('add')}><strong>FMT Ekle</strong><small>Elle oluştur veya okuyucu dosyasından aktar</small></button><button data-help-id="panel-fmt-workspace-2" className="workspace-choice" aria-pressed={tab==='convert'} data-tone="purple" onClick={()=>setTab('convert')}><strong>FMT Dönüştürücü</strong><small>Kaynak ve hedef yerleşimleri seçin</small></button></div><div hidden={tab!=='library'}>{manage?<FmtManager token={token} refresh={revision}/>:<FmtSharing token={token} refresh={revision}/>}</div>{tab==='add'&&<FmtAuthoring token={token} onSaved={()=>{setRevision(n=>n+1);setTab('library');}}/>}{tab==='convert'&&<TxtConverter token={token}/>}</section>;
}
