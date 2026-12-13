"use client";
import {useMemo,useRef,useState} from "react";
import FileDrop from './file-drop';
import FmtTxtInspector from './fmt-txt-inspector';
import type {OpticalLayout,FmtVerification} from '../../lib/optical';
import {opticalRequest} from "../../lib/optical-api";

type Range={start:number;length:number};
type Lesson=Range&{name:string};
type Layout={lineLength:number;fields:Record<string,Range>;lessons:Lesson[];literals?:{start:number;text:string}[]};
type Candidate=Range&{name:string;values:string;sourceLine:number;coordinates:string};
type Source={kind:"fmt"|"bldm";bytes:string};
const names:Record<string,string>={id:"Öğrenci numarası",name:"Ad",surname:"Soyad",schoolCode:"Okul / kurum kodu",grade:"Sınıf",branch:"Şube",booklet:"Kitapçık",identity:"Kimlik",gender:"Cinsiyet",session:"Oturum",examNumber:"Sınav numarası"};
const required=["id","name","booklet"];
const blank=():Layout=>({lineLength:46,fields:{id:{start:1,length:5},name:{start:6,length:20},booklet:{start:26,length:1}},lessons:[{name:"Türkçe",start:27,length:20}]});
function Positions({row,onChange}:{row:Range;onChange:(range:Range)=>void}){
 return <details><summary data-help-id="panel-fmt-authoring-1">TXT konumu · {row.start}–{row.start+row.length-1}</summary><div className="fmt-position">{(["start","length"] as const).map((k,i)=><label key={k}>{i?"Uzunluk":"Başlangıç"}<input data-help-id="panel-fmt-authoring-2" type="number" min={1} value={row[k]||""} onChange={e=>onChange({...row,[k]:Number(e.target.value)})}/></label>)}</div></details>;
}
export default function FmtAuthoring({token,onSaved,initialMode="manual",initialTemplate}:{token:string;onSaved:(id?:string)=>void;initialMode?:string;initialTemplate?:{name:string;layout:Layout}}){
 const [mode,setMode]=useState(initialMode),[layout,setLayout]=useState<Layout>(()=>initialTemplate?structuredClone(initialTemplate.layout):blank()),[name,setName]=useState(initialTemplate?initialTemplate.name+" · Kopya":""),[grade,setGrade]=useState("");
 const [source,setSource]=useState<Source|null>(null),[options,setOptions]=useState<Record<string,Candidate[]>>({}),[choices,setChoices]=useState<Record<string,number>>({});
 const [warnings,setWarnings]=useState<string[]>([]),[error,setError]=useState(""),[preview,setPreview]=useState(false),[busy,setBusy]=useState(false);
 const [sample,setSample]=useState(""),[sourceName,setSourceName]=useState("");
 const [sourceText,setSourceText]=useState(""),[testProof,setTestProof]=useState<FmtVerification>(),[sampleProvided,setSampleProvided]=useState(false);
 const generation=useRef(0),[resetEpoch,setResetEpoch]=useState(0);
 function reset(next:string){generation.current++;setSourceName("");setResetEpoch(v=>v+1);setSample("");setMode(next);setLayout(blank());setName("");setGrade("");setSource(null);setSourceText("");setTestProof(undefined);setSampleProvided(false);setChoices({});setOptions({});setWarnings([]);setPreview(false);setError("");setBusy(false);}
 async function inspect(file:File|null){
   if(!file){reset("upload");setSourceName("");return;}
   reset("upload");const version=generation.current;
   setBusy(true);setSourceName(file.name);
   try{
     const ext=file.name.split(".").pop()?.toLowerCase();
     if((ext!=="fmt"&&ext!=="bldm")||file.size>65536)throw Error("En fazla 64 KB boyutunda .fmt veya .bldm seçin.");
     const data={kind:ext as Source["kind"],bytes:btoa(Array.from(new Uint8Array(await file.arrayBuffer()),b=>String.fromCharCode(b)).join(""))};
     const report=await opticalRequest(token,"/fmt-authoring/inspect",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
     if(version!==generation.current)return;
     setSourceText(report.originalFmt??"");setName(file.name.replace(/\.[^.]+$/,""));setSource(data);setLayout(report.layout);setOptions(report.candidates);setWarnings(report.warnings);
   }catch(e){if(version===generation.current)setError((e as Error).message);}
   finally{if(version===generation.current)setBusy(false);}
 }
 function field(key:string,row?:Range){setLayout(old=>{const fields={...old.fields};if(row)fields[key]=row;else delete fields[key];return {...old,fields};});}
 function lesson(index:number,row:Lesson){setLayout(old=>({...old,lessons:old.lessons.map((v,i)=>i===index?row:v)}));}
 const edited=useMemo(()=>{const edited:Layout={...layout,fields:{...layout.fields},literals:layout.literals?.filter(l=>!Object.keys(choices).some(key=>layout.fields[key]?.start===l.start))};
 // Some verified readers interpret the second booklet slot as gender. Selecting that slot explicitly reassigns it.
 for(const key of Object.keys(choices))for(const [other,range] of Object.entries(edited.fields)){
   if(other!==key&&options[key]?.some(c=>c.start===range.start)&&edited.fields[key]?.start===range.start&&!options[other]?.length)delete edited.fields[other];
 }
 return edited;},[layout,choices,options]);
 const unresolved=Object.entries(options).filter(([key,items])=>items.length>1&&choices[key]===undefined);
 function check(){
   if(sampleProvided&&!testProof)return "Yüklenen TXT testini hatasız tamamlayın veya örnek dosyayı kaldırın.";
   if(name.trim().length<2)return "Şablon adı en az iki karakter olmalı.";
   if(grade&&(!Number.isInteger(Number(grade))||+grade<1||+grade>12))return "Sınıf düzeyi 1–12 arasında olmalı.";
   if(layout.lineLength<20||layout.lineLength>4000)return "TXT satır uzunluğu 20–4000 arasında olmalı.";
   if(unresolved.length)return "Sarı alanlarda kullanılacak kaynak satırını seçin.";
   if(required.some(key=>!edited.fields[key]?.start)||!edited.lessons.length||edited.lessons.some(l=>!l.name.trim()))return "Şablon adı, öğrenci numarası, ad, kitapçık ve ders alanlarını tamamlayın.";
   const used=new Set<number>();
   for(const row of [...Object.values(edited.fields),...edited.lessons,...(edited.literals??[]).map(l=>({start:l.start,length:l.text.length}))]){
     if(row.start<1||row.length<1||row.start+row.length-1>edited.lineLength)return "TXT konumları satır sınırları içinde olmalı.";
     for(let n=row.start;n<row.start+row.length;n++){if(used.has(n))return `TXT konumu ${n} iki alana atanmış.`;used.add(n);}
   }
   return "";
 }
 async function save(){
   const issue=check();if(issue){setError(issue);return;}
   setBusy(true);setError("");
   try{const saved=await opticalRequest(token,"/fmt-authoring",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,grade:grade?Number(grade):null,layout:edited,source,choices,confirmed:true,verification:testProof})});onSaved(saved.id);}
   catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 return <section className="fmt-author"><h2>Ekle ve Test Et</h2><button type="button" className="button button-quiet" data-help-id="panel-fmt-authoring-17" onClick={()=>{if(confirm("Şablon taslağı ve seçilen dosyalar temizlenecek. Yeniden başlansın mı?"))reset(mode)}}>Yeniden başla</button>{initialTemplate&&<p className="notice">Yerleşimin düzenlenebilir kopyası. Kaynak şablon korunur; yeni yerleşimi TXT ile yeniden test edin. Bu kopya özgün okuyucu dosyası yerine yerleşim olarak kaydedilir.</p>}<div className="workspace-choices">{[["manual","Elle Oluştur"],["upload",".fmt / .bldm Yükle"]].map(([id,label])=><button data-help-id="panel-fmt-authoring-3" className="workspace-choice" aria-pressed={mode===id} disabled={busy} key={id} onClick={()=>reset(id)}>{label}</button>)}</div>
 {mode==="upload"&&<FileDrop key={resetEpoch} label="Okuyucu dosyası" accept=".fmt,.bldm" busy={busy} fileName={sourceName} onPick={f=>void inspect(f)}/>}
 {busy&&<p role="status">İşleniyor…</p>}{error&&<p role="alert" className="notice error">{error}</p>}
 {(mode==="manual"||source)&&<>{source&&<p className="notice success">{source.kind.toUpperCase()} dosyası okundu. Ders sırasını ve alanları kontrol edin.</p>}
 <fieldset disabled={preview||busy}><legend>Şablon Bilgileri</legend><div className="fmt-position"><label>Şablon adı<input data-help-id="panel-fmt-authoring-5" value={name} maxLength={110} onChange={e=>setName(e.target.value)}/></label><label>Sınıf düzeyi<input data-help-id="panel-fmt-authoring-6" type="number" min={1} max={12} value={grade} onChange={e=>setGrade(e.target.value)}/></label><label>TXT satır uzunluğu<input data-help-id="panel-fmt-authoring-7" type="number" min={20} max={4000} value={layout.lineLength||""} onChange={e=>setLayout({...layout,lineLength:Number(e.target.value)})}/></label></div></fieldset>
 <fieldset disabled={preview||busy}><legend>Öğrenci ve Kitapçık Alanları</legend><div className="fmt-card-grid">{Object.entries(names).map(([key,label])=><div className="fmt-entry" key={key}><label><input data-help-id="panel-fmt-authoring-8" type="checkbox" checked={!!layout.fields[key]} disabled={required.includes(key)||options[key]?.length>1} onChange={e=>field(key,e.target.checked?{start:1,length:1}:undefined)}/> {label}</label>
 {options[key]?.length>1?<label className="fmt-review">Kaynak satırı seçin<select data-help-id="panel-fmt-authoring-9" value={choices[key]??""} onChange={e=>{if(e.target.value==="")return;const index=Number(e.target.value),c=options[key][index];setChoices({...choices,[key]:index});field(key,{start:c.start,length:c.length});}}><option value="">Seçim gerekli</option>{options[key].map((c,i)=><option value={i} key={i}>Satır {c.sourceLine} · {c.name}{c.values.trim() && ` · İzinli değerler: ${c.values}`} · Optik koordinat: {c.coordinates} · Önerilen TXT konumu: {c.start}–{c.start+c.length-1}</option>)}</select></label>:key==="booklet"&&options[key]&&<small>Değerler · {options[key][0].values}</small>}
 {source&&required.includes(key)&&!options[key]?.length&&<small className="notice error">Kaynakta okunamadı. TXT konumunu girin.</small>}{layout.fields[key]?<Positions row={layout.fields[key]} onChange={r=>field(key,r)}/>:required.includes(key)&&!options[key]?.length&&<button data-help-id="panel-fmt-authoring-10" onClick={()=>field(key,{start:1,length:1})}>Eksik alanı ekle</button>}</div>)}</div></fieldset>
 <fieldset disabled={preview||busy}><legend>Dersler</legend><div className="fmt-card-grid">{layout.lessons.map((l,i)=><div className="fmt-entry" key={i}><label>Ders {i+1}<input data-help-id="panel-fmt-authoring-11" value={l.name} onChange={e=>lesson(i,{...l,name:e.target.value})}/></label><Positions row={l} onChange={r=>lesson(i,{...l,...r})}/><button data-help-id="panel-fmt-authoring-12" onClick={()=>setLayout({...layout,lessons:layout.lessons.filter((_,n)=>n!==i)})}>Dersi kaldır</button></div>)}</div><button data-help-id="panel-fmt-authoring-13" className="button button-quiet" onClick={()=>setLayout({...layout,lessons:[...layout.lessons,{name:"",start:layout.lineLength+1,length:1}],lineLength:layout.lineLength+1})}>Ders ekle</button></fieldset>

 {warnings.map(w=><p className="fmt-review" key={w}>{w}</p>)}
 {preview?<div><p className="notice success">Önizleme · {name} · {edited.lessons.length} ders · {edited.lineLength} karakter</p><button data-help-id="panel-fmt-authoring-14" className="button button-quiet" disabled={busy} onClick={()=>setPreview(false)}>Düzenlemeye dön</button> <button data-help-id="panel-fmt-authoring-15" className="button button-navy" disabled={busy} onClick={()=>void save()}>Onayla ve kaydet</button></div>:<button data-help-id="panel-fmt-authoring-16" className="button button-navy" onClick={()=>{const issue=check();setError(issue);setPreview(!issue);}}>Şablonu önizle</button>}</>}<p className="field-help">TXT önizlemesi şu yerleşime bağlı: {name||"henüz adlandırılmamış yerleşim"}. Kaynak/alan değişimi testi geçersiz kılar.</p><FmtTxtInspector key={resetEpoch} token={token} layout={edited as OpticalLayout} originalFmt={sourceText} onTest={(proof,provided)=>{setTestProof(proof);setSampleProvided(provided);}}/></section>;
}
