"use client";
import {useCallback,useEffect,useState} from "react";
import {adminRequest} from "../../lib/admin-request";
type Note={id:string;title:string;body:string;updatedAt:string};
const empty={id:"",title:"",body:""};
export default function AdminNotes({token}:{token:string}){
  const [notes,setNotes]=useState<Note[]|null>(null),[draft,setDraft]=useState(empty),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const reload=useCallback(async(signal?:AbortSignal)=>setNotes(await adminRequest<Note[]>(token,"/workspace/notes","GET",undefined,signal)),[token]);
  useEffect(()=>{const c=new AbortController();void reload(c.signal).catch(e=>{if(!c.signal.aborted)setMessage(e.message);});return()=>c.abort();},[reload]);
  async function save(remove?:Note){
    if(busy||(remove&&!confirm(`“${remove.title}” notu silinsin mi?`)))return;
    setBusy(true);setMessage("");
    try{
      const id=remove?.id||draft.id;
      await adminRequest(token,"/workspace/notes"+(id?"/"+encodeURIComponent(id):""),remove?"DELETE":id?"PATCH":"POST",remove?undefined:{title:draft.title,body:draft.body});
      if(!remove||remove.id===draft.id)setDraft(empty);
      await reload();setMessage(remove?"Not silindi.":"Not kaydedildi.");
    }catch(e){setMessage((e as Error).message);}finally{setBusy(false);}
  }
  return <section className="management-panel"><form className="optical-form" onSubmit={e=>{e.preventDefault();void save();}}>
    <fieldset disabled={busy}><legend>{draft.id?"Notu düzenle":"Yeni not"}</legend>
    <label>Başlık<input data-help-id="panel-admin-notes-1" required maxLength={160} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></label>
    <label>Not metni<textarea data-help-id="panel-admin-notes-2" required rows={5} maxLength={20000} value={draft.body} onChange={e=>setDraft({...draft,body:e.target.value})}/></label>
    <button data-help-id="panel-admin-notes-3" className="button button-navy" disabled={!draft.title.trim()||!draft.body.trim()}>Kaydet</button>
    {draft.id&&<button data-help-id="panel-admin-notes-4" className="button button-quiet" type="button" onClick={()=>setDraft(empty)}>Vazgeç</button>}</fieldset></form>
    {message&&<p role="status">{message}</p>}{notes===null&&!message&&<p>Notlar yükleniyor…</p>}{notes?.length===0&&<p>Henüz notunuz yok.</p>}
    {notes?.map(n=><article className="studio-card admin-note" key={n.id}><h3>{n.title}</h3><p>{n.body}</p><div className="studio-actions"><button data-help-id="panel-admin-notes-5" className="button button-quiet" disabled={busy} onClick={()=>setDraft(n)}>Düzenle</button><button data-help-id="panel-admin-notes-6" className="button button-danger" disabled={busy} onClick={()=>void save(n)}>Sil</button></div></article>)}</section>;
}
