"use client";
import {startVisiblePolling} from '../lib/visible-polling';
import OperationCenter from './operation-center';
import CommandPalette from './command-palette';
import BrandMark from "./brand-mark";
import ReleaseMark from "./release-mark";
import ConsentPreferences from "./consent-preferences";
import type {StudyToolCommand} from '../../api/lib/kai-tools';
import {useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import ThemeToggle from './theme-toggle';
import ReportTypeButtons from './report-type-buttons';
import AccountSecurity from './panel/account-security';
import StudentAccountPassword from './student-account-password';
import {permittedFirstName} from '../../api/lib/student-notices';
import StudentReportView from './student-report-view';
import StudentLearningQuestions from './student-learning-questions';
import SchoolLogo from './school-logo';
import LoginSessionScreen from './login-session-screen';
import SessionGate from './panel/session-gate';
import StudentExamOverview from './student-exam-overview';
import UiIcon from './ui-icon';
import {API_URL} from '../lib/api';
const StudentStudyHub=dynamic(()=>import('./student-study-hub'),{loading:()=> <p role="status">Çalışma araçları yükleniyor…</p>});
const StudentYksCenter=dynamic(()=>import('./student-yks-center'),{loading:()=> <p role="status">YKS sonuçları yükleniyor…</p>});
const StudentWorkspace=dynamic(()=>import('./student-workspace'),{loading:()=> <p className="panel-loading" role="status">Çalışma alanı yükleniyor…</p>});
const StudentExams=dynamic(()=>import('./student-exams'),{loading:()=> <p className="panel-loading" role="status">Çalışma alanı yükleniyor…</p>});
const StudentArcade=dynamic(()=>import('./student-arcade'),{loading:()=> <p className="panel-loading" role="status">Çalışma alanı yükleniyor…</p>});
const tabs=[['home','Ana Sayfa','grid'],['results','Sınavlarım','book'],['study','Çalışma Alanım','book'],['games','Oyunlar','bird']] as const;
type Tab=typeof tabs[number][0];
const publicRowId=(row:any)=>`${row.academicYear??'legacy'}:${row.keyId}`;
const fmt=(value:number|null|undefined)=>value==null?'Hesaplanmadı':value.toLocaleString('tr-TR',{maximumFractionDigits:2});
export type PublicEntry={results:any[];announcements:{id:string;title:string;summary:string;date?:string;updatedAt?:string}[];scope?:{schoolId:string;studentNo:string;city:string;district:string};legacy?:boolean};
type PanelProps={token:string;publicEntry?:PublicEntry;transitionName?:string;entering?:boolean;onReady?:()=>void;onLogout:()=>void;account?:boolean};
export default function StudentResultPanel(props:PanelProps){return <StudentResultPanelSession key={[props.account?'account':'portal',props.token,props.publicEntry?.scope?.schoolId??'',props.publicEntry?.scope?.studentNo??''].join(':')} {...props}/>}
function StudentResultPanelSession({token:initialToken,publicEntry,transitionName='',entering=false,onReady,onLogout,account=false}:{token:string;publicEntry?:PublicEntry;transitionName?:string;entering?:boolean;onReady?:()=>void;onLogout:()=>void;account?:boolean}){
 const [pendingTool,setPendingTool]=useState<{token:string;request:StudyToolCommand}|null>(null);const [studyTab,setStudyTab]=useState('wrong');const [assistantQuestion,setAssistantQuestion]=useState('');
 const [token,setToken]=useState(initialToken),[tab,updateTab]=useState<Tab>('home'),[menu,setMenu]=useState(false),[session,setSession]=useState<any>(null),[rows,setRows]=useState<any[]>([]),[ready,setReady]=useState(false),[error,setError]=useState(''),[template,setTemplate]=useState('detailed-card'),[selected,setSelected]=useState(''),[pdfBusy,setPdfBusy]=useState(false),[accountSettings,setAccountSettings]=useState(false),[examInsights,setExamInsights]=useState<any>(null),[gapsLoading,setGapsLoading]=useState(''),[gateName,setGateName]=useState(transitionName);
 function setTab(next:Tab){if(next===tab)return;if(!window.dispatchEvent(new Event('ks-panel-before-navigate',{cancelable:true})))return;window.dispatchEvent(new Event('ks-panel-navigation-start'));updateTab(next);}
 useEffect(()=>{window.dispatchEvent(new Event('ks-panel-navigation-ready'))},[tab]);
 const pdfLock=useRef(false),onReadyRef=useRef(onReady);onReadyRef.current=onReady;
 useEffect(()=>setGateName(transitionName),[transitionName]);
 async function request(path:string,body?:unknown,signal?:AbortSignal,sessionToken=token){
  const r=await fetch(API_URL+(account?'/api'+(path==='/session'?'/account':path==='/reports'?'/my-results':path):'/api/student-portal'+path),{method:body?'POST':'GET',signal,cache:'no-store',headers:{...(sessionToken?{Authorization:'Bearer '+sessionToken}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  if(!r.ok){const d=await r.json();if(r.status===401&&sessionToken===token&&token){setRows([]);onLogout();}throw Error(d.error??'Öğrenci verileri alınamadı.');}return r;
 }
 useEffect(()=>{
  if(!token){setReady(true);onReadyRef.current?.();return;}
  const stop=startVisiblePolling(async(signal)=>{try{const [info,reports]=await Promise.all([request('/session',undefined,signal).then(r=>r.json()),request('/reports',undefined,signal).then(r=>r.json())]);if(!signal.aborted){setSession(info);if(account)setGateName([info.firstName,info.lastName].filter(Boolean).join(' '));setRows(previous=>account?reports.map((r:any)=>{const cached=previous.find(row=>row.grantId===r.id&&row.resultId===r.resultId&&row.detailReady&&JSON.stringify(row.report.summary[0])===JSON.stringify(r.summary));return cached?{...cached,...r}:{...r,grantId:r.id,report:{keyFingerprint:r.keyFingerprint,expectedGrade:r.expectedGrade,summary:r.summary?[r.summary]:[],data:{students:[{name:r.studentName}]}}};}):reports);setError('');setReady(true);onReadyRef.current?.();}}catch(e){if(!signal.aborted){setRows([]);setError((e as Error).message);}}},{intervalMs:60000});return stop;
 },[token]);
 useEffect(()=>{if(selected&&ready&&tab==='results')document.getElementById('student-report-'+selected)?.scrollIntoView({block:'start',behavior:'instant'});},[selected,tab,ready]);
 function go(next:Tab){setTab(next);setMenu(false);setError('');if(next==='results')setSelected('');}
 function unavailable(){setError('Bu sınav koduyla yalnız sonuç özetine erişilebilir. Giriş ekranından kişisel erişim kodunla devam edebilirsin.');}
 async function openReport(id:string){
  if(!token){unavailable();return;}
  setError('');
  try{
   if(account){if(!await loadAccountReport(id))return;}
   else {const current=await request('/reports').then(r=>r.json());setRows(current);if(!current.some((row:any)=>row.grantId===id))throw Error('Bu karne artık yayımlanmıyor veya bu oturuma ait değil.');}
   setSelected(id);setTab('results');setMenu(false);
  }catch(e){setError((e as Error).message);}
 }
 async function loadAccountReport(id:string,signal?:AbortSignal){
  if(!account)return;
  try{const report=await request('/my-results/'+encodeURIComponent(id),undefined,signal).then(r=>r.json());setRows(current=>current.map(row=>row.grantId===id?{...row,report,detailReady:true}:row));return true;}catch(e){if(!signal?.aborted)setError((e as Error).message);return false;}
 }
 async function download(id:string){if(pdfLock.current)return;pdfLock.current=true;setPdfBusy(true);setError('');try{const r=account?await request('/my-results/'+encodeURIComponent(id)+'/pdf?'+new URLSearchParams({templateId:template})):await request('/pdf',{grantId:id,templateId:template}),url=URL.createObjectURL(await r.blob()),a=document.createElement('a');a.href=url;a.download='ogrenci-karnesi.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){setError((e as Error).message);}finally{pdfLock.current=false;setPdfBusy(false);}}
 if(!ready)return <LoginSessionScreen student><SessionGate verified={!!gateName} displayName={gateName} message="Öğrenci paneline geçiliyor…"/>{error&&<div className="notice error" role="alert"><p>{error}</p><button className="button button-quiet" onClick={onLogout}>Girişe dön</button></div>}</LoginSessionScreen>;
 const displayRows=token?rows:(publicEntry?.results??[]),visibleRows=tab==='results'&&selected?displayRows.filter(row=>(token?row.grantId:publicRowId(row))===selected):displayRows;
 const displayName=account?[session?.firstName,session?.lastName].filter(Boolean).join(' '):session?.studentFirstName??permittedFirstName(displayRows.map(row=>token?row.report.data.students[0]?.name:row.student?.name));
 const gradeValue=rows[0]?.expectedGrade??rows[0]?.snapshot?.expectedGrade??rows[0]?.report?.expectedGrade??publicEntry?.results?.[0]?.expectedGrade??publicEntry?.results?.[0]?.snapshot?.expectedGrade,grade=Number.isInteger(gradeValue)&&gradeValue>=1&&gradeValue<=12?gradeValue:null;
 const gameScope=session?.schoolId?{schoolId:session.schoolId,academicYear:session.academicYear}:publicEntry?.scope?{schoolId:publicEntry.scope.schoolId,academicYear:publicEntry.results[0]?.academicYear??undefined}:undefined;
 return <section className="student-result-panel student-panel-v158" data-menu-open={menu} data-entry-ready={!entering}>
 <header><button className="student-menu-toggle button button-quiet" aria-label="Öğrenci menüsü" aria-expanded={menu} aria-controls="student-sidebar" onClick={()=>setMenu(v=>!v)}><UiIcon name="menu"/></button><strong><BrandMark/><span className="student-header-brand">KurumsalSınav <small>Öğrenci</small></span></strong><OperationCenter token={token}/><CommandPalette entries={[...tabs.map(([id,label])=>({id,label,section:id})),{id:'study-notes',label:'Not Defterim',group:'Çalışma Alanım',section:'study',studyTool:'notes'},{id:'study-wrong',label:'Yanlış Defterim',group:'Çalışma Alanım',section:'study',studyTool:'wrong'},{id:'study-timer',label:'Sınav Simülatörü ve Kronometre',group:'Çalışma Alanım',section:'study',studyTool:'timer'}]} onSelect={entry=>{if(entry.studyTool){if(!window.dispatchEvent(new Event('ks-panel-before-navigate',{cancelable:true})))return;setStudyTab(entry.studyTool)}go(entry.section as Tab)}}/><ThemeToggle/>{account&&<button className="button button-quiet" aria-expanded={accountSettings} onClick={()=>setAccountSettings(v=>!v)}><UiIcon name="settings"/><span className="sr-only">Hesabım ve şifrem</span></button>}<button className="button button-quiet" onClick={onLogout}>Çıkış</button></header>
 <aside id="student-sidebar" className="student-sidebar"><div className="student-sidebar-identity"><span aria-hidden="true">🎓</span><p className="student-sidebar-name" title={displayName??undefined}>{displayName??'Öğrenci'}{grade&&<span> · {grade}. Sınıf</span>}</p></div>{session?.schoolBranding?.logo&&<SchoolLogo school={session.schoolBranding} token={token} portal={!account} className="student-school-logo" fallback="none"/>}<small className="student-sidebar-school">{session?.schoolBranding?.name??session?.schoolName??rows[0]?.schoolName??publicEntry?.results[0]?.schoolName??'Öğrenci Portalı'}</small><small>{session?.academicYear??rows[0]?.academicYear??publicEntry?.results[0]?.academicYear}</small><nav aria-label="Öğrenci menüsü">{tabs.map(([id,label,icon])=><button key={id} aria-current={tab===id?'page':undefined} onClick={()=>go(id)}><UiIcon name={icon}/>{label}</button>)}<Link href="/araclar" onClick={()=>setMenu(false)}><UiIcon name="document"/>PDF ve Görsel Araçları</Link></nav></aside>
 {menu&&<button className="student-menu-shade" aria-label="Menüyü kapat" onClick={()=>setMenu(false)}/>}
 <div className="student-panel-content"><header className={tab==='home'?'sr-only':'student-page-heading'}><h1>{tab==='home'?'KAI':tabs.find(([id])=>id===tab)?.[1]}</h1></header>{error&&<p className="notice error" role="alert">{error}</p>}
 {accountSettings&&account&&<><h2>Hesap Ayarları</h2><StudentAccountPassword token={token} onChanged={setToken}/><AccountSecurity token={token} onLogin={d=>{setToken(d.token);sessionStorage.setItem("kurumsal-auth-token",d.token);sessionStorage.setItem("kurumsal-auth-user",JSON.stringify(d.user));}}/></>}
 {tab==='results'&&token&&(!account||session?.role==='STUDENT')&&<StudentYksCenter key={token} token={token}/>}
 <div hidden={tab!=='home'}><StudentWorkspace studyScopeId={session?.workspaceId??session?.id} onPreviewReport={async (id,signal)=>{if(!token)throw Error('Kişisel öğrenci erişimi gerekli.');if(account){if(!await loadAccountReport(id,signal))throw Error('Karne erişimi doğrulanamadı.')}else{const current=await request('/reports',undefined,signal).then(r=>r.json());setRows(current);if(!current.some((row:any)=>row.grantId===id))throw Error('Bu karne artık yayımlanmıyor veya bu oturuma ait değil.');}}} renderReport={id=>{const row=rows.find(r=>r.grantId===id);return row&&(!account||row.detailReady)?<StudentReportView row={row} history={rows}/>:<p>Bu karne şu anda erişime açık değil.</p>}} onStudyTool={(tool,request)=>{setPendingTool(request?{token,request}:null);setStudyTab(tool);go('study')}} initialQuestion={assistantQuestion} onQuestionHandled={()=>setAssistantQuestion('')} role={account?session?.role??'STUDENT':'STUDENT'} examContextId={selected||undefined} token={token} portal={!account} displayName={displayName} publicWelcome={!token?{announcements:publicEntry?.announcements??[]}:undefined} onRequirePersonal={unavailable} onNavigate={()=>go('results')} onReport={openReport} onResults={()=>go('results')}/></div>
 {tab==='results'&&<>{!visibleRows.length&&<p className="student-empty">{selected?'Seçilen karne artık yayında değil veya bu oturuma ait değil.':'Bu bölümde henüz yayımlanmış LGS/ortaokul sonucu yok. Kurumun yayımladığında burada görünecek.'}</p>}{selected&&<button className="button button-quiet" onClick={()=>setSelected('')}>Sınavlarıma dön</button>}{token&&<ReportTypeButtons value={template} onChange={setTemplate}/>}
 {visibleRows.map((row,i)=>{const summary=token?row.report.summary[0]:row.summary,id=token?row.grantId:publicRowId(row),date=row.createdAt??row.date;return <article id={'student-report-'+id} data-report-id={id} className={`student-exam-card ${selected===id?'student-exam-selected':''}`} key={id+'-'+i}><header><div><small>{row.examDate?new Date(row.examDate).toLocaleDateString('tr-TR',{timeZone:'Europe/Istanbul'}):date?'Sonuç kaydı: '+new Date(date).toLocaleDateString('tr-TR',{timeZone:'Europe/Istanbul'}):'Sınav tarihi belirtilmemiş'} · {row.academicYear}</small><h2>{row.examName}</h2></div><UiIcon name={selected===id?'document':'book'}/></header>
 {!selected?<><StudentExamOverview row={row} summary={summary} history={rows}/><div className="studio-actions"><button className="button button-navy" onClick={()=>openReport(id)}>Karnemi Aç</button><button className="button button-quiet" disabled={pdfBusy||!token} onClick={()=>void download(id)}><UiIcon name="download"/> PDF İndir</button><button className="button button-quiet" aria-expanded={examInsights?.exams?.some((exam:any)=>exam.id===id)||gapsLoading===id} disabled={!token||gapsLoading===id} onClick={async()=>{if(examInsights?.exams?.some((exam:any)=>exam.id===id)){setExamInsights(null);return;}setGapsLoading(id);setError('');try{const path=account?'/student-insights':'/insights',r=await request(path).then(v=>v.json());setExamInsights(r);}catch(e){setError((e as Error).message);}finally{setGapsLoading('');}}}>{gapsLoading===id?'Yükleniyor…':'Eksik Konularımı Gör'}</button></div>{examInsights?.exams?.find((exam:any)=>exam.id===id)&&<StudentLearningQuestions questions={examInsights.exams.find((exam:any)=>exam.id===id).wrongQuestions??[]}/>}</>:token?<>{account&&!row.detailReady?<button className="button button-quiet" onClick={()=>void loadAccountReport(id)}>Karnemi ve ders analizimi aç</button>:<StudentReportView row={row} history={rows}/>}<button className="button button-navy" disabled={pdfBusy} onClick={()=>void download(row.grantId)}><UiIcon name="download"/> {pdfBusy?'Karne hazırlanıyor…':'PDF İndir'}</button></>:<p>Bu giriş yalnız sonuç özetini içeriyor.</p>}</article>;})}</>}
 {account&&tab==='results'&&<><StudentExams token={token} mode="pending" onResults={()=>go('results')}/><StudentExams token={token} mode="exams" onResults={()=>go('results')}/><StudentExams token={token} mode="files" onResults={()=>go('results')}/></>}
 {tab==='study'&&(token?<StudentStudyHub initialTab={studyTab} toolRequest={pendingTool?.token===token?pendingTool.request:undefined} onToolHandled={id=>setPendingTool(old=>old?.request.id===id?null:old)} key={token+studyTab} token={token} portal={!account} scopeId={session?.workspaceId??session?.id??'personal-session'} onAsk={question=>{setAssistantQuestion(question);go('home')}}/>:<p>Yanlış defteri ve kişisel notlar için kişisel erişim kodunla giriş yapabilirsin. Bu sınav kodu yalnız sonuç özetini açar.</p>)}
 {tab==='games'&&<StudentArcade token={token} account={account} scope={gameScope}/>}</div><footer className="student-panel-footer"><span>© 2026 Kurumsal Sınav · <ReleaseMark/></span><ConsentPreferences/></footer></section>;
}
