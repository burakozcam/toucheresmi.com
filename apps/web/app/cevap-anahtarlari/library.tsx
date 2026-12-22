"use client";
import {publicRead} from '../../lib/public-read';
import {displayExamName} from "../../lib/display-exam-name";
import {rememberCatalog,restoreCatalog} from "./catalog-return";


import ExamCover from "../exam-cover";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { API_URL } from "../../lib/api";
import { answerKeyPath,answerKeyLevel } from "../../lib/answer-key";
import SiteFooter from "../site-footer";
import ContactForm from "../contact-form";
import ThemeToggle from "../theme-toggle";

export type Publisher = { id: string; name: string; logo?:{updatedAt:string}|null };
type AnswerKeyFile = { id: string; category: "ANSWER_KEY" | "LEARNING_OUTCOMES"; originalFileName: string; mimeType: string; size: number; createdAt: string };
export type AnswerKeyRecord = {
  id: string;
  questionCount?:number; lessonCount?:number; booklets?:string[];
  coverImage?:string|null;examDate?:string|null;
  publisherId: string;
  grade: number;educationLevel?:string;examType?:string|null;gradeLevels?:number[];
  examName: string;
  published: boolean;
  publishedAt: string;
  publisher: Publisher;
  files: AnswerKeyFile[];
};

type AnswerKeyPage = { items?: AnswerKeyRecord[]; totalPages?: number; error?: string };

