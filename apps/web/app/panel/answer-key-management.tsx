"use client";
import {scoringReady} from "../../lib/scoring-guard";
import {WorkflowSteps,Illustration} from '../experience';
import {StatusBadge} from '../design-system';
import CatalogBrowser from './catalog-browser';
import {useOperationGuard} from "../../lib/use-operation-guard";
import {loadSheetJs} from '../../lib/load-sheetjs';
import {downloadKeyTemplate} from '../../lib/optical-admin-validation';
import ListSkeleton from '../list-skeleton';
import UiIcon from "../ui-icon";

import GroupedIssues from "./grouped-issues";
import {questionProblems} from "../../lib/optical-admin-validation";
import ExamSteps,{ExamStepContext} from "./exam-steps";
import ExamDrafts from "./exam-drafts";
import type {OpticalQuestion} from "../../lib/optical";
import {scoringOverview} from "../../../api/lib/scoring-selection";
import ActionButton from "./action-button";
import ExamMetadataEditor from "./exam-metadata-editor";
import PublisherTransfer from "./publisher-transfer";
import CoverEditor from "./cover-editor";
import AnswerPdfOptions from "../answer-pdf-options";
import { useEffect, useMemo, useState, useRef } from "react";
import type { FormEvent } from "react";
import ManualKeyEntry,{type ManualReview} from "./manual-key-entry";
import LegacyKeyLink from "./legacy-key-link";
import StoredKeyEditor from "./stored-key-editor";
import {sortExams} from "../../lib/exam-sort";
import BulkAnswerKeys from "./bulk-answer-keys";
import { API_URL } from "../../lib/api";
import AnswerArchiveFileInput from "./answer-archive-file-input";
import AnswerKeyFileInput from "./answer-key-file-input";
import PublisherSelect from "./publisher-select";

type Publisher = { id: string; name: string; active: boolean };
type AnswerKeyFile = {generated?:boolean; id: string; category: "ANSWER_KEY" | "LEARNING_OUTCOMES"; originalFileName: string; mimeType: string; size: number; createdAt: string; storagePath?: string };
type AnswerKeyRecord = {
  examDate?:string|null;
  coverImage?:string|null;
  id: string;
  publisherId: string;
  grade: number;
  examName: string;
  published: boolean;
  showInEvaluation: boolean;
  opticalKey?: { id: string; penalty: number; active: boolean } | null;
  createdAt: string;
  updatedAt: string;
  publishedAt: string;
  publisher: Publisher;
  files: AnswerKeyFile[];
};

