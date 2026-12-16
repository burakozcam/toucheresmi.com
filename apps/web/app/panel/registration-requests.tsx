"use client";
import ActionButton from "./action-button";
import HumanVerification from "../human-verification";
import {getHumanToken} from "../../lib/human-token";
import PasswordField from "../password-field";
import CriticalConfirmation from "./critical-confirmation";
import Link from "next/link";

import { useCallback, useEffect, useState, useRef } from "react";
import type { FormEvent } from "react";
import AuditLogManagement from "./audit-log-management";
import PasswordOperations from "./password-operations";
import CreateUser from "./create-user";
import { API_URL } from "../../lib/api";

type Registration = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
};

type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  active: boolean;
  role: string;
  dealerId:string|null;
  formerDealerId:string|null;
  dealer?:{id:string;name:string;active:boolean}|null;
  createdAt: string;
  lastLoginAt: string | null;
};

type MemberRow = {
  id: string;
  kind: "request" | "user";
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED" | "INACTIVE";
  createdAt: string;
  lastLoginAt?: string | null;
  role?:string;
};
type DealerOption={id:string;name:string;active:boolean;canCreateSchool:boolean;canEditSchool:boolean;canEvaluate:boolean;canDeleteResult:boolean;canEditResult:boolean;canReevaluate:boolean;canExport:boolean;restrictedRegions:boolean;regions?:Array<{publisherId:string|null;city:string|null;district:string|null}>;capabilityOverrides?:Record<string,boolean>|null};