type Props = { initialItems: AnswerKeyRecord[]; initialPublishers: Publisher[]; initialPublishersLoaded: boolean; initialPages: number; initialError: string; filters: { page: number; publisherId: string; grade: string; search: string;educationLevel?:string;examType?:string;dateFrom?:string;dateTo?:string } };
function catalogQuery({page,publisherId,grade,search,educationLevel,examType,dateFrom,dateTo}:Props["filters"]){
  const query=new URLSearchParams({limit:"30",page:String(page)});
  if(dateFrom)query.set("dateFrom",dateFrom);if(dateTo)query.set("dateTo",dateTo);
  if(educationLevel)query.set("educationLevel",educationLevel);
  if(examType)query.set("examType",examType);
  if(publisherId)query.set("publisherId",publisherId);
  if(grade)query.set("grade",grade);
  if(search.trim())query.set("search",search.trim());
  return query.toString();
}
export default function PublicAnswerKeysPage({ initialItems, initialPublishers, initialPublishersLoaded, initialPages, initialError, filters }: Props) {
  const [publishers, setPublishers] = useState<Publisher[]>(initialPublishers);
  const [items, setItems] = useState<AnswerKeyRecord[]>(initialItems);
  const [retry,setRetry]=useState(0);
  const [dateFrom,setDateFrom]=useState(filters.dateFrom??''),[dateTo,setDateTo]=useState(filters.dateTo??'');
  const [publisherId, setPublisherId] = useState(filters.publisherId);
  const [grade, setGrade] = useState(filters.grade);
  const [educationLevel,setEducationLevel]=useState(filters.educationLevel??''),[examType,setExamType]=useState(filters.examType??'');
  const [search, setSearch] = useState(filters.search);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(filters.page);
  const [totalPages, setTotalPages] = useState(initialPages);
  const [loadError, setLoadError] = useState(initialError);
  const displayedQuery = useRef(initialError ? null : catalogQuery(filters));

  useEffect(() => {
    if(initialPublishersLoaded)return;
    let active = true;
    const controller=new AbortController();
    async function loadPublishers() {
      try {
        const response = await fetch(`${API_URL}/api/publishers`,{signal:controller.signal});
        const result = await response.json() as Publisher[] | { error?: string };
        if (!response.ok || !Array.isArray(result)) {
          throw new Error((result as { error?: string }).error ?? "Yayınevleri yüklenemedi.");
        }
        if (active) setPublishers(result);
      } catch (error) {
        if (active) setLoadError(error instanceof TypeError
          ? "Yayınevi listesine ulaşılamadı. Lütfen daha sonra tekrar deneyin."
          : error instanceof Error ? error.message : "Yayınevleri yüklenemedi.");
      }
    }
    void loadPublishers();
    return () => { active = false; controller.abort(); };
  }, [initialPublishersLoaded]);

  useEffect(() => {
    const controller = new AbortController();
    const query = new URLSearchParams(catalogQuery({page,publisherId,grade,search,educationLevel,examType,dateFrom,dateTo}));
    const publicQuery = new URLSearchParams(query);
    publicQuery.delete("limit");
    if (page === 1) publicQuery.delete("page");
    window.dispatchEvent(new CustomEvent("ks-catalog-filters",{detail:{publisherId,grade,educationLevel,examType,dateFrom,dateTo}}));
    window.history.replaceState(null, "", `/cevap-anahtarlari${publicQuery.size ? `?${publicQuery}` : ""}`);
    if(displayedQuery.current===query.toString()){
      setLoading(false);
      const frame=requestAnimationFrame(()=>restoreCatalog());
      return()=>{cancelAnimationFrame(frame);controller.abort();};
    }
    setLoading(true);
    const timer = window.setTimeout(async () => {
      setLoadError("");
      try {
        const result=await publicRead<AnswerKeyPage>(`${API_URL}/api/answer-keys?${query.toString()}`,{signal:controller.signal,valid:v=>Array.isArray((v as AnswerKeyPage)?.items)});
        setItems(result.items!);
        displayedQuery.current=query.toString();
        setTotalPages(result.totalPages ?? 1);
        requestAnimationFrame(()=>{if(!controller.signal.aborted)restoreCatalog();});
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(error instanceof TypeError
            ? "Cevap anahtarı servisine ulaşılamadı. Lütfen daha sonra tekrar deneyin."
            : error instanceof Error ? error.message : "Cevap anahtarı listesi yüklenemedi.");
          setItems([]);
          displayedQuery.current=null;
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [grade, page, publisherId, search,educationLevel,examType,dateFrom,dateTo,retry]);

  useEffect(()=>{const read=(event?:Event)=>{const value=event instanceof CustomEvent?event.detail:document.querySelector<HTMLInputElement>('[data-catalog-search]')?.value;if(typeof value==='string'){setSearch(value.slice(0,200));if(event)setPage(1);}};read();window.addEventListener('ks-catalog-search',read);return()=>window.removeEventListener('ks-catalog-search',read);},[]);

  function updateFilter(update: () => void) {
    update();
    setPage(1);
  }

  return <div className="public-catalog-results">
<section className="answer-filter-panel" aria-label="Cevap anahtarı filtreleri"><label>Sınav tarihi başlangıcı<input type="date" aria-label="Sınav tarihi başlangıcı" value={dateFrom} onChange={e=>updateFilter(()=>setDateFrom(e.target.value))}/></label><label>Sınav tarihi bitişi<input type="date" aria-label="Sınav tarihi bitişi" value={dateTo} onChange={e=>updateFilter(()=>setDateTo(e.target.value))}/></label><label>Kademe<select aria-label="Kademe" value={educationLevel} onChange={e=>updateFilter(()=>{setEducationLevel(e.target.value);setGrade('');setExamType('')})}><option value="">Tümü</option><option value="MIDDLE">LGS / Ortaokul</option><option value="HIGH">YKS / Lise</option></select></label>{educationLevel!=='MIDDLE'&&<label>Sınav türü<select aria-label="Sınav türü" value={examType} onChange={e=>updateFilter(()=>{setExamType(e.target.value);if(e.target.value)setEducationLevel('HIGH')})}><option value="">Tümü</option>{['LISE_GENEL','TYT','AYT','YDT'].map(t=><option key={t} value={t}>{t==='LISE_GENEL'?'Lise genel':t}</option>)}</select></label>}<label>Yayınevi<select aria-label="Yayınevi" value={publisherId} onChange={e=>updateFilter(()=>setPublisherId(e.target.value))}><option value="">Tümü</option>{publishers.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>Sınıf<select aria-label="Sınıf" value={grade} onChange={e=>updateFilter(()=>setGrade(e.target.value))}><option value="">Tümü</option>{Array.from({length:educationLevel==='MIDDLE'?8:13},(_,i)=>i+1).filter(n=>educationLevel!=='HIGH'||n>=9).map(n=><option key={n} value={n}>{n===13?'Mezun':n+'. Sınıf'}</option>)}</select></label></section>
<section><div className="catalog-section-title"><h2>{publisherId ? `${publishers.find(p=>p.id===publisherId)?.name ?? "Yayınevi"} sınavları` : "Tüm Cevap Anahtarları"}</h2><span aria-live="polite">{loading?'Aranıyor…':`${items.length} sınav · ${page}/${totalPages}`}</span></div>{loadError&&<div role="alert"><p className="notice error">{loadError}</p><button type="button" className="button button-quiet" disabled={loading} onClick={()=>setRetry(v=>v+1)}>Listeyi yeniden dene</button></div>}{!loading&&!loadError&&!items.length&&<p>Bu filtrelere uygun sınav bulunamadı.</p>}<div className="exam-rows" aria-busy={loading}>{items.map(item=>{
 const href=answerKeyPath(item);
 return <article className="exam-row" key={item.id}>
   <Link prefetch={false} className="exam-row-link" href={href} onClick={()=>rememberCatalog(href)}>
     <ExamCover item={item}/>
     <div className="exam-row-copy"><small>{item.publisher.name} · {answerKeyLevel(item)}</small><h3>{displayExamName(item.examName,{publisherName:item.publisher.name,grade:item.grade})}</h3>
       <div className="exam-tags">{!!item.questionCount&&<span>{item.questionCount} Soru</span>}{!!item.lessonCount&&<span>{item.lessonCount} Ders</span>}{!!item.booklets?.length&&<span>{item.booklets.join("/")} {item.booklets.length===1?"Kitapçığı":"Kitapçıkları"}</span>}</div>
     </div>
     {item.educationLevel==='HIGH'&&!item.examDate?<span className="exam-date-unknown">Sınav tarihi belirtilmedi</span>:<time dateTime={item.examDate??item.publishedAt}>{item.examDate?"Sınav":"Yayın"} · {new Date(item.examDate??item.publishedAt).toLocaleDateString("tr-TR",{timeZone:"Europe/Istanbul"})}</time>}
   </Link>
   {item.educationLevel==='HIGH'&&<div className="exam-row-files"><a href={`${API_URL}/api/high-school-answer-keys/${item.id}/excel`}>Cevap anahtarı ve kazanımları indir</a></div>}
   {item.files.length>0&&<div className="exam-row-files">{(["ANSWER_KEY","LEARNING_OUTCOMES"] as const).map(category=>{
     const file=item.files.find(entry=>entry.category===category);
     return file&&<a key={category} href={`${API_URL}/api/answer-key-files/${file.id}`} target="_blank" rel="noreferrer">{category==="ANSWER_KEY"?"Cevap anahtarını indir":"Kazanımları indir"}</a>;
   })}</div>}
 </article>;
})}</div></section>
{totalPages>1&&<nav className="answer-pagination" aria-label="Cevap anahtarı sayfaları"><button className="button button-quiet" disabled={page<=1||loading} onClick={()=>setPage(p=>p-1)}>Önceki</button><span>{page}/{totalPages}</span><button className="button button-quiet" disabled={page>=totalPages||loading} onClick={()=>setPage(p=>p+1)}>Sonraki</button></nav>}
<details className="catalog-request"><summary>Aradığınız sınav bulunmuyor mu?</summary><ContactForm purpose="answer-key"/></details></div>;
}
