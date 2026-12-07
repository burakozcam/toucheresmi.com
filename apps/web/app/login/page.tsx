"use client";
import {awaitWithSignal} from '../../lib/abortable';
import {markPanelPreparation} from '../../lib/panel-preparation';
import SessionGate from "../panel/session-gate";
import TemporaryLogin from "../temporary-login";
import MfaLogin, {type SecurityLogin} from "../mfa-login";
import {getHumanToken} from "../../lib/human-token";
import PasswordField from "../password-field";
import UiIcon from "../ui-icon";
import HumanVerification from "../human-verification";
import ReleaseMark from "../release-mark";

import Link from "next/link";
import {useRouter} from 'next/navigation';
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import ThemeToggle from "../theme-toggle";
import { API_URL } from "../../lib/api";

const loginTypes = [
  { id: "dealer", title: "Bayi Girişi", description: "Bayi hesabınızla giriş yapın", available: true, icon: "⌂" },
  { id: "admin", title: "Yönetici Girişi", description: "Sistem yönetici hesabınızla giriş yapın", available: true, icon: "⚙" },
  { id: "institution", title: "Kurum Girişi", description: "Okul veya kurum hesabınızla giriş yapın", available: false, icon: "▦" },
  { id: "member", title: "Üye Girişi", description: "PDF ve görsel araçlarına erişin.", available: true, icon: "document" },
  { id: "temporary", title: "Geçici Giriş", description: "Erişim kodunuzla giriş yapın", available: true, icon: "key-clock" },
  { id: "student", title: "Öğrenci Girişi", description: "Sınav sonuçlarınıza ulaşın", available: true, icon: "♙" },
  { id: "parent", title: "Veli Girişi", description: "Çocuğunuzun sonuçlarına ulaşın", available: true, icon: "♧" },
] as const;

type LoginType = (typeof loginTypes)[number]["id"];

