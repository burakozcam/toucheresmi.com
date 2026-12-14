"use client";
import LoginSessionScreen from './login-session-screen';
import SessionGate from "./panel/session-gate";
import PasswordField from "./password-field";
import {getHumanToken} from "../lib/human-token";
import {useLayoutEffect,useRef,useState} from "react";
import {API_URL} from "../lib/api";
import HumanVerification from "./human-verification";
export default function StudentLogin({onTransition}:{onTransition?:(active:boolean)=>void}){
 const draft=useRef({email:'',password:'',role:'STUDENT'});
 const [transition,setTransition]=useState(false),[transitionName,setTransitionName]=useState("");
 const [error,setError]=useState(""),[busy,setBusy]=useState(false),[humanToken,setHumanToken]=useState(""),[attempt,setAttempt]=useState(0);
 useLayoutEffect(()=>{onTransition?.(transition||busy);return()=>onTransition?.(false)},[onTransition,transition,busy]);
 if(transition||busy)return <LoginSessionScreen student><SessionGate verified={!!transitionName} displayName={transitionName} message="Öğrenci paneline geçiliyor…"/></LoginSessionScreen>;
 return <section id="ogrenci-girisi" className="student-login"><p>Kurumunuzun oluşturduğu hesabınızla yalnızca size bağlı sonuçlara erişin.</p><form onSubmit={async e=>{e.preventDefault();setBusy(true);setError("");const f=new FormData(e.currentTarget);draft.current={email:String(f.get('email')??''),password:String(f.get('password')??''),role:String(f.get('role')??'STUDENT')};try{const r=await fetch(`${API_URL}/api/auth/login`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:f.get("email"),password:f.get("password"),role:f.get("role"),humanToken:await getHumanToken("login",humanToken)})});const data=await r.json();if(!r.ok||!data.token)throw Error(data.error??"Giriş yapılamadı.");sessionStorage.removeItem("kurumsal-student-portal-token");sessionStorage.setItem("kurumsal-auth-token",data.token);sessionStorage.setItem("kurumsal-auth-user",JSON.stringify(data.user));setTransitionName([data.user?.firstName,data.user?.lastName].filter(Boolean).join(" "));setTransition(true);location.assign("/sonuclarim");}catch(err){setError((err as Error).message);}finally{setBusy(false);setHumanToken("");setAttempt(n=>n+1);}}}><label>Hesap türü<select name="role" defaultValue={draft.current.role}><option value="STUDENT">Öğrenci</option><option value="PARENT">Veli</option></select></label><label>E-posta<input required type="email" name="email" defaultValue={draft.current.email} autoComplete="username"/></label><label>Şifre<PasswordField required defaultValue={draft.current.password} name="password" autoComplete="current-password"/></label><HumanVerification key={attempt} action="login" onToken={setHumanToken}/><button className="button button-navy" disabled={busy}>Hesabımla giriş yap</button></form>{error&&<p className="notice error" role="alert">{error}</p>}</section>;
}
