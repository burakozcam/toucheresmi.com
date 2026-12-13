"use client";
import {Illustration} from '../experience';
import Link from "next/link";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {API_URL} from "../../lib/api";
import PasswordField from "../password-field";
export default function RecoveryPage(){
 const [stage,setStage]=useState<"email"|"code"|"password"|"done">("email"),[email,setEmail]=useState(""),[id,setId]=useState(""),[grant,setGrant]=useState(""),[expires,setExpires]=useState(0),[resend,setResend]=useState(0),[now,setNow]=useState(Date.now()),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{const q=new URLSearchParams(location.search),request=q.get("request"),until=Date.parse(q.get("expires")||"");if(request&&/^[\da-f-]{36}$/i.test(request)){setId(request);setExpires(Number.isFinite(until)?until:0);setStage("code");history.replaceState(null,"","/sifremi-unuttum");}const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[]);
 useEffect(()=>{heading.current?.focus();},[stage]);
 const seconds=Math.max(0,Math.ceil((expires-now)/1000)),retry=Math.max(0,Math.ceil((resend-now)/1000));
 async function call(path:string,body:object){const r=await fetch(`${API_URL}/api/auth/recovery/${path}`,{method:"POST",cache:"no-store",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw Error(d.error||"İşlem tamamlanamadı.");return d;}
 async function send(){const d=await call("request",{email});setId(d.requestId);setGrant("");setExpires(Date.parse(d.expiresAt));setResend(Date.parse(d.resendAt));setNotice(d.message);setStage("code");}
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const form=e.currentTarget,values=new FormData(form);setBusy(true);setError("");try{
 if(stage==="email")await send();
 if(stage==="code"){const d=await call("verify",{requestId:id,code:String(values.get("code"))});setGrant(d.grant);setNotice("Kod doğrulandı. Yeni şifrenizi belirleyin; izin en fazla 5 dakika ve kodun kalan süresi kadar geçerlidir.");setStage("password");}
 if(stage==="password"){if(values.get("newPassword")!==values.get("repeatPassword"))throw Error("Yeni şifreler eşleşmiyor.");const d=await call("complete",{requestId:id,grant,newPassword:values.get("newPassword")});setGrant("");form.reset();setNotice(d.message);setStage("done");}
 }catch(e){setError(e instanceof Error?e.message:"Sunucuya ulaşılamadı.");}finally{setBusy(false);}}
 return <main className="recovery-page"><section className="recovery-card"><Link className="recovery-brand" href="/"><img src="/favicon.svg" width="42" height="42" alt=""/>KurumsalSınav</Link><p className="hero-tag">HESAP KURTARMA</p><div className="ks-route-intro"><div><h1 ref={heading} tabIndex={-1}>{stage==="email"?"Şifremi unuttum":stage==="code"?"Doğrulama kodunu girin":stage==="password"?"Yeni şifrenizi belirleyin":"Şifreniz değiştirildi"}</h1></div><Illustration name="institution"/></div>{stage==="email"&&<p>Kayıtlı bayi veya doğrulanmış üye e-posta adresinizi yazın. Bu işlem mevcut şifrenizi veya oturumunuzu değiştirmez.</p>}
 {notice&&<p role="status" className="recovery-notice">{notice}</p>}{error&&<p role="alert" className="notice error">{error}</p>}
 {stage!=="done"&&<form onSubmit={submit} key={stage} aria-busy={busy}>{stage==="email"?<label>E-posta<input name="email" type="email" autoComplete="email" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} required/></label>:stage==="code"?<><label>6 haneli doğrulama kodu<input className="recovery-code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} minLength={6} required aria-describedby="code-help"/></label><p id="code-help">Kodu tek alana yapıştırabilirsiniz. Beş yanlış denemede yeni kod gerekir.</p><p>{expires?(seconds?`Kalan süre: ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,"0")}`:"Kodun süresi doldu. Yeni kod isteyin."):"Kod, talep anından itibaren 10 dakika geçerlidir."}</p></>:<><label>Yeni şifre<PasswordField name="newPassword" newPassword/></label><label>Yeni şifreyi tekrar girin<PasswordField name="repeatPassword" newPassword/></label></>}
 <button className="button button-navy" disabled={busy||(stage==="code"&&!!expires&&!seconds)}>{busy?"İşleniyor…":stage==="email"?"Doğrulama kodu iste":stage==="code"?"Kodu doğrula":"Yeni şifreyi kaydet"}</button></form>}
 {stage==="code"&&<button className="button button-quiet" disabled={busy||retry>0} onClick={async()=>{setError("");if(!email){setStage("email");setNotice("");return;}setBusy(true);try{await send();}catch(e){setError(e instanceof Error?e.message:"Gönderim tamamlanamadı.");}finally{setBusy(false);}}}>{retry?`Yeniden gönderme: ${retry} sn`:email?"Kodu yeniden iste":"E-posta ile yeni kod iste"}</button>}
 <p><Link href="/login">Giriş ekranına dön</Link></p><small>Şifre kurtarma panel oturumu açmaz. Varsa iki aşamalı doğrulamanız sonraki girişte korunur.</small></section></main>;
}
