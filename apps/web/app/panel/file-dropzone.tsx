'use client';
import {useId,useRef,useState} from 'react';
import {Illustration} from '../experience';

export default function FileDropzone({disabled,onFiles}:{disabled:boolean;onFiles:(files:File[])=>void}){
 const id=useId(),depth=useRef(0),[dragging,setDragging]=useState(false);
 return <div className="bulk-dropzone" data-dragging={dragging} aria-disabled={disabled} onDragEnter={e=>{e.preventDefault();if(!disabled){depth.current++;setDragging(true);}}} onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect=disabled?'none':'copy';}} onDragLeave={e=>{e.preventDefault();depth.current=Math.max(0,depth.current-1);if(!depth.current)setDragging(false);}} onDrop={e=>{e.preventDefault();depth.current=0;setDragging(false);if(!disabled)onFiles(Array.from(e.dataTransfer.files));}}><Illustration name="excel-pdf"/><div><strong>Excel ve cevap anahtarı dosyalarını ekleyin</strong><p>Buraya sürükleyin veya dosya seçin.</p><small>XLSX, XLS, CSV, TSV, PDF, PNG, JPG, WebP · Dosya başına en fazla 10 MB</small></div><label className="button button-navy" htmlFor={id}>Dosya seç</label><input id={id} aria-label="Cevap anahtarı dosyalarını seç" data-help-id="panel-bulk-answer-keys-4" type="file" multiple accept=".pdf,.xlsx,.xls,.csv,.tsv,.png,.jpg,.jpeg,.webp" disabled={disabled} onChange={e=>{onFiles(Array.from(e.currentTarget.files??[]));e.currentTarget.value='';}}/></div>;
}
export function fileSize(bytes:number){return bytes>=1024*1024?`${(bytes/1024/1024).toLocaleString('tr-TR',{maximumFractionDigits:1})} MB`:`${Math.max(1,Math.ceil(bytes/1024))} KB`;}
