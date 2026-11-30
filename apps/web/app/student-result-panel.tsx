"use client";
import {useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
import ThemeToggle from './theme-toggle';
import ReportTypeButtons from './report-type-buttons';
import StudentAccountPassword from './student-account-password';
import StudentReportView from './student-report-view';
import SessionGate from './panel/session-gate';
import UiIcon from './ui-icon';
import {API_URL} from '../lib/api';
const StudentWorkspace=dynamic(()=>import('./student-workspace'));
const StudentExams=dynamic(()=>import('./student-exams'));
const StudentArcade=dynamic(()=>import('./student-arcade'));
const tabs=[['home','Ana Sayfa','grid'],['results','Sınavlarım','book'],['reports','Karnelerim','document'],['assistant','Öğrenci Asistanı','student'],['games','Oyunlar','bird']] as const;
type Tab=typeof tabs[number][0];
const publicRowId=(row:any)=>`${row.academicYear??'legacy'}:${row.keyId}`;
const fmt=(value:number|null|undefined)=>value==null?'Hesaplanmadı':value.toLocaleString('tr-TR',{maximumFractionDigits:2});
export type PublicEntry={results:any[];announcements:{id:string;title:string;summary:string}[];scope?:{schoolId:string;studentNo:string;city:string;district:string};legacy?:boolean};
export default function StudentResultPanel({token:initialToken,publicEntry,entering=false,onReady,onLogout,account=false}:{token:string;publicEntry?:PublicEntry;entering?:boolean;onReady?:()=>void;onLogout:()=>void;account?:boolean}){
 const [token,setToken]=useState(initialToken),[tab,setTab]=useState<Tab>('home'),[menu,setMenu]=useState(false),[session,setSession]=useState<any>(null),[rows,setRows]=useState<any[]>([]),[ready,setReady]=useState(false),[error,setError]=useState(''),[template,setTemplate]=useState('detailed-card'),[selected,setSelected]=useState(''),[showCode,setShowCode]=useState(false),[code,setCode]=useState(''),[codeBusy,setCodeBusy]=useState(false),[codeError,setCodeError]=useState(''),[queued,setQueued]=useState(''),[resume,setResume]=useState(''),[pdfBusy,setPdfBusy]=useState(false),[accountSettings,setAccountSettings]=useState(false);
 const codeLock=useRef(false),pdfLock=useRef(false),input=useRef<HTMLInputElement>(null),onReadyRef=useRef(onReady);onReadyRef.current=onReady;
 async function request(path:string,body?:unknown,signal?:AbortSignal,sessionToken=token){
  const r=await fetch(API_URL+(account?'/api'+(path==='/session'?'/account':path==='/reports'?'/my-results':path):'/api/student-portal'+path),{method:body?'POST':'GET',signal,cache:'no-store',headers:{...(sessionToken?{Authorization:'Bearer '+sessionToken}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  if(!r.ok){const d=await r.json();if(r.status===401&&sessionToken===token&&token){setRows([]);onLogout();}throw Error(d.error??'Öğrenci verileri alınamadı.');}return r;
 }
 useEffect(()=>{
  if(!token){setReady(true);onReadyRef.current?.();return;}
  const c=new AbortController();const sync=async()=>{try{const [info,reports]=await Promise.all([request('/session',undefined,c.signal).then(r=>r.json()),request('/reports',undefined,c.signal).then(r=>r.json())]);if(!c.signal.aborted){setSession(info);setRows(previous=>account?reports.map((r:any)=>{const cached=previous.find(row=>row.grantId===r.id&&row.resultId===r.resultId&&row.detailReady&&JSON.stringify(row.report.summary[0])===JSON.stringify(r.summary));return cached?{...cached,...r}:{...r,grantId:r.id,report:{summary:r.summary?[r.summary]:[],data:{students:[{name:r.studentName}]}}};}):reports);setError('');setReady(true);onReadyRef.current?.();}}catch(e){if(!c.signal.aborted){setRows([]);setError((e as Error).message);}}};void sync();const timer=setInterval(sync,30000);window.addEventListener('focus',sync);return()=>{c.abort();clearInterval(timer);window.removeEventListener('focus',sync);};
 },[token]);
 useEffect(()=>{if(showCode)input.current?.focus();},[showCode]);
 useEffect(()=>{if(selected&&ready&&tab==='reports')document.getElementById('student-report-'+selected)?.scrollIntoView({block:'start',behavior:'instant'});},[selected,tab,ready]);
 function go(next:Tab){setTab(next);setMenu(false);if(account&&next==='reports'&&rows[0])void loadAccountReport(selected||rows[0].grantId);if(!token&&(next==='reports'||next==='games'))requirePersonal();}
 function requirePersonal(question?:string){if(question)setQueued(question);setCodeError('');setShowCode(true);}
 async function upgrade(){
  if(codeLock.current)return;codeLock.current=true;setCodeBusy(true);setCodeError('');
  try{
   const academicYear=publicEntry?.results.find(r=>r.grantId===selected||publicRowId(r)===selected)?.academicYear??publicEntry?.results[0]?.academicYear;
   const scope=publicEntry?.scope;
   // All scope fields travel in the POST body. No code or token enters a URL.
   const r=await request('/login',{code:code.trim(),...(scope?{schoolId:scope.schoolId,studentNo:scope.studentNo,...(academicYear?{academicYear}:{})}:{})},undefined,''),d=await r.json();
   const [info,reports]=await Promise.all([request('/session',undefined,undefined,d.token).then(r=>r.json()),request('/reports',undefined,undefined,d.token).then(r=>r.json())]);
   sessionStorage.setItem('kurumsal-student-portal-token',d.token);setSession(info);setRows(reports);setSelected(current=>{const source=publicEntry?.results.find(r=>publicRowId(r)===current);return source?reports.find((r:any)=>r.keyId===source.keyId&&r.academicYear===source.academicYear)?.grantId??current:current;});setToken(d.token);setShowCode(false);setCode('');setResume(queued);setQueued('');
  }catch(e){setCodeError((e as Error).message);}finally{codeLock.current=false;setCodeBusy(false);}
 }
 async function loadAccountReport(id:string){
  if(!account)return;
  try{const report=await request('/my-results/'+encodeURIComponent(id)).then(r=>r.json());setRows(current=>current.map(row=>row.grantId===id?{...row,report,detailReady:true}:row));}catch(e){setError((e as Error).message);}
 }
 async function download(id:string){if(pdfLock.current)return;pdfLock.current=true;setPdfBusy(true);setError('');try{const r=account?await request('/my-results/'+encodeURIComponent(id)+'/pdf?'+new URLSearchParams({templateId:template})):await request('/pdf',{grantId:id,templateId:template}),url=URL.createObjectURL(await r.blob()),a=document.createElement('a');a.href=url;a.download='ogrenci-karnesi.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){setError((e as Error).message);}finally{pdfLock.current=false;setPdfBusy(false);}}
 if(!ready)return <div className="student-entry-transition"><SessionGate message="Öğrenci paneline geçiliyor…"/>{error&&<div className="notice error" role="alert"><p>{error}</p><button className="button button-quiet" onClick={onLogout}>Girişe dön</button></div>}</div>;
 const displayRows=token?rows:(publicEntry?.results??[]);
 return <section className="student-result-panel student-panel-v158" data-menu-open={menu} data-entry-ready={!entering}>
 <header><button className="student-menu-toggle button button-quiet" aria-label="Öğrenci menüsü" aria-expanded={menu} aria-controls="student-sidebar" onClick={()=>setMenu(v=>!v)}><UiIcon name="menu"/></button><strong><span className="brand-mark">K</span> KurumsalSınav <small>Öğrenci</small></strong><ThemeToggle/>{account&&<button className="button button-quiet" aria-expanded={accountSettings} onClick={()=>setAccountSettings(v=>!v)}><UiIcon name="settings"/><span className="sr-only">Hesabım ve şifrem</span></button>}<button className="button button-quiet" onClick={onLogout}>Çıkış</button></header>
 <aside id="student-sidebar" className="student-sidebar"><span className="student-sidebar-avatar"><UiIcon name="student"/></span><p>{session?.schoolName??publicEntry?.results[0]?.schoolName??'Öğrenci Portalı'}</p><small>{session?.academicYear??publicEntry?.results[0]?.academicYear}</small><nav aria-label="Öğrenci menüsü">{tabs.map(([id,label,icon])=><button key={id} aria-current={tab===id?'page':undefined} onClick={()=>go(id)}><UiIcon name={icon}/>{label}</button>)}</nav><p className="student-sidebar-note">Her sınav yeni bir adım.</p></aside>
 {menu&&<button className="student-menu-shade" aria-label="Menüyü kapat" onClick={()=>setMenu(false)}/>}
 <div className="student-panel-content"><header className="student-page-heading"><span className="student-entry-eyebrow">KENDİ YOLUNU KEŞFET</span><h1>{tabs.find(([id])=>id===tab)?.[1]}</h1></header>{error&&<p className="notice error" role="alert">{error}</p>}
 {accountSettings&&account&&<StudentAccountPassword token={token} onChanged={setToken}/>}
 {!token&&<p className="student-summary-note">Yayımlanmış sonuç özetlerini görüyorsun. Kişisel karne ve sana özel asistan yanıtları için <button className="text-link" onClick={()=>requirePersonal()}>aynı panelde kodunla devam et</button>.</p>}
 {showCode&&<section className="student-inline-code" aria-label="Kişisel erişimi doğrula"><div><UiIcon name="key"/><h2>Kendi sonuçlarını birlikte keşfedelim</h2><p>{queued?'Sorun saklandı. Kodun doğrulanınca yanıtını burada göreceksin.':'Kişisel karne, analiz ve oyunlar için kurumunun verdiği kişisel kodu gir.'}</p></div><form onSubmit={e=>{e.preventDefault();void upgrade();}}><label>Kişisel erişim kodun<input ref={input} type="password" autoComplete="off" autoCapitalize="none" spellCheck={false} minLength={24} maxLength={24} required value={code} onChange={e=>setCode(e.target.value)} disabled={codeBusy}/></label><button className="button button-navy" disabled={codeBusy}>{codeBusy?'Doğrulanıyor…':'Kodumla devam et'}</button><button type="button" className="button button-quiet" disabled={codeBusy} onClick={()=>{setShowCode(false);setCode('');}}>Kapat</button></form>{codeError&&<p className="notice error" role="alert">{codeError}</p>}</section>}
 <div hidden={tab!=='home'&&tab!=='assistant'}><StudentWorkspace token={token} portal={!account} publicWelcome={!token?{announcements:publicEntry?.announcements??[]}:undefined} onRequirePersonal={requirePersonal} initialQuestion={resume} onQuestionHandled={()=>setResume('')} onNavigate={kind=>go(kind==='files'?'results':'results')} onReport={id=>{setSelected(id);go('reports');if(account)void loadAccountReport(id);}} onResults={()=>go('results')}/></div>
 {(tab==='results'||tab==='reports')&&<>{!displayRows.length&&<p className="student-empty">Henüz yayımlanmış sonuç yok. Kurumun yayımladığında burada görünecek.</p>}{tab==='reports'&&token&&<ReportTypeButtons value={template} onChange={setTemplate}/>}
 {displayRows.map((row,i)=>{const summary=token?row.report.summary[0]:row.summary,id=token?row.grantId:publicRowId(row),date=row.createdAt??row.date;return <article id={'student-report-'+id} className={`student-exam-card ${selected===id?'student-exam-selected':''}`} key={id+'-'+i}><header><div><small>{row.examDate?new Date(row.examDate).toLocaleDateString('tr-TR',{timeZone:'Europe/Istanbul'}):date?'Sonuç kaydı: '+new Date(date).toLocaleDateString('tr-TR',{timeZone:'Europe/Istanbul'}):'Sınav tarihi belirtilmemiş'} · {row.academicYear}</small><h2>{row.examName}</h2></div><UiIcon name={tab==='reports'?'document':'book'}/></header>
 {tab==='reports'&&token?<>{account&&!row.detailReady?<button className="button button-quiet" onClick={()=>void loadAccountReport(id)}>Karnemi ve ders analizimi aç</button>:<StudentReportView row={row} history={rows}/>}<button className="button button-navy" disabled={pdfBusy} onClick={()=>void download(row.grantId)}><UiIcon name="download"/> {pdfBusy?'Karne hazırlanıyor…':'Karnemi PDF indir'}</button></>:tab==='reports'?<button className="button button-navy" onClick={()=>{setSelected(id);requirePersonal();}}>Karnem için kodla devam et</button>:<details><summary>Sonucumu gör</summary><div className="student-score-cards"><div data-tone="teal"><span>Netin</span><strong>{fmt(summary?.net)}</strong></div><div data-tone="purple"><span>Puanın</span><strong>{fmt(summary?.score)}</strong>{summary?.score==null&&<small>Puan katsayıları tanımlanmamış.</small>}</div></div><button className="button button-quiet" onClick={()=>{setSelected(id);go('reports');if(account)void loadAccountReport(id);}}>Karnemi aç</button></details>}</article>;})}</>}
 {account&&tab==='results'&&<><StudentExams token={token} mode="pending" onResults={()=>go('results')}/><StudentExams token={token} mode="exams" onResults={()=>go('results')}/><StudentExams token={token} mode="files" onResults={()=>go('results')}/></>}
 {tab==='games'&&(token?<StudentArcade token={token} account={account}/>:<p className="student-empty">Oyunlarını açmak için kişisel kodunla devam et.</p>)}</div></section>;
}