export default function LoginPage() {
  const router=useRouter();

  const [mfa,setMfa]=useState<{challengeToken:string;setupRequired:boolean}|null>(null);
  const [humanToken,setHumanToken]=useState("");
  const [attempt,setAttempt]=useState(0);
  const [selectedType, setSelectedType] = useState<LoginType>("dealer");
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
    if(["student","parent","STUDENT","PARENT"].includes(type??"")){location.replace("/sonuclar#ogrenci-girisi");return;}
    if(type==="admin")setSelectedType("admin");
    if(type==="member")setSelectedType("member");
    if(type==="temporary"){setSelectedType("temporary");return;}
    const token=sessionStorage.getItem("kurumsal-auth-token");
    if(!token)return;
    void fetch(`${API_URL}/api/account`,{headers:{Authorization:`Bearer ${token}`},cache:"no-store"}).then(async response=>{
      if(!response.ok)return;
      const account=await response.json() as {role:string};
      const destination=account.role==="MEMBER"?"/araclar":account.role==="STUDENT"||account.role==="PARENT"?"/sonuclarim":"/panel";
      if(destination==="/panel")markPanelPreparation();
      router.replace(destination);
    }).catch(()=>{});
  },[]);

  function selectType(type: LoginType, available: boolean) {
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
          email: form.get("email"),
          password: form.get("password"),
          role: selectedType === "admin" ? "SUPER_ADMIN" : selectedType === "member" ? "MEMBER" : selectedType === "student" ? "STUDENT" : selectedType === "parent" ? "PARENT" : "DEALER",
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
      setSuccess(true);
      setMessage("Giriş başarılı. Yönetim paneline yönlendiriliyorsunuz...");
      setDestination(result.user!.role==="MEMBER"?"/araclar":result.user!.role === "STUDENT" || result.user!.role === "PARENT" ? "/sonuclarim" : "/panel");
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
          phone: form.get("phone"),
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

  const transitioning=!registering&&(submitting||success&&!!destination);
  if(mfa)return <main className="auth-page"><header className="auth-header"><Link className="brand" href="/"><span className="brand-mark">K</span>Kurumsal Sınav</Link><ThemeToggle/></header><MfaLogin {...mfa} onCancel={()=>setMfa(null)} onComplete={result=>{sessionStorage.setItem("kurumsal-auth-token",result.token);sessionStorage.setItem("kurumsal-auth-user",JSON.stringify(result.user));setSuccess(true);setMfa(null);setDestination("/panel");}}/></main>;

  return (
    <>
    {transitioning&&<div className="panel-session-screen login-session-overlay"><SessionGate verified={false} message={success?"Panel hazırlanıyor…":"Giriş doğrulanıyor…"}/></div>}
    <main className="auth-page login-page" inert={transitioning} aria-hidden={transitioning||undefined}>
      <div className="login-ambient" aria-hidden="true"><span className="login-ambient-one" /><span className="login-ambient-two" /><span className="login-ambient-three" /></div>
      <header className="auth-header">
        <Link className="brand" href={homeHref}><span className="brand-mark">K</span><span>kurumsal<span className="brand-light">sinav.com</span></span></Link>
        <div className="header-actions"><ThemeToggle /><Link className="header-link" href="/"><UiIcon name="arrow-left"/> Ana sayfa</Link></div>
      </header>
      <section className="auth-layout">
        <div className="auth-aside">
          <div className="auth-aside-icon">K</div>
          <p className="hero-tag">KURUMSAL SINAV PLATFORMU</p>
          <h1>Tek yerden yönetin,<br /><span>güvenle değerlendirin.</span></h1>
          <p>Optik sınav süreçlerinize devam etmek için hesabınızla giriş yapın.</p>
          <div className="aside-decoration"><span><UiIcon name="tick"/></span> Güvenli oturum <i /> <span>▤</span> Kolay yönetim</div>
        </div>
        <section className="login-card" data-login-type={selectedType}>
          <p className="hero-tag">{registering ? "YENİ HESAP" : "HOŞ GELDİNİZ"}</p>
          <h2>{registering ? "Bayi üyelik talebi oluşturun" : selectedType==="member"?"Üye hesabınıza giriş yapın":"Hesabınıza giriş yapın"}</h2>
          <p className="login-subtitle">{registering ? "Bayi hesabınız için bilgileriniz yönetici onayına gönderilir." : selectedType==="member"?"PDF ve görsel araçlarını kullanmaya devam edin.":"Devam etmek için giriş türünüzü seçin."}</p>
          {!registering && <div className="login-types">
            {loginTypes.filter(t=>!["admin","parent"].includes(t.id)).map((type) => <button className={`login-type ${selectedType === type.id ? "active" : ""} ${!type.available ? "unavailable" : ""}`} key={type.id} data-login-type={type.id} aria-pressed={selectedType===type.id} onClick={() => type.id==="student" ? location.assign("/sonuclar") : selectType(type.id, type.available)} type="button">
              <span className="login-type-icon"><UiIcon name={type.id==="dealer"?"book":type.id==="member"?"document":type.id==="admin"?"settings":type.id==="institution"?"school":type.id==="temporary"?"key-clock":"student"}/></span>
              <span className="login-type-copy"><strong>{type.title}</strong><small>{type.description}</small></span>
              <span className="login-type-arrow">{selectedType === type.id ? "●" : "○"}</span>
            </button>)}
          </div>}
          {registering ? <form className="login-form registration-form" onSubmit={submitRegistration}>
            <label>Ad<div className="input-wrap"><input name="firstName" autoComplete="given-name" maxLength={80} required /></div></label>
            <label>Soyad<div className="input-wrap"><input name="lastName" autoComplete="family-name" maxLength={80} required /></div></label>
            <label>Telefon<div className="input-wrap"><input name="phone" type="tel" autoComplete="tel" minLength={7} maxLength={30} required /></div></label>
            <label>E-posta<div className="input-wrap"><input name="email" type="email" autoComplete="email" maxLength={254} required /></div></label>
            <label>Şifre <small>(en az 15 karakter)</small><PasswordField name="password" newPassword/></label>
            <HumanVerification key={attempt} action={registering?"register":"login"} onToken={setHumanToken}/><button className="button button-navy login-submit" type="submit" disabled={submitting}>{submitting ? "Gönderiliyor..." : "Üyelik talebi gönder"} <span><UiIcon name="arrow-right"/></span></button>
          </form> : selectedType === "temporary" ? <TemporaryLogin/> : selectedType === "admin" ? null : selectedType !== "institution" ? <form className="login-form" onSubmit={submitLogin}>
            <label>E-posta<div className="input-wrap"><span>✉</span><input name="email" type="email" autoComplete="username" placeholder="E-posta adresiniz" required /></div></label>
            <label>Şifre<PasswordField pending={submitting} name="password" placeholder="Şifrenizi girin"/></label>
            {(selectedType==="dealer"||selectedType==="member")&&<Link href="/sifremi-unuttum">Şifremi unuttum</Link>}
            <HumanVerification key={attempt} action={registering?"register":"login"} onToken={setHumanToken}/><button className="button button-navy login-submit" type="submit" disabled={submitting}>{submitting ? "Giriş yapılıyor…" : "Giriş Yap"} <span><UiIcon name="arrow-right"/></span></button>
          </form> : <div className="inactive-panel"><span>i</span><p>Bu giriş türü şu anda kullanıma kapalı. Erişim için sistem yöneticisine başvurun.</p></div>}
          {message && <p className={`login-message ${success ? "message-success" : "message-error"}`} role="status">{success ? "✓" : "!"} {message}</p>}
          <p className="field-help">Öğrenci ve veli hesaplarını kurumunuzun bayisi oluşturur; ilk şifrenizi verilen davet bağlantısından belirleyin.</p>
          {selectedType==="member"&&!registering&&<p className="member-signup-prompt"><strong>Hesabın yok mu?</strong><Link href="/uye-ol">Ücretsiz Üye Ol</Link></p>}
          {selectedType!=="temporary"&&selectedType!=="member"&&<p className="login-help">{registering ? "Zaten hesabınız var?" : "Bayi olmak mı istiyorsunuz?"} <button type="button" className="auth-switch" onClick={() => { setRegistering(!registering); setMessage(""); setSuccess(false); }}>{registering ? "Giriş yapın" : "Bayi üyelik talebi"}</button></p>}
          {!registering && <p className="login-help">Girişle ilgili desteğe mi ihtiyacınız var? <Link href="/contact#contact-form">Bize ulaşın</Link></p>}
          <div className="admin-login-area"><button type="button" className="button button-quiet" onClick={()=>{setRegistering(false);selectType("admin",true);}}>⚙ Yönetici Girişi</button><p className="field-help">Yalnızca sistem yöneticileri içindir.</p>{selectedType==="admin"&&!registering&&<form className="login-form" onSubmit={submitLogin}>
            <label>E-posta<div className="input-wrap"><span>✉</span><input name="email" type="email" autoComplete="username" placeholder="E-posta adresiniz" required /></div></label>
            <label>Şifre<PasswordField pending={submitting} name="password" placeholder="Şifrenizi girin"/></label>
            <HumanVerification key={attempt} action={registering?"register":"login"} onToken={setHumanToken}/><button className="button button-navy login-submit" type="submit" disabled={submitting}>{submitting ? "Giriş yapılıyor…" : "Giriş Yap"} <span><UiIcon name="arrow-right"/></span></button>
          </form>}</div>
        </section>
      </section>
      <footer className="auth-footer">© 2026 kurumsalsinav.com · <ReleaseMark/> <span>Ölçün. Değerlendirin. Geliştirin.</span></footer>
    </main>
    </>
  );
}
