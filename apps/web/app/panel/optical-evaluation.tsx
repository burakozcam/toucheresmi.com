"use client";
import {evaluationWarnings} from "../../lib/evaluation-warnings";
import UiIcon from "../ui-icon";

import ActionButton from "./action-button";
import {useCallback,useEffect,useRef,useState} from "react";
import type {FormEvent} from "react";
import {API_URL} from "../../lib/api";
import {opticalRequest,OpticalRequestError,jsonBody} from "../../lib/optical-api";
import {useOpticalCatalog} from "../../lib/use-optical-catalog";
import type {OpticalSnapshot} from "../../lib/optical";
import {compatibleEvaluation} from "../../../api/lib/evaluation-compatibility";
import FmtGuess from "./fmt-guess";
import SearchableSelect from "./searchable-select";
import ExamPicker from "./exam-picker";
import LocationFields from "../location-fields";
import SchoolLocationSelect from "./school-location-select";
const archiveFailure=(e:unknown)=>e instanceof OpticalRequestError&&e.status===404?"TXT arşivi API’de bulunamadı. API ve Web güncellemesini birlikte tamamlayın.":(e as Error).message;
type ArchivedTxt={id:string;name:string;size:number;createdAt:string;evaluatedAt:string|null;resultId:string|null;uploadedBy:string};
export default function OpticalEvaluation({token,onSaved,initialKeyId="",canCreateSchool=false}:{token:string;initialKeyId?:string;screen?:"upload"|"results";onSaved?:(id:string,schoolId:string,keyId:string)=>void;canCreateSchool?:boolean}){
 const catalog=useOpticalCatalog(token);
 const [suggestionsBusy,setSuggestionsBusy]=useState(false);
 const [schoolId,setSchoolId]=useState(""),[templateId,setTemplateId]=useState(""),[keyId,setKeyId]=useState(initialKeyId),[mergeSessions,setMergeSessions]=useState("true");
 const [localFiles,setLocalFiles]=useState<File[]>([]),[archive,setArchive]=useState<ArchivedTxt[]>([]),[selectedIds,setSelectedIds]=useState<string[]>([]),[archiveLoading,setArchiveLoading]=useState(true),[uploading,setUploading]=useState(false),[evaluating,setEvaluating]=useState(false);
 const [error,setError]=useState(""),[archiveError,setArchiveError]=useState(""),[notice,setNotice]=useState(""),[snapshot,setSnapshot]=useState<OpticalSnapshot|null>(null);
 const [showSchoolForm,setShowSchoolForm]=useState(false),[schoolName,setSchoolName]=useState(""),[schoolCity,setSchoolCity]=useState(""),[schoolDistrict,setSchoolDistrict]=useState("");
 const [controlled,setControlled]=useState(false);
 const uploadLock=useRef(false);const uploadedFiles=useRef(new WeakMap<File,ArchivedTxt[]>());
 const input=useRef<HTMLInputElement>(null);
 const completion=useRef<HTMLDialogElement>(null);
 const [completedContext,setCompletedContext]=useState<{schoolId:string;keyId:string}|null>(null);
 const [completionWarnings,setCompletionWarnings]=useState<string[]>([]);
 function showResults(){if(snapshot&&completedContext)onSaved?.(snapshot.id!,completedContext.schoolId,completedContext.keyId);}
 async function deleteFile(id:string){if(!window.confirm(`${archive.find(f=>f.id===id)?.name??"TXT dosyası"} arşiv listesinden kaldırılacak. Mevcut sınav sonucu korunur. Onaylıyor musunuz?`))return;setError("");try{await opticalRequest(token,`/txt-files/${encodeURIComponent(id)}`,{method:"DELETE"});setArchive(rows=>rows.filter(f=>f.id!==id));setSelectedIds(ids=>ids.filter(value=>value!==id));}catch(e){setError((e as Error).message);}}

 const generation=useRef(0);
 const [next,setNext]=useState<{before:string;beforeId:string}|null>(null);
 const loadArchive=useCallback(async(cursor?:{before:string;beforeId:string})=>{
   const request=++generation.current;
   setArchiveLoading(true);
   try{
     const params=new URLSearchParams({page:"1",...cursor});
     const {items,next}=await opticalRequest(token,"/txt-files?"+params,{signal:AbortSignal.timeout(12000)});
     if(request!==generation.current)return;
     setArchive(current=>cursor?[...new Map([...current,...items].map(f=>[f.id,f])).values()]:items);
     setNext(next);setArchiveError("");
     if(!cursor)setSelectedIds(ids=>ids.filter(id=>items.some((row:ArchivedTxt)=>row.id===id)));
   }catch(e){if(request===generation.current)setArchiveError(archiveFailure(e));}
   finally{if(request===generation.current)setArchiveLoading(false);}
 },[token]);
 useEffect(()=>{setArchive([]);setNext(null);setSelectedIds([]);void loadArchive();return()=>{generation.current++;};},[loadArchive]);
 function invalidate(){setSnapshot(null);setError("");setNotice("");}
 function pick(files:File[]){setError("");if(files.length>10||files.some(f=>!f.size||f.size>2*1024*1024||!/\.txt$/i.test(f.name))){setLocalFiles([]);if(input.current)input.current.value="";setError("1–10 adet TXT seçin. Her dosya boş olmayan ve en fazla 2 MB boyutunda olmalı.");return;}setLocalFiles(files);}
 async function storeFiles(files:File[]){if(uploadLock.current)throw Error("Bir TXT yükleme işlemi sürüyor. Tamamlanmasını bekleyin.");uploadLock.current=true;setUploading(true);setError("");try{const cached=files.flatMap(f=>uploadedFiles.current.get(f)??[]);const fresh=files.filter(f=>!uploadedFiles.current.has(f));let saved:ArchivedTxt[]=[];if(fresh.length){const body=new FormData();for(const f of fresh)body.append("files",f);saved=await opticalRequest(token,"/txt-files",{method:"POST",body});if(saved.length!==fresh.length)throw Error("TXT yükleme yanıtı eksik. Dosya listesini yenileyin.");fresh.forEach((f,i)=>uploadedFiles.current.set(f,[saved[i]]));}const all=[...new Map([...cached,...saved].map(f=>[f.id,f])).values()];setArchive(current=>[...new Map([...saved,...current].map(f=>[f.id,f])).values()]);setSelectedIds(all.map(f=>f.id));setLocalFiles(current=>current.filter(f=>!files.includes(f)));if(input.current)input.current.value="";setArchiveError("");setNotice(`${all.length} TXT sunucuya yüklendi ve seçildi.`);}finally{uploadLock.current=false;setUploading(false);}}
 async function uploadFiles(){try{await storeFiles(localFiles);}catch(e){setError((e as Error).message);}}
 const template=catalog.templates.find(t=>t.id===templateId),exam=catalog.keys.find(k=>k.id===keyId);
 const incompatible=!!template&&!!exam&&exam.evaluationReady!==false&&!compatibleEvaluation(template,exam);
 const canEvaluate=!suggestionsBusy&&selectedIds.length>0&&selectedIds.length<=10&&!!schoolId&&!!template&&!!exam&&exam.evaluationReady!==false;
 const missingSelections=[suggestionsBusy?"FMT ve sınav önerileri tamamlanıyor":"",!selectedIds.length?"Sunucu listesinden TXT seçin":selectedIds.length>10?"En fazla 10 TXT seçin":"",!exam?"Sınav seçin":exam.evaluationReady===false?exam.evaluationIssue||"Sınavın cevap anahtarı tamamlanmalı":"",!template?"FMT seçin":"",!schoolId?"İl, ilçe ve kurum seçin":""].filter(Boolean);
 async function evaluate(){if(!canEvaluate)return;setEvaluating(true);setControlled(false);setError("");setNotice("");setSnapshot(null);let completed=0,last:any;const warnings:string[]=[];try{
  const groups=mergeSessions==="false"?selectedIds.map(id=>[id]):[selectedIds];
  for(const [i,fileIds]of groups.entries()){setNotice(`${i+1} / ${groups.length} · TXT kayıtları kontrol ediliyor…`);const data={fileIds,schoolId,templateId,keyId,encoding:"auto",mergeSessions};const preview=await opticalRequest(token,"/preview",jsonBody(data));setControlled(preview.resourceManagement?.enabled===true&&preview.data.students.length>500);if(preview.checks?.blockers?.length)throw Error(preview.checks.blockers.join(" "));setNotice(`${i+1} / ${groups.length} · ${preview.data.students.length.toLocaleString("tr-TR")} öğrenci kontrol edildi; sonuçlar kaydediliyor…`);last=await opticalRequest(token,"/evaluate",jsonBody({...data,confirmWarnings:"true",previewToken:preview.previewToken}));warnings.push(...evaluationWarnings(last.data,last.checks),...(last.portalStatus?.warnings??[]));completed+=fileIds.length;setSelectedIds(current=>current.filter(id=>!fileIds.includes(id)));}
  setSnapshot(last);setCompletedContext({schoolId,keyId});setCompletionWarnings([...new Set(warnings)]);setTimeout(()=>completion.current?.showModal(),0);setSelectedIds([]);await loadArchive();setNotice(`Sonuçlar kaydedildi. ${last?.changes?`Eklenen: ${last.changes.added} · Güncellenen: ${last.changes.updated} · Değişmeyen: ${last.changes.unchanged}. `:""}`);
 }catch(e){setError((e as Error).message);setNotice(completed?`${completed} dosya kaydedildi; kalan dosyalar tamamlanamadı.`:"");if(last)setSnapshot(last);await loadArchive();}finally{setEvaluating(false);}}
 function toggle(id:string){invalidate();setSelectedIds(current=>current.includes(id)?current.filter(value=>value!==id):[...current,id]);}
 async function createSchool(event:FormEvent<HTMLFormElement>){event.preventDefault();setError("");try{const response=await fetch(`${API_URL}/api/schools`,{method:"POST",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify({name:schoolName,city:schoolCity||null,district:schoolDistrict||null})});const data=await response.json();if(!response.ok)throw Error(data.error??"Kurum eklenemedi.");catalog.setSchools(current=>[...current,data]);setSchoolId(data.id);setShowSchoolForm(false);setSchoolName("");setSchoolCity("");setSchoolDistrict("");invalidate();}catch(e){setError((e as Error).message);}}
 return <section className="optical-module">
 <dialog ref={completion} className="evaluation-completion" aria-labelledby="evaluation-completion-title"><h2 id="evaluation-completion-title">{completionWarnings.length?"Uyarılarla tamamlandı":"Değerlendirme tamamlandı"}</h2><p>{snapshot?.data.students.length??0} öğrenci değerlendirildi. Sonuçlar kaydedildi.</p>{snapshot&&"changes" in snapshot&&<p role="status">Eklenen: {(snapshot as any).changes.added} · Güncellenen: {(snapshot as any).changes.updated} · Değişmeyen: {(snapshot as any).changes.unchanged}</p>}{completionWarnings.length>0?<><p>Kayıt ayrıntılarını inceleyebilirsiniz.</p><details><summary data-help-id="panel-optical-evaluation-1">Değerlendirme uyarılarını göster</summary><ul>{completionWarnings.map(w=><li key={w}>{w}</li>)}</ul></details></>:<p>Değerlendirmede uyarı bulunmadı.</p>}<div className="studio-actions"><ActionButton data-help-id="panel-optical-evaluation-2" intent="manage" type="button" className="button button-navy" onClick={showResults}>Sonuçları göster</ActionButton><ActionButton data-help-id="panel-optical-evaluation-3" intent="neutral" type="button" className="button button-quiet" onClick={()=>completion.current?.close()}>Kapat</ActionButton></div></dialog>
 {evaluating&&<div className="evaluation-progress" role="status"><UiIcon name={controlled?"cpu":"bolt"}/><div><strong>{controlled?"Akıllı kaynak yönetimi devrede":"Sınavınız değerlendiriliyor"}</strong><p>{controlled?"Yüksek hacimli verileriniz sistem kararlılığı korunarak değerlendirilmektedir. İşlem normalden biraz daha uzun sürebilir.":"Öğrenci cevapları işleniyor, puanlar ve kazanım analizleri hazırlanıyor."}</p><progress aria-label="Değerlendirme sürüyor"/></div></div>}
 {error&&<p className="notice error" role="alert">{error}</p>}{notice&&<p className="notice success" role="status">{notice}</p>}
 {Object.values(catalog.errors).map(message=><p key={message} className="notice error" role="alert">{message}</p>)}
 <div className="exam-upload-grid txt-archive-grid">
  <section className="exam-upload-card exam-upload-files"><header className="exam-upload-card-header"><span className="exam-upload-icon" aria-hidden="true"><UiIcon name="upload"/></span><div><h2>1. TXT dosyalarını sunucuya yükleyin</h2><p>Önce yükleyin, sonra listedekileri işaretleyin.</p></div></header>
   <label className="exam-txt-dropzone" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!uploading&&!evaluating)pick(Array.from(e.dataTransfer.files));}}><input data-help-id="panel-optical-evaluation-4" ref={input} type="file" multiple aria-label="TXT dosyası" accept=".txt,text/plain" disabled={uploading||evaluating} onChange={e=>pick(Array.from(e.target.files??[]))}/><span className="exam-txt-drop-icon" aria-hidden="true"><UiIcon name="upload"/></span><strong>{localFiles.length?`${localFiles.length} dosya bilgisayardan seçildi`:"TXT dosyalarını seçin veya buraya bırakın"}</strong><small>Her seferinde 1–10 TXT · Dosya başına en fazla 2 MB</small></label>
   {selectedIds.length>0&&<FmtGuess onBusyChange={setSuggestionsBusy} token={token} fileIds={selectedIds} disabled={evaluating||uploading} onSelect={id=>{setTemplateId(id);setSnapshot(null);setError("");}} onExamSelect={id=>{setKeyId(id);setSnapshot(null);setError("");}}/>}
   {localFiles.map((file,i)=><FmtGuess key={`${i}-${file.name}`} token={token} file={file} onUpload={async file=>{await storeFiles([file]);setNotice("TXT sunucuya yüklendi ve seçildi; önerilen seçimler uygulandı.");}} disabled={evaluating||uploading} onSelect={id=>{setTemplateId(id);setSnapshot(null);setError("");}} onExamSelect={id=>{setKeyId(id);setSnapshot(null);setError("");}}/>)}
   {!!localFiles.length&&<div className="txt-local-files"><p>Henüz sunucuya yüklenmedi:</p>{localFiles.map((f,i)=><span key={`${i}-${f.name}`}>{f.name}</span>)}</div>}
   <div className="studio-actions"><ActionButton data-help-id="panel-optical-evaluation-5" intent="manage" className="button button-navy" disabled={!localFiles.length||uploading||evaluating} onClick={()=>void uploadFiles()}>{uploading?"Sunucuya yükleniyor…":"TXT’leri sunucuya yükle"}</ActionButton><ActionButton data-help-id="panel-optical-evaluation-6" intent="manage" className="button button-quiet" disabled={archiveLoading||uploading||evaluating} onClick={()=>void loadArchive()}>Dosya listesini yenile</ActionButton></div>
   {archiveError&&<p className="notice error" role="alert">{archiveError}</p>}
   <h3 className="txt-archive-title">Sunucudaki TXT dosyaları</h3><p className="field-help">Yeşil: değerlendirilmedi · Gri: değerlendirildi. Her ikisi de seçilebilir.</p>
   <div className="txt-archive-list" aria-label="Sunucudaki TXT dosyaları"><div className="txt-archive-row txt-archive-head"><input data-help-id="panel-optical-evaluation-7" type="checkbox" aria-label="İlk 10 TXT dosyasını seç" disabled={!archive.length||evaluating} checked={archive.length>0&&archive.slice(0,10).every(f=>selectedIds.includes(f.id))} onChange={e=>{invalidate();setSelectedIds(e.target.checked?archive.slice(0,10).map(f=>f.id):[]);}}/><span>Dosya adı / durum</span><span>Yüklenme tarihi</span><span>Sil</span></div>
   {archiveLoading&&!archive.length&&<p role="status">TXT arşivi yükleniyor…</p>}{!archiveLoading&&!archive.length&&!archiveError&&<p className="exam-file-table-empty">Henüz sunucuya TXT yüklenmedi.</p>}
   {archive.map(file=><div className={`txt-archive-row ${file.evaluatedAt?"txt-evaluated":"txt-pending"}`} key={file.id}><input data-help-id="panel-optical-evaluation-8" type="checkbox" aria-label={`${file.name} dosyasını seç`} checked={selectedIds.includes(file.id)} disabled={evaluating} onChange={()=>toggle(file.id)}/><span><strong>{file.name} <small className="txt-uploader">· {file.uploadedBy}</small></strong><small>{file.evaluatedAt?"Değerlendirildi":"Değerlendirilmedi"} · {(file.size/1024).toLocaleString("tr-TR",{maximumFractionDigits:1})} KB</small></span><time dateTime={file.createdAt}>{new Date(file.createdAt).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul",dateStyle:"short",timeStyle:"short"})}</time><ActionButton data-help-id="panel-optical-evaluation-9" intent="neutral" loading={evaluating} type="button" className="button button-quiet" aria-label={`${file.name} dosyasını sil`} title="TXT dosyasını sil" disabled={evaluating||uploading} onClick={()=>void deleteFile(file.id)}><UiIcon name="trash"/></ActionButton></div>)}
   </div>{next&&<button data-help-id="panel-optical-evaluation-10x" className="button button-quiet" disabled={archiveLoading||uploading||evaluating} onClick={()=>void loadArchive(next)}>10 kayıt daha göster</button>}<p className="field-help">{archive.length} dosya gösteriliyor · {selectedIds.length} dosya işaretli</p>
   {selectedIds.length>10&&<p className="notice error" role="alert">Bir değerlendirmede en fazla 10 dosya seçin.</p>}
  </section>
  <div className="exam-upload-settings"><section className="exam-upload-card"><header className="exam-upload-card-header"><span className="exam-upload-icon" aria-hidden="true">▤</span><div><h2>2. Seçilen dosyaları değerlendirin</h2><p>Sınav, FMT ve kurumu seçip Yükle’ye basın.</p></div></header>
   <div className="exam-upload-field"><span>Sınav</span><ExamPicker exams={catalog.keys} value={keyId} disabled={evaluating} onChange={id=>{setKeyId(id);invalidate();}}/>{catalog.loading.keys&&<small role="status">Sınav listesi yükleniyor…</small>}</div>
   {exam?.evaluationReady===false&&<p className="notice">{exam.evaluationIssue}</p>}
   <div className="exam-upload-field"><span>FMT</span><SearchableSelect label="FMT Seçiniz" value={templateId} disabled={evaluating} options={catalog.templates.map(t=>({id:t.id,label:t.name,detail:[t.grade?`${t.grade}. sınıf`:"",`${t.layout.lineLength} karakter`].filter(Boolean).join(" · ")}))} placeholder="FMT adı veya sınıf ara…" emptyMessage={catalog.loading.templates?"FMT listesi yükleniyor…":"Seçilebilir FMT bulunamadı."} onChange={id=>{setTemplateId(id);invalidate();}}/></div>
   {incompatible&&<p className="notice" role="status">FMT ile sınavın sınıfı veya soru dağılımı farklı görünüyor. Doğrulanmış diğer kayıt düzenleri denenecek; güvenilir okunamayan dersler değerlendirilmeden bildirilecek.</p>}
   <div className="exam-upload-field"><label htmlFor="session-merge">Oturum birleştirme</label><select data-help-id="panel-optical-evaluation-10" id="session-merge" value={mergeSessions} disabled={evaluating} onChange={e=>{setMergeSessions(e.target.value);invalidate();}}><option value="true">Aynı öğrenciye ait sınav verilerini birleştir</option><option value="false">Birleştirme; oturumları ayrı tut</option></select></div>
   <SchoolLocationSelect schools={catalog.schools} value={schoolId} disabled={evaluating} loading={catalog.loading.schools} onChange={id=>{setSchoolId(id);invalidate();}}/>
   <div className="studio-actions"><ActionButton data-help-id="panel-optical-evaluation-11" loading={evaluating} intent="evaluate" className="button exam-evaluate-button" disabled={!canEvaluate||evaluating||uploading} onClick={()=>void evaluate()}>{evaluating?"Değerlendiriliyor…":"Seçili TXT’leri yükle ve değerlendir"}</ActionButton>{canCreateSchool&&<ActionButton data-help-id="panel-optical-evaluation-12" intent="manage" loading={evaluating} className="button button-quiet" disabled={evaluating} onClick={()=>setShowSchoolForm(v=>!v)}><UiIcon name="add"/> Kurum ekle</ActionButton>}<ActionButton data-help-id="panel-optical-evaluation-13" intent="manage" loading={evaluating} className="button button-quiet" disabled={evaluating||Object.values(catalog.loading).some(Boolean)} onClick={()=>void catalog.reload()}>Seçim listelerini yenile</ActionButton></div>
   {!canEvaluate&&<p className="field-help" role="status">Değerlendirmeye başlamak için: {missingSelections.join(" · ")}.</p>}
   <p className="field-help">Dosyalarınız sunucuda kalır. Yalnız işaretlediğiniz dosyalar değerlendirilir.</p>
  </section>
  {showSchoolForm&&<form className="exam-upload-card inline-school-create" onSubmit={createSchool}><h3>Yeni kurum</h3><label>Kurum adı<input data-help-id="panel-optical-evaluation-14" required value={schoolName} onChange={e=>setSchoolName(e.target.value)} maxLength={180}/></label><LocationFields city={schoolCity} district={schoolDistrict} onChange={(city,district)=>{setSchoolCity(city);setSchoolDistrict(district);}}/><ActionButton data-help-id="panel-optical-evaluation-15" intent="manage" className="button button-navy">Kurumu ekle</ActionButton></form>}
  <details className="exam-upload-help"><summary data-help-id="panel-optical-evaluation-16">ⓘ Sınav nasıl yüklenir?</summary><p>Tek TXT dosyası en fazla 5.000 kayıt satırı / 2 MB olabilir. Satır uzunluğu üst sınırı 4.000 karakterdir; FMT tahmini bütün satırları inceler.</p><ol>
<li>Bilgisayarınızdan boş olmayan, her biri en fazla 2 MB olan en çok 10 TXT seçin. “TXT’leri sunucuya yükle” dosyaları arşive ekler; henüz değerlendirme yapmaz.</li>
<li>Sunucu listesinde yeşil dosya henüz değerlendirilmemiştir; gri dosya daha önce değerlendirilmiştir. Renk, dosyanın doğru veya hatalı olduğunu göstermez. Değerlendirmek istediğiniz dosyaların kutularını işaretleyin; aynı dosyayı yeniden seçebilirsiniz.</li>
<li>Otomatik FMT önerisi satır yapısı ve alan konumlarına bakar. Sınav önerisi en yakın öğrenci cevap dizisini anahtarlarla karşılaştırır. Yüksek yüzde kesin sınav kanıtı veya öğrencinin başarı yüzdesi değildir; yayınevi, sınıf ve sınav adını kontrol edin.</li>
<li>“TXT dosyasını yükle ve önerilen seçimleri uygula” önce dosyayı yükler, ardından FMT ve sınavı seçim alanlarına taşır; değerlendirmeyi başlatmaz. Öneri yoksa FMT ve sınavı kendiniz seçin. 7108 farklı yayınevleriyle kullanılabilir; gerçek soru sayısı sınav anahtarından alınır.</li>
<li>İl, ilçe ve kurumu seçin. Sonuçlar bu kuruma kaydedilir. Aynı dosyadaki kurum kodu seçim yerine geçmez.</li>
<li>Tek oturumda ilgili dosyayı seçin. Aynı öğrencinin sözel ve sayısal dosyalarını birlikte işaretleyip oturum birleştirmeyi açık bırakın. Birleştirme kimlik ve kurum bilgilerini kontrol eder; yalnız aynı numaraya bakarak farklı öğrencileri birleştirmez. Ayrı oturum modu dosyaları sırayla değerlendirir.</li>
<li>Kitapçığı boş kayıtlar uyarıyla A kabul edilir. Geçerli işaret korunur, geçersiz kitapçık boş sayılmaz. Boş cevaplar kaydırılmaz veya uydurulmaz. Aynı TXT içindeki tekrarlarda en dolu kayıt seçilir. Sonraki yüklemede eşleşen öğrencinin son geçerli oturumu esas alınır; diğer öğrenciler korunur.</li>
<li>“Seçili TXT’leri yükle ve değerlendir” önizleme kontrolünü ve kaydı yapar. Sonuç penceresinde değerlendirilen öğrenci sayısını, eksik oturumları, mükerrerleri ve okunamayan satırları inceleyin. Eksik oturumun cevapları doldurulmaz; mevcut oturum değerlendirilir.</li>
<li>“Sonuçları göster” doğru kurum ve sınavı açar. Sınav Sonuçları ekranından öğrenci/sınıf seçerek Excel, karne PDF’si ve mevcut HTML karne görünümüne ulaşabilirsiniz. Özgün TXT arşivde korunur.</li>
</ol></details>
  </div>
 </div>


 {snapshot&&<section className="management-panel"><details><summary data-help-id="panel-optical-evaluation-17">Öğrenci / oturum eşleştirmelerini incele</summary><div className="table-scroll"><table className="result-table"><thead><tr><th>No</th><th>Öğrenci</th><th>Sınıf</th><th>Satır</th></tr></thead><tbody>{snapshot.data.students.map(s=><tr key={s.id}><td>{(s as any).studentNo??s.id}</td><td>{s.name}</td><td>{s.branch}</td><td>{s.sourceLines.join(", ")}</td></tr>)}</tbody></table></div></details><ActionButton data-help-id="panel-optical-evaluation-18" intent="manage" className="button button-navy" onClick={showResults}>Sınav Sonuçlarına geç</ActionButton></section>}
 </section>;
}