export default function RegistrationRequests({ token,pendingOnly=false,initialUserId="" }: { token: string;pendingOnly?:boolean;initialUserId?:string }) {
  const [mailRevision,setMailRevision]=useState(0);
  const [selected,setSelected]=useState<string[]>([]),[bulkPreview,setBulkPreview]=useState<{kind:'delete'|'disable';rows:User[]}|null>(null),[bulkBusy,setBulkBusy]=useState(false);const bulkLock=useRef(false);
  useEffect(()=>{setSelected([]);setBulkPreview(null)},[token]);
  async function applyBulk(){if(!bulkPreview||bulkLock.current)return;bulkLock.current=true;setBulkBusy(true);setError('');setNotice('');const failures:string[]=[];let success=0;try{for(const user of bulkPreview.rows){try{const r=await fetch(API_URL+'/api/admin/users/'+encodeURIComponent(user.id)+(bulkPreview.kind==='disable'?'/status':''),{method:bulkPreview.kind==='disable'?'PATCH':'DELETE',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},...(bulkPreview.kind==='disable'?{body:JSON.stringify({active:false})}:{})});if(!r.ok)throw Error((await r.json()).error??'İşlem tamamlanamadı.');success++}catch(e){failures.push(user.firstName+' '+user.lastName+': '+(e as Error).message)}}await loadMembers();setSelected([]);setBulkPreview(null);setNotice(`${success} işlem başarılı · ${failures.length} işlem başarısız.`);setError(failures.join(' · '))}finally{bulkLock.current=false;setBulkBusy(false)}}
  const [activityUser,setActivityUser]=useState<User|null>(null);
  const [humanToken,setHumanToken]=useState("");const [attempt,setAttempt]=useState(0);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingId, setPendingId] = useState("");
  const [resetId, setResetId] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search,setSearch]=useState("");
  const [page,setPage]=useState(1),[pageSize,setPageSize]=useState(25),[sort,setSort]=useState('createdAt:desc');

  useEffect(()=>{const target=users.find(u=>u.id===initialUserId);if(target)setSearch(target.email)},[initialUserId,users]);
  const [roleFilter,setRoleFilter]=useState("ALL");
  useEffect(()=>setPage(1),[search,roleFilter,sort,pageSize]);
  const [membershipUser,setMembershipUser]=useState<User|null>(null);
  const [membershipRole,setMembershipRole]=useState<"MEMBER"|"DEALER">("MEMBER");
  const [dealers,setDealers]=useState<DealerOption[]>([]);
  const [dealerId,setDealerId]=useState("");
  const [dealerMode,setDealerMode]=useState<"existing"|"new">("existing");
  const [newDealerName,setNewDealerName]=useState("");
  const [dealerDetail,setDealerDetail]=useState<DealerOption|null>(null);
  const [membershipReason,setMembershipReason]=useState("");
  const [membershipConfirm,setMembershipConfirm]=useState("");
  const [membershipMfaRequired,setMembershipMfaRequired]=useState(false);

  const loadMembers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [requestsResponse, usersResponse] = await Promise.all([
        fetch(`${API_URL}/api/admin/registration-requests`, { headers }),
        fetch(`${API_URL}/api/admin/users`, { headers }),
      ]);
      const [requestsResult, usersResult] = await Promise.all([
        requestsResponse.json() as Promise<Registration[] | { error?: string }>,
        usersResponse.json() as Promise<User[] | { error?: string }>,
      ]);

      if (!requestsResponse.ok || !Array.isArray(requestsResult)) {
        setError(!Array.isArray(requestsResult) ? requestsResult.error ?? "Üyelik talepleri yüklenemedi." : "Üyelik talepleri yüklenemedi.");
        return;
      }
      if (!usersResponse.ok || !Array.isArray(usersResult)) {
        setError(!Array.isArray(usersResult) ? usersResult.error ?? "Kullanıcılar yüklenemedi." : "Kullanıcılar yüklenemedi.");
        return;
      }

      setRegistrations(requestsResult);
      setUsers(usersResult);
    } catch {
      setError("Sunucuya bağlanılamadı. API hizmetinin çalıştığını kontrol edin.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  async function decide(id: string, status: "APPROVED" | "REJECTED") {
    setPendingId(id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API_URL}/api/admin/registration-requests/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "Üyelik talebi güncellenemedi.");
        return;
      }
      setNotice(status === "APPROVED" ? "Üyelik onaylandı; kullanıcı artık giriş yapabilir." : "Üyelik talebi reddedildi.");
      await loadMembers();
    } catch {
      setError("Sunucuya bağlanılamadı. Karar kaydedilemedi.");
    } finally {
      setPendingId("");
    }
  }

  async function setUserActive(user: User, active: boolean) {
    if(bulkLock.current)return;
    if (!active && !window.confirm("Bu kullanıcı hesabının erişimi kapatılacak. Hesap verileri ilişkili kayıtlar için korunacak. Devam edilsin mi?")) return;
    setPendingId(user.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API_URL}/api/admin/users/${encodeURIComponent(user.id)}/status`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ active }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "Kullanıcı durumu güncellenemedi.");
        return;
      }
      setNotice(active ? "Kullanıcı hesabı onaylandı ve etkinleştirildi." : "Kullanıcı erişimi kapatıldı; kayıtları korundu.");
      await loadMembers();
    } catch {
      setError("Sunucuya bağlanılamadı. Kullanıcı durumu güncellenemedi.");
    } finally {
      setPendingId("");
    }
  }

  async function deleteUser(user: User) {
    if(bulkLock.current)return;
    if (!window.confirm(`"${user.firstName} ${user.lastName}" hesabı ve üyelik kaydı kalıcı olarak silinecek. Devam edilsin mi?`)) return;
    setPendingId(user.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API_URL}/api/admin/users/${encodeURIComponent(user.id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        const result = await response.json() as { error?: string };
        setError(result.error ?? "Kullanıcı silinemedi.");
        return;
      }
      setNotice("Kullanıcı ve üyelik kaydı silindi.");
      await loadMembers();
    } catch {
      setError("Sunucuya bağlanılamadı. Kullanıcı silinemedi.");
    } finally {
      setPendingId("");
    }
  }

  async function sendPasswordEmail(user:User,kind:"RECOVERY"|"TEMPORARY") {
    if(!window.confirm(`${user.email} kayıtlı adresine ${kind==="RECOVERY"?"şifre kurtarma kodu":"30 dakika geçerli tek kullanımlık şifre"} gönderilsin mi? Mevcut şifre değiştirilmez.`))return;
    setPendingId(user.id);setError("");setNotice("");
    try{const r=await fetch(`${API_URL}/api/admin/users/${encodeURIComponent(user.id)}/password-email`,{method:"POST",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify({kind})});const d=await r.json();if(!r.ok)throw Error(d.error||"Gönderim tamamlanamadı.");setNotice(d.message);}catch(e){setError(e instanceof Error?e.message:"Sunucuya ulaşılamadı.");}finally{setPendingId("");setMailRevision(v=>v+1);}
  }

  async function openMembership(user:User){
    setMembershipUser(user);setMembershipRole(user.role==="MEMBER"?"DEALER":"MEMBER");setDealerId("");setDealerMode("existing");setNewDealerName("");setDealerDetail(null);setMembershipReason("");setMembershipConfirm("");setMembershipMfaRequired(false);setError("");
    if(user.role!=="MEMBER")return;
    try{
      const response=await fetch(`${API_URL}/api/admin/dealer-management/dealers`,{headers:{Authorization:`Bearer ${token}`},cache:"no-store"});
      const result=await response.json() as DealerOption[]|{error?:string};
      if(!response.ok||!Array.isArray(result))throw new Error(!Array.isArray(result)?result.error??"Bayi kapsamları yüklenemedi.":"Bayi kapsamları yüklenemedi.");
      setDealers(result);
      const previous=result.find(dealer=>dealer.id===user.formerDealerId&&dealer.active);
      if(previous)setDealerId(previous.id);
      else if(!result.some(dealer=>dealer.active))setDealerMode("new");
    }catch(e){setError(e instanceof Error?e.message:"Bayi kapsamları yüklenemedi.");}
  }

  async function changeMembership(){
    if(!membershipUser||membershipConfirm!=="ONAYLA")return;
    setPendingId(membershipUser.id);setError("");setNotice("");setMembershipMfaRequired(false);
    try{
      const body=membershipRole==="MEMBER"
        ?{role:membershipRole,reason:membershipReason}
        :{role:membershipRole,...(dealerMode==="existing"?{dealerId}:{newDealerName}),reason:membershipReason};
      const response=await fetch(`${API_URL}/api/admin/users/${encodeURIComponent(membershipUser.id)}/membership`,{
        method:"PATCH",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify(body),
      });
      const result=await response.json() as {error?:string;code?:string;message?:string};
      if(!response.ok){
        if(result.code==="FRESH_MFA_REQUIRED"){setMembershipMfaRequired(true);setError(result.error??"Kritik işlem için yeniden doğrulama gerekiyor.");return;}
        throw new Error(result.error??"Üyelik türü değiştirilemedi.");
      }
      setNotice(result.message??"Üyelik türü güncellendi.");
      setMembershipUser(null);setMembershipConfirm("");
      await loadMembers();
    }catch(e){setError(e instanceof Error?e.message:"Sunucuya bağlanılamadı. Üyelik türü değiştirilemedi.");}
    finally{setPendingId("");}
  }

  useEffect(()=>{
    if(!membershipUser||membershipRole!=="DEALER"||!dealerId){setDealerDetail(null);return;}
    let active=true;
    void fetch(`${API_URL}/api/admin/dealer-management/dealers/${encodeURIComponent(dealerId)}`,{headers:{Authorization:`Bearer ${token}`},cache:"no-store"})
      .then(async response=>{const result=await response.json() as DealerOption|{error?:string};if(!response.ok)throw new Error("error" in result?result.error??"Bayi yetkileri yüklenemedi.":"Bayi yetkileri yüklenemedi.");if(active)setDealerDetail(result as DealerOption);})
      .catch(e=>{if(active)setError(e instanceof Error?e.message:"Bayi yetkileri yüklenemedi.");});
    return()=>{active=false;};
  },[membershipUser,membershipRole,dealerId,token]);

  async function resetPassword(event: FormEvent<HTMLFormElement>, userId: string) {
    event.preventDefault();
    setPendingId(userId);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API_URL}/api/admin/users/${encodeURIComponent(userId)}/password`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword,humanToken:await getHumanToken("password",humanToken) }),
      });
      const result = await response.json() as { error?: string; message?: string };
      if (!response.ok) {
        setError(result.error ?? "Şifre güncellenemedi.");
        return;
      }
      setNotice(result.message ?? "Yeni şifre kaydedildi.");
      setNewPassword("");
      setResetId("");
    } catch (error) {
      setError(error instanceof Error?error.message:"Sunucuya bağlanılamadı. Yeni şifre kaydedilemedi.");
    } finally {
      setPendingId("");setHumanToken("");setAttempt(n=>n+1);
    }
  }

  const rows: MemberRow[] = [
    ...registrations
      .filter((registration) => registration.status !== "APPROVED")
      .map((registration): MemberRow => ({ ...registration, kind: "request" })),
    ...users.map((user): MemberRow => ({
      ...user,
      kind: "user",
      status: user.active ? "APPROVED" : "INACTIVE",
    })),
  ].filter(row=>!pendingOnly||row.status==="PENDING")
    .filter(row=>!search.trim()||`${row.firstName} ${row.lastName} ${row.email}`.toLocaleLowerCase("tr-TR").includes(search.trim().toLocaleLowerCase("tr-TR")))
    .filter(row=>roleFilter==="ALL"||roleFilter==="REQUEST"&&row.kind==="request"||row.role===roleFilter)
    .sort((a,b)=>{const [key,dir]=sort.split(':');const value=(r:MemberRow)=>key==='name'?r.firstName+' '+r.lastName:key==='role'?r.role??'':key==='lastLoginAt'?r.lastLoginAt??'':r.createdAt;return value(a).localeCompare(value(b),'tr-TR',{numeric:true,sensitivity:'base'})*(dir==='asc'?1:-1)||a.id.localeCompare(b.id)});
  const pendingCount = registrations.filter((registration) => registration.status === "PENDING").length;
  const statusLabels = { PENDING: "Onay bekliyor", APPROVED: "Onaylandı", REJECTED: "Reddedildi", INACTIVE: "Erişimi kapalı" };

  if(activityUser)return <section><ActionButton data-help-id="panel-registration-requests-1" intent="neutral" className="button button-quiet" onClick={()=>setActivityUser(null)}>Üyelere dön</ActionButton><h2>{activityUser.firstName} {activityUser.lastName} · İşlem kayıtları</h2><AuditLogManagement key={activityUser.id} token={token} userId={activityUser.id}/></section>;
  return (
    <section className="registration-card">
      <header className="registration-header">
        <div>
          <p className="hero-tag">SİSTEM KULLANICILARI</p>

          <p>Üyeleri onaylayın, erişimlerini yönetin veya güvenli biçimde yeni şifre belirleyin.</p>
        </div>
        <div className="registration-header-actions">
          <span>{pendingCount} bekleyen talep</span>
          <ActionButton data-help-id="panel-registration-requests-2" intent="manage" loading={loading} className="button button-quiet" onClick={() => void loadMembers()} disabled={loading}>Yenile</ActionButton>
        </div>
      </header>
      <div className="studio-actions"><label className="checkbox-row"><input data-help-id="panel-registration-requests-3xx" type="checkbox" disabled={bulkBusy} checked={rows.length>0&&rows.filter(r=>r.kind==='user').slice((page-1)*pageSize,page*pageSize).every(r=>selected.includes(r.id))} onChange={e=>{setSelected(e.target.checked?rows.slice((page-1)*pageSize,page*pageSize).filter(r=>r.kind==='user').map(r=>r.id):[]);setBulkPreview(null)}}/>Bu sayfadaki üyeleri seç</label><button data-help-id="panel-registration-requests-4xx" type="button" className="button button-quiet" disabled={bulkBusy} onClick={()=>{setSelected([]);setBulkPreview(null)}}>Seçimi temizle</button>{(['disable','delete'] as const).map(kind=><button data-help-id="panel-registration-requests-5x" type="button" key={kind} className="button button-quiet" disabled={bulkBusy||!selected.length||selected.length>50} onClick={()=>setBulkPreview({kind,rows:users.filter(u=>selected.includes(u.id)&&u.role!=='SUPER_ADMIN')})}>{kind==='disable'?'Erişimi kapat':'Toplu sil'} · kapsamı incele ({selected.length})</button>)}</div>
      {bulkPreview&&<section className="studio-card" aria-label="Üye toplu işlem önizlemesi"><h3>{bulkPreview.kind==='disable'?'Seçili hesapların erişimi kapanacak':'Seçili hesaplar için silme denenecek'}</h3><p>İşlem sınırı 50 hesap. Korunan yöneticiler kapsam dışındadır. Bağlı kayıtlar silmeyi engelleyebilir; başarısız işlemler ayrı bildirilir.</p><ul>{bulkPreview.rows.map(u=><li key={u.id}>{u.firstName} {u.lastName} · {u.role}</li>)}</ul><button data-help-id="panel-registration-requests-6x" type="button" className="button button-danger" disabled={bulkBusy||!bulkPreview.rows.length} onClick={()=>void applyBulk()}>Bu hesaplar için işlemi onayla</button><button data-help-id="panel-registration-requests-7xx" type="button" className="button button-quiet" disabled={bulkBusy} onClick={()=>setBulkPreview(null)}>Vazgeç</button></section>}
      {error && <p className="registration-notice registration-error" role="alert">{error}</p>}
      <CreateUser token={token} onCreated={() => void loadMembers()} />
      {notice && <p className="registration-notice registration-success" role="status">{notice}</p>}
      <div className="member-list-filters"><label>Sıralama<select data-help-id="panel-registration-requests-3x" value={sort} onChange={e=>setSort(e.target.value)}>{[['name','İsim'],['role','Üyelik türü'],['createdAt','Kayıt tarihi'],['lastLoginAt','Son giriş']].flatMap(([key,label])=>[<option key={key+'asc'} value={key+':asc'}>{label} · artan</option>,<option key={key+'desc'} value={key+':desc'}>{label} · azalan</option>])}</select></label><label>Sayfa başına<select data-help-id="panel-registration-requests-4x" value={pageSize} onChange={e=>setPageSize(Number(e.target.value))}>{[10,25,50,100].map(n=><option key={n}>{n}</option>)}</select></label>
        <label>Kullanıcı ara<input data-help-id="panel-membership-search" type="search" value={search} maxLength={254} onChange={event=>setSearch(event.target.value)} placeholder="Ad, soyad veya e-posta"/></label>
        <label>Üyelik türü<select data-help-id="panel-membership-filter" value={roleFilter} onChange={event=>setRoleFilter(event.target.value)}><option value="ALL">Tüm türler</option><option value="MEMBER">Üye</option><option value="DEALER">Bayi</option><option value="SCHOOL_ADMIN">Kurum yöneticisi</option><option value="STUDENT">Öğrenci</option><option value="PARENT">Veli</option><option value="REQUEST">Bayi başvurusu</option></select></label>
      </div>
      {loading ? <p className="registration-empty">Üye kayıtları yükleniyor...</p> : rows.length === 0 ? (
        <p className="registration-empty">{search||roleFilter!=="ALL"?"Filtrelerle eşleşen kayıt bulunamadı.":"Henüz kullanıcı veya bayi üyelik talebi bulunmuyor."}</p>
      ) : (
        <div className="member-table-wrap">
          <table className="member-table">
            <thead>
              <tr><th>Seçim</th><th>Ad Soyad</th><th>E-posta</th><th>Üyelik Türü</th><th>Kayıt Tarihi</th><th>Son Giriş</th><th>Durum</th><th>İşlemler</th></tr>
            </thead>
            <tbody>
              {rows.slice((Math.min(page,Math.max(1,Math.ceil(rows.length/pageSize)))-1)*pageSize,Math.min(page,Math.max(1,Math.ceil(rows.length/pageSize)))*pageSize).map((row) => {
                const user = row.kind === "user" ? users.find((item) => item.id === row.id) : undefined;
  return (
                  <tr key={`${row.kind}-${row.id}`}>
                    <td data-label="Seçim">{user&&<input data-help-id="panel-registration-requests-12x" type="checkbox" aria-label={`${row.firstName} ${row.lastName} seç`} disabled={bulkBusy} checked={selected.includes(row.id)} onChange={e=>{setSelected(current=>e.target.checked?[...current,row.id]:current.filter(id=>id!==row.id));setBulkPreview(null)}}/>}</td><td data-label="Ad Soyad"><strong>{row.firstName} {row.lastName}</strong>{row.phone && <small>{row.phone}</small>}</td>
                    <td data-label="E-posta">{row.email}</td>
                    <td data-label="Üyelik Türü"><span className={`membership-role role-${(row.role??"REQUEST").toLowerCase()}`}>{row.role==="MEMBER"?"Üye":row.role==="DEALER"?"Bayi":row.role==="STUDENT"?"Öğrenci":row.role==="PARENT"?"Veli":row.role==="SCHOOL_ADMIN"?"Kurum yöneticisi":"Bayi başvurusu"}</span>{user?.dealer&&<small>{user.dealer.name} · {user.dealer.active?"Etkin":"Pasif"}</small>}</td>
                    <td data-label="Kayıt Tarihi"><time dateTime={row.createdAt}>{new Date(row.createdAt).toLocaleString("tr-TR")}</time></td>
                    <td data-label="Son Giriş">{row.lastLoginAt?<time dateTime={row.lastLoginAt}>{new Date(row.lastLoginAt).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul",dateStyle:"short",timeStyle:"medium"})}</time>:row.kind==="request"?"—":"Giriş kaydı yok"}</td>
                    <td data-label="Onay Durumu"><span className={`registration-status status-${row.status.toLowerCase()}`}>{statusLabels[row.status]}</span></td>
                    <td data-label="İşlemler">
                      <details className="member-action-menu"><summary data-help-id="panel-registration-requests-7x">İşlemler</summary><div className="member-actions">
                        {row.kind === "request" && row.status === "PENDING" && <>
                          <ActionButton data-help-id="panel-registration-requests-3" intent="save" className="button button-navy" onClick={() => void decide(row.id, "APPROVED")} disabled={pendingId === row.id}>Onayla</ActionButton>
                          <ActionButton data-help-id="panel-registration-requests-4" intent="danger" className="button button-danger" onClick={() => void decide(row.id, "REJECTED")} disabled={pendingId === row.id}>Reddet</ActionButton>
                        </>}
                        {user && <><ActionButton data-help-id="panel-registration-requests-5" intent="advanced" className="button button-quiet" onClick={()=>setActivityUser(user)}>İşlem kayıtları</ActionButton>
                          {(user.role==="MEMBER"||user.role==="DEALER")&&<ActionButton data-help-id="panel-membership-change" intent="manage" className="button button-quiet" disabled={!!pendingId} onClick={()=>void openMembership(user)}>Üyelik Türünü Değiştir</ActionButton>}
                          {user.active ? <>
                            <ActionButton data-help-id="panel-registration-requests-6" intent="danger" className="button button-danger" onClick={() => void deleteUser(user)} disabled={pendingId === user.id}>Reddet / Sil</ActionButton>
                            <ActionButton data-help-id="panel-registration-requests-7" intent="danger" className="button button-quiet" onClick={() => void setUserActive(user, false)} disabled={pendingId === user.id}>Erişimi Kapat</ActionButton>
                          </> : <>
                            <ActionButton data-help-id="panel-registration-requests-8" intent="save" className="button button-navy" onClick={() => void setUserActive(user, true)} disabled={pendingId === user.id}>Onayla</ActionButton>
                            <ActionButton data-help-id="panel-registration-requests-9" intent="danger" className="button button-danger" onClick={() => void deleteUser(user)} disabled={pendingId === user.id}>Sil</ActionButton>
                          </>}
                          {user.active&&(user.role==="MEMBER"||user.role==="DEALER"&&user.dealer?.active)&&<><ActionButton data-help-id="panel-registration-password-mail" intent="manage" className="button button-quiet" disabled={!!pendingId} onClick={()=>void sendPasswordEmail(user,"RECOVERY")}>Şifre sıfırlama e-postası gönder</ActionButton>{user.role==="DEALER"&&<ActionButton data-help-id="panel-registration-temporary-mail" intent="danger" className="button button-quiet" disabled={!!pendingId} onClick={()=>void sendPasswordEmail(user,"TEMPORARY")}>Tek kullanımlık geçici şifre gönder</ActionButton>}</>}
                          {resetId === user.id ? (
                            <form className="password-reset-form" onSubmit={(event) => void resetPassword(event, user.id)}>
                              <PasswordField name="newPassword" aria-label={`${user.email} için yeni şifre`} newPassword policyRole={user.role} value={newPassword} onChange={event=>setNewPassword(event.target.value)} placeholder="Yeni şifre (15+ karakter)"/>
<HumanVerification key={attempt} action="password" onToken={setHumanToken}/>
                              <ActionButton data-help-id="panel-registration-requests-10" intent="save" className="button button-navy" type="submit" disabled={pendingId === user.id || newPassword.length < (user.role==="SUPER_ADMIN"||user.role==="SCHOOL_ADMIN"?15:6)}>Kaydet</ActionButton>
                              <ActionButton data-help-id="panel-registration-requests-11" intent="neutral" className="button button-quiet" type="button" onClick={() => { setResetId(""); setNewPassword(""); }}>İptal</ActionButton>
                            </form>
                          ) : <ActionButton data-help-id="panel-registration-requests-12" intent="danger" className="button button-quiet" onClick={() => { setResetId(user.id); setNewPassword(""); }} disabled={pendingId === user.id}>Elle şifre belirle</ActionButton>}
                        </>}
                      </div></details>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <nav className="pagination" aria-label="Üye sayfaları"><button data-help-id="panel-registration-requests-21" type="button" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>Önceki</button><span>{rows.length} kayıt · {Math.min(page,Math.max(1,Math.ceil(rows.length/pageSize)))} / {Math.max(1,Math.ceil(rows.length/pageSize))}</span><button data-help-id="panel-registration-requests-22" type="button" disabled={page*pageSize>=rows.length} onClick={()=>setPage(p=>p+1)}>Sonraki</button></nav>
      {membershipUser&&<div className="membership-modal-backdrop"><section className="membership-modal" role="dialog" aria-modal="true" aria-labelledby="membership-title">
        <button data-help-id="panel-membership-close" type="button" className="button button-quiet membership-modal-close" aria-label="Pencereyi kapat" onClick={()=>setMembershipUser(null)}>×</button>
        <p className="hero-tag">ÜYELİK TÜRÜ</p><h2 id="membership-title">{membershipUser.firstName} {membershipUser.lastName}</h2><p>{membershipUser.email}</p>
        <p>Mevcut tür: <strong>{membershipUser.role==="MEMBER"?"Üye":"Bayi"}</strong> · Yeni tür: <strong>{membershipRole==="MEMBER"?"Üye":"Bayi"}</strong></p>
        {membershipRole==="MEMBER"?<p className="notice">Bayi paneline ve sınav işlemlerine erişimi kapanacak; mevcut veriler silinmeyecek.</p>:<div className="membership-dealer-choice">
          <fieldset><legend>Bayi kapsamı</legend>
            <label className="membership-choice"><input data-help-id="panel-membership-existing" type="radio" name="dealer-choice" checked={dealerMode==="existing"} onChange={()=>{setDealerMode("existing");setNewDealerName("");}}/>Mevcut bayiye bağla</label>
            {dealerMode==="existing"&&<label>Etkin bayi<select data-help-id="panel-membership-dealer" required value={dealerId} onChange={event=>setDealerId(event.target.value)}><option value="">Bayi seçin</option>{dealers.filter(dealer=>dealer.active).map(dealer=><option key={dealer.id} value={dealer.id}>{dealer.name} · mevcut yetkiler ve kurum kapsamı korunur</option>)}</select></label>}
            <label className="membership-choice"><input data-help-id="panel-membership-new" type="radio" name="dealer-choice" checked={dealerMode==="new"} onChange={()=>{setDealerMode("new");setDealerId("");setDealerDetail(null);}}/>Yeni, kısıtlı bayi oluştur</label>
            {dealerMode==="new"&&<><label>Yeni bayi adı<input data-help-id="panel-membership-new-dealer-name" required maxLength={180} value={newDealerName} onChange={event=>setNewDealerName(event.target.value)}/></label><p className="field-help">Yeni bayi yalnız PDF ve görsel araçlarıyla başlar. Kurum, sınav, sonuç ve dışa aktarma yetkileri kapalıdır; yönetici bunları daha sonra açıkça tanımlayabilir.</p></>}
          </fieldset>
          {dealerDetail&&dealerMode==="existing"&&<div className="membership-scope-preview"><strong>{dealerDetail.name} · {dealerDetail.active?"Etkin bayi":"Pasif bayi"}</strong><p>{dealerDetail.canCreateSchool?"Kurum oluşturabilir":"Kurum oluşturamaz"} · {dealerDetail.canEditSchool?"Kurum düzenleyebilir":"Kurum düzenleyemez"} · {dealerDetail.canEvaluate?"Sınav değerlendirebilir":"Sınav değerlendiremez"} · {dealerDetail.canExport?"Dışa aktarım açık":"Dışa aktarım kapalı"}</p><p>{dealerDetail.restrictedRegions?`${dealerDetail.regions?.length??0} tanımlı bölge kuralı`:"Türkiye geneli bölge kapsamı"} · Kurum ve bayi ayarları seçilen bayinin mevcut izinleriyle uygulanır.</p></div>}
        </div>}
        <label>İşlem nedeni (isteğe bağlı)<input data-help-id="panel-membership-reason" maxLength={500} value={membershipReason} onChange={event=>setMembershipReason(event.target.value)}/></label>
        <CriticalConfirmation value={membershipConfirm} onChange={setMembershipConfirm} title="Üyelik türünü değiştir" details={membershipRole==="MEMBER"?"Bayi erişimi kapanacak. İlişkili kurum, sınav ve sonuç verileri korunacak.":"Kullanıcı seçtiğiniz bayi kapsamının mevcut izinlerini alacak."} disabled={!!pendingId}/>
        {membershipMfaRequired&&<p className="notice error" role="alert">Kritik işlem için güncel yönetici doğrulaması gerekiyor. <Link data-help-id="panel-membership-mfa-link" href="/panel?section=account">Hesap Ayarları’na git ve “Kritik işlem için yeniden doğrula” adımını tamamla.</Link> Ardından bu işlemi yeniden başlatın.</p>}
        <div className="studio-actions"><ActionButton data-help-id="panel-membership-confirm" intent="save" loading={pendingId===membershipUser.id} className="button button-navy" disabled={!!pendingId||membershipConfirm!=="ONAYLA"||membershipRole==="DEALER"&&(dealerMode==="existing"?!dealerId:!newDealerName.trim())} onClick={()=>void changeMembership()}>{membershipRole==="MEMBER"?"Üyeliği Üye olarak değiştir":"Bayiye yükselt"}</ActionButton><ActionButton data-help-id="panel-membership-cancel" intent="neutral" className="button button-quiet" disabled={!!pendingId} onClick={()=>setMembershipUser(null)}>Vazgeç</ActionButton></div>
      </section></div>}
      <PasswordOperations token={token} refresh={mailRevision}/>
      <p className="registration-security-note">Mevcut şifreler yöneticiye gösterilmez. İlişkili kayıtlar kalıcı silmeyi engellerse kullanıcı erişimini kapatabilirsiniz.</p>
    </section>
  );
}
