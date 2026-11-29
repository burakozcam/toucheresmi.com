"use client";
import {useState} from "react";
import type {OpticalQuestion} from "../../lib/optical";
import {applyLgsProfile,calculate500} from "../../../api/lib/score-adjustment";
export default function ScoringSettings({questions,onApply,disabled=false}:{questions:OpticalQuestion[];onApply:(q:OpticalQuestion[])=>void;publisher?:string;grade?:number;disabled?:boolean;previewOpen?:boolean}){
 const [selected,setSelected]=useState(""),[preview,setPreview]=useState<OpticalQuestion[]|null>(null),[error,setError]=useState("");
 function prepare(kind:string){setError("");setSelected(kind);try{setPreview(kind==="lgs"?applyLgsProfile(questions):calculate500(questions));}catch(e){setPreview(null);setError((e as Error).message);}}
 const overwritten=preview&&questions.some((q,i)=>q.weight!==null&&q.weight!==preview[i]?.weight||q.scoreBase!==undefined&&q.scoreBase!==preview[i]?.scoreBase);
 return <fieldset className="scoring-settings" disabled={disabled}><legend>Puan Hesaplama ve Katsayı Ayarları</legend>
 <label>Katsayı profili<select aria-label="Katsayı profili" data-help-id="panel-scoring-settings-1" value={selected==="lgs"?"lgs":""} onChange={e=>e.target.value?prepare("lgs"):(setSelected(""),setPreview(null))}><option value="">Profil seçin</option><option value="lgs">Varsayılan LGS Katsayıları</option></select></label>
 <label>Başlangıç puanı<input data-help-id="panel-scoring-settings-2" type="number" min={0} max={500} step="any" value={questions[0]?.scoreBase??""} onChange={e=>{setPreview(null);onApply(questions.map(q=>({...q,scoreBase:e.target.value===""?undefined:Number(e.target.value)})));}}/></label>
 <button data-help-id="panel-scoring-settings-3" type="button" className="button button-quiet" disabled={!questions.length} onClick={()=>prepare("500")}>500 Puana Göre Katsayı Hesapla</button>
 {error&&<p role="alert">{error}</p>}
 {preview&&<section aria-label="Katsayı önizlemesi"><p>{preview.filter(q=>q.answer!=="X").length} puanlanan soru · Başlangıç puanı {preview[0]?.scoreBase?.toLocaleString("tr-TR",{maximumFractionDigits:6})}</p>
 <div className="table-scroll"><table><thead><tr><th>Ders</th><th>Mevcut katsayı</th><th>Yeni katsayı</th></tr></thead><tbody>{[...new Set(preview.map(q=>q.lesson))].map(lesson=><tr key={lesson}><th>{lesson}</th><td>{questions.find(q=>q.lesson===lesson)?.weight??"Eksik"}</td><td>{preview.find(q=>q.lesson===lesson)?.weight?.toLocaleString("tr-TR",{maximumFractionDigits:6})}</td></tr>)}</tbody></table></div>
 {overwritten&&<p>Mevcut katsayı veya başlangıç puanı değişecek.</p>}<button data-help-id="panel-scoring-settings-4" type="button" className="button button-navy" onClick={()=>{if(overwritten&&!confirm("Önizlemedeki katsayılar ve başlangıç puanı mevcut değerlerin üzerine yazılacak. Onaylıyor musunuz?"))return;onApply(preview);setPreview(null);}}>Önizlemedeki katsayıları uygula</button></section>}
 </fieldset>;
}
