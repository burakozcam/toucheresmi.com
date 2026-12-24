"use client";
import StudentResultPanel,{type PublicEntry} from './student-result-panel';
import {permittedFirstName} from '../../api/lib/student-notices';

import LoginSessionScreen from './login-session-screen';
import SessionGate from './panel/session-gate';
import HumanVerification from './human-verification';
import {getHumanToken} from '../lib/human-token';
import {useEffect,useRef,useState} from 'react';
import {API_URL} from '../lib/api';
import StudentLogin from './student-login';
import UiIcon from './ui-icon';
export const PORTAL_SESSION='kurumsal-student-portal-token';
type Method='code'|'account';
export default function StudentPortal(){
 const [entry,setEntry]=useState<PublicEntry|null>(null),[token,setToken]=useState(''),[transition,setTransition]=useState(false),[transitionName,setTransitionName]=useState('');
 const [humanToken,setHumanToken]=useState(''),[attempt,setAttempt]=useState(0),[method,setMethod]=useState<Method>('code'),[code,setCode]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
 const [accountTransition,setAccountTransition]=useState(false);
 const lock=useRef(false);
 async function request(path:string,body?:unknown,session?:string){
  const r=await fetch(`${API_URL}/api/student-portal${path}`,{method:body?'POST':'GET',cache:'no-store',headers:{...(session?{Authorization:`Bearer ${session}`}:{ }),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const d=await r.json();if(!r.ok)throw Error(d.error??'İstek tamamlanamadı. Yeniden deneyin.');return d;
 }
 useEffect(()=>{
  if(location.hash==='#ogrenci-girisi')setMethod('account');
  let saved:string|null=null;try{saved=sessionStorage.getItem(PORTAL_SESSION)}catch{};if(!saved){setLoading(false);return;}
  setTransition(true);
  void Promise.all([request('/session',undefined,saved),request('/reports',undefined,saved)]).then(([,reports])=>{setTransitionName(permittedFirstName(reports.map((row:any)=>row.report?.data?.students?.[0]?.name))??'');setToken(saved);}).catch(e=>{try{sessionStorage.removeItem(PORTAL_SESSION)}catch{};setError(e.message);}).finally(()=>{setLoading(false);setTransition(false);});
 },[]);
 async function submit(){
  if(lock.current)return;lock.current=true;setBusy(true);setError('');
  try{
    const trimmed=code.trim();if(!/^(?:[A-Za-z0-9_-]{16}|[A-Za-z0-9_-]{24})$/.test(trimmed))throw Error('16 veya 24 karakterli geçerli öğrenci erişim kodunu gir.');
    if(trimmed.length===16){
     const r=await fetch(`${API_URL}/api/public-results/resolve`,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({accessCode:trimmed,humanToken:await getHumanToken('results',humanToken)})}),data=await r.json();if(!r.ok)throw Error(data.error??'Sonuç sorgulanamadı.');
     setTransitionName(permittedFirstName(data.results.map((row:any)=>row.student?.name))??'');
     setTransition(true);setEntry({results:data.results,announcements:[],legacy:true,scope:{schoolId:data.school.id,studentNo:data.results[0]?.student.studentNo??data.results[0]?.student.id,city:'',district:''}});
    }else{
     const data=await request('/login',{code:trimmed});setTransition(true);
     const [,reports]=await Promise.all([request('/session',undefined,data.token),request('/reports',undefined,data.token)]);setTransitionName(permittedFirstName(reports.map((row:any)=>row.report?.data?.students?.[0]?.name))??'');
     try{sessionStorage.setItem(PORTAL_SESSION,data.token)}catch{};setToken(data.token);
    }
   setCode('');
  }catch(e){setTransition(false);setError((e as Error).message);}
  finally{lock.current=false;setBusy(false);setHumanToken('');setAttempt(n=>n+1);}
 }
 function logout(){try{sessionStorage.removeItem(PORTAL_SESSION)}catch{};setToken('');setEntry(null);setTransition(false);}
 // The panel owns readiness: its menu stays hidden until its initial data are ready.
 if(token||entry)return <StudentResultPanel key={token||'legacy-summary'} token={token} publicEntry={entry??undefined} transitionName={transitionName} entering={transition} onReady={()=>setTransition(false)} onLogout={logout}/>;
 if(transition||loading||busy)return <LoginSessionScreen student><SessionGate verified={!!transitionName} displayName={transitionName} message="Öğrenci paneline geçiliyor…"/></LoginSessionScreen>;
 return <section className="student-entry-v158"><div className="student-entry-card">{!accountTransition&&<div className="student-entry-methods" role="group" aria-label="Öğrenci giriş yöntemi">{([['code','Erişim Kodumla','key']] as const).map(([id,label,icon])=><button data-help-id="student-portal-1" key={id} type="button" aria-pressed={method===id} disabled={busy} onClick={()=>{setMethod(id);setError('');setCode('');}}><UiIcon name={icon}/>{label}</button>)}</div>}
 {!accountTransition&&error&&<p className="notice error" role="alert">{error}</p>}
 {method==='account'?<StudentLogin onTransition={setAccountTransition}/>:<form className="student-entry-form" onSubmit={e=>{e.preventDefault();void submit();}}>
 <label>Öğrenciye özel erişim kodu<input data-help-id="student-portal-2" aria-label="Öğrenciye özel erişim kodu" required type="password" autoComplete="off" maxLength={24} disabled={busy} autoCapitalize="none" spellCheck={false} value={code} onChange={e=>setCode(e.target.value)}/><small>Kurumunun verdiği kişisel kod veya sınav erişim kodu.</small></label>
 {method==='code'&&code.trim().length===16&&<HumanVerification key={attempt} action="results" onToken={setHumanToken}/>}
 <button data-help-id="student-portal-6" className="button button-navy student-entry-submit" disabled={busy}>{busy?'Kontrol ediliyor…':'Sonuçlarıma Git'} <UiIcon name="arrow-right"/></button></form>}
 {!accountTransition&&<><button data-help-id="student-portal-7" className="text-link student-account-link" disabled={busy} onClick={()=>{setMethod(method==='account'?'code':'account');setError('');}}>{method==='account'?'Kişisel erişim kodumla devam et':'Mevcut öğrenci / veli hesabımla giriş yap'}</button><p className="student-entry-privacy"><UiIcon name="key"/> Kişisel erişim kodunla hesabın olmadan sana açılmış sonuçları görebilirsin. Öğrenci numarası tek başına giriş sağlamaz.</p></>}</div></section>;
}
