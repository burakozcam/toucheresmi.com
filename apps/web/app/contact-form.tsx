"use client";
import BrandMark from "./brand-mark";
import {publisherContactContext,publisherContactDraft,type PublisherTopic} from "../lib/publisher-pages";
import UiIcon from "./ui-icon";

import HumanVerification from "./human-verification";
import {getHumanToken} from "../lib/human-token";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { API_URL } from "../lib/api";

type ContactFormProps = { showBrand?: boolean; purpose?: "support" | "answer-key";publisherName?:string;initialTopic?:PublisherTopic;heading?:string };

export default function ContactForm({ showBrand = false, purpose = "support",publisherName,initialTopic="general",heading }: ContactFormProps) {
  const [values, setValues] = useState({ firstName: "", lastName: "", phone: "", email: "", message: publisherName?publisherContactDraft(publisherName,initialTopic).message:"" });
  const [publisherContext,setPublisherContext]=useState<ReturnType<typeof publisherContactContext>>(()=>publisherName?publisherContactDraft(publisherName,initialTopic):null);
  const [humanToken,setHumanToken]=useState("");
  const [attempt,setAttempt]=useState(0);
  const [notice, setNotice] = useState("");
  const [warning, setWarning] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if(purpose==='support'&&!publisherName){
      const context=publisherContactContext(new URLSearchParams(window.location.search));
      if(context){setPublisherContext(context);setValues(current=>({...current,message:current.message||context.message}));}
    }
    try {
      const user = JSON.parse(window.sessionStorage.getItem("kurumsal-auth-user") ?? "null") as
        | { firstName?: string; lastName?: string; email?: string }
        | null;
      if (user) {
        setValues((current) => ({
          ...current,
          firstName: user.firstName ?? current.firstName,
          lastName: user.lastName ?? current.lastName,
          email: user.email ?? current.email,
        }));
      }
    } catch {
      setNotice("");
    }
  }, []);

  async function submitContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setNotice("");
    setWarning(false);
    const token = window.sessionStorage.getItem("kurumsal-auth-token");
    try {
      const send = async (withToken: boolean) => fetch(`${API_URL}/api/contact`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(withToken && token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ ...values, humanToken:await getHumanToken("contact",humanToken), message: purpose === "answer-key" ? `[Cevap anahtarı ekleme talebi]\n${values.message}` : publisherContext?`[Yayınevi: ${publisherContext.publisher}]\n[Konu: ${publisherContext.subject}]\n${values.message}`:values.message }),
      });
      let response = await send(Boolean(token));
      if(response.status===401&&token){sessionStorage.removeItem("kurumsal-auth-token");sessionStorage.removeItem("kurumsal-auth-user");throw Error("Oturumunuz sona erdi. Güvenlik doğrulamasını yenileyip mesajınızı tekrar gönderin.");}
      const result = await response.json() as { error?: string; message?: string; warning?: string };
      if (!response.ok) {
        setNotice(result.error ?? "Mesaj gönderilemedi. Bilgilerinizi kontrol edip tekrar deneyin.");
        setWarning(true);
        return;
      }
      setNotice([result.message ?? "Mesajınız iletildi.", result.warning].filter(Boolean).join(" "));
      setWarning(Boolean(result.warning));
      setValues((current) => ({ ...current, phone: "", message: "" }));
    } catch (error) {
      setNotice(error instanceof Error?error.message:"Sunucuya bağlanılamadı. Lütfen daha sonra tekrar deneyin.");
      setWarning(true);
    } finally {
      setSubmitting(false);setHumanToken("");setAttempt(n=>n+1);
    }
  }

  return (
    <div className={`contact-form-layout ${showBrand ? "contact-form-layout-branded" : ""}`}>
      <form id={purpose === "answer-key" ? "answer-key-request-form" : "contact-form"} className="contact-form" onSubmit={submitContact}>
        <h2>{heading??(purpose === "answer-key" ? "Cevap anahtarı ekleme talebi" : "Mesaj gönderin")}</h2>
        {publisherContext&&<div className="publisher-contact-context"><strong>Yayınevi: {publisherContext.publisher}</strong><p>Konu: {publisherContext.subject}</p><p>Hazır mesajı düzenleyip kendiniz gönderebilirsiniz.</p></div>}
        <div className="contact-name-fields">
          <label>Ad<input autoComplete="given-name" name="firstName" value={values.firstName} onChange={(event) => setValues({ ...values, firstName: event.target.value })} minLength={1} maxLength={80} required /></label>
          <label>Soyad<input autoComplete="family-name" name="lastName" value={values.lastName} onChange={(event) => setValues({ ...values, lastName: event.target.value })} minLength={1} maxLength={80} required /></label>
        </div>
        <div className="contact-name-fields">
          <label>Telefon <span>(isteğe bağlı)</span><input autoComplete="tel" name="phone" type="tel" value={values.phone} onChange={(event) => setValues({ ...values, phone: event.target.value })} minLength={7} maxLength={30} pattern="[+0-9 ()().-]{7,30}" title="Geçerli bir telefon numarası girin." /></label>
          <label>E-posta<input autoComplete="email" name="email" type="email" value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} maxLength={254} required /></label>
        </div>
        <label>{purpose === "answer-key" ? "Yayınevi, sınav adı, sınıf ve talebiniz" : "Mesajınız"}<textarea name="message" rows={5} placeholder={purpose === "answer-key" ? "Örn. yayınevi adı, 8. sınıf, deneme numarası / tarihi..." : undefined} value={values.message} onChange={(event) => setValues({ ...values, message: event.target.value.slice(0, purpose === "answer-key" ? 1900 : publisherContext?1500:2000) })} minLength={5} maxLength={purpose === "answer-key" ? 1900 : publisherContext?1500:2000} required /></label>
        <HumanVerification key={attempt} action="contact" onToken={setHumanToken}/>
        <div className="contact-form-footer">
          <small>{values.message.length}/{purpose === "answer-key" ? 1900 : publisherContext?1500:2000} karakter</small>
          <button className="button button-navy" type="submit" disabled={submitting}>{submitting ? "Gönderiliyor..." : "Mesajı gönder"} <span><UiIcon name="arrow-right"/></span></button>
        </div>
        {notice && <p className={`contact-notice ${warning ? "contact-notice-warning" : ""}`} role={warning ? "alert" : "status"}>{notice}</p>}
      </form>
      {showBrand && (
        <aside className="contact-brand-card" aria-label="Kurumsal Sınav">
          <BrandMark/>
          <strong>Kurumsal Sınav</strong>
          <p>İletişim ve destek talepleriniz için formu doldurmanız yeterli.</p>
        </aside>
      )}
    </div>
  );
}
