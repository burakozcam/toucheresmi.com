"use client";

import { useEffect, useRef, useState } from "react";
import type { CampusState } from "./k-campus-scene";
import "./k-campus.css";
import KGuide from "./k-guide";

const initial: CampusState = { x: 1.7, stage: 0, answers: 0, participants: 0, moving: false, correct: 0, wrong: 0, total: 15 };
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
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (reportOpen) { setReportOpen(false); reportButton.current?.focus(); }
        else close();
      }
      if (reportOpen && event.key === "Tab") {
        const buttons = reportClose.current?.parentElement?.querySelectorAll<HTMLButtonElement>("button");
        if (buttons?.length) { const first = buttons[0], last = buttons[buttons.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
      }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [open, reportOpen]);

  function close() {
    setOpen(false); setReportOpen(false); setQuestionOpen(false); setReady(false);
    window.setTimeout(() => opener.current?.focus(), 0);
  }

  if (!open) return (
    <div className="k-home-callout">
      <button ref={opener} type="button" className="k-callout-control" onClick={() => setOpen(true)} aria-label="Sistemin nasıl çalıştığını gör">
        <KGuide talking={talking}/>
        <span key={phrase} className="k-speech">{phrases[phrase]}</span>
      </button>
      <figure className="real-report-hero">
        <a href="/home-report.webp?v=2" target="_blank" rel="noreferrer" aria-label="Anonim örnek karneyi büyüt">
          <img src="/home-report.webp?v=2" width="990" height="1400" alt="Sistemin ürettiği örnek öğrenci karnesi: ders performansı, sıralamalar, cevap ve kazanım analizi" fetchPriority="high"/>
        </a>
        <figcaption>Örnek öğrenci karnesi</figcaption>
      </figure>
    </div>
  );

  return (
    <section className="k-campus" aria-label="KurumsalSınav etkileşimli sistem demosu">
      <header className="k-campus-header">
        <strong>Bir sınavın yolculuğu</strong>
        <button type="button" className="k-campus-close" onClick={close} aria-label="Animasyonu Kapat">×</button>
      </header>
      <div className="k-campus-viewport">
        <div ref={stage} className="k-campus-canvas" tabIndex={0} role="application" aria-label="K karakterini ok tuşları veya WASD ile yürütün. Telefonda gitmek istediğiniz zemine dokunun."/>
        {!ready && <div className="k-campus-loading" role="status">{error ? <><strong>Kampüs açılamadı</strong><span>3D görüntü bu tarayıcıda başlatılamadı.</span><button type="button" onClick={() => setRetry(v => v + 1)}>Yeniden dene</button></> : <><span className="k-campus-loading-logo">K</span><strong>Kampüs hazırlanıyor…</strong></>}</div>}
        <div className="k-campus-location" aria-live="polite" aria-atomic="true"><span>0{state.stage + 1} / 04</span>{stops[state.stage]}</div>

      </div>
      <div className="k-campus-story" aria-live="polite">
        {state.stage === 0 && <><div><strong>Optik işaretlerin üzerinden yürü.</strong><p>{state.answers >= 5 ? `${state.correct} doğru · ${state.wrong} yanlış · 0 boş. Yoldaki A–E optiklerini takip et!` : `${state.answers} / ${state.total} işaret okundu · İlerlemek için sağa yürü.`}</p></div><span className="k-campus-story-icon" aria-hidden="true">{state.answers}/{state.total}</span></>}
        {state.stage === 1 && <><div><small>TÜRKİYE GENELİ</small><strong>Şehirler aynı sonuçta buluşuyor.</strong><p>{state.participants ? "Işıklar ulaştıkça örnek katılım artıyor." : "Haritaya doğru yürü, şehirleri uyandır."}</p></div><span className="k-campus-count"><b>{state.participants.toLocaleString("tr-TR")}</b><small>örnek katılım</small></span></>}
        {state.stage === 2 && <><div><small>SONUÇ AKTARIMI</small><strong>{state.participants < 1250 ? "Sonuçlar güvenle aktarılıyor." : "Her sonuç yerini buldu."}</strong><p>Kurum sırası 3/80 · Türkiye 42/1.250</p></div><span className="k-campus-count"><b>{state.participants.toLocaleString("tr-TR")}</b><small>örnek katılım</small></span></>}
        {state.stage === 3 && <><div><small>ÖĞRENCİ KARNESİ HAZIR</small><strong>Yolculuk bitti. Sıra gelişimde!</strong><p>Cevaplar, sıralamalar ve kazanım analizi.</p></div><button ref={reportButton} type="button" className="k-campus-report" onClick={() => setReportOpen(true)}>Örnek Karneyi Aç</button></>}
      </div>
      <footer className="k-campus-controls"><span><kbd>←</kbd><kbd>→</kbd> / WASD <span className="k-campus-desktop-hint">ile yürü</span></span><span className="k-campus-touch-hint">Zemine dokun, K yürüsün</span></footer>
      {reportOpen && <div className="k-campus-report-dialog" role="dialog" aria-modal="true" aria-label="Örnek öğrenci karne önizlemesi">
        <button ref={reportClose} type="button" onClick={() => { setReportOpen(false); reportButton.current?.focus(); }} aria-label="Karne önizlemesini kapat">×</button>
        <div className="k-campus-report-content"><img src="/home-report.webp?v=2" alt="Anonim örnek öğrenci karnesi"/>
        <button className="k-campus-question" type="button" onClick={() => setQuestionOpen(value => !value)} aria-expanded={questionOpen}>Matematik · 12. soruyu incele</button>
        {questionOpen && <div className="k-campus-question-detail"><strong>Matematik · 12. soru</strong><p>Seçilen: D · Doğru: C</p><p>Kazanım: Çarpanlar ve katlar</p></div>}</div>
      </div>}
    </section>
  );
}
