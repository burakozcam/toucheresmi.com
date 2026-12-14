"use client";
import UseMyLocation from "./use-my-location";
import StudentLocationSelect from "./student-location-select";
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
type Method='code'|'number'|'account';
export default function StudentPortal(){
 const [entry,setEntry]=useState<PublicEntry|null>(null),[token,setToken]=useState(''),[transition,setTransition]=useState(false),[transitionName,setTransitionName]=useState('');
 const [humanToken,setHumanToken]=useState(''),[attempt,setAttempt]=useState(0),[method,setMethod]=useState<Method>('number'),[locations,setLocations]=useState<any[]>([]),[city,setCity]=useState(''),[district,setDistrict]=useState(''),[schools,setSchools]=useState<any[]>([]),[schoolId,setSchoolId]=useState(''),[studentNo,setNo]=useState(''),[code,setCode]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[schoolState,setSchoolState]=useState('idle'),[schoolRetry,setSchoolRetry]=useState(0),[locationsLoading,setLocationsLoading]=useState(false);
 const [accountTransition,setAccountTransition]=useState(false);
 const lock=useRef(false);
 async function request(path:string,body?:unknown,session?:string){
  const r=await fetch(`${API_URL}/api/student-portal${path}`,{method:body?'POST':'GET',cache:'no-store',headers:{...(session?{Authorization:`Bearer ${session}`}:{ }),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const d=await r.json();if(!r.ok)throw Error(d.error??'İstek tamamlanamadı. Yeniden deneyin.');return d;
 }
 useEffect(()=>{
  if(location.hash==='#ogrenci-girisi')setMethod('account');
  const saved=sessionStorage.getItem(PORTAL_SESSION);if(!saved){setLoading(false);return;}
  setTransition(true);
  void Promise.all([request('/session',undefined,saved),request('/reports',undefined,saved)]).then(([,reports])=>{setTransitionName(permittedFirstName(reports.map((row:any)=>row.report?.data?.students?.[0]?.name))??'');setToken(saved);}).catch(e=>{sessionStorage.removeItem(PORTAL_SESSION);setError(e.message);}).finally(()=>{setLoading(false);setTransition(false);});
 },[]);
 useEffect(()=>{if(method!=='number')return;const controller=new AbortController();setLocationsLoading(true);void fetch(`${API_URL}/api/student-portal/locations`,{signal:controller.signal}).then(async r=>{if(!r.ok)throw Error('İller yüklenemedi. Yeniden deneyin.');return r.json();}).then(data=>{if(!controller.signal.aborted)setLocations(data);}).catch(e=>{if(!controller.signal.aborted)setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setLocationsLoading(false);});return()=>controller.abort();},[method,schoolRetry]);
 useEffect(()=>{
  if(!city||!district)return;
  const controller=new AbortController();setSchoolState('loading');
  void fetch(`${API_URL}/api/student-portal/schools?${new URLSearchParams({city,district})}`,{signal:controller.signal,cache:'no-store'}).then(async r=>{const data=await r.json();if(!r.ok)throw Error(data.error??'Kurumlar yüklenemedi.');if(!controller.signal.aborted){setSchools(data);setSchoolState(data.length?'ready':'empty');}}).catch(()=>{if(!controller.signal.aborted)setSchoolState('error');});return()=>controller.abort();
 },[city,district,schoolRetry]);
 async function submit(){
  if(lock.current)return;lock.current=true;setBusy(true);setError('');
  try{
   if(method==='number'){
    if(!city||!district||!schoolId||!studentNo.trim())throw Error('İl, ilçe, kurum ve öğrenci numaranı kontrol et.');
    const data=await request('/login-number',{city,district,schoolId,studentNo});
    setTransition(true);
    const [,reports]=await Promise.all([request('/session',undefined,data.token),request('/reports',undefined,data.token)]);setTransitionName(permittedFirstName(reports.map((row:any)=>row.report?.data?.students?.[0]?.name))??'');
    sessionStorage.setItem(PORTAL_SESSION,data.token);setToken(data.token);
   }else{
    const trimmed=code.trim();if(!/^(?:[A-Za-z0-9_-]{16}|[A-Za-z0-9_-]{24})$/.test(trimmed))throw Error('16 veya 24 karakterli geçerli öğrenci erişim kodunu gir.');
    if(trimmed.length===16){
     const r=await fetch(`${API_URL}/api/public-results/resolve`,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({accessCode:trimmed,humanToken:await getHumanToken('results',humanToken)})}),data=await r.json();if(!r.ok)throw Error(data.error??'Sonuç sorgulanamadı.');
     setTransitionName(permittedFirstName(data.results.map((row:any)=>row.student?.name))??'');
     setTransition(true);setEntry({results:data.results,announcements:[],legacy:true,scope:{schoolId:data.school.id,studentNo:data.results[0]?.student.studentNo??data.results[0]?.student.id,city:'',district:''}});
    }else{
     const data=await request('/login',{code:trimmed});setTransition(true);
     const [,reports]=await Promise.all([request('/session',undefined,data.token),request('/reports',undefined,data.token)]);setTransitionName(permittedFirstName(reports.map((row:any)=>row.report?.data?.students?.[0]?.name))??'');
     sessionStorage.setItem(PORTAL_SESSION,data.token);setToken(data.token);
    }
   }
   setCode('');
  }catch(e){setTransition(false);setError((e as Error).message);}
  finally{lock.current=false;setBusy(false);setHumanToken('');setAttempt(n=>n+1);}
 }
 function logout(){sessionStorage.removeItem(PORTAL_SESSION);setToken('');setEntry(null);setTransition(false);}
 // The panel owns readiness: its menu stays hidden until its initial data are ready.
 if(token||entry)return <StudentResultPanel token={token} publicEntry={entry??undefined} transitionName={transitionName} entering={transition} onReady={()=>setTransition(false)} onLogout={logout}/>;
 if(transition||loading||busy)return <LoginSessionScreen student><SessionGate verified={!!transitionName} displayName={transitionName} message="Öğrenci paneline geçiliyor…"/></LoginSessionScreen>;
 return <section className="student-entry-v158"><div className="student-entry-card">{!accountTransition&&<div className="student-entry-methods" role="group" aria-label="Öğrenci giriş yöntemi">{([['number','Öğrenci Numaramla','student'],['code','Erişim Kodumla','key']] as const).map(([id,label,icon])=><button data-help-id="student-portal-1" key={id} type="button" aria-pressed={method===id} disabled={busy} onClick={()=>{setMethod(id);setError('');setCode('');}}><UiIcon name={icon}/>{label}</button>)}</div>}
 {!accountTransition&&error&&<p className="notice error" role="alert">{error}</p>}
 {method==='account'?<StudentLogin onTransition={setAccountTransition}/>:<form className="student-entry-form" onSubmit={e=>{e.preventDefault();void submit();}}>
 {method==='code'?<label>Öğrenciye özel erişim kodu<input data-help-id="student-portal-2" aria-label="Öğrenciye özel erişim kodu" required type="password" autoComplete="off" maxLength={24} disabled={busy} autoCapitalize="none" spellCheck={false} value={code} onChange={e=>setCode(e.target.value)}/><small>Kurumunun verdiği kişisel kod veya sınav erişim kodu.</small></label>:<>
 <UseMyLocation disabled={busy||locationsLoading} selectionKey={city+"/"+district} onChange={(nextCity,nextDistrict)=>{const province=locations.find(v=>v.name===nextCity);if(!province){setError("Konumunuzda kayıtlı kurum bulunamadı. İl ve ilçeyi elle seçebilirsiniz.");return;}setCity(province.name);setDistrict(province.districts.some((v:any)=>v.name===nextDistrict)?nextDistrict:"");setSchoolId("");setSchools([]);setSchoolState("idle");}}/><div className="student-location-fields"><StudentLocationSelect label="İl" value={city} options={[...locations.filter(v=>v.name==='İstanbul').map(v=>({id:v.name,label:v.name,key:'quick-istanbul'})),...locations.map(v=>({id:v.name,label:v.name,key:`province-${v.name}`}))]} disabled={busy} loading={locationsLoading} onChange={value=>{setCity(value);setDistrict('');setSchoolId('');setSchools([]);setSchoolState('idle');}}/>
 <StudentLocationSelect label="İlçe" value={district} options={(locations.find(v=>v.name===city)?.districts??[]).map((v:any)=>({id:v.name,label:v.name}))} disabled={busy||!city} onChange={value=>{setDistrict(value);setSchoolId('');setSchools([]);setSchoolState('loading');}}/></div>
 <StudentLocationSelect label="Kurum" value={schoolId} options={schools.map(s=>({id:s.id,label:s.name}))} disabled={busy||!city||!district} loading={schoolState==='loading'} empty={schoolState==='error'?'Kurum listesi alınamadı. Yeniden deneyin.':'Bu ilçede kayıtlı etkin kurum bulunamadı.'} onChange={setSchoolId}/>
 <div className="student-entry-status" aria-live="polite">{schoolState==='loading'?<span>Kurumlar yükleniyor…</span>:schoolState==='empty'?<span>Bu ilçede kayıtlı etkin kurum bulunamadı.</span>:schoolState==='error'?<span>Kurum listesi alınamadı. <button data-help-id="student-portal-3" type="button" className="text-link" onClick={()=>setSchoolRetry(n=>n+1)}>Yeniden dene</button></span>:!locationsLoading&&!locations.length?<button data-help-id="student-portal-4" type="button" className="text-link" onClick={()=>setSchoolRetry(n=>n+1)}>İlleri yeniden yükle</button>:null}</div>
 {schoolId&&schools.find(s=>s.id===schoolId)?.publicNumberLookup===false&&<p className="notice">Bu kurum numarayla sonuç paylaşımını açmamış. Erişim Kodumla veya hesabınla giriş yapabilirsin.</p>}
 <label>Öğrenci numarası<input data-help-id="student-portal-5" required autoComplete="off" inputMode="numeric" maxLength={100} disabled={busy} value={studentNo} onChange={e=>setNo(e.target.value)} placeholder="Kurumundaki öğrenci numaran"/></label>
 </>}
 {method==='code'&&code.trim().length===16&&<HumanVerification key={attempt} action="results" onToken={setHumanToken}/>}
 <button data-help-id="student-portal-6" className="button button-navy student-entry-submit" disabled={busy||(method==='number'&&!schoolId)}>{busy?'Kontrol ediliyor…':'Sonuçlarıma Git'} <UiIcon name="arrow-right"/></button></form>}
 {!accountTransition&&<><button data-help-id="student-portal-7" className="text-link student-account-link" disabled={busy} onClick={()=>{setMethod(method==='account'?'number':'account');setError('');}}>{method==='account'?'Numaramla veya kodumla devam et':'Mevcut öğrenci / veli hesabımla giriş yap'}</button><p className="student-entry-privacy"><UiIcon name="key"/> Numarayla sorgulamak için hesap oluşturman gerekmez.</p></>}</div></section>;
}
