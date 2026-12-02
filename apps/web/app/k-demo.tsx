"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CampusState } from "./k-campus-scene";
import "./k-campus.css";
import KGuide from "./k-guide";

const initial: CampusState = { x: 1.7, z: 2.25, nearStop: null, stage: 0, answers: 0, participants: 0, moving: false, correct: 0, wrong: 0, total: 15 };
const phrases = ["Sınavı okutunca ne oluyor? Gel, göstereyim!", "KurumsalSınav nasıl çalışıyor? Birlikte bakalım!", "Bir sınav Türkiye geneli sonuca nasıl dönüşüyor?", "KurumsalSınav’ın farkını görmek ister misin?"];
const stops = ["Optik Okuma", "Türkiye Geneli", "Sonuç Aktarımı", "Öğrenci Karnesi"];

export default function KDemo() {
  const [phrase, setPhrase] = useState(0);
  const [talking, setTalking] = useState(true);
  const [questionOpen, setQuestionOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState<CampusState>(initial);
  const [reportOpen, setReportOpen] = useState(false);
  const dialog = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const reportClose = useRef<HTMLButtonElement>(null);
  const reportButton = useRef<HTMLButtonElement>(null);
  const campus = useRef<ReturnType<typeof import("./k-campus-scene").createCampus> | null>(null);

  useEffect(() => {
    if (open) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTalking(!reduced);
    const speech = window.setTimeout(() => setTalking(false), 3600);
    const next = reduced ? null : window.setTimeout(() => setPhrase(value => (value + 1) % phrases.length), 14000);
    return () => { window.clearTimeout(speech); if (next) window.clearTimeout(next); };
  }, [open, phrase]);

  useEffect(() => {
    if (!open || !stage.current) return;
    let cancelled = false;
    const host = stage.current;
    setReady(false); setError(false); setState(initial);
    // An explicit click is the only entry point for the 3D engine and geometry.
    import("./k-campus-scene").then(({ createCampus }) => {
      if (cancelled) return;
      try {
        campus.current = createCampus(host, setState);
        setReady(true); host.focus({ preventScroll: true });
      } catch { host.querySelector("canvas")?.remove(); setError(true); }
    }).catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; campus.current?.dispose(); campus.current = null; };
  }, [open, retry]);

  useEffect(() => {
    campus.current?.setPaused(reportOpen);
    if (reportOpen) reportClose.current?.focus();
  }, [reportOpen]);

  useEffect(() => {
    if (!open) return;
    const x = window.scrollX, y = window.scrollY;
    const body = document.body, root = document.documentElement;
    const style = { position: body.style.position, top: body.style.top, left: body.style.left, width: body.style.width, overflow: body.style.overflow, paddingRight: body.style.paddingRight };
    const scrollBehavior = root.style.scrollBehavior;
    const gutter = window.innerWidth - root.clientWidth;
    body.style.position = "fixed"; body.style.top = `-${y}px`; body.style.left = `-${x}px`;
    body.style.width = "100%"; body.style.overflow = "hidden";
    if (gutter) body.style.paddingRight = `${gutter}px`;
    // The portal is a body child: hide and disable every background surface.
    const siblings = Array.from(body.children).filter(node => node instanceof HTMLElement && node !== dialog.current) as HTMLElement[];
    const inert = siblings.map(node => node.inert);
    siblings.forEach(node => { node.inert = true; });
    dialog.current?.querySelector<HTMLButtonElement>(".k-campus-close")?.focus({ preventScroll: true });
    return () => {
      siblings.forEach((node, i) => { node.inert = inert[i]; });
      Object.assign(body.style, style);
      root.style.scrollBehavior = "auto"; window.scrollTo(x, y); root.style.scrollBehavior = scrollBehavior;
      opener.current?.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (reportOpen) { setReportOpen(false); reportButton.current?.focus(); }
        else close();
      }
      if (event.key === "Tab") {
        const controls = Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled]), [tabindex="0"]') ?? []);
        // Game close stays reachable even when the report preview is open.
        const visible = controls.filter(node => !reportOpen || !node.closest('.k-campus-viewport, .k-campus-story'));
        if (visible.length) {
          const first = visible[0], last = visible[visible.length - 1];
          if (event.shiftKey && (document.activeElement === first || !visible.includes(document.activeElement as HTMLElement))) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && (document.activeElement === last || !visible.includes(document.activeElement as HTMLElement))) { event.preventDefault(); first.focus(); }
        }
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [open, reportOpen]);

  function close() {
    setOpen(false); setReportOpen(false); setQuestionOpen(false); setReady(false);
  }

  return <>
    <div className="k-home-callout">
      <button ref={opener} type="button" className="k-callout-control" onClick={() => setOpen(true)} aria-label="Sistemin nasıl çalıştığını gör" aria-haspopup="dialog" aria-expanded={open}>
        <KGuide talking={talking}/>
        <span key={phrase} className="k-speech">{phrases[phrase]}</span>
      </button>
    </div>
    {open && createPortal(
    <section ref={dialog} className="k-campus" role="dialog" aria-modal="true" aria-label="KurumsalSınav etkileşimli sistem demosu">
      <header className="k-campus-header">
        <strong>Bir sınavın yolculuğu</strong>
        <button type="button" className="k-campus-close" onClick={close} aria-label="Oyunu kapat">Kapat ×</button>
      </header>
      <div className="k-campus-viewport">
        <div ref={stage} className="k-campus-canvas" tabIndex={0} role="application" aria-label="K karakterini ok tuşları veya WASD ile yürütün. Telefonda gitmek istediğiniz zemine dokunun."/>
        {!ready && <div className="k-campus-loading" role="status">{error ? <><strong>Kampüs açılamadı</strong><span>3D görüntü bu tarayıcıda başlatılamadı.</span><button type="button" onClick={() => setRetry(v => v + 1)}>Yeniden dene</button></> : <><span className="k-campus-loading-logo">K</span><strong>Kampüs hazırlanıyor…</strong></>}</div>}
        <div className="k-campus-location" aria-live="polite" aria-atomic="true"><span>0{state.stage + 1} / 04</span>{state.nearStop === null ? "Kampüs yolu" : stops[state.stage]}</div>

      </div>
      <div className="k-campus-story" aria-live="polite">
        {state.nearStop === null && <div><strong>Bir sınavın yolculuğunu keşfet.</strong><p>Optik işaretleri takip et, duraklara yaklaş.</p></div>}
        {state.nearStop !== null && state.stage === 0 && <><div><strong>Optik işaretlerin üzerinden yürü.</strong><p>{state.answers >= 5 ? `${state.correct} doğru · ${state.wrong} yanlış · 0 boş. Yoldaki A–E optiklerini takip et!` : `${state.answers} / ${state.total} işaret okundu · İlerlemek için sağa yürü.`}</p></div><span className="k-campus-story-icon" aria-hidden="true">{state.answers}/{state.total}</span></>}
        {state.nearStop !== null && state.stage === 1 && <><div><small>TÜRKİYE GENELİ</small><strong>Şehirler aynı sonuçta buluşuyor.</strong><p>{state.participants ? "Işıklar ulaştıkça örnek katılım artıyor." : "Haritaya doğru yürü, şehirleri uyandır."}</p></div><span className="k-campus-count"><b>{state.participants.toLocaleString("tr-TR")}</b><small>örnek katılım</small></span></>}
        {state.nearStop !== null && state.stage === 2 && <><div><small>SONUÇ AKTARIMI</small><strong>{state.participants < 1250 ? "Sonuçlar güvenle aktarılıyor." : "Her sonuç yerini buldu."}</strong><p>Kurum sırası 3/80 · Türkiye 42/1.250</p></div><span className="k-campus-count"><b>{state.participants.toLocaleString("tr-TR")}</b><small>örnek katılım</small></span></>}
        {state.nearStop !== null && state.stage === 3 && <><div><small>ÖĞRENCİ KARNESİ HAZIR</small><strong>Yolculuk bitti. Sıra gelişimde!</strong><p>Cevaplar, sıralamalar ve kazanım analizi.</p></div><button ref={reportButton} type="button" className="k-campus-report" onClick={() => setReportOpen(true)}>Örnek Karneyi Aç</button></>}
      </div>
      <footer className="k-campus-controls"><span><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> / WASD <span className="k-campus-desktop-hint">ile yürü</span></span><span className="k-campus-touch-hint">Zemine dokun, K yürüsün</span></footer>
      {reportOpen && <div className="k-campus-report-dialog" role="region" aria-label="Örnek öğrenci karne önizlemesi">
        <button ref={reportClose} type="button" onClick={() => { setReportOpen(false); reportButton.current?.focus(); }} aria-label="Karne önizlemesini kapat">×</button>
        <div className="k-campus-report-content"><img src="/home-report.webp?v=2" alt="Anonim örnek öğrenci karnesi"/>
        <button className="k-campus-question" type="button" onClick={() => setQuestionOpen(value => !value)} aria-expanded={questionOpen}>Matematik · 12. soruyu incele</button>
        {questionOpen && <div className="k-campus-question-detail"><strong>Matematik · 12. soru</strong><p>Seçilen: D · Doğru: C</p><p>Kazanım: Çarpanlar ve katlar</p></div>}</div>
      </div>}
    </section>, document.body)}
  </>;
}
