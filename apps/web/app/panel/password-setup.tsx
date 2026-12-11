"use client";
import BrandMark from "../brand-mark";
import ActionButton from "./action-button";
import HumanVerification from "../human-verification";
import {getHumanToken} from "../../lib/human-token";
import PasswordField from "../password-field";
import { useState } from "react";
import type { FormEvent } from "react";
import { API_URL } from "../../lib/api";

export default function PasswordSetup({ token, onComplete,role }: { role?:string;token: string; onComplete: (token: string, user: any) => void }) {
  const [humanToken,setHumanToken]=useState("");const [attempt,setAttempt]=useState(0);
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const values = new FormData(event.currentTarget);
    if (values.get("newPassword") !== values.get("repeatPassword")) { setError("Yeni şifreler eşleşmiyor."); return; }
    setBusy(true); setError("");
    try {
      const response = await fetch(`${API_URL}/api/account/password`, { method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ humanToken:await getHumanToken("password",humanToken),currentPassword: values.get("currentPassword"), newPassword: values.get("newPassword") }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error ?? "Şifre belirlenemedi.");
      sessionStorage.setItem("kurumsal-auth-token", data.token); sessionStorage.setItem("kurumsal-auth-user", JSON.stringify(data.user)); onComplete(data.token, data.user);
    } catch (error) { setError(error instanceof Error ? error.message : "Sunucuya ulaşılamadı."); } finally { setBusy(false);setHumanToken("");setAttempt(n=>n+1); }
  }
  return <main className="password-setup-page"><section className="studio-card password-setup-card"><BrandMark/><p className="hero-tag">İLK GİRİŞ · HESABINI TAMAMLA</p><h1>Kendi şifreni belirle.</h1><p>Geçici veya yönetici tarafından belirlenen şifreyle devam etmeden önce kendi kalıcı şifrenizi oluşturun. Tek kullanımlık e-posta şifresiyle açılan oturum yalnız 30 dakikalık geçerlilik süresinde kullanılabilir.</p><form onSubmit={submit}><label>Yöneticinin verdiği geçici şifre<PasswordField name="currentPassword"  autoComplete="current-password" required  /></label><label>Yeni şifre<PasswordField name="newPassword" policyRole={role} newPassword/></label><label>Yeni şifreyi tekrar girin<PasswordField name="repeatPassword" policyRole={role} newPassword/></label><p className="field-help">Sistem yöneticisi en az 15, kurum hesabı en az 8, diğer hesaplar en az 6 karakter. Geçici şifrenizden farklı bir şifre seçin.</p>{error && <p className="notice error" role="alert">{error}</p>}<HumanVerification key={attempt} action="password" onToken={setHumanToken}/><ActionButton data-help-id="panel-password-setup-1" intent="manage" loading={busy} className="button button-navy" disabled={busy}>{busy ? "Kaydediliyor..." : "Şifremi belirle ve devam et"}</ActionButton><ActionButton data-help-id="panel-password-setup-2" intent="neutral" className="button button-quiet" type="button" onClick={() => { sessionStorage.removeItem("kurumsal-auth-token"); sessionStorage.removeItem("kurumsal-auth-user"); location.assign("/login"); }}>Çıkış yap</ActionButton></form></section></main>;
}