function ManagedAnswerKeys({ token, initialMode="",onEvaluate, readOnly = false, initialPublicationId = "", onAddExam }: { token: string;initialMode?:string;onEvaluate?:(id:string)=>void; readOnly?: boolean; initialPublicationId?: string; onAddExam?: () => void }) {
  const [examStep,setExamStep]=useState(0),[reviewQuestions,setReviewQuestions]=useState<OpticalQuestion[]>([]),[manualSeed,setManualSeed]=useState<OpticalQuestion[]>([]);
  const visibilityLocks=useRef(new Set<string>());
  const [rowState,setRowState]=useState<Record<string,{busy?:boolean;error?:string}>>({});
  const [publishers, setPublishers] = useState<Publisher[]>([]);
  const [records, setRecords] = useState<AnswerKeyRecord[]>([]);
  const [query, setQuery] = useState("");
  const [openId,setOpenId]=useState(initialPublicationId),[listPage,setListPage]=useState(1),[recordState,setRecordState]=useState('all'),[dateFrom,setDateFrom]=useState('');
  const [gradeFilter,setGradeFilter]=useState(''),[publisherFilter,setPublisherFilter]=useState('');
  const [view,setView]=useState<"list"|"new">(["new","bulk"].includes(initialMode)?"new":"list"),[entryMethod,setEntryMethod]=useState("file"),[manualReview,setManualReview]=useState<ManualReview|null>(null),[editingQuestions,setEditingQuestions]=useState<string|null>(null);
  const [targetPublicationId,setTargetPublicationId]=useState(initialPublicationId);
  const [selectedIds,setSelectedIds]=useState<string[]>([]),[bulkWorking,setBulkWorking]=useState(false);
  const [bulkFailures,setBulkFailures]=useState<{name:string;error:string;requestId?:string}[]>([]);
  const [answerFileKey,setAnswerFileKey]=useState("");
  const [uploadReset,setUploadReset]=useState(0);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkMode, setBulkMode] = useState(initialMode==="bulk");
  const [unpublished,setUnpublished]=useState(initialMode==="unpublished");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [metadataId,setMetadataId]=useState("");
  const [editConfirmed,setEditConfirmed]=useState(false);
  const [editing, setEditing] = useState<AnswerKeyRecord | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [draftCover,setDraftCover]=useState<string|null|undefined>(undefined);
  const [form, setForm] = useState<{publisherId:string;grade:string;examName:string;published:boolean;showInEvaluation:boolean;penalty:number;publishedAt:string;examDate?:string}>({ publisherId: "", grade: "", examName: "", published: false, showInEvaluation: false, penalty: 3, publishedAt: new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Istanbul"}).format(new Date()) });

  useOperationGuard(submitting||bulkBusy||bulkWorking);
  const [sort,setSort]=useState('updatedAt:desc');
 useEffect(()=>{try{setSort(localStorage.getItem('ks-exam-sort')||'updatedAt:desc')}catch{}},[]);
 const filteredRecords = useMemo(() => {
    const value = query.trim().toLocaleLowerCase("tr-TR");
    return sortExams(records,sort).filter(r=>!unpublished||!r.published&&(!!r.opticalKey||r.files.some(f=>f.category==="ANSWER_KEY"))).filter(entry=>(!gradeFilter||entry.grade===Number(gradeFilter))&&(!publisherFilter||entry.publisherId===publisherFilter)).filter(entry=>(!dateFrom||entry.publishedAt.slice(0,10)>=dateFrom)&&(recordState==='all'||recordState==='published'&&entry.published||recordState==='ready'&&(!!entry.opticalKey||entry.files.some(f=>f.category==='ANSWER_KEY'))&&!entry.published||recordState==='missing'&&!entry.opticalKey&&!entry.files.some(f=>f.category==='ANSWER_KEY'))).filter((entry) => !value || `${entry.examName} ${entry.publisher.name}`.toLocaleLowerCase("tr-TR").includes(value));
  }, [sort,query, records,gradeFilter,publisherFilter,unpublished,dateFrom,recordState]);
  const pageRecords=filteredRecords.slice((listPage-1)*12,listPage*12);
  useEffect(()=>{setListPage(1);setOpenId('');setSelectedIds([])},[sort,query,gradeFilter,publisherFilter,unpublished,dateFrom,recordState]);
  const groupedRecords = useMemo(() => {
    const groups = new Map<string, { publisher: Publisher; records: AnswerKeyRecord[] }>();
    for (const record of filteredRecords) {
      const group = groups.get(record.publisherId) ?? { publisher: record.publisher, records: [] };
      group.records.push(record);
      groups.set(record.publisherId, group);
    }
    return [...groups.values()].sort((a, b) => a.publisher.name.localeCompare(b.publisher.name, "tr"));
  }, [filteredRecords]);

  const loadData = async () => {
    if(!records.length)setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [publisherResponse, answerResponse] = await Promise.all([
        readOnly
          ? fetch(`${API_URL}/api/publishers`, { headers })
          : fetch(`${API_URL}/api/admin/publishers`, { headers }),
        readOnly
          ? fetch(`${API_URL}/api/answer-keys?limit=30`)
          : fetch(`${API_URL}/api/admin/answer-keys`, { headers }),
      ]);

      const [publisherData, answerData] = await Promise.all([
        publisherResponse.json() as Promise<Publisher[] | { error?: string }>,
        answerResponse.json() as Promise<AnswerKeyRecord[] | { items?: AnswerKeyRecord[]; error?: string }>,
      ]);

      if (!publisherResponse.ok || !Array.isArray(publisherData)) {
        throw new Error((publisherData as { error?: string })?.error ?? "Yayınevleri yüklenemedi.");
      }

      const responseItems = Array.isArray(answerData)
        ? answerData
        : Array.isArray((answerData as { items?: AnswerKeyRecord[] })?.items)
          ? (answerData as { items: AnswerKeyRecord[] }).items
          : [];

      if (!readOnly && !answerResponse.ok) {
        throw new Error((answerData as { error?: string })?.error ?? "Cevap anahtarı listesi yüklenemedi.");
      }

      setPublishers(publisherData);
      if(!readOnly)setRecords(responseItems); // The abortable search request owns read-only records.
      const firstActivePublisher = publisherData.find((publisher) => publisher.active);
      if (!readOnly && !form.publisherId && firstActivePublisher) {
        setForm((current) => ({ ...current, publisherId: firstActivePublisher.id }));
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Cevap anahtarı verisi yüklenemedi.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [token]);
  useEffect(() => {
    if (!initialPublicationId) return;
    setTargetPublicationId(initialPublicationId);
    setView("new");
    setBulkMode(false);
  }, [initialPublicationId]);
  useEffect(() => {
    const item = records.find(record => record.id === initialPublicationId);
    if (item) setForm({ publisherId: item.publisherId, grade: String(item.grade), examName: item.examName, published: item.published, showInEvaluation: item.showInEvaluation, penalty: item.opticalKey?.penalty ?? 3, publishedAt: item.publishedAt.slice(0, 10) });
  }, [initialPublicationId, records]);

  useEffect(()=>{if(!readOnly)return;const controller=new AbortController();const timer=setTimeout(()=>{
    setLoading(true);fetch(`${API_URL}/api/answer-keys?limit=30&search=${encodeURIComponent(query.trim())}`,{signal:controller.signal}).then(async r=>{const value=await r.json();if(!r.ok)throw Error(value.error??"Arama yapılamadı.");setRecords(value.items??[]);}).catch(e=>{if(e.name!=="AbortError")setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  },300);return()=>{clearTimeout(timer);controller.abort();};},[readOnly,query]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();if(examStep!==4){setExamStep(4);setError('Son kontrol aşamasını inceleyin.');return;}if(!scoringReady())return;
    setNotice("");
    setError("");
    if (!publishers.some((publisher) => publisher.id === form.publisherId && publisher.active)) {
      setError("Etkin bir yayınevi seçmelisiniz.");
      return;
    }
    const formElement = event.currentTarget;
    const formData = new FormData(formElement);
    if(draftCover!==undefined)formData.set("coverImage",draftCover??"");
    formData.set("published", String(form.published));
    formData.set("showInEvaluation", String(form.showInEvaluation));
    formData.set("penalty", String(form.penalty));
    if(reviewQuestions.some(q=>q.weight===null))formData.set("skipDefaultProfile","true");
    if(entryMethod==="manual"){if(!manualReview?.confirmed||!manualReview.file){setError("Elle hazırlanan anahtarı ve yayın seçeneklerini onaylayın.");return;}formData.set("learningOutcomesFile",manualReview.file);formData.set("reviewedQuestions",JSON.stringify(manualReview.questions));formData.set("sourceChecksum",manualReview.checksum);formData.set("evaluationFormat","standard");formData.set("confirmImport","true");formData.set("confirmPublication","true");}
    const inputFiles = formData.getAll("answerKeyFile") as File[];
    const outcomeFiles = formData.getAll("learningOutcomesFile") as File[];

    if (!inputFiles.some((file) => file.size > 0) && !outcomeFiles.some((file) => file.size > 0)) {
      setError("En az bir dosya yüklemelisiniz.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${API_URL}/api/admin/answer-keys${targetPublicationId?`/${encodeURIComponent(targetPublicationId)}`:""}`, {
        method: targetPublicationId?"PATCH":"POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) {
        setError(result.error ?? "Cevap anahtarı kaydedilemedi.");
        return;
      }

      setNotice(result.message ?? "Cevap anahtarı kaydedildi.");
      formElement.reset();setDraftCover(undefined);setView("list");setManualReview(null);setTargetPublicationId("");setUploadReset(value=>value+1);
      setForm({ publisherId: publishers.find((publisher) => publisher.active)?.id ?? "", grade: "", examName: "", published: false, showInEvaluation: false, penalty: 3, publishedAt: new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Istanbul"}).format(new Date()) });
      await loadData();
    } catch {
      setError("Dosya yükleme sırasında hata oluştu.");
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteRecord(id: string) {
    if (!window.confirm("Bu cevap anahtarı ve dosyaları silinecek. Devam edilsin mi?")) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API_URL}/api/admin/answer-keys/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const result = await response.json() as { error?: string };
        setError(result.error ?? "Cevap anahtarı silinemedi.");
        return;
      }
      setNotice("Cevap anahtarı silindi.");
      await loadData();
    } catch {
      setError("Sunucuya ulaşılamadı.");
    }
  }

  return (
    <section className="management-panel answer-key-panel">
      {!!bulkFailures.length&&<section aria-label="Güncellenemeyen sınavlar" className="notice error"><h3>Güncellenemeyen kayıtlar</h3><ul>{bulkFailures.map((f,i)=><li key={i}><strong>{f.name}</strong>: {f.error}{f.requestId&&<small> Destek takip kodu: {f.requestId}</small>}</li>)}</ul></section>}
      {view==="new"&&!bulkMode&&<header className="panel-header"><div><h2>Cevap anahtarı ekle</h2><p>Sınav bilgilerini girip anahtarı yükleyin; sınav kaydı otomatik oluşturulur.</p></div></header>}

      {notice && <p className="notice success" role="status">{notice}</p>}
      {error && <p className="notice error" role="alert">{error}</p>}

      {!readOnly&&view==="list"&&<LegacyKeyLink token={token} publications={records} onSaved={()=>void loadData()}/>}
      {!readOnly&&<div className="answer-add-tabs"><ActionButton data-help-id="panel-answer-key-management-1" intent="manage" className={`button ${view==="list"?"button-navy":"button-quiet"}`} disabled={bulkBusy} onClick={()=>{setView("list");setBulkMode(false);}}>Kayıtları görüntüle</ActionButton><ActionButton data-help-id="panel-answer-key-management-2" intent="manage" className={`button ${view==="new"&&!bulkMode?"button-navy":"button-quiet"}`} disabled={bulkBusy} onClick={()=>{setView("new");setBulkMode(false);}}>Cevap anahtarı ekle</ActionButton><ActionButton data-help-id="panel-answer-key-management-3" intent="evaluate" className="button button-quiet" disabled={bulkBusy} onClick={()=>{setView("new");setBulkMode(true);}}>Toplu dosya ekle</ActionButton><button data-help-id="panel-answer-key-management-4x" type="button" className="button button-quiet" disabled={bulkBusy} onClick={()=>void loadSheetJs().then(downloadKeyTemplate).catch(e=>setError(e.message))}>Cevap Anahtarı Şablonunu İndir</button>{onAddExam&&<ActionButton data-help-id="panel-answer-key-management-4" intent="manage" className="button button-quiet" disabled={bulkBusy} onClick={onAddExam}><UiIcon name="add"/> Sınav ekle</ActionButton>}</div>}
      {!readOnly && bulkMode && <BulkAnswerKeys catalogLoading={loading} records={records} token={token} publishers={publishers} onComplete={() => void loadData()} onBusyChange={setBulkBusy} />}
      {!readOnly && view==="new" && !bulkMode && (
        <ExamStepContext.Provider value={examStep}><form className="answer-key-form exam-authoring-v186" data-exam-step={examStep} onSubmit={handleSubmit}>
          <ExamSteps step={examStep} onChange={setExamStep}/>
          <ExamDrafts token={token} value={{form,questions:reviewQuestions,coverImage:draftCover}} onRestore={draft=>{setForm({...draft.form,published:false,showInEvaluation:false});setTargetPublicationId('');setDraftCover(draft.coverImage);setManualSeed(draft.questions);setReviewQuestions(draft.questions);setManualReview(null);setEntryMethod('manual');setUploadReset(n=>n+1);setExamStep(0);setNotice('Taslak açıldı. Kaydetme ve yayın seçimlerini yeniden kontrol edin.');}}/>
          <div className="exam-general-stage" hidden={examStep!==0}>
          <label>Mevcut sınava ekle (isteğe bağlı)<select data-help-id="panel-answer-key-management-5" aria-label="Cevap anahtarının sınav kaydı" value={targetPublicationId} disabled={submitting} onChange={e=>{const id=e.target.value;setDraftCover(undefined);setTargetPublicationId(id);const item=records.find(r=>r.id===id);if(item)setForm({publisherId:item.publisherId,grade:String(item.grade),examName:item.examName,published:item.published,showInEvaluation:item.showInEvaluation,penalty:item.opticalKey?.penalty??3,publishedAt:item.publishedAt.slice(0,10)});}}><option value="">Yeni sınav kaydı oluştur</option>{groupedRecords.map(group=><optgroup key={group.publisher.id} label={group.publisher.name}>{[...group.records].sort((a,b)=>a.grade-b.grade||a.examName.localeCompare(b.examName,"tr")).map(item=><option key={item.id} value={item.id}>{item.grade}. Sınıf · {item.examName}</option>)}</optgroup>)}</select></label>
          {!targetPublicationId&&<p className="field-help">Önceden sınav eklemeniz gerekmez. Yayınevi, sınıf ve sınav adını girin; kaydettiğinizde sınav ve anahtar birlikte oluşturulur. Aynı adlı boş sınav kaydı varsa korunarak kullanılır.</p>}
          {targetPublicationId&&<p className="notice">Mevcut sınav güncellenecek; yeni mükerrer sınav oluşturulmayacak. Önceki sonuç kopyaları korunur.</p>}
          <div className="two-column-fields">
            <div className="publisher-select-field">
              Yayınevi
                <input data-help-id="panel-answer-key-management-6" type="hidden" name="publisherId" value={form.publisherId} />
                <PublisherSelect publishers={publishers.filter((publisher) => publisher.active)} value={form.publisherId} onChange={(publisherId) => setForm((current) => ({ ...current, publisherId }))} />
              </div>
            <label>
              Sınıf
              <select data-help-id="panel-answer-key-management-7" name="grade" value={form.grade} onChange={(event) => setForm((current) => ({ ...current, grade: event.target.value }))} required>
                <option value="">Sınıf seçin</option>{[1,2,3,4,5,6,7,8,9,10,11,12].map((grade) => <option key={grade} value={String(grade)}>{grade}. Sınıf</option>)}
              </select>
            </label>
          </div>

          <label>
            Sınav / deneme adı
            <input data-help-id="panel-answer-key-management-8" name="examName" value={form.examName} onChange={(event) => setForm((current) => ({ ...current, examName: event.target.value }))} placeholder="Türkiye Geneli Deneme 1" required />
          </label>

          <CoverEditor disabled={submitting} key={targetPublicationId} initial={draftCover===undefined?records.find(row=>row.id===targetPublicationId)?.coverImage:draftCover} onImage={setDraftCover}/>
          <label>Sınav tarihi (isteğe bağlı)<input data-help-id="panel-answer-key-management-10x" type="date" name="examDate" value={form.examDate??''} onChange={e=>setForm({...form,examDate:e.target.value})}/></label>
          <label>Yayın tarihi<input data-help-id="panel-answer-key-management-9" type="date" name="publishedAt" value={form.publishedAt} onChange={(event) => setForm((current) => ({ ...current, publishedAt: event.target.value }))} required /></label>

          <label className="checkbox-row">
            <input data-help-id="panel-answer-key-management-10" type="checkbox" name="published" checked={form.published} onChange={(event) => setForm((current) => ({ ...current, published: event.target.checked }))} />
            Ana sayfadaki Cevap Anahtarları bölümünde yayımla
          </label>

          <label className="checkbox-row"><input data-help-id="panel-answer-key-management-12x" type="checkbox" checked={form.showInEvaluation} onChange={e=>setForm(v=>({...v,showInEvaluation:e.target.checked}))}/>Ölçme değerlendirme sisteminde göster</label>
          <label>Değerlendirme kuralı<select data-help-id="panel-answer-key-management-11" name="penalty" value={form.penalty} onChange={e=>setForm({...form,penalty:Number(e.target.value)})}><option value={0}>Yanlış doğruyu götürmez</option><option value={3}>3 yanlış 1 doğru</option><option value={4}>4 yanlış 1 doğru</option></select></label>
          </div><div className="exam-source-stage" hidden={examStep===0}><p className="field-help">Doğru cevapları içeren kazanım dosyası tek başına yeterlidir; cevap PDF’si onaylanan tablodan oluşturulur. Format seçimi kazanım dosyasının kaynağını belirtir.</p>
          <label>Veri giriş yöntemi<select data-help-id="panel-answer-key-management-12" aria-label="Cevap anahtarı giriş yöntemi" value={entryMethod} onChange={e=>setEntryMethod(e.target.value)}><option value="file">Kazanım dosyasından / hazır PDF</option><option value="manual">Elle soru ve kazanım gir</option></select></label>
          {entryMethod==="manual"?<ManualKeyEntry key={uploadReset} initialQuestions={manualSeed} onQuestions={setReviewQuestions} token={token} publisher={publishers.find(p=>p.id===form.publisherId)?.name} grade={Number(form.grade)} disabled={submitting} context={targetPublicationId+JSON.stringify(form)} onReview={setManualReview}/>:          <div className="file-upload-grid">
            <AnswerArchiveFileInput key={`answer-${uploadReset}`} label="Cevap Anahtarı" disabled={submitting} onChange={setAnswerFileKey}/>
            <AnswerKeyFileInput onQuestions={setReviewQuestions} publisher={publishers.find(p=>p.id===form.publisherId)?.name} grade={Number(form.grade)} token={token} key={uploadReset} disabled={submitting} reviewContext={targetPublicationId+JSON.stringify(form)+answerFileKey}  onExamName={examName=>setForm(current=>current.examName.trim()?current:{...current,examName})}/>
          </div>}


          </div>
          {examStep===4&&<section className="exam-final-summary"><h3>Son kontrol</h3>{reviewQuestions.length>0&&<GroupedIssues issues={questionProblems(reviewQuestions)}/>}<p>{form.examName} · {publishers.find(p=>p.id===form.publisherId)?.name} · {form.grade}. sınıf · {reviewQuestions.length} soru · {Object.keys(reviewQuestions[0]?.positions??{}).join('/')} kitapçıkları</p><p>Başlangıç: {reviewQuestions[0]?.scoreBase??'Oransal ölçek'} · Tam doğru: {scoringOverview(reviewQuestions).fullScore??'Puan hesaplanmaz'} · {form.penalty?form.penalty+' yanlış bir doğruyu götürür':'Yanlış cezası yok'}</p><ul>{scoringOverview(reviewQuestions).lessons.map(lesson=><li key={lesson}>{lesson}: {reviewQuestions.find(q=>q.lesson===lesson)?.weight??'Katsayı yok'}</li>)}</ul><p>Katalog yayını: {form.published?'Açık':'Kapalı'} · Değerlendirme: {form.showInEvaluation?'Açık':'Kapalı'}. Öğrenci sonuç yayını ayrı yönetilir.</p></section>}
          <div className="exam-step-actions"><button data-help-id="panel-answer-key-management-15xx" className="button button-quiet" type="button" disabled={examStep===0} onClick={()=>setExamStep(n=>Math.max(0,n-1))}>Önceki aşama</button>{examStep<4&&<button data-help-id="panel-answer-key-management-16xx" className="button button-navy" type="button" onClick={()=>{if(examStep===0&&(!form.publisherId||!form.grade||!form.examName.trim()||!form.publishedAt)){setError('Yayınevi, sınıf, sınav adı ve yayın tarihi gerekli.');return}setError('');setExamStep(n=>Math.min(4,n+1))}}>Sonraki aşama</button>}</div>
          <div hidden={examStep!==4}><ActionButton data-help-id="panel-answer-key-management-13" intent="manage" loading={submitting} className="button button-navy" type="submit" disabled={submitting}>{submitting ? "Yükleniyor..." : "Cevap anahtarı ekle"}</ActionButton>
</div></form></ExamStepContext.Provider>
      )}

      <div className="public-list-panel ks-exam-list-panel" hidden={!readOnly&&view!=="list"}>
        <div className="list-header-row">
          <h3>{readOnly ? "Yayımlanan cevap anahtarları" : "Cevap anahtarı kayıtları"}</h3><label>Sıralama<select data-help-id="panel-answer-key-management-19xx" aria-label="Sınav sıralaması" value={sort} onChange={e=>{setSort(e.target.value);try{localStorage.setItem("ks-exam-sort",e.target.value)}catch{}}}>{[["examName","Sınav adı"],["publisher","Yayınevi"],["grade","Sınıf"],["examDate","Sınav tarihi"],["publishedAt","Yayın tarihi"],["updatedAt","Son güncelleme"]].flatMap(([key,label])=>[<option key={key+"asc"} value={key+":asc"}>{label} · artan</option>,<option key={key+"desc"} value={key+":desc"}>{label} · azalan</option>])}</select></label>
          <label className="answer-search prominent-answer-search">
            <span><UiIcon name="search"/> Cevap anahtarlarında ara</span>
            <input data-help-id="panel-answer-key-management-16" type="search" aria-label="Cevap anahtarlarında ara" maxLength={200} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Aranacak sınavı veya cevap anahtarını yazın..." />
          </label>
        </div>
        <div className="studio-actions">{!readOnly&&<label className="checkbox-row"><input data-help-id="panel-answer-key-management-16x" type="checkbox" checked={unpublished} onChange={e=>setUnpublished(e.target.checked)}/>Yayın bekleyen cevap anahtarları</label>}<label>Sınıf<select data-help-id="panel-answer-key-management-14x" value={gradeFilter} onChange={e=>setGradeFilter(e.target.value)}><option value="">Tüm sınıflar</option>{[...new Set(records.map(r=>r.grade))].sort((a,b)=>a-b).map(g=><option key={g} value={g}>{g}. Sınıf</option>)}</select></label><label>Yayınevi<select data-help-id="panel-answer-key-management-15x" value={publisherFilter} onChange={e=>setPublisherFilter(e.target.value)}><option value="">Tüm yayınevleri</option>{publishers.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>Anahtar durumu<select data-help-id="panel-answer-key-management-19x" value={recordState} onChange={e=>setRecordState(e.target.value)}><option value="all">Tümü</option><option value="missing">Anahtar eksik</option><option value="ready">Hazır / yayımlanmamış</option><option value="published">Yayımlanmış</option></select></label><label>Başlangıç tarihi<input data-help-id="panel-answer-key-management-20xx" type="date" value={dateFrom} onChange={e=>setDateFrom(e.target.value)}/></label><span>{loading?'Kayıtlar hazırlanıyor…':`${filteredRecords.length} / ${records.length} kayıt`}</span></div>{!readOnly&&<div className="answer-bulk-controls"><label className="checkbox-row"><input data-help-id="panel-answer-key-management-14" type="checkbox" checked={pageRecords.length>0&&pageRecords.every(r=>selectedIds.includes(r.id))} onChange={e=>setSelectedIds(e.target.checked?pageRecords.map(r=>r.id):[])} disabled={bulkWorking}/>Tümünü Seç (görünen kayıtlar)</label><span>{selectedIds.length} kayıt seçili</span><ActionButton data-help-id="panel-answer-key-management-15" intent="save" className="button button-quiet" disabled={!selectedIds.length||bulkWorking} onClick={()=>void applyBulk(true,undefined)}>Cevap Anahtarları sayfasında yayımla</ActionButton><ActionButton data-help-id="panel-answer-key-evaluation-bulk" intent="save" className="button button-navy" disabled={!selectedIds.length||bulkWorking} onClick={()=>void applyBulk(undefined,true)}>Ölçme Değerlendirme’de Göster</ActionButton></div>}


        {loading ? <div className="ks-exam-loading" aria-busy="true"><ListSkeleton rows={6} label="Sınav kayıtları hazırlanıyor"/></div> : filteredRecords.length === 0 ? (
          <p className="empty-state">{query.trim()?"Aramanızla eşleşen cevap anahtarı bulunamadı.":"Henüz cevap anahtarı bulunmuyor."}</p>
        ) : (
          <div className="public-answer-grid ks-exam-records">
            {pageRecords.map((item) => {
              const answerFile = [...item.files].sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)).find(file=>file.category==="ANSWER_KEY"&&file.generated)??item.files.find(file=>file.category==="ANSWER_KEY"&&file.mimeType==="application/pdf")??item.files.find(file=>file.category==="ANSWER_KEY");
              const outcomesFile = item.files.find((file) => file.category === "LEARNING_OUTCOMES");
              return (
                <article className={`answer-key-card ${editing?.id===item.id||editingQuestions===item.opticalKey?.id?"answer-key-card-editing":""}`} key={item.id}>
                  <div className="ks-exam-summary">{!readOnly&&<label className="checkbox-row answer-row-select"><input data-help-id="panel-answer-key-management-17" type="checkbox" aria-label={`${item.examName} kaydını seç`} checked={selectedIds.includes(item.id)} onChange={e=>setSelectedIds(current=>e.target.checked?[...current,item.id]:current.filter(id=>id!==item.id))}/><span className="sr-only">Toplu işlem için seç</span></label>}<div className="ks-exam-summary-copy"><div className="ks-exam-badges"><span className="ks-badge" data-tone="blue">{item.grade}. Sınıf</span><StatusBadge tone={item.published?'green':'neutral'}>{item.published?'Yayımlandı':'Yayımlanmamış'}</StatusBadge><StatusBadge tone={item.opticalKey||answerFile?'teal':'amber'}>{item.opticalKey?'Değerlendirme anahtarı hazır':answerFile?'PDF hazır · eşleştirme gerekli':'Cevap anahtarı eksik'}</StatusBadge></div><h4 id={'exam-name-'+item.id}>{item.examName}</h4><p>{item.publisher.name} · {new Intl.DateTimeFormat('tr-TR',{dateStyle:'medium',timeZone:'Europe/Istanbul'}).format(new Date(item.publishedAt))}</p><small>{item.examDate?`Sınav: ${new Intl.DateTimeFormat('tr-TR',{timeZone:'UTC'}).format(new Date(item.examDate))} · `:'Sınav tarihi girilmemiş · '}{item.showInEvaluation?'Ölçme değerlendirme sisteminde görünür':'Ölçme değerlendirmede gösterilmiyor'}</small></div><div className="exam-summary-actions">{!readOnly&&<button data-help-id="panel-answer-key-management-28x" type="button" className="button button-quiet" onClick={async()=>{try{const r=await fetch(API_URL+'/api/admin/answer-keys/'+item.id+'/copy-template',{headers:{Authorization:`Bearer ${token}`}}),copy=await r.json();if(!r.ok)throw Error(copy.error);setForm({publisherId:copy.publisherId,grade:String(copy.grade),examName:copy.examName+' (kopya)',published:false,showInEvaluation:false,penalty:copy.penalty,publishedAt:new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date())});setManualSeed(copy.questions);setReviewQuestions(copy.questions);setManualReview(null);setTargetPublicationId('');setDraftCover(undefined);setEntryMethod('manual');setUploadReset(n=>n+1);setExamStep(0);setView('new');setBulkMode(false);setNotice('Bağımsız sınav taslağı hazırlandı. Öğrenciler, sonuçlar, optikler, izinler ve eski bağlantılar kopyalanmadı.');}catch(e){setError((e as Error).message)}}}>Sınavı kopyala</button>}{!readOnly&&<ActionButton data-help-id="panel-answer-key-management-26xx" intent="manage" className="button button-quiet" onClick={()=>{setOpenId(item.id);setMetadataId(item.id);setEditing(null);}}>Sınav Bilgilerini Düzenle</ActionButton>}<button data-help-id="panel-answer-key-management-26x" className="button button-quiet" type="button" aria-describedby={'exam-name-'+item.id} aria-expanded={openId===item.id} aria-controls={'exam-detail-'+item.id} onClick={()=>{if((editing||editingQuestions)&&!confirm('Kaydedilmemiş sınav düzenlemesini bırakmak istiyor musunuz?'))return;setEditing(null);setEditingQuestions(null);setOpenId(v=>v===item.id?'':item.id)}}>{openId===item.id?'Detayı kapat':'Detayı aç'}</button></div></div>
                  {rowState[item.id]?.busy&&<p role="status" className="row-save-state">Kaydediliyor…</p>}{rowState[item.id]?.error&&<p role="alert" className="notice error">{rowState[item.id].error}</p>}
                  {openId===item.id&&<div className="ks-exam-detail" id={'exam-detail-'+item.id}><h3 className="active-exam-heading">{item.examName} · {item.grade}. sınıf</h3><ol className="exam-publication-stages" aria-label="Yayın aşamaları"><li data-done={true}>Sınav</li><li data-done={!!item.opticalKey}>Anahtar</li><li data-done={item.published}>Yayın</li></ol>{!readOnly&&<details className="publication-id"><summary data-help-id="panel-answer-key-management-27x">Teknik ayrıntılar</summary>Takvim eşleştirme ID: <code>{item.id}</code></details>}
                  {onEvaluate&&item.showInEvaluation&&item.opticalKey?.active&&<button data-help-id="panel-answer-key-management-24xx" className="button button-quiet" onClick={()=>onEvaluate(item.opticalKey!.id)}>Ölçme Değerlendirme Sisteminde Aç</button>}{!readOnly&&<div className="answer-inline-publication"><label className="checkbox-row"><input data-help-id="panel-answer-key-management-18" type="checkbox" checked={item.published} disabled={submitting||bulkWorking||!!rowState[item.id]?.busy} onChange={e=>void setPublication(item,e.target.checked,item.showInEvaluation)}/>Cevap Anahtarları sayfasında göster</label><label className="checkbox-row"><input data-help-id="panel-answer-key-management-24x" type="checkbox" checked={item.showInEvaluation} disabled={submitting||bulkWorking||!!rowState[item.id]?.busy} onChange={e=>void setPublication(item,item.published,e.target.checked)}/>Ölçme değerlendirme sisteminde göster</label></div>}
                  {!readOnly&&metadataId===item.id&&<ExamMetadataEditor token={token} record={item} publishers={publishers} onClose={()=>setMetadataId("")} onSaved={()=>{setMetadataId("");setNotice("Sınav bilgileri kaydedildi.");void loadData();}}/>}{!readOnly&&<CoverEditor disabled={submitting||bulkWorking} token={token} id={item.id} initial={item.coverImage} onImage={image=>setRecords(current=>current.map(row=>row.id===item.id?{...row,coverImage:image}:row))}/>}
                  <details open className="answer-record-details"><summary data-help-id="panel-answer-key-management-22x">Dosyalar, yayınevi ve yönetim işlemleri</summary>
                  {!readOnly&&<PublisherTransfer token={token} record={item} publishers={publishers} onSaved={()=>{setEditing(null);void loadData();}}/>}
                  {!readOnly && editing?.id === item.id && (
                    <form className="answer-key-edit-form" onChange={()=>setEditConfirmed(false)} onSubmit={(event) => {
                      event.preventDefault();if(!scoringReady())return;
                      const formData = new FormData(event.currentTarget);
                      formData.set("published", String(editing.published));
                      formData.set("showInEvaluation", String(editing.showInEvaluation));
                      if(!editConfirmed){setError("Bilgileri ve yayın seçeneklerini onaylayın.");return;}
                      formData.set("confirmPublication","true");
                      void saveRecord(item.id, formData);
                    }}>
                      <input data-help-id="panel-answer-key-management-19" type="hidden" name="publisherId" value={editing.publisherId} />
                      <label>Yayınevi<input data-help-id="panel-answer-key-management-20" readOnly value={editing.publisher.name}/><small>Bağlantıyı “Sınavın yayınevini değiştir” alanından önizleyerek değiştirebilirsiniz.</small></label>
                      <div className="two-column-fields">
                        <label>Sınıf<select data-help-id="panel-answer-key-management-21" name="grade" value={String(editing.grade)} onChange={(event) => setEditing({ ...editing, grade: Number(event.target.value) })}>{[1,2,3,4,5,6,7,8,9,10,11,12].map((grade) => <option key={grade} value={String(grade)}>{grade}. Sınıf</option>)}</select></label>
                        <label>Yayın tarihi<input data-help-id="panel-answer-key-management-22" type="date" name="publishedAt" value={editing.publishedAt.slice(0, 10)} onChange={(event) => setEditing({ ...editing, publishedAt: event.target.value })} required /></label>
                      </div>
                      <label>Sınav / deneme adı<input data-help-id="panel-answer-key-management-23" name="examName" value={editing.examName} onChange={(event) => setEditing({ ...editing, examName: event.target.value })} required maxLength={180} /></label>
                      <label className="checkbox-row"><input data-help-id="panel-answer-key-management-24" type="checkbox" name="published" checked={editing.published} onChange={(event) => setEditing({ ...editing, published: event.target.checked })} />Ana sayfadaki Cevap Anahtarları bölümünde yayımla</label>
                      <label className="checkbox-row"><input data-help-id="panel-answer-key-management-32x" type="checkbox" checked={editing.showInEvaluation} onChange={e=>setEditing({...editing,showInEvaluation:e.target.checked})}/>Ölçme değerlendirme sisteminde göster</label>
                      <label>Değerlendirme kuralı<select data-help-id="panel-answer-key-management-25" name="penalty" defaultValue={editing.opticalKey?.penalty??3}><option value={0}>Yanlış doğruyu götürmez</option><option value={3}>3 yanlış 1 doğru</option><option value={4}>4 yanlış 1 doğru</option></select></label>
                      <div className="file-upload-grid">
                        <AnswerArchiveFileInput label="Yeni cevap anahtarı dosyası" disabled={submitting} onChange={setAnswerFileKey}/>
                        <AnswerKeyFileInput token={token} label="Yeni kazanım dosyası" disabled={submitting} reviewContext={JSON.stringify(editing)+answerFileKey}/>
                      </div>
                      <div className="download-actions">
                        <label className="checkbox-row" onChange={e=>e.stopPropagation()}><input data-help-id="panel-answer-key-management-26" type="checkbox" checked={editConfirmed} onChange={e=>setEditConfirmed(e.target.checked)}/>Bilgileri, dosyaları ve yayın seçeneklerini kontrol ettim; kaydı onaylıyorum.</label>
                        <ActionButton data-help-id="panel-answer-key-management-27" intent="save" loading={submitting} className="button button-navy" type="submit" disabled={submitting||!editConfirmed}>{submitting?"Kaydediliyor…":"Değişiklikleri kaydet"}</ActionButton>
                        <ActionButton data-help-id="panel-answer-key-management-28" intent="manage" className="button button-quiet" type="button" onClick={() => setEditing(null)}>Vazgeç</ActionButton>
                      </div>
                    </form>
                  )}
                  {!readOnly&&editingQuestions===item.opticalKey?.id&&item.opticalKey&&<StoredKeyEditor token={token} keyId={item.opticalKey.id} onClose={()=>setEditingQuestions(null)} onSaved={()=>{setEditingQuestions(null);setNotice("Anahtar ve PDF güncellendi.");void loadData();}}/>}
                  <div className="download-actions exam-file-actions" role="group" aria-label="PDF, cevap anahtarı ve kazanım işlemleri">
                    <AnswerPdfOptions id={item.id} name={item.examName} token={readOnly?undefined:token}/>{answerFile && (readOnly
                      ? <a data-help-id="panel-answer-key-management-29" className="button button-quiet" href={`${API_URL}/api/answer-key-files/${answerFile.id}`} target="_blank" rel="noreferrer">Cevap Anahtarını İndir</a>
                      : <ActionButton data-help-id="panel-answer-key-management-30" intent="neutral" type="button" className="button button-quiet" onClick={() => void downloadFile(answerFile, item)}>Cevap Anahtarını İncele</ActionButton>)}
                    {outcomesFile && (readOnly
                      ? <a data-help-id="panel-answer-key-management-31" className="button button-quiet" href={`${API_URL}/api/answer-key-files/${outcomesFile.id}`} target="_blank" rel="noreferrer">Kazanımı İndir</a>
                      : <ActionButton data-help-id="panel-answer-key-management-32" intent="neutral" type="button" className="button button-quiet" onClick={() => void downloadFile(outcomesFile, item)}>Kazanımı İncele</ActionButton>)}
                    {!readOnly && <>
                      <ActionButton data-help-id="panel-answer-key-management-33" intent="manage" type="button" className="button button-quiet" onClick={() => {setEditing(item);setEditConfirmed(false);setEditingQuestions(null);}}>Dosyaları ve yayın ayarlarını düzenle</ActionButton>{item.opticalKey&&<ActionButton data-help-id="panel-answer-key-management-34" intent="manage" type="button" className="button button-quiet" onClick={()=>{setEditing(null);setEditingQuestions(item.opticalKey!.id);}}>Soruları ve kazanımları düzenle</ActionButton>}
                      </>}
                  </div>{!readOnly&&<div className="exam-danger-actions" role="group" aria-label="Yayından kaldırma ve silme">
                      <ActionButton data-help-id="panel-answer-key-management-35" intent={item.published?'danger':'save'} type="button" className="button button-quiet" disabled={submitting||bulkWorking||!!rowState[item.id]?.busy} onClick={() => void setPublished(item, !item.published)}>{item.published ? "Yayından kaldır" : "Yeniden yayımla"}</ActionButton>
                      <ActionButton data-help-id="panel-answer-key-management-36" intent="danger" type="button" className="button danger-button" onClick={() => void deleteRecord(item.id)}>Sil</ActionButton>
                  </div>}</details></div>}
                </article>
              );
            })}
          </div>
        )}<div className="ks-exam-pagination"><button data-help-id="panel-answer-key-management-51" className="button button-quiet" disabled={listPage<=1} onClick={()=>{setListPage(p=>p-1);setOpenId('');setSelectedIds([])}}>Önceki</button><span>Sayfa {listPage} / {Math.max(1,Math.ceil(filteredRecords.length/12))} · Sayfa başına 12 kayıt</span><button data-help-id="panel-answer-key-management-52" className="button button-quiet" disabled={listPage*12>=filteredRecords.length} onClick={()=>{setListPage(p=>p+1);setOpenId('');setSelectedIds([])}}>Sonraki</button></div><p className="field-help">Detaylar yalnız seçtiğiniz sınav için açılır. Toplu işlem seçimleri sayfa değişince temizlenir.</p>
      </div>
    </section>
  );

  async function saveRecord(id: string, formData: FormData) {
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
    const response = await fetch(`${API_URL}/api/admin/answer-keys/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { Authorization: "Bearer " + token },
      body: formData,
    });
    const result = await response.json() as { error?: string; message?: string };
    if (!response.ok) {
      setError(result.error ?? "Cevap anahtarı güncellenemedi.");
      return;
    }
    setNotice(result.message ?? "Cevap anahtarı güncellendi.");
    setEditing(null);
    await loadData();
    } catch {
      setError("Cevap anahtarı güncellenirken sunucuya ulaşılamadı.");
    } finally { setSubmitting(false); }
  }

  async function setPublished(item: AnswerKeyRecord, published: boolean) {
    return setPublication(item,published,item.showInEvaluation);
  }

  async function updateVisibility(id:string,flags:{published?:boolean;showInEvaluation?:boolean}){
    const response=await fetch(`${API_URL}/api/admin/answer-keys/${encodeURIComponent(id)}/visibility`,{method:"PATCH",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify({...flags,confirm:true})});
    const body=await response.json();
    if(!response.ok)throw Object.assign(new Error(body.error??"Görünürlük kaydedilemedi."),{requestId:body.requestId});
    return body;
  }
  async function setPublication(item:AnswerKeyRecord,published:boolean,showInEvaluation:boolean){
    if(visibilityLocks.current.has(item.id)||bulkWorking)return;
    const flags={...(published!==item.published?{published}:{}),...(showInEvaluation!==item.showInEvaluation?{showInEvaluation}:{})};
    if(!Object.keys(flags).length)return;
    visibilityLocks.current.add(item.id);setRowState(current=>({...current,[item.id]:{busy:true}}));
    setRecords(current=>current.map(row=>row.id===item.id?{...row,...flags}:row));
    try{const result=await updateVisibility(item.id,flags);if(result.visibility)setRecords(current=>current.map(row=>row.id===item.id?{...row,...result.visibility}:row));setRowState(current=>({...current,[item.id]:{}}));}
    catch(e){
      setRecords(current=>current.map(row=>row.id===item.id?{...row,...Object.fromEntries(Object.keys(flags).map(key=>[key,item[key as keyof AnswerKeyRecord]]))}:row));
      setRowState(current=>({...current,[item.id]:{error:(e as Error).message+((e as any).requestId?` Destek takip kodu: ${(e as any).requestId}`:"")}}));
    }finally{visibilityLocks.current.delete(item.id);}
  }
  async function applyBulk(published:boolean|undefined,showInEvaluation:boolean|undefined){
    if(bulkWorking||visibilityLocks.current.size)return;
    setBulkWorking(true);setError("");setNotice("");setBulkFailures([]);
    const failed:{name:string;error:string;requestId?:string}[]=[];let updated=0,unchanged=0;
    try{
      for(const id of [...selectedIds]){
        const item=records.find(r=>r.id===id);
        try{const flags={...(published!==undefined?{published}:{}),...(showInEvaluation!==undefined?{showInEvaluation}:{})};const result=await updateVisibility(id,flags);setRecords(current=>current.map(row=>row.id===id?{...row,...flags,...result.visibility}:row));if(result.status==="unchanged")unchanged++;else updated++;}
        catch(e){failed.push({name:item?.examName??"Sınav kaydı",error:e instanceof TypeError?"Sunucuya ulaşılamadı. Kayıt durumunu kontrol edip yeniden deneyin.":(e as Error).message,requestId:(e as any).requestId});}
      }
      setSelectedIds([]);setBulkFailures(failed);
      setNotice(`${updated} güncellendi · ${unchanged} zaten ${showInEvaluation!==undefined?"görünür":"yayımlanmış"} · ${failed.length} güncellenemedi.`);
    }finally{setBulkWorking(false);}
  }

  async function downloadFile(file: AnswerKeyFile, item: AnswerKeyRecord) {
    setError("");
    try {
      const response = await fetch(`${API_URL}/api/admin/answer-key-files/${encodeURIComponent(file.id)}`, {
        headers: { Authorization: "Bearer " + token },
      });
      if (!response.ok) {
        const result = await response.json() as { error?: string };
        throw new Error(result.error ?? "Dosya indirilemedi.");
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      const extension = file.originalFileName.match(/\.[^.]+$/)?.[0]?.toLowerCase() ?? "";
      const title = `${item.publisher.name} ${item.grade}. Sınıf ${item.examName} ${file.category === "ANSWER_KEY" ? "Cevap Anahtarı" : "Kazanımlar"}`;
      link.download = title.replace(/[\\/:*?"<>|\x00-\x1f]/g, "-").slice(0, 180).trim() + extension;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : "Dosya indirilemedi.");
    }
  }
}

export default function AnswerKeyManagement(props:Parameters<typeof ManagedAnswerKeys>[0]){const session=useRef({token:props.token,readOnly:props.readOnly,version:0});if(session.current.token!==props.token||session.current.readOnly!==props.readOnly)session.current={token:props.token,readOnly:props.readOnly,version:session.current.version+1};return props.readOnly?<CatalogBrowser key={session.current.version} token={props.token} mode="archive"/>:<ManagedAnswerKeys key={session.current.version} {...props}/>;}
