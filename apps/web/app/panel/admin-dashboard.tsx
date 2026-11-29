"use client";
import {useEffect,useState} from "react";
import {adminRequest} from "../../lib/admin-request";
import {API_URL} from "../../lib/api";
import {SITE_VERSION,buildId} from "../../config/site";
import UiIcon from "../ui-icon";

type Recent={title:string;time:string;actor?:string};
type Summary={pending:{support:number;members:number;unpublished:number;failures:number};counts:{exams:number;publications:number;students:number;txt:number};recent:{publication:Recent|null;bulk:Recent|null;evaluation:Recent|null};lastNote:string|null};
export type DashboardSection="support-inbox"|"system-users"|"system-center"|"exam-records"|"announcements"|"notes"|"results"|"exam"|"e-exams";
export default function AdminDashboard({token,navigate}:{token:string;navigate:(section:DashboardSection,view?:string)=>void}){
 const [period,setPeriod]=useState("today"),[summary,setSummary]=useState<Summary|null>(null),[error,setError]=useState(""),[health,setHealth]=useState<{status:string;version?:string}|null>(null);
 useEffect(()=>{const c=new AbortController();setSummary(null);setError("");
   void adminRequest<Summary>(token,"/workspace/summary?period="+period,"GET",undefined,c.signal).then(setSummary).catch(e=>{if(!c.signal.aborted)setError(e.message);});
   return()=>c.abort();},[token,period]);
 useEffect(()=>{const c=new AbortController();void fetch(API_URL+"/api/health",{cache:"no-store",signal:c.signal}).then(async r=>{if(!r.ok)throw Error();setHealth(await r.json());}).catch(()=>{if(!c.signal.aborted)setHealth({status:"unavailable"});});return()=>c.abort();},[]);
 function card(label:string,color:string,icon:string,section:DashboardSection,view?:string,value?:string|number){
   return <button data-help-id="panel-admin-dashboard-1" data-help-label={label} data-help-variant={label} className={'admin-tile '+color} onClick={()=>navigate(section,view)}><UiIcon name={icon}/><strong>{label}</strong>{value!==undefined&&<span>{value}</span>}</button>;
 }
 function recent(label:string,row:Recent|null|undefined,section:DashboardSection){
   return <button data-help-id="panel-admin-dashboard-2" data-help-label={label} data-help-variant={label} className="studio-card admin-recent" onClick={()=>navigate(section)}><strong>{label}</strong><span>{row?.title??(summary?"Henüz kayıt yok":"—")}</span>{row&&<small>{new Date(row.time).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"})}{row.actor&&" · "+row.actor}</small>}</button>;
 }
 return <section className="management-panel admin-dashboard">
 <h2>İşlem bekleyenler</h2>{error&&<p role="alert">Özet alınamadı. {error}</p>}
 <div className="admin-tiles">{card("Açık destek talepleri","blue","support","support-inbox","open",summary?.pending.support??"—")}{card("Onay bekleyen üyelikler","orange","users","system-users","pending",summary?.pending.members??"—")}{card("Başarısız işlemler · son 24 saat","red","alert","system-center","errors",summary?.pending.failures??"—")}{card("Yayın bekleyen cevap anahtarları","teal","document","exam-records","unpublished",summary?.pending.unpublished??"—")}</div>
 <div className="studio-actions"><h2>{period==="today"?"Bugünün özeti":"Son 7 günün özeti"}</h2><label>Dönem<select data-help-id="panel-admin-dashboard-3" value={period} onChange={e=>setPeriod(e.target.value)}><option value="today">Bugün</option><option value="week">Son 7 gün</option></select></label></div>
 <div className="admin-tiles">{card("Eklenen sınav","blue","exam","e-exams",undefined,summary?.counts.exams??"—")}{card("Yayımlanan cevap anahtarı","teal","document","exam-records",undefined,summary?.counts.publications??"—")}{card("Değerlendirilen öğrenci","purple","results","results",undefined,summary?.counts.students??"—")}{card("Yüklenen TXT","blue","upload","exam",undefined,summary?.counts.txt??"—")}</div>
 <h2>Son işlemler</h2><div className="admin-tiles">{recent("Son yayımlanan cevap anahtarı",summary?.recent.publication,"exam-records")}{recent("Son toplu yüklemede kaydedilen dosya",summary?.recent.bulk,"exam-records")}{recent("Son değerlendirilen sınav",summary?.recent.evaluation,"results")}</div>
 <h2>Hızlı işlemler</h2><div className="admin-tiles">{card("Sınav Ekle","blue","add","exam-records","new")}{card("Toplu Dosya Ekle","teal","upload","exam-records","bulk")}{card("Duyuru Oluştur","orange","announcements","announcements","new")}{card("Notlarım","purple","document","notes",undefined,summary?.lastNote??undefined)}</div>
 <h2>Sistem durumu</h2><button data-help-id="panel-admin-dashboard-4" className="studio-card admin-recent" onClick={()=>navigate("system-center")}><strong>Web {SITE_VERSION} · API {health?.version??"sürümü alınamadı"}</strong><span>Derleme {buildId??"kimliği verilmedi"}</span><span>API sağlığı · {health===null?"Kontrol ediliyor…":health.status==="ok"?"Çalışıyor":"Doğrulanamadı"}</span></button>
 </section>;
}
