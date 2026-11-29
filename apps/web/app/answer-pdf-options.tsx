"use client";
import PdfShareControls from "./panel/pdf-share-controls";
import {useState} from "react";
import {API_URL} from "../lib/api";
export default function AnswerPdfOptions({id,name,token,booklets}:{id:string;name:string;token?:string;booklets?:string[]}){
 const [selected,setSelected]=useState(booklets?.[0]??""),[books,setBooks]=useState<string[]>(booklets??[]),[open,setOpen]=useState(false),[separate,setSeparate]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const base=`${API_URL}/api/${token?"admin/":""}answer-keys/${encodeURIComponent(id)}`,headers=token?{Authorization:`Bearer ${token}`} : undefined;
 async function download(book:string){setBusy(true);setError("");try{const r=await fetch(`${base}/pdf?book=${encodeURIComponent(book)}`,{headers});if(!r.ok)throw new Error((await r.json()).error??"PDF oluşturulamadı.");const url=URL.createObjectURL(await r.blob()),a=document.createElement("a");a.href=url;a.download=`${name} - ${book==="all"?books.join("-"):book} Cevap Anahtarı.pdf`.replace(/[\\/:*?"<>|\x00-\x1f]/g,"-");a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 async function show(){if(open){setOpen(false);return;}setBusy(true);setError("");try{const r=await fetch(`${base}/pdf-info`,{headers});const data=await r.json();if(!r.ok)throw new Error(data.error??"Kitapçıklar okunamadı.");if(!data.books?.length)throw new Error("Bu kayıtta düzenlenebilir soru verisi yok. Mevcut cevap anahtarı dosyasını indirebilirsiniz.");setBooks(data.books);if(data.books.length===1){await download(data.books[0]);return;}setOpen(true);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 const title=books.length===2?books.join(" ve "):books.join(", ");
 if(booklets?.length)return <section className="public-booklet-picker" aria-label="Kitapçık seçimi">
   <strong>Kitapçık seç</strong>
   <div className="booklet-buttons">{booklets.map(book=><button data-help-id="answer-pdf-options-1x" key={book} type="button" aria-pressed={selected===book} onClick={()=>setSelected(book)}>{book}</button>)}</div>
   <div className="studio-actions"><button data-help-id="answer-pdf-options-2x" className="button button-navy" disabled={busy} onClick={()=>void download(selected)}>{selected} kitapçığı PDF indir</button>
   {booklets.length>1&&<button data-help-id="answer-pdf-options-3x" className="button button-quiet" disabled={busy} onClick={()=>void download("all")}>Tüm kitapçıkları tek PDF indir</button>}</div>
   {error&&<p role="alert">{error}</p>}
 </section>;
 return <div className="answer-pdf-options">{token&&<PdfShareControls id={id} name={name} token={token}/>}<button data-help-id="answer-pdf-options-1" className="button button-quiet" disabled={busy} onClick={()=>void show()}>{busy?"PDF hazırlanıyor…":"Kitapçığa göre PDF indir"}</button>{open&&<div className="pdf-option-panel"><button data-help-id="answer-pdf-options-2" className="button button-navy" disabled={busy} onClick={()=>void download("all")}>{title} kitapçıklarını tek PDF olarak indir</button><button data-help-id="answer-pdf-options-3" className="button button-quiet" disabled={busy} onClick={()=>setSeparate(!separate)}>{title} kitapçıklarını ayrı PDF olarak indir</button>{separate&&<div className="studio-actions">{books.map(book=><button data-help-id="answer-pdf-options-4" className="button button-quiet" key={book} disabled={busy} onClick={()=>void download(book)}>{book} kitapçığı PDF indir</button>)}</div>}</div>}{error&&<p role="status" className="field-help">{error}</p>}</div>;
}
