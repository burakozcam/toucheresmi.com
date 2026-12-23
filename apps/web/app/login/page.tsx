"use client";
import GoogleLoginButton from '../google-login-button';
import {loginDestination} from '../../lib/login-destination';
import LoginVisual from '../login-visual';
import LoginSessionScreen,{LoginStageContext} from '../login-session-screen';
import ConsentPreferences from '../consent-preferences';
import StudentPortal from '../student-portal';
import InstitutionLoginField from '../institution-login-field';
import {institutionLoginAddress,institutionSignInLocal,institutionSignInAddress} from '../../../api/lib/institution-login';
import BrandMark from "../brand-mark";
import {awaitWithSignal} from '../../lib/abortable';
import {markPanelPreparation} from '../../lib/panel-preparation';
import SessionGate from "../panel/session-gate";
import TemporaryLogin from "../temporary-login";
import MfaLogin from "../mfa-login";
import {getHumanToken} from "../../lib/human-token";
import PasswordField from "../password-field";
import UiIcon from "../ui-icon";
import HumanVerification from "../human-verification";
import ReleaseMark from "../release-mark";

import Link from "next/link";
import {useRouter} from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import ThemeToggle from "../theme-toggle";
import { API_URL } from "../../lib/api";

const loginTypes = [
  { id: "dealer", title: "Bayi Girişi", description: "Bayi hesabınızla giriş yapın", available: true, icon: "⌂" },
  { id: "institution", title: "Kurum Girişi", description: "Okul veya kurum hesabınızla giriş yapın", available: true, icon: "▦" },
  { id: "teacher", title: "Öğretmen Girişi", description: "Atanmış sınıf ve şubelerinize erişin", available: true, icon: "♙" },
  { id: "member", title: "Üye Girişi", description: "PDF ve görsel araçlarına erişin.", available: true, icon: "document" },
  { id: "temporary", title: "Geçici Giriş", description: "Erişim kodunuzla giriş yapın", available: true, icon: "key-clock" },
  { id: "student", title: "Öğrenci Girişi", description: "Sınav sonuçlarınıza ulaşın", available: true, icon: "♙" },
  { id: "admin", title: "Yönetici Girişi", description: "Sistem yönetici hesabınızla giriş yapın", available: true, icon: "settings" },
  { id: "parent", title: "Veli Girişi", description: "Çocuğunuzun sonuçlarına ulaşın", available: true, icon: "♧" },
] as const;

type LoginType = (typeof loginTypes)[number]["id"];

