"use client";
import {modalKeyboard} from "../lib/modal-keyboard";
import BrandMark from "./brand-mark";
import Link from "next/link";
import {useEffect,useRef,useState,type FormEvent} from "react";
import PdfEditor from "./pdf-duzenleyici/editor";
import EmailPreferences from './email-preferences';
import PasswordField from "./password-field";
import HumanVerification from "./human-verification";
import UiIcon from "./ui-icon";
import ThemeToggle from "./theme-toggle";
import {API_URL} from "../lib/api";
import {getHumanToken} from "../lib/human-token";

type Account={id:string;email:string;firstName:string;lastName:string;phone:string|null;avatar:string|null;role:string;emailVerifiedAt:string|null};
const rolesWithTools=new Set(["MEMBER","DEALER","STUDENT","SCHOOL_ADMIN","SUPER_ADMIN"]);

export default function ToolsDashboard({showHeader=true}:{showHeader?:boolean}){
  const accessDialog=useRef<HTMLDialogElement>(null);
  const [sessionKind,setSessionKind]=useState<'account'|'portal'>('account');
  const [token,setToken]=useState(""),[account,setAccount]=useState<Account|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[notice,setNotice]=useState(""),[accessChoice,setAccessChoice]=useState(false),[accountOpen,setAccountOpen]=useState(false),[busy,setBusy]=useState(false);
  const [profile,setProfile]=useState({firstName:"",lastName:"",email:"",phone:"",avatar:null as string|null});
  const [currentPassword,setCurrentPassword]=useState(""),[newPassword,setNewPassword]=useState(""),[humanToken,setHumanToken]=useState(""),[humanAttempt,setHumanAttempt]=useState(0);
  useEffect(()=>{
    let active=true;const saved=sessionStorage.getItem("kurumsal-auth-token");
    if(!saved){
      const portal=sessionStorage.getItem('kurumsal-student-portal-token');
      if(!portal){setLoading(false);return;}
      void fetch(`${API_URL}/api/student-portal/session`,{headers:{Authorization:`Bearer ${portal}`},cache:'no-store',signal:AbortSignal.timeout(15000)}).then(async r=>{if(!r.ok)throw Error('Öğrenci oturumu doğrulanamadı. Sonuçlar ekranından yeniden giriş yapın.');await r.json();if(active){setSessionKind('portal');setToken(portal);}}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});
      return()=>{active=false;};
    }
    void fetch(`${API_URL}/api/account`,{headers:{Authorization:`Bearer ${saved}`},cache:"no-store",signal:AbortSignal.timeout(15000)}).then(async response=>{
      if(!response.ok)throw new Error(response.status===401?"Oturum doğrulanamadı. Yeniden giriş yapın.":"Hesap bilgileri alınamadı.");
      return await response.json() as Account;
    }).then(data=>{
      if(!active)return;
      if(!rolesWithTools.has(data.role)){setError("Bu hesap türü PDF ve görsel araçlarını kullanamaz. Uygun hesapla giriş yapın.");setLoading(false);return;}
      setToken(saved);setAccount(data);setProfile({firstName:data.firstName,lastName:data.lastName,email:data.email,phone:data.phone??"",avatar:data.avatar??null});
      sessionStorage.setItem("kurumsal-auth-user",JSON.stringify(data));
    }).catch(e=>{if(active)setError(e instanceof Error?e.message:"Oturum doğrulanamadı.");}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[]);

  useEffect(()=>{if(accessChoice&&!accessDialog.current?.open)accessDialog.current?.showModal();else if(!accessChoice&&accessDialog.current?.open)accessDialog.current.close()},[accessChoice]);

  async function saveProfile(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!token)return;setBusy(true);setError("");setNotice("");
    try{
      const response=await fetch(`${API_URL}/api/account`,{method:"PATCH",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify(profile)});
      const result=await response.json() as Account&{error?:string};if(!response.ok)throw new Error(result.error??"Profil güncellenemedi.");
      setAccount(result);setProfile({firstName:result.firstName,lastName:result.lastName,email:result.email,phone:result.phone??"",avatar:result.avatar??null});setNotice("Profil bilgileri güncellendi.");
      sessionStorage.setItem("kurumsal-auth-user",JSON.stringify(result));
    }catch(e){setError(e instanceof Error?e.message:"Profil güncellenemedi.");}
    finally{setBusy(false);}
  }

  async function changePassword(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!token||busy)return;setBusy(true);setError("");setNotice("");
    try{
      const verified=await getHumanToken("password",humanToken);
      const response=await fetch(`${API_URL}/api/account/password`,{method:"PATCH",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify({currentPassword,newPassword,humanToken:verified})});
      const result=await response.json() as {error?:string;token?:string;user?:Account};if(!response.ok||!result.token||!result.user)throw new Error(result.error??"Şifre güncellenemedi.");
      sessionStorage.setItem("kurumsal-auth-token",result.token);sessionStorage.setItem("kurumsal-auth-user",JSON.stringify(result.user));
      setToken(result.token);setAccount(result.user);setCurrentPassword("");setNewPassword("");setNotice("Şifren güncellendi. Diğer oturumların sonlandırıldı.");
    }catch(e){setError(e instanceof Error?e.message:"Şifre güncellenemedi.");}
    finally{setBusy(false);setHumanToken("");setHumanAttempt(value=>value+1);}
  }

  async function logout(){
    if(busy)return;setBusy(true);setError("");setNotice("");
    try{
      if(token&&sessionKind==="account"){const response=await fetch(`${API_URL}/api/security/logout`,{method:"POST",headers:{Authorization:`Bearer ${token}`},credentials:"include"});if(!response.ok&&response.status!==401)throw new Error("Sunucu oturumu sonlandırılamadı. Yeniden deneyin.");}
      const cookieResponse=await fetch("/api/tool-session",{method:"DELETE"});if(!cookieResponse.ok)throw new Error("Araç oturumu temizlenemedi. Yeniden deneyin.");
      for(const key of ["kurumsal-auth-token","kurumsal-auth-user","kurumsal-admin-session","kurumsal-student-portal-token"])sessionStorage.removeItem(key);
      location.assign("/");
    }catch(e){setError(e instanceof Error?e.message:"Oturum sonlandırılamadı.");setBusy(false);}
  }

  const header=showHeader?<header className="tools-dashboard-header"><Link href="/" className="brand" aria-label="KurumsalSınav ana sayfa"><BrandMark/><span>kurumsal<span className="brand-light">sinav.com</span></span></Link><div><ThemeToggle/>{account?.role==="MEMBER"&&<button type="button" className="button button-quiet" aria-expanded={accountOpen} onClick={()=>setAccountOpen(value=>!value)}>Hesabım</button>}{token&&<button type="button" className="button button-quiet" disabled={busy} onClick={()=>void logout()}>{busy?"İşleniyor…":"Çıkış"}</button>}</div></header>:null;

  return <main className="tools-dashboard">
    {header}
    {accountOpen&&account&&account.role==="MEMBER"&&<section className="tools-account-panel" aria-label="Hesap ayarları">
      <button type="button" className="button button-quiet tools-account-close" onClick={()=>setAccountOpen(false)}>Kapat</button>
      <h2>Hesabım</h2><p>{account.email} · E-posta doğrulandı</p>
      <form onSubmit={saveProfile}><h3>Profil bilgileri</h3><div className="tools-profile-grid"><label>Ad<input autoComplete="given-name" required minLength={2} maxLength={80} value={profile.firstName} onChange={event=>setProfile(value=>({...value,firstName:event.target.value}))}/></label><label>Soyad<input autoComplete="family-name" required minLength={2} maxLength={80} value={profile.lastName} onChange={event=>setProfile(value=>({...value,lastName:event.target.value}))}/></label><label>Telefon (isteğe bağlı)<input autoComplete="tel" maxLength={30} value={profile.phone} onChange={event=>setProfile(value=>({...value,phone:event.target.value}))}/></label></div><button className="button button-quiet" disabled={busy}>Profili kaydet</button></form>
      <form onSubmit={changePassword}><h3>Şifre değiştir</h3><label>Mevcut şifre<PasswordField name="currentPassword" autoComplete="current-password" required value={currentPassword} onChange={event=>setCurrentPassword(event.target.value)}/></label><label>Yeni şifre<PasswordField name="newPassword" autoComplete="new-password" newPassword required value={newPassword} onChange={event=>setNewPassword(event.target.value)}/></label><HumanVerification key={humanAttempt} action="password" onToken={setHumanToken}/><button className="button button-navy" disabled={busy||newPassword.length<6}>{busy?"Kaydediliyor…":"Şifreyi güncelle"}</button></form>
      <EmailPreferences token={token}/>
    </section>}
    <section className="tools-dashboard-title"><p className="hero-tag">ARAÇ KÜTÜPHANESİ</p><h1>Dosyan için doğru araç.</h1><p>Ne yapmak istediğini seç; dosyanı cihazında düzenleyip indir.</p>{account&&<p className="tools-account-greeting">{account.firstName} {account.lastName} · {account.role==="MEMBER"?"Üye":account.role==="STUDENT"?"Öğrenci":account.role==="DEALER"?"Bayi":"Hesap"}</p>}</section>
    {error&&<p className="notice error" role="alert">{error}</p>}{notice&&<p className="notice success" role="status">{notice}</p>}
    {loading?<p role="status">Oturum bilgileri kontrol ediliyor…</p>:<PdfEditor sessionKind={sessionKind} token={token||undefined} catalogOnly={!token} onRequestAccess={()=>{if(!error)setAccessChoice(true);}}/>}
    <section className="ks-feature-tools"><h2>Sınav ve çalışma araçları</h2><nav className="ks-role-paths"><Link href="/sinav-degerlendir"><strong>Sınav değerlendirme</strong><span>Optik dosyadan sonuçlara</span></Link><Link href="/calisma-plani"><strong>Öğrenci çalışma planı</strong><span>Haftanı ve derslerini düzenle</span></Link><Link href="/sinav-takvimi"><strong>Öğretmen ve sınav takvimi</strong><span>Yaklaşan sınavları incele</span></Link></nav></section><footer className="tools-dashboard-footer"><Link href="/">Ana sayfa</Link><span>Dosyalarını yalnızca ihtiyacın olan araçla aç.</span></footer>
    {accessChoice&&<dialog onKeyDown={modalKeyboard} ref={accessDialog} className="tools-access-dialog" aria-labelledby="tools-access-title" onClose={()=>setAccessChoice(false)}><button type="button" className="button button-quiet tools-access-close" aria-label="Kapat" onClick={()=>accessDialog.current?.close()}>×</button><p className="hero-tag">ARAÇ ERİŞİMİ</p><h2 id="tools-access-title">Nasıl devam etmek istersin?</h2><p>Araçları kullanmak için uygun hesapla giriş yap.</p><nav aria-label="Hesap türü seçimi"><Link href="/login">Bayi hesabımla devam et</Link><Link href="/sonuclar#ogrenci-girisi">Öğrenci hesabımla devam et</Link><Link href="/login?type=member">Üye Girişi</Link><Link href="/uye-ol">Ücretsiz Üye Ol</Link></nav></dialog>}
  </main>;
}
