'use client';
import {useEffect,useId,useState} from 'react';
import PublisherLogo from '../publisher-logo';
import {API_URL} from '../../lib/api';
import {plainText} from '../../lib/plain-text';
export type LogoDraft={file:File|null;remove:boolean};
export const emptyLogo:LogoDraft={file:null,remove:false};
export async function savePublisherLogo(token:string,id:string,version:string|null,draft:LogoDraft){
 if(!draft.file&&!draft.remove)return version;
 const body=new FormData();if(draft.file){body.set('logo',draft.file);body.set('expectedUpdatedAt',version??'');}
 const r=await fetch(`${API_URL}/api/admin/publisher-logos/${encodeURIComponent(id)}`,draft.file?{method:'PUT',headers:{Authorization:`Bearer ${token}`},body}:{method:'DELETE',headers:{Authorization:`Bearer ${token}`,...(version?{'If-Unmodified-Since':version}:{})}});
 if(!r.ok){const result=await r.json();throw Error(plainText(result.error??'Logo kaydedilemedi.'));}
 return r.status===204?null:(await r.json()).updatedAt as string;
}
export default function PublisherLogoField({id,name,version,draft,onChange,disabled=false}:{id?:string;name:string;version:string|null;draft:LogoDraft;onChange:(draft:LogoDraft)=>void;disabled?:boolean}){
 const inputId=useId(),[preview,setPreview]=useState(''),[error,setError]=useState(''),[dragging,setDragging]=useState(false);
 useEffect(()=>{if(!draft.file){setPreview('');return;}const url=URL.createObjectURL(draft.file);setPreview(url);return()=>URL.revokeObjectURL(url);},[draft.file]);
 function pick(files:File[]){if(disabled)return;setError('');const file=files[0];if(files.length!==1||!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||! /\.(png|jpe?g|webp)$/i.test(file.name)||!file.size||file.size>5*1024*1024){setError('En fazla 5 MB boyutunda tek PNG, JPEG veya WebP seçin.');return;}onChange({file,remove:false});}
 return <div className="publisher-logo-field"><span className="publisher-field-label">Yayınevi logosu</span><div className="publisher-logo-drop" data-dragging={dragging} onDragOver={e=>{e.preventDefault();if(!disabled)setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);pick(Array.from(e.dataTransfer.files));}}>
 {preview?<img className="publisher-logo-preview" src={preview} alt="Yeni yayınevi logosu önizlemesi" onError={()=>{setError('Görsel önizlemesi açılamadı. Başka bir dosya seçin.');onChange(emptyLogo);}}/>:id&&version&&!draft.remove?<PublisherLogo id={id} name={name} version={version} className="publisher-logo-preview"/>:<span className="publisher-logo-empty">{draft.remove?'Logo kaldırılacak':'Logo seçilmedi'}</span>}
 <label htmlFor={inputId}>{version?'Logoyu değiştir':'Logo dosyası seç'} veya buraya bırakın</label><input data-help-id="panel-publisher-logo-field-1" id={inputId} type="file" accept="image/png,image/jpeg,image/webp" disabled={disabled} onChange={e=>{pick(Array.from(e.target.files??[]));e.target.value='';}}/><small>PNG, JPEG, WebP · En fazla 5 MB</small>
 </div><div className="publisher-logo-actions">{(draft.file||version&&!draft.remove)&&<button data-help-id="panel-publisher-logo-field-2" type="button" className="button button-quiet" disabled={disabled} onClick={()=>{setError('');onChange({file:null,remove:!!version});}}>Logoyu kaldır</button>}{(draft.file||draft.remove)&&<button data-help-id="panel-publisher-logo-field-3" type="button" className="button button-quiet" disabled={disabled} onClick={()=>{setError('');onChange(emptyLogo);}}>Logo değişikliğini geri al</button>}</div>{error&&<p role="alert" className="notice error">{error}</p>}</div>;
}
