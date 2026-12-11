'use client';
import {useEffect,useState} from 'react';
import dynamic from 'next/dynamic';
import {API_URL} from '../../lib/api';
const FmtAuthoring=dynamic(()=>import('./fmt-authoring'),{loading:()=> <p role="status">FMT düzenleyici yükleniyor…</p>});
export default function InstitutionFormats({token}:{token:string}){
 const [items,setItems]=useState<any[]>([]),[editor,setEditor]=useState(false),[copy,setCopy]=useState<any>(),[revision,setRevision]=useState(0),[error,setError]=useState('');
 useEffect(()=>{const c=new AbortController();void fetch(API_URL+'/api/optical/fmt-library',{headers:{Authorization:'Bearer '+token},signal:c.signal}).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error);setItems(d)}).catch(e=>{if(!c.signal.aborted)setError(e.message)});return()=>c.abort()},[token,revision]);
 async function open(id:string){setError('');try{const r=await fetch(API_URL+'/api/optical/fmt-inspect/'+encodeURIComponent(id),{headers:{Authorization:'Bearer '+token}}),d=await r.json();if(!r.ok)throw Error(d.error);setCopy(d);setEditor(true);}catch(e){setError((e as Error).message);}}
 return <details className="v174-card"><summary data-help-id="panel-institution-formats-1">FMT seçme, test etme ve düzenleme</summary><p>Genel şablonu kopyalayıp kendi kurumunuza kaydedebilirsiniz. Genel katalogdaki özgün şablon değişmez.</p>{error&&<p role="alert">{error}</p>}<button data-help-id="panel-institution-formats-2" className="button button-navy" onClick={()=>{setCopy(undefined);setEditor(true)}}>Yeni FMT düzeni oluştur</button>{editor&&<div><button data-help-id="panel-institution-formats-3" className="button button-quiet" onClick={()=>setEditor(false)}>Düzenleyiciyi kapat</button><FmtAuthoring key={copy?.name??'new'} token={token} initialTemplate={copy} onSaved={()=>{setEditor(false);setRevision(n=>n+1)}}/></div>}<div className="v174-grid">{items.map(t=><article key={t.id}><strong>{t.name}</strong><p>{t.privateTemplate?'Kuruma özel':'Ortak şablon'} · {t.active?'Etkin':'Pasif'}</p><button data-help-id="panel-institution-formats-4" className="button button-quiet" onClick={()=>void open(t.id)}>Kopyala ve düzenle</button></article>)}</div></details>;
}
