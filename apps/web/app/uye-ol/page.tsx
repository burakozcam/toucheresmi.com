"use client";
import {Illustration} from '../experience';
import BrandMark from "../brand-mark";

import Link from "next/link";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {API_URL} from "../../lib/api";
import {getHumanToken} from "../../lib/human-token";
import HumanVerification from "../human-verification";
import PasswordField from "../password-field";
import ThemeToggle from "../theme-toggle";

type Stage="details"|"code"|"password";
type Challenge={id:string;email:string;firstName:string;lastName:string;expiresAt:number;resendAt:number};

export default function MemberSignupPage(){
  const [marketingOptIn,setMarketingOptIn]=useState(false),[adultConfirmed,setAdultConfirmed]=useState(false);
  const [stage,setStage]=useState<Stage>("details"),[firstName,setFirstName]=useState(""),[lastName,setLastName]=useState(""),[email,setEmail]=useState(""),[code,setCode]=useState(""),[grant,setGrant]=useState(""),[challenge,setChallenge]=useState<Challenge|null>(null),[humanToken,setHumanToken]=useState(""),[attempt,setAttempt]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[now,setNow]=useState(Date.now());
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{const timer=window.setInterval(()=>setNow(Date.now()),1000);return()=>window.clearInterval(timer);},[]);
  useEffect(()=>{heading.current?.focus();},[stage]);
  const seconds=challenge?Math.max(0,Math.ceil((challenge.expiresAt-now)/1000)):0;
  const resendSeconds=challenge?Math.max(0,Math.ceil((challenge.resendAt-now)/1000)):0;

  async function call(path:string,body:object){
    const response=await fetch(`${API_URL}/api/auth/member-registration/${path}`,{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    if(response.status===204)return null;
    const result=await response.json() as {error?:string;message?:string;challengeId?:string;expiresAt?:string;resendAt?:string;grant?:string;token?:string;user?:{id:string;email:string;firstName:string;lastName:string;role:string}};
    if(!response.ok)throw new Error(result.error??"İşlem tamamlanamadı.");
    return result;
  }

  async function sendCode(){
    const human=await getHumanToken("register",humanToken);
    const result=await call("request",{firstName,lastName,email,humanToken:human});
    if(!result?.challengeId||!result.expiresAt||!result.resendAt)throw new Error("Doğrulama isteği tamamlanamadı.");
    setChallenge({id:result.challengeId,email:email.trim().toLowerCase(),firstName:firstName.trim(),lastName:lastName.trim(),expiresAt:Date.parse(result.expiresAt),resendAt:Date.parse(result.resendAt)});
    setCode("");setGrant("");setNotice(result.message??"Doğrulama kodu e-posta adresine gönderildi.");setStage("code");
  }

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(busy)return;setBusy(true);setError("");setNotice("");
    try{
      if(stage==="details"){await sendCode();return;}
      if(!challenge)throw new Error("Kayıt adımı geçersiz. Bilgilerini yeniden gir.");
      if(stage==="code"){
        const result=await call("verify",{challengeId:challenge.id,code});
        if(!result?.grant)throw new Error("E-posta doğrulaması tamamlanamadı.");
        setGrant(result.grant);setNotice(result.message??"E-posta adresi doğrulandı. Şifreni belirleyebilirsin.");setStage("password");return;
      }
      const form=new FormData(event.currentTarget),password=String(form.get("password")??""),confirmation=String(form.get("confirmation")??"");
      if(password!==confirmation)throw new Error("Şifreler eşleşmiyor.");
      const result=await call("complete",{challengeId:challenge.id,grant,password,marketingOptIn,adultConfirmed});
      if(!result?.token||!result.user||result.user.role!=="MEMBER")throw new Error("Hesap oluşturuldu ancak oturum başlatılamadı. Giriş ekranından devam edin.");
      sessionStorage.setItem("kurumsal-auth-token",result.token);sessionStorage.setItem("kurumsal-auth-user",JSON.stringify(result.user));location.assign("/araclar");
    }catch(cause){setError(cause instanceof Error?cause.message:"İşlem tamamlanamadı. Yeniden deneyin.");}
    finally{setBusy(false);setHumanToken("");if(stage==="details")setAttempt(value=>value+1);}
  }

  async function changeDetails(){
    if(busy)return;setBusy(true);setError("");
    try{if(challenge)await call("cancel",{challengeId:challenge.id});setChallenge(null);setCode("");setGrant("");setNotice("");setStage("details");}
    catch(cause){setError(cause instanceof Error?cause.message:"Önceki doğrulama isteği iptal edilemedi.");}
    finally{setBusy(false);}
  }

  async function resend(){
    if(busy||resendSeconds>0||!challenge)return;setBusy(true);setError("");setNotice("");
    try{await sendCode();}
    catch(cause){setError(cause instanceof Error?cause.message:"Yeni kod gönderilemedi.");}
    finally{setBusy(false);setHumanToken("");setAttempt(value=>value+1);}
  }

  const title=stage==="details"?"Ücretsiz üye hesabı oluştur":stage==="code"?"E-postanı doğrula":"Şifreni belirle";
  return <main className="member-signup-page">
    <header className="member-signup-header"><Link className="brand" href="/"><BrandMark/><span>kurumsal<span className="brand-light">sinav.com</span></span></Link><ThemeToggle/></header>
    <section className="member-signup-card">
      <div className="member-signup-icon" aria-hidden="true">✦</div><p className="hero-tag">ÖĞRENCİ ARAÇLARI ÜYELİĞİ · {stage==="details"?"1 / 3":stage==="code"?"2 / 3":"3 / 3"}</p>
      <div className="ks-route-intro"><div><h1 ref={heading} tabIndex={-1}>{title}</h1></div><Illustration name="study"/></div>
      <p className="member-signup-intro">{stage==="details"?"PDF ve görsel araçlarına erişmek için e-posta adresini doğrula. Üyelik ücretsizdir.":stage==="code"?`6 haneli kodu ${challenge?.email??""} adresine gönderdik.`:"E-posta adresin doğrulandı. Hesabın için güçlü bir şifre belirle."}</p>
      {notice&&<p className="member-signup-notice" role="status">{notice}</p>}
      {error&&<p className="notice error" role="alert">{error}</p>}
      <form className="member-signup-form" onSubmit={submit} key={stage} aria-busy={busy}>
        {stage==="details"&&<>
          <div className="member-signup-fields"><label>Ad<input autoComplete="given-name" maxLength={80} minLength={2} required value={firstName} onChange={event=>setFirstName(event.target.value)}/></label><label>Soyad<input autoComplete="family-name" maxLength={80} minLength={2} required value={lastName} onChange={event=>setLastName(event.target.value)}/></label></div>
          <label>E-posta<input type="email" autoComplete="email" maxLength={254} required value={email} onChange={event=>setEmail(event.target.value)}/></label>
          <HumanVerification key={attempt} action="register" onToken={setHumanToken}/>
          <button className="button button-navy" disabled={busy}>{busy?"Kod gönderiliyor…":"E-postama doğrulama kodu gönder"}</button>
        </>}
        {stage==="code"&&<>
          <label>6 haneli doğrulama kodu<input className="member-signup-code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} minLength={6} required value={code} onChange={event=>setCode(event.target.value.replace(/\D/g,"").slice(0,6))}/></label>
          <p className="member-signup-countdown">{seconds?`Kodun geçerlilik süresi: ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,"0")}`:"Kodun süresi doldu. Yeni kod iste."}</p>
          <button className="button button-navy" disabled={busy||!seconds}>{busy?"Doğrulanıyor…":"E-postayı doğrula"}</button>
          <div className="member-signup-resend-verification"><p>Yeni kod istemek için güvenlik doğrulaması:</p><HumanVerification key={`resend-${attempt}`} action="register" onToken={setHumanToken}/></div>
          <button type="button" className="button button-quiet" onClick={()=>void resend()} disabled={busy||resendSeconds>0}>{resendSeconds?`Yeni kod için ${resendSeconds} sn bekle`:"Yeni doğrulama kodu gönder"}</button>
          <button type="button" className="member-signup-text-button" onClick={()=>void changeDetails()} disabled={busy}>E-posta veya ad bilgilerini değiştir</button>
        </>}
        {stage==="password"&&<>
          <label>Yeni şifre<PasswordField name="password" autoComplete="new-password" newPassword required/></label>
          <label>Yeni şifreyi tekrar girin<PasswordField name="confirmation" autoComplete="new-password" newPassword required/></label>
          <p className="member-signup-countdown">En az 6 karakter kullan; yaygın şifrelerden kaçın.</p>
          <p className="field-help">Hesap oluşturarak <Link href="/kullanim-kosullari" target="_blank">Kullanım Koşulları’nı</Link> kabul etmiş olursunuz. Kişisel verilerinizin nasıl işlendiği hakkında <Link href="/verilerinizin-guvenligi#aydinlatma" target="_blank">KVKK ve veri işleme bilgilendirmesini</Link> inceleyebilirsiniz.</p>
          <label className="checkbox-row"><input data-help-id="member-marketing-choice" type="checkbox" checked={marketingOptIn} onChange={e=>setMarketingOptIn(e.target.checked)}/>KurumsalSınav’ın yenilikleri, duyuruları ve kampanyaları hakkında e-posta almak istiyorum. (İsteğe bağlı)</label>
          {marketingOptIn&&<label className="checkbox-row"><input data-help-id="member-marketing-adult" type="checkbox" required checked={adultConfirmed} onChange={e=>setAdultConfirmed(e.target.checked)}/>18 yaşını doldurdum. İznimi Hesabım bölümünden geri alabilirim.</label>}
          <button className="button button-navy" disabled={busy}>{busy?"Hesap oluşturuluyor…":"Ücretsiz hesabımı oluştur"}</button>
          <button type="button" className="member-signup-text-button" onClick={async()=>{if(!challenge)return;setBusy(true);setError("");try{await call("cancel",{challengeId:challenge.id});setChallenge(null);setGrant("");setStage("details");}catch(cause){setError(cause instanceof Error?cause.message:"Kayıt iptal edilemedi.");}finally{setBusy(false);}}} disabled={busy}>Baştan başla</button>
        </>}
      </form>
      <p className="member-signup-footer">Zaten hesabın var mı? <Link href="/login?type=member">Üye girişi</Link></p>
      <small className="member-signup-privacy">Doğrulama kodu 10 dakika geçerlidir ve en fazla 5 kez denenebilir. Kod gelmezse gereksiz e-posta klasörünü kontrol et.</small>
    </section>
  </main>;
}
