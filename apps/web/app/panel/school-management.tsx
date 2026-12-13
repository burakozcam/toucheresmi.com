"use client";
import StudentCodeManagement from "./student-code-management";
import ActionButton from "./action-button";
import SchoolLogo,{type SchoolLogoData} from '../school-logo';

import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import {locationKey} from "../../../api/lib/turkey-locations";
import LocationFields from "../location-fields";
import { API_URL } from "../../lib/api";

type School = {
  logo: SchoolLogoData;
  id: string;
  name: string;
  city: string | null;
  district: string | null;
  code: string | null;
  active: boolean;
  publicNumberLookup: boolean;
  dealer: { id: string; name: string } | null;
  createdBy: { id: string; firstName: string; lastName: string; email: string } | null;
};
type Dealer = { id: string; name: string };
type DuplicateAttempt = {
  id: string;
  submittedName: string;
  submittedCity: string | null;
  submittedDistrict: string | null;
  createdAt: string;
  submittedBy: { firstName: string; lastName: string; email: string } | null;
  matchedSchool: { name: string; city: string | null; district: string | null };
};
type SchoolForm = { name: string; city: string; district: string; code: string; dealerId: string };

const emptyForm: SchoolForm = { name: "", city: "", district: "", code: "", dealerId: "" };

export default function SchoolManagement({ token, role, initialId="", displayMode="all" }: { displayMode?:"all"|"detail"|"create"|"reviews";initialId?:string; token: string; role: "SUPER_ADMIN" | "DEALER" }) {
  const [accessSchool,setAccessSchool]=useState(""),[savingAccess,setSavingAccess]=useState("");
  const accessLock=useRef(false);
  const [schools, setSchools] = useState<School[]>([]);
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [duplicateAttempts, setDuplicateAttempts] = useState<DuplicateAttempt[]>([]);
  const [form, setForm] = useState<SchoolForm>(emptyForm);
  const [editing, setEditing] = useState<School | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const openedTarget=useRef("");
  useEffect(()=>{if(initialId&&openedTarget.current!==initialId){const school=schools.find(s=>s.id===initialId);if(school){openedTarget.current=initialId;setEditing(school);setSearch(school.name);}}},[initialId,schools]);

  const visibleSchools = useMemo(() => schools.filter((school) => {
    const text = locationKey(`${school.name} ${school.city ?? ""} ${school.district ?? ""} ${school.dealer?.name ?? ""}`);
    return (displayMode!=="detail"||school.id===initialId)&&(!search.trim() || text.includes(locationKey(search)))
      && (status === "all" || (status === "active" ? school.active : !school.active));
  }), [schools, search, status,displayMode,initialId]);

  async function loadData() {
    setLoading(true);
    setError("");
    try {
      const headers = { Authorization: "Bearer " + token };
      const responses = await Promise.all([
        fetch(`${API_URL}/api/schools`, { headers }),
        role === "SUPER_ADMIN" && ["all","create"].includes(displayMode) ? fetch(`${API_URL}/api/admin/dealers`, { headers }) : Promise.resolve(null),
        role === "SUPER_ADMIN" && ["all","reviews"].includes(displayMode) ? fetch(`${API_URL}/api/admin/school-duplicate-attempts?reviewed=false`, { headers }) : Promise.resolve(null),
      ]);
      const schoolData = await responses[0].json() as School[] | { error?: string };
      if (!responses[0].ok || !Array.isArray(schoolData)) {
        throw new Error((schoolData as { error?: string }).error ?? "Kurum listesi yüklenemedi.");
      }
      setSchools(schoolData);
      if (responses[1]) {
        const dealerData = await responses[1].json() as Dealer[] | { error?: string };
        if (!responses[1].ok || !Array.isArray(dealerData)) {
          throw new Error((dealerData as { error?: string }).error ?? "Bayi listesi yüklenemedi.");
        }
        setDealers(dealerData);
      }
      if (responses[2]) {
        const attemptData = await responses[2].json() as DuplicateAttempt[] | { error?: string };
        if (!responses[2].ok || !Array.isArray(attemptData)) {
          throw new Error((attemptData as { error?: string }).error ?? "Mükerrer kurum inceleme kayıtları yüklenemedi.");
        }
        setDuplicateAttempts(attemptData);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Kurum verileri yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadData(); }, [token, role,displayMode]);

  async function submitSchool(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSubmitting(true);
    try {
      const response = await fetch(`${API_URL}/api/schools`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          city: form.city || null,
          district: form.district || null,
          code: form.code || null,
          ...(role === "SUPER_ADMIN" ? { dealerId: form.dealerId || null } : {}),
        }),
      });
      const result = await response.json() as { error?: string;message?:string };
      if (!response.ok) {
        setError(result.error ?? "Kurum eklenemedi.");
        return;
      }
      setNotice("Kurum başarıyla eklendi.");
      setForm(emptyForm);
      await loadData();
    } catch {
      setError("Kurum eklenirken sunucuya ulaşılamadı.");
    } finally {
      setSubmitting(false);
    }
  }

  async function updateSchool(schoolId: string, changes: Partial<SchoolForm> & { active?: boolean }) {
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API_URL}/api/${role==="SUPER_ADMIN"?"admin/":""}schools/${encodeURIComponent(schoolId)}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });
      const result = await response.json() as { error?: string;message?:string };
      if (!response.ok) {
        setError(result.error ?? "Kurum güncellenemedi.");
        return;
      }
      setEditing(null);
      setNotice(result.message??"Kurum bilgileri güncellendi.");
      await loadData();
    } catch {
      setError("Kurum güncellenirken sunucuya ulaşılamadı.");
    }
  }

  async function setStudentAccess(school:School,publicNumberLookup:boolean){
    if(accessLock.current)return;accessLock.current=true;setSavingAccess(school.id);setError("");setNotice("");
    try{
      const response=await fetch(`${API_URL}/api/student-portal-admin/schools/${encodeURIComponent(school.id)}/sharing`,{method:"PATCH",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:JSON.stringify({publicNumberLookup})});
      const result=await response.json();if(!response.ok)throw Error(result.error??"Öğrenci erişimi kaydedilemedi.");
      setSchools(current=>current.map(row=>row.id===school.id?{...row,publicNumberLookup:result.publicNumberLookup}:row));
      setNotice(`${school.name}: ${publicNumberLookup?"öğrenci numarasıyla erişim açıldı":"erişim koduyla giriş seçildi"}. Sonraki sınav okumalarında bu tercih korunur.`);
    }catch(e){setError(e instanceof TypeError?"Sunucuya ulaşılamadı. Kaydı kontrol edip yeniden deneyin.":(e as Error).message);}
    finally{accessLock.current=false;setSavingAccess("");}
  }

  async function markDuplicateAttemptReviewed(attemptId: string) {
    setError("");
    try {
      const response = await fetch(`${API_URL}/api/admin/school-duplicate-attempts/${encodeURIComponent(attemptId)}`, {
        method: "PATCH",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const result = await response.json() as { error?: string;message?:string };
      if (!response.ok) {
        setError(result.error ?? "İnceleme durumu kaydedilemedi.");
        return;
      }
      setNotice("Mükerrer kurum girişimi incelendi olarak işaretlendi.");
      await loadData();
    } catch {
      setError("İnceleme durumu kaydedilirken sunucuya ulaşılamadı.");
    }
  }

  if(accessSchool)return <section><button data-help-id="panel-school-management-1x" className="button button-quiet" onClick={()=>{setAccessSchool("");void loadData();}}>Kurumlara dön</button><StudentCodeManagement token={token} initialSchoolId={accessSchool}/></section>;
  return (
    <section className="management-panel school-management" aria-busy={loading}>
      <header className="panel-header">
        <div><p className="hero-tag">KURUM YÖNETİMİ</p></div>
      </header>
      {notice && <p className="notice success" role="status">{notice}</p>}
      {error && <p className="notice error" role="alert">{error}</p>}

      {["all","create"].includes(displayMode)&&<form className="school-form" onSubmit={submitSchool}>
        <h3>Yeni kurum ekle</h3>
        {role === "DEALER" && <div className="school-duplicate-warning">
          <strong>Mevcut olan bir kurumu tekrar eklemeniz durumunda hesabınız askıya alınacaktır.</strong>
          <small>Sistem hesabınızı otomatik olarak askıya almaz; şüpheli tekrar girişimleri yönetici incelemesi için kaydedilir.</small>
        </div>}
        <div className="two-column-fields">
          <label>Kurum adı<input data-help-id="panel-school-management-1" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} maxLength={180} required /></label>
          <LocationFields city={form.city} district={form.district} onChange={(city,district)=>setForm({...form,city,district})}/>
          <label>Kurum kodu (isteğe bağlı)<input data-help-id="panel-school-management-2" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value })} maxLength={80} /></label>
          {role === "SUPER_ADMIN" && <label>Bayi (isteğe bağlı)<select data-help-id="panel-school-management-3" value={form.dealerId} onChange={(event) => setForm({ ...form, dealerId: event.target.value })}><option value="">Bayi seçilmedi</option>{dealers.map((dealer) => <option key={dealer.id} value={dealer.id}>{dealer.name}</option>)}</select></label>}
        </div>
        <p className="school-duplicate-help">Aynı adlı kurumlar farklı il veya ilçelerde ayrı kayıt olarak eklenebilir. Yeni kurumlarda öğrenci erişimi varsayılan olarak öğrenci numarasıdır; sınav okutulunca sonuçlar bu yöntemle açılır. İsterseniz kurumun erişimini aşağıdan kodlu girişe çevirebilirsiniz.</p>
        <ActionButton data-help-id="panel-school-management-4" intent="manage" loading={submitting} className="button button-navy" type="submit" disabled={submitting}>{submitting ? "Kaydediliyor..." : "Kurumu ekle"}</ActionButton>
      </form>}

      {["all","detail"].includes(displayMode)&&<div className="school-list-panel">
        <div className="list-header-row">
          <h3>{displayMode==='detail'?'Kurumun genel kaydı':role === "SUPER_ADMIN" ? "Tüm kurumlar" : "Eklediğiniz kurumlar"}</h3>
          <label className="search-field compact-search"><span>Kurum ara</span><input data-help-id="panel-school-management-5" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Ad, il, ilçe veya bayi..." /></label>
          <label className="school-status-filter"><span>Durum</span><select data-help-id="panel-school-management-6" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">Tümü</option><option value="active">Aktif</option><option value="inactive">Pasif</option></select></label>
        </div>
        {loading ? <p className="empty-state">Kurumlar yükleniyor...</p> : visibleSchools.length === 0 ? <p className="empty-state">Arama kriterlerine uygun kurum bulunamadı.</p> : (
          <div className="school-list">
            {visibleSchools.map((school) => (
              <article className="school-item" key={school.id}>
                {editing?.id === school.id ? (
                  <form className="school-edit-form" onSubmit={(event) => {
                    event.preventDefault();
                    void updateSchool(school.id, {
                      name: editing.name,
                      city: editing.city ?? "",
                      district: editing.district ?? "",
                      code: editing.code ?? "",
                    });
                  }}>
                    <label>Kurum adı<input data-help-id="panel-school-management-7" value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} required /></label>
                    <LocationFields city={editing.city??""} district={editing.district??""} onChange={(city,district)=>setEditing({...editing,city,district})}/>
                    <label>Kurum kodu<input data-help-id="panel-school-management-8" value={editing.code ?? ""} onChange={(event) => setEditing({ ...editing, code: event.target.value })} /></label>
                    <ActionButton data-help-id="panel-school-management-9" intent="save" className="button button-navy" type="submit">Kaydet</ActionButton>
                    <ActionButton data-help-id="panel-school-management-10" intent="manage" className="button button-quiet" type="button" onClick={() => setEditing(null)}>Vazgeç</ActionButton>
                  </form>
                ) : (
                  <>
                    <div className="school-item-main">
                      <SchoolLogo school={school} token={token}/><strong>{school.name}</strong><button data-help-id="panel-school-management-12x" className="button button-quiet" onClick={()=>setAccessSchool(school.id)}>{school.publicNumberLookup?"Öğrenci erişimi ve yıl ayarları":"Erişim kodu ver"}</button>
                      <span>{[school.district, school.city].filter(Boolean).join(" / ") || "Konum belirtilmemiş"}</span>
                      {role==="SUPER_ADMIN"?<label className="school-student-access">Öğrenci sonuç erişimi<select data-help-id="panel-school-student-access" aria-label={`${school.name} öğrenci sonuç erişimi`} value={school.publicNumberLookup?"number":"code"} disabled={!!savingAccess||!school.active} onChange={event=>void setStudentAccess(school,event.target.value==="number")}><option value="number">Öğrenci numarası (varsayılan)</option><option value="code">Erişim koduyla giriş</option></select>{savingAccess===school.id&&<small role="status">Kaydediliyor…</small>}</label>:<small>Öğrenci erişimi: {school.publicNumberLookup?"Öğrenci numarası":"Erişim kodu"}</small>}
                      <small>{school.code ? `Kod: ${school.code} · ` : ""}Kurum sistem durumu: {school.active ? "Aktif" : "Pasif"}</small>
                      {role === "SUPER_ADMIN" && <small>Ekleyen: {school.createdBy ? `${school.createdBy.firstName} ${school.createdBy.lastName}` : school.dealer?.name ?? "Bilinmiyor"}{school.dealer ? ` · ${school.dealer.name}` : ""}</small>}
                    </div>
                    {<div className="school-admin-actions">
                      <ActionButton data-help-id="panel-school-management-11" intent="manage" type="button" className="button button-quiet" onClick={() => setEditing(school)}>Düzenle</ActionButton>
                      {role==="SUPER_ADMIN"&&<ActionButton data-help-id="panel-school-management-12" intent={school.active?'danger':'save'} type="button" className="button button-quiet" onClick={() => void updateSchool(school.id, { active: !school.active })}>{school.active ? "Kurum kaydını pasife al" : "Kurum kaydını aktifleştir"}</ActionButton>}
                    </div>}
                  </>
                )}
              </article>
            ))}
          </div>
        )}
      </div>}
      {role === "SUPER_ADMIN" && ["all","reviews"].includes(displayMode) && <div className="school-list-panel">
        <h3>İncelenmesi gereken mükerrer kurum girişimleri</h3>
        {duplicateAttempts.length === 0 ? <p className="empty-state">Bekleyen inceleme kaydı bulunmuyor.</p> : (
          <div className="school-list">
            {duplicateAttempts.map((attempt) => <article className="school-item" key={attempt.id}>
              <div className="school-item-main">
                <strong>Girilen: {attempt.submittedName} — {[attempt.submittedDistrict, attempt.submittedCity].filter(Boolean).join(" / ") || "Konum belirtilmemiş"}</strong>
                <span>Mevcut: {attempt.matchedSchool.name} — {[attempt.matchedSchool.district, attempt.matchedSchool.city].filter(Boolean).join(" / ") || "Konum belirtilmemiş"}</span>
                <small>Gönderen: {attempt.submittedBy ? `${attempt.submittedBy.firstName} ${attempt.submittedBy.lastName} · ${attempt.submittedBy.email}` : "Hesap artık mevcut değil"}</small>
                <small>{new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(attempt.createdAt))}</small>
              </div>
              <ActionButton data-help-id="panel-school-management-13" intent="neutral" type="button" className="button button-quiet" onClick={() => void markDuplicateAttemptReviewed(attempt.id)}>İncelendi olarak işaretle</ActionButton>
            </article>)}
          </div>
        )}
      </div>}
    </section>
  );
}
