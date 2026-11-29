"use client";
import {useEffect,useState} from "react";
import dynamic from "next/dynamic";
import ThemeToggle from "./theme-toggle";
import ReportTypeButtons from "./report-type-buttons";
import {API_URL} from "../lib/api";
const StudentWorkspace=dynamic(()=>import("./student-workspace"));
const StudentArcade=dynamic(()=>import("./student-arcade"));
const tabs=[["home","Ana Sayfa"],["results","Sınav Sonuçlarım"],["reports","Karnelerim"],["assistant","Öğrenci Asistanı"],["games","Oyunlar"]] as const;
type Tab=typeof tabs[number][0];
export default function StudentResultPanel({token,onLogout}:{token:string;onLogout:()=>void}){
 const [tab,setTab]=useState<Tab>("home"),[menu,setMenu]=useState(false),[session,setSession]=useState<any>(null),[rows,setRows]=useState<any[]>([]),[error,setError]=useState(""),[template,setTemplate]=useState("detailed-card");
 async function request(path:string,body?:unknown,signal?:AbortSignal){
  const r=await fetch(API_URL+"/api/student-portal"+path,{method:body?"POST":"GET",signal,cache:"no-store",headers:{Authorization:"Bearer "+token,...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{})});
  if(r.status===401){onLogout();throw Error("Öğrenci erişimi kapatıldı veya oturum sona erdi.");}if(!r.ok)throw Error("Öğrenci verileri alınamadı.");return r;
 }
 useEffect(()=>{const c=new AbortController();const sync=async()=>{try{const [info,reports]=await Promise.all([request("/session",undefined,c.signal).then(r=>r.json()),request("/reports",undefined,c.signal).then(r=>r.json())]);if(!c.signal.aborted){setSession(info);setRows(reports);}}catch(e){if(!c.signal.aborted)setError((e as Error).message);}};void sync();const timer=setInterval(sync,30000);window.addEventListener("focus",sync);return()=>{c.abort();clearInterval(timer);window.removeEventListener("focus",sync);};},[token]);
 function go(next:Tab){setTab(next);setMenu(false);}
 async function download(id:string){setError("");try{const r=await request("/pdf",{grantId:id,templateId:template}),url=URL.createObjectURL(await r.blob()),a=document.createElement("a");a.href=url;a.download="ogrenci-karnesi.pdf";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){setError((e as Error).message);}}
 return <main className="student-result-panel" data-menu-open={menu}>
 <header><button className="student-menu-toggle button button-quiet" aria-label="Öğrenci menüsü" aria-expanded={menu} aria-controls="student-sidebar" onClick={()=>setMenu(v=>!v)}>☰</button><strong>Kurumsal Sınav</strong><ThemeToggle/><button className="button button-quiet" onClick={onLogout}>Çıkış</button></header>
 <aside id="student-sidebar" className="student-sidebar"><p>{session?.schoolName??"Öğrenci Portalı"}</p><small>{session?.academicYear}</small><nav aria-label="Öğrenci menüsü">{tabs.map(([id,label])=><button key={id} aria-current={tab===id?"page":undefined} onClick={()=>go(id)}>{label}</button>)}</nav></aside>
 {menu&&<button className="student-menu-shade" aria-label="Menüyü kapat" onClick={()=>setMenu(false)}/>}
 <section className="student-panel-content"><h1>{tabs.find(([id])=>id===tab)?.[1]}</h1>{error&&<p role="alert">{error}</p>}
 <div hidden={tab!=="home"&&tab!=="assistant"}><StudentWorkspace token={token} portal onReport={()=>go("reports")} onResults={()=>go("results")}/></div>
 {(tab==="results"||tab==="reports")&&<>{rows.length===0&&<p>Henüz yayımlanmış sonuç yok.</p>}{tab==="reports"&&<ReportTypeButtons value={template} onChange={setTemplate}/>}
 {rows.map(row=><article className="studio-card" key={row.grantId}><h2>{row.examName}</h2><p>{row.report.data.students[0].name} · {row.academicYear}</p><p>Net {row.report.summary[0].net} · Puan {row.report.summary[0].score??"Hesaplanmadı"}</p>{tab==="reports"?<button className="button button-navy" onClick={()=>void download(row.grantId)}>Karnemi PDF indir</button>:<div className="table-scroll"><table><thead><tr><th>Ders</th><th>Doğru</th><th>Yanlış</th><th>Boş</th><th>Net</th></tr></thead><tbody>{row.report.summary[0].lessons.map((l:any)=><tr key={l.lesson}><th>{l.lesson}</th><td>{l.correct}</td><td>{l.wrong}</td><td>{l.blank}</td><td>{l.net}</td></tr>)}</tbody></table></div>}</article>)}</>}
 {tab==="games"&&<StudentArcade token={token}/>}</section></main>;
}
