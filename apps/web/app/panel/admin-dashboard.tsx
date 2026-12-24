"use client";
import {useEffect,useState} from "react";
import {adminRequest} from "../../lib/admin-request";
import {API_URL} from "../../lib/api";
import {SITE_VERSION,buildId} from "../../config/site";
import {Illustration} from '../experience';
import UiIcon from "../ui-icon";

type Recent={title:string;time:string;actor?:string;school?:string;resultId?:string};
type Summary={inbox?:{unread:number;total:number};matchIssues?:number;lastRoster?:{summary:string;createdAt:string;targetId:string}|null;metrics:Record<string,{period:number|null;total:number}>;pending:{support:number;members:number;unpublished:number;failures:number};counts:{exams:number;publications:number;students:number;txt:number};recent:{publication:Recent|null;bulk:Recent|null;evaluation:Recent|null};lastNote:string|null};
export type DashboardSection="contact-inbox"|"student-codes"|"e-students"|"support-inbox"|"system-users"|"system-center"|"exam-records"|"announcements"|"notes"|"results"|"exam"|"e-exams";
export default function AdminDashboard({token,navigate}:{token:string;navigate:(section:DashboardSection,view?:string)=>void}){
 const [period,setPeriod]=useState("today"),[summary,setSummary]=useState<Summary|null>(null),[error,setError]=useState(""),[health,setHealth]=useState<{status:string;version?:string}|null>(null);
 useEffect(()=>{const c=new AbortController();setSummary(null);setError("");
   void adminRequest<Summary>(token,"/workspace/summary?period="+period,"GET",undefined,c.signal).then(setSummary).catch(e=>{if(!c.signal.aborted)setError(e.message);});
   return()=>c.abort();},[token,period]);
 useEffect(()=>{const c=new AbortController();void fetch(API_URL+"/api/health",{cache:"no-store",signal:c.signal}).then(async r=>{if(!r.ok)throw Error();setHealth(await r.json());}).catch(()=>{if(!c.signal.aborted)setHealth({status:"unavailable"});});return()=>c.abort();},[]);
 function card(label:string,color:string,icon:string,section:DashboardSection,view?:string,value?:string|number,caption?:string){
   return <button data-help-id="panel-admin-dashboard-1" data-help-label={label} data-help-variant={label} className={'admin-tile '+color} onClick={()=>navigate(section,view)}><UiIcon name={icon}/><strong>{label}</strong>{value!==undefined&&<span>{value}</span>}{caption&&<small>{caption}</small>}</button>;
 }
 function metric(key:string,label:string,color:string,icon:string,section:DashboardSection,caption:string,view?:string){
  const values=summary?.metrics[key];
  return <button data-help-id="panel-admin-dashboard-2x" data-help-label={label} data-help-variant={label} className={'admin-tile '+color} onClick={()=>navigate(section,view)}><UiIcon name={icon}/><strong>{label}</strong><span>{values?(values.period===null?'Dönem bilinmiyor':values.period.toLocaleString('tr-TR')):error?'Alınamadı':'…'}</span><small>{period==='today'?'Bugün':'Son 7 günde'} {caption.split(' / ')[0]}</small><small className="admin-metric-total">{caption.split(' / ')[1]??'Genel toplam'}: {values?.total.toLocaleString('tr-TR')??'—'}</small></button>;
 }
 function recent(label:string,row:Recent|null|undefined,section:DashboardSection){
   return <button data-help-id="panel-admin-dashboard-2" data-help-label={label} data-help-variant={label} className="studio-card admin-recent" onClick={()=>navigate(section)}><strong>{label}</strong><span>{row?.title??(summary?"Henüz kayıt yok":"—")}</span>{row&&<small>{new Date(row.time).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"})}{row.actor&&" · "+row.actor}{row.school&&" · "+row.school} · Kaydedildi</small>}</button>;
 }
 return <section className="management-panel admin-dashboard">
 <div className="studio-actions"><div className="ks-dashboard-intro"><div><h2>Yönetim Özeti</h2></div><Illustration name="institution"/></div><button data-help-id="panel-admin-dashboard-4x" className="button button-navy dashboard-inbox-shortcut" onClick={()=>navigate("contact-inbox","unread")}>✉ Gelen Kutusu <strong>{summary?.inbox?.unread??"…"} okunmamış</strong></button><label>Dönem<select data-help-id="panel-admin-dashboard-3" value={period} onChange={e=>setPeriod(e.target.value)}><option value="today">Bugün</option><option value="week">Son 7 gün</option></select></label></div>
 {error&&<p role="alert">Özet alınamadı. {error}</p>}
 <button data-help-id="panel-admin-dashboard-6x" className="button button-quiet" onClick={()=>window.dispatchEvent(new Event('ks-open-operations'))}>İşlem merkezini aç</button><h2>Hızlı işlemler</h2><div className="admin-quick-actions">{card("Sınav Değerlendir","blue","results","exam")}{card("e-Sınav Oluştur","teal","exam","e-exams")}{card("Excel’den Öğrenci Yükle","purple","users","e-students")}{card("Öğrenci Eşleştirme Sorunları","orange","alert","student-codes",undefined,summary?.matchIssues??'—')}{card("Sınav Ekle","blue","add","exam-records","new")}{card("Toplu Dosya Ekle","teal","upload","exam-records","bulk")}{card("Duyuru Oluştur","orange","announcements","announcements","new")}{card("Notlarım","purple","document","notes",undefined,summary?.lastNote??undefined)}</div>
 <h2>İşlem Bekleyenler</h2><div className="admin-tiles">{card("Gelen Kutusu","orange","mail","contact-inbox","unread",summary?.inbox?.unread,"Okunmamış iletişim mesajları · Destek taleplerinden ayrıdır")}
 {metric("support","Açık destek talepleri","orange","support","support-inbox","beklemeye girip hâlâ açık / Şu an toplam açık","open")}
 {metric("members","Onay bekleyen üyelikler","orange","users","system-users","beklemeye girip hâlâ bekleyen / Şu an toplam bekleyen","pending")}
 {metric("failures","Başarısız işlemler","red","alert","system-center","başarısız / Kayıtlı genel toplam","errors")}
 {metric("unpublished","Yayın bekleyen cevap anahtarları","orange","document","exam-records","beklemeye girip hâlâ bekleyen / Şu an toplam bekleyen","unpublished")}
 </div><h2>Özet</h2><div className="admin-tiles">
 {metric("exams","Eklenen sınavlar","blue","exam","exam-records","eklenen / Kayıtlı genel toplam")}
 {metric("publications","Yayımlanan cevap anahtarları","teal","document","exam-records","yayımlanan / Şu an yayında")}
 {metric("students","Değerlendirilen öğrenciler","purple","results","results","değerlendirilen / Kayıtlı genel toplam")}
 {metric("txt","Yüklenen TXT’ler","blue","upload","exam","yüklenen / Kayıtlı genel toplam")}
 </div>
 <h2>Son işlemler</h2><div className="admin-tiles">{recent("Son yayımlanan cevap anahtarı",summary?.recent.publication,"exam-records")}{recent("Son toplu yüklemede kaydedilen dosya",summary?.recent.bulk,"exam-records")}{recent("Son değerlendirilen sınav",summary?.recent.evaluation,"results")}</div>{summary?.lastRoster&&<button data-help-id="panel-admin-dashboard-6" className="studio-card admin-recent" onClick={()=>navigate("e-students",summary.lastRoster!.targetId)}><strong>Son Excel / öğrenci aktarımı</strong><span>{summary.lastRoster.summary}</span><small>{new Date(summary.lastRoster.createdAt).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul"})} · Kaydedildi · Ayrıntıları aç →</small></button>}
 <h2>Sistem durumu</h2><button data-help-id="panel-admin-dashboard-4" className="studio-card admin-recent" onClick={()=>navigate("system-center")}><strong>Web {SITE_VERSION} · API {health?.version??"sürümü alınamadı"}</strong><span>Derleme {buildId??"kimliği verilmedi"}</span><span>API sağlığı · {health===null?"Kontrol ediliyor…":health.status==="ok"?"Çalışıyor":"Doğrulanamadı"}</span></button>
 </section>;
}
