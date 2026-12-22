"use client";
import ActionButton from "./action-button";
import {useEffect,useRef,useState,type ReactNode} from "react";
import MatchMeter,{MatchDetails} from "./match-meter";
import {opticalRequest,jsonBody} from "../../lib/optical-api";
import {minimizedLegacyFile} from '../../lib/private-optical-file';
function MatchNotice({percent,label,children}:{percent?:number;label:string;children:ReactNode}){
 const value=typeof percent==="number"&&Number.isFinite(percent)?Math.max(0,Math.min(100,Math.round(percent))):undefined;
 return <div className="notice match-notice"><div className="match-notice-content">{children}</div>{value!==undefined&&<MatchMeter percent={value} label={label}/>}</div>;
}

export default function FmtGuess({token,file,fileIds,onSelect,onExamSelect,onUpload,disabled=false,onBusyChange,selectedFmtId,selectedExamId}:{selectedFmtId?:string;selectedExamId?:string;onBusyChange?:(busy:boolean)=>void;token:string;file?:File;fileIds?:string[];onSelect:(id:string)=>void;onExamSelect?:(id:string)=>void;disabled?:boolean;onUpload?:(file:File)=>Promise<void>}){
 const [reports,setReports]=useState<any[]>([]),[error,setError]=useState(""),[busy,setBusy]=useState(false),[applied,setApplied]=useState("");
 const [exams,setExams]=useState<any[]>([]),[examBusy,setExamBusy]=useState(false),[examError,setExamError]=useState("");
 const sourceVersion=useRef(0);useEffect(()=>{sourceVersion.current++;},[token,file,JSON.stringify(fileIds??[])]);
 const applying=useRef(false);const [applyBusy,setApplyBusy]=useState(false);
 async function apply(fmt?:string,key?:string){if(applying.current||disabled)return;const version=sourceVersion.current;applying.current=true;setApplyBusy(true);setError("");setApplied("");try{if(file){if(!onUpload)throw Error("TXT yükleme işlemi kullanılamıyor.");await onUpload(file);}if(version!==sourceVersion.current)return;if(fmt)onSelect(fmt);if(key)onExamSelect?.(key);setApplied(file?"TXT sunucuya yüklendi; önerilen seçimler uygulandı.":"Önerilen seçimler uygulandı.");}catch(e){setError((e as Error).message);}finally{applying.current=false;setApplyBusy(false);}}
 const ids=JSON.stringify(fileIds??[]);
 useEffect(()=>{setReports([]);setError("");setApplied("");if(!file&&ids==="[]")return;let active=true;const controller=new AbortController();setBusy(true);
 const body=new FormData();
 void (async()=>{if(file)body.append("file",await minimizedLegacyFile(file,token,selectedFmtId));return opticalRequest(token,"/infer-fmt",file?{method:"POST",body,signal:controller.signal}:{...jsonBody({fileIds:JSON.parse(ids)}),signal:controller.signal});})().then(data=>{if(active)setReports(data);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setBusy(false);});return()=>{active=false;controller.abort();};},[token,file,ids,selectedFmtId]);
 const best=reports[0]?.candidates?.[0];const same=best&&reports.every(r=>r.candidates[0]?.id===best.id);
 const bestId=same?best.id:"";
 useEffect(()=>{setExams([]);setExamError("");setExamBusy(false);if(!bestId||!onExamSelect)return;let active=true;const controller=new AbortController();setExamBusy(true);
 const body=new FormData();body.append("templateId",bestId);
 void (async()=>{if(file)body.append("file",await minimizedLegacyFile(file,token,bestId));return opticalRequest(token,"/suggest-exams",file?{method:"POST",body,signal:controller.signal}:{...jsonBody({fileIds:JSON.parse(ids),templateId:bestId}),signal:controller.signal});})().then(data=>{if(active)setExams(data.items??[]);}).catch(e=>{if(active)setExamError(e.message);}).finally(()=>{if(active)setExamBusy(false);});return()=>{active=false;controller.abort();};},[token,file,ids,bestId,!!onExamSelect]);
 useEffect(()=>{onBusyChange?.(busy||examBusy);},[busy,examBusy,onBusyChange]);
 useEffect(()=>()=>onBusyChange?.(false),[onBusyChange]);
 const exam=exams[0];
 const ready=!busy&&!examBusy&&!applyBusy&&!disabled;
 const fmtSelected=!!bestId&&selectedFmtId===bestId,examSelected=!!exam&&selectedExamId===exam.id;
 const fmtAction=same&&<ActionButton data-help-id="panel-fmt-guess-1" loading={applyBusy} intent="manage" type="button" disabled={!ready} aria-pressed={fmtSelected} className="button fmt-apply" onClick={()=>void apply(best.id)}>{fmtSelected?"FMT seçili":"Önerilen FMT’yi uygula"}</ActionButton>;
 const examAction=exam&&<ActionButton data-help-id="panel-fmt-guess-2" loading={applyBusy} intent="advanced" type="button" disabled={!ready} aria-pressed={examSelected} className="button" onClick={()=>void apply(undefined,exam.id)}>{examSelected?"Sınav seçili":"Önerilen sınavı uygula"}</ActionButton>;
 return <div className="txt-suggestions" aria-live="polite"><section className="suggestion-slot" aria-label="FMT önerisi" aria-busy={busy}>{(busy||!reports.length&&!error)&&<p className="suggestion-thinking">FMT analiz ediliyor…</p>}{error&&<p className="notice error">{error}</p>}{reports.map((r,i)=><MatchNotice key={i} label="FMT" percent={r.candidates?.[0]?r.candidates[0].score*100:undefined}><strong>{reports.length>1?`${i+1}. dosya: `:""}Önerilen FMT: {r.candidates?.[0]?.name??"Bulunamadı"} {r.candidates?.[0]&&`· %${Math.round(r.candidates[0].score*100)} eşleşme`}</strong><p>{r.message}</p><MatchDetails>{r.candidates?.[0]?.reasons?.map((reason:string)=><p key={reason}>{reason}</p>)}</MatchDetails></MatchNotice>)}<div className="suggestion-card-action">{fmtAction}</div></section>
 {onExamSelect&&<section className="suggestion-slot" aria-label="Sınav önerisi" aria-busy={busy||examBusy}><MatchNotice key={exam?.id??"pending"} label="Sınav" percent={exam?.matchPercent}><strong>Önerilen sınav: {busy||examBusy?"Uygun sınav aranıyor…":exam?`${exam.publisher} · ${exam.grade}. sınıf · ${exam.name} · %${exam.matchPercent} eşleşme`:"Karşılaştırılabilir sınav bulunamadı"}</strong>{exam&&<MatchDetails><p>{exam.matched}/{exam.compared} cevap eşleşti; en yakın öğrenci cevap dizisine göre tahmin.</p></MatchDetails>}{examError&&<p role="alert">{examError}</p>}{!busy&&!bestId&&<p>Sınav önerisi için ortak bir FMT belirlenmeli. FMT’yi aşağıdan elle seçebilirsiniz.</p>}</MatchNotice><div className="suggestion-card-action">{examAction}</div></section>}
 <div className="txt-suggestion-actions">{onExamSelect&&<ActionButton data-help-id="panel-fmt-guess-3" loading={applyBusy} intent="evaluate" type="button" disabled={!ready||!same||!exam} aria-pressed={fmtSelected&&examSelected} className="button txt-apply-both" onClick={()=>void apply(best.id,exam.id)}>Önerilen FMT ve sınavı birlikte uygula</ActionButton>}</div>{applied&&<p role="status">{applied}</p>}</div>;
}