export default function LoginPage() {
  const router=useRouter();
  const [nestedStages,setNestedStages]=useState<Set<string>>(()=>new Set());
  const updateStage=useCallback((id:string,active:boolean)=>setNestedStages(previous=>{
    if(previous.has(id)===active)return previous;
    const next=new Set(previous);if(active)next.add(id);else next.delete(id);return next;
  }),[]);
  const [displayName,setDisplayName]=useState('');
  const loginDraft=useRef({email:'',password:'',legacy:false});

  const [mfa,setMfa]=useState<{challengeToken:string;setupRequired:boolean}|null>(null);
  const [humanToken,setHumanToken]=useState("");
  const [attempt,setAttempt]=useState(0);
  const [selectedType, setSelectedType] = useState<LoginType | null>(null);
  const [previewType,setPreviewType]=useState<LoginType|null>(null);
  const [registering, setRegistering] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [destination,setDestination]=useState("");
  const [success, setSuccess] = useState(false);
  useEffect(()=>{if(!submitting)return;const timer=setTimeout(()=>setMessage('Bağlantı bekleniyor. Güvenlik doğrulaması tamamlanınca devam edeceğiz.'),4000);return()=>clearTimeout(timer)},[submitting]);
  const homeHref = "/";
  useEffect(() => {
    if (!success || !destination) return;
    if(destination.startsWith('/panel'))markPanelPreparation();router.replace(destination);
  }, [success, destination, router]);

  useEffect(()=>{
    const params=new URLSearchParams(location.search);const type=params.get("type")??params.get("role");
    if(["parent","PARENT"].includes(type??"")){location.replace("/sonuclar#ogrenci-girisi");return;}
    if(type==="teacher"||type==="TEACHER")setSelectedType("teacher");
    if(type==="student"||type==="STUDENT")setSelectedType("student");
    if(type==="institution")setSelectedType("institution");
    const notice=sessionStorage.getItem("ks-session-notice");if(notice){setMessage(notice);sessionStorage.removeItem("ks-session-notice");}
    if(type==="admin")setSelectedType("admin");
    if(type==="member")setSelectedType("member");else if(type==="institution")setSelectedType("institution");
    if(type==="temporary"){setSelectedType("temporary");return;}
    const token=sessionStorage.getItem("kurumsal-auth-token");
    if(!token)return;
    void fetch(`${API_URL}/api/account`,{headers:{Authorization:`Bearer ${token}`},cache:"no-store"}).then(async response=>{
      if(!response.ok)return;
      const account=await response.json() as {role:string};
      const destination=account.role==="TEACHER"?"/ogretmen":account.role==="MEMBER"?"/araclar":account.role==="STUDENT"||account.role==="PARENT"?"/sonuclarim":"/panel";
      if(destination==="/panel")markPanelPreparation();
      router.replace(destination);
    }).catch(()=>{});
  },[]);

  function selectType(type: LoginType, available: boolean) {
    loginDraft.current={email:"",password:"",legacy:false};
    setSelectedType(type);
    setMessage(available ? "" : "Bu giriş yöntemi henüz aktif değil. Lütfen sistem yöneticisine başvurun.");
    setSuccess(false);
  }

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setSuccess(false);
    setSubmitting(true);
    if (!loginTypes.find(t=>t.id===selectedType)?.available) { setMessage("Bu giriş yöntemi henüz aktif değil."); setSubmitting(false);setHumanToken("");setAttempt(n=>n+1); return; }

    const form = new FormData(event.currentTarget);
    loginDraft.current={email:String(form.get('email')??''),password:String(form.get('password')??''),legacy:form.get('institutionLegacy')==='true'};
    const email=selectedType==='institution'?(form.get('institutionLegacy')==='true'?institutionSignInAddress(String(form.get('email')??'')):institutionLoginAddress(institutionSignInLocal(String(form.get('email')??'')))):form.get('email');
    if(!email){setMessage('Kurum giriş adresini kontrol edin.');setSubmitting(false);return;}
    try {
      const signal=AbortSignal.timeout(15000);
      performance.mark("ks-login-start");
      const verifiedHumanToken=await awaitWithSignal(getHumanToken("login",humanToken),signal);
      signal.throwIfAborted();
      performance.mark("ks-captcha-ready");performance.measure("ks-captcha", "ks-login-start", "ks-captcha-ready");
      const response = await fetch(`${API_URL}/api/auth/login`, {
        signal,
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          humanToken:verifiedHumanToken,
          email,
          password: form.get("password"),
          role: selectedType === "admin" ? "SUPER_ADMIN" : selectedType === "institution" ? "SCHOOL_ADMIN" : selectedType === "member" ? "MEMBER" : selectedType === "teacher" ? "TEACHER" : selectedType === "student" ? "STUDENT" : selectedType === "parent" ? "PARENT" : "DEALER",
        }),
      });
      performance.mark("ks-password-response");performance.measure("ks-password-and-session", "ks-captcha-ready", "ks-password-response");
      const result = await response.json() as {
        error?: string;
        mfaRequired?:boolean;setupRequired?:boolean;challengeToken?:string;
        token?: string;
        user?: { id: string; email: string; firstName: string; lastName: string; role: string };
      };
      if(response.ok&&result.mfaRequired&&result.challengeToken){setMfa({challengeToken:result.challengeToken,setupRequired:!!result.setupRequired});setSubmitting(false);return;}
      if (!response.ok || !result.token || !result.user) {
        setMessage(result.error ?? "Giriş yapılamadı. Bilgilerinizi kontrol edip tekrar deneyin.");
        setSubmitting(false);setHumanToken("");setAttempt(n=>n+1);
        return;
      }
      window.sessionStorage.setItem("kurumsal-auth-token", result.token);
      window.sessionStorage.setItem("kurumsal-auth-user", JSON.stringify(result.user));
      setDisplayName([result.user.firstName,result.user.lastName].filter(Boolean).join(" "));
      setSuccess(true);
      setMessage("Giriş başarılı. Yönetim paneline yönlendiriliyorsunuz...");
      setDestination(loginDestination(result.user!.role));
    } catch (error) {
      setMessage(error instanceof Error&&error.name==='TimeoutError'?"Giriş doğrulaması 15 saniyede tamamlanamadı. Yeniden deneyebilirsiniz.":error instanceof Error?error.message:"Sunucuya bağlanılamadı. Lütfen daha sonra tekrar deneyin.");
      setSubmitting(false);setHumanToken("");setAttempt(n=>n+1);
    }
  }

  async function submitRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setSuccess(false);
    setSubmitting(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: form.get("firstName"),
          lastName: form.get("lastName"),

          humanToken:await getHumanToken("register",humanToken),
          email: form.get("email"),
          password: form.get("password"),
        }),
      });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) {
        setMessage(result.error ?? "Üyelik talebi gönderilemedi. Bilgilerinizi kontrol edin.");
        setSubmitting(false);setHumanToken("");setAttempt(n=>n+1);
        return;
      }
      setSuccess(true);
      setMessage(result.message ?? "Üyelik talebiniz yönetici onayına gönderildi.");
      formElement.reset();
    } catch (error) {
      setMessage(error instanceof Error?error.message:"Sunucuya bağlanılamadı. Lütfen daha sonra tekrar deneyin.");
    } finally {
      setSubmitting(false);setHumanToken("");setAttempt(n=>n+1);
    }
  }

  const ownTransition=!registering&&(submitting||success&&!!destination);
  const transitioning=ownTransition||nestedStages.size>0;
  const visualType=previewType??selectedType;
  const typeIcon=selectedType==='dealer'?'book':selectedType==='institution'?'school':selectedType==='member'?'document':selectedType==='temporary'?'key-clock':selectedType==='admin'?'settings':'student';
  return (
    <LoginStageContext.Provider value={updateStage}>
    <main className={`auth-page login-page${mfa?' login-mfa-page':''}`} data-login-transition={transitioning}>

      {ownTransition&&<LoginSessionScreen><SessionGate verified={success} displayName={displayName} message={success?"Panel hazırlanıyor…":message||"Giriş doğrulanıyor…"}/></LoginSessionScreen>}
      {!transitioning&&<header className="auth-header">
        <Link className="brand" href={homeHref}><BrandMark/><span>kurumsal<span className="brand-light">sinav.com</span></span></Link>
        <div className="header-actions"><ThemeToggle /><Link className="header-link" href="/"><UiIcon name="arrow-left"/> Ana sayfa</Link></div>
      </header>}
      {mfa?<MfaLogin {...mfa} onCancel={()=>setMfa(null)} onComplete={result=>{sessionStorage.setItem("kurumsal-auth-token",result.token);sessionStorage.setItem("kurumsal-auth-user",JSON.stringify(result.user));setDisplayName([result.user.firstName,result.user.lastName].filter(Boolean).join(" "));setSuccess(true);setMfa(null);setDestination(loginDestination(result.user.role));}}/>:<section className="auth-layout">
        <section className="login-card" data-login-type={selectedType}>
          {!transitioning&&<><Link href="/" className="login-brand"><BrandMark/><span>KurumsalSınav.com</span></Link>
          <h2>{registering ? "Bayi Üyelik Talebi" : "Giriş Yap"}</h2>

          {!registering && <div className="login-types">
            {loginTypes.filter(t=>t.id!=="parent").map((type) => <button className={`login-type ${selectedType === type.id ? "active" : ""} ${!type.available ? "unavailable" : ""}`} key={type.id} data-login-type={type.id} aria-pressed={selectedType===type.id} onPointerEnter={event=>{if(event.pointerType==="mouse")setPreviewType(type.id);}} onPointerLeave={()=>setPreviewType(null)} onFocus={event=>{if(event.currentTarget.matches(":focus-visible"))setPreviewType(type.id);}} onBlur={()=>setPreviewType(null)} onClick={() => {setPreviewType(null);selectType(type.id, type.available);}} type="button">
              <span className="login-type-icon"><UiIcon name={type.id==="dealer"?"book":type.id==="member"?"document":type.id==="admin"?"settings":type.id==="institution"?"school":type.id==="temporary"?"key-clock":"student"}/></span>
              <span className="login-type-copy"><strong>{type.title}</strong></span>
              <span className="login-type-arrow" aria-hidden="true"><UiIcon name="arrow-right"/></span>
            </button>)}
          </div>}
          </>}
          <div className="login-form-area">{!registering&&selectedType!=="temporary"&&selectedType!=="teacher"&&<GoogleLoginButton/>}
          {!transitioning&&selectedType&&!registering&&<div className="login-form-heading"><UiIcon name={typeIcon}/><h3>{loginTypes.find(type=>type.id===selectedType)?.title}</h3></div>}
          {!registering&&!selectedType&&<div className="login-form-prompt"><UiIcon name="key"/><h3>Giriş türünüzü seçin</h3><p>Hesabınıza uygun seçeneğe tıklayarak devam edin.</p></div>}
          {ownTransition?null:registering ? <form className="login-form registration-form" onSubmit={submitRegistration}>
            <label>Ad<div className="input-wrap"><input name="firstName" autoComplete="given-name" maxLength={80} required /></div></label>
            <label>Soyad<div className="input-wrap"><input name="lastName" autoComplete="family-name" maxLength={80} required /></div></label>

            <label>E-posta<div className="input-wrap"><input name="email" type="email" autoComplete="email" maxLength={254} required /></div></label>
            <label>Şifre <small>(en az 6 karakter)</small><PasswordField name="password" newPassword/></label>
            <HumanVerification key={attempt} action={registering?"register":"login"} onToken={setHumanToken}/><button className="button button-navy login-submit" type="submit" disabled={submitting}>{submitting ? "Gönderiliyor..." : "Üyelik talebi gönder"} <span><UiIcon name="arrow-right"/></span></button>
          </form> : selectedType === "student" ? <StudentPortal/> : selectedType === "temporary" ? <TemporaryLogin/> : selectedType ? <form key={selectedType} className="login-form" onSubmit={submitLogin}>{selectedType==="admin"&&<p className="field-help">Yalnızca sistem yöneticileri içindir.</p>}
            {selectedType==="institution"?<InstitutionLoginField initialValue={loginDraft.current.email} initialLegacy={loginDraft.current.legacy}/>:<label>E-posta<div className="input-wrap"><input name="email" type="email" autoComplete="username" placeholder="E-posta adresiniz" defaultValue={loginDraft.current.email} required /></div></label>}
            <label>Şifre<PasswordField pending={submitting} defaultValue={loginDraft.current.password} name="password" placeholder="Şifrenizi girin"/></label>
            {(selectedType==="dealer"||selectedType==="member")&&<Link href="/sifremi-unuttum">Şifremi unuttum</Link>}
            <HumanVerification key={attempt} action={registering?"register":"login"} onToken={setHumanToken}/><button className="button button-navy login-submit" type="submit" disabled={submitting}>{submitting ? "Giriş yapılıyor…" : "Giriş Yap"} <span><UiIcon name="arrow-right"/></span></button>
          </form> : null}
          {!transitioning&&<>{message && <p className={`login-message ${success ? "message-success" : "message-error"}`} role="status">{success ? "✓" : "!"} {message}</p>}
          {selectedType==="institution"&&<p className="field-help">Kurum giriş adresi bir kimliktir; posta kutusu olması gerekmez. Geçici şifrenizi yöneticinizden alın.</p>}
          {selectedType==="member"&&!registering&&<p className="member-signup-prompt"><strong>Hesabın yok mu?</strong><Link href="/uye-ol">Ücretsiz Üye Ol</Link></p>}
          {(selectedType==="dealer"||selectedType===null)&&<p className="login-help">{registering ? "Zaten hesabınız var?" : "Bayi olmak mı istiyorsunuz?"} <button type="button" className="auth-switch" onClick={() => { setRegistering(!registering); setMessage(""); setSuccess(false); }}>{registering ? "Giriş yapın" : "Bayi üyelik talebi"}</button></p>}
          {!registering && <p className="login-help">Girişle ilgili desteğe mi ihtiyacınız var? <Link href="/contact#contact-form">Bize ulaşın</Link></p>}

          {selectedType&&<p className="login-security-note"><UiIcon name="shield"/> Güvenli giriş</p>}
          </>}
          </div>
        </section>
        {!transitioning&&<LoginVisual type={visualType==='teacher'?'institution':visualType} featured/>}
      </section>}
      {!transitioning&&<footer className="auth-footer"><span>© 2026 kurumsalsinav.com · <ReleaseMark/></span><ConsentPreferences/></footer>}
    </main>
    </LoginStageContext.Provider>
  );
}
