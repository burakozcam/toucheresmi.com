"use client";
import {panelGreeting} from '../../lib/session-greeting';
import UiIcon from "../ui-icon";


import { useEffect, useState } from "react";
import quotes from "../../data/motivational-quotes.json";

export default function MotivationBanner({ firstName = "" }: { firstName?: string }) {
  const [now, setNow] = useState<Date | null>(null);
  const [visible, setVisible] = useState(false);
  const [quoteIndex, setQuoteIndex] = useState(0);
  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const timer = window.setInterval(update, 30000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    try { setVisible(!window.sessionStorage.getItem("kurumsal-motivation-dismissed")); }
    catch { setVisible(false); }
    try{const previous=Number(localStorage.getItem("ks-quote-index")??-1);const next=(Number.isInteger(previous)&&previous>=-1?previous+1:0)%quotes.length;setQuoteIndex(next);localStorage.setItem("ks-quote-index",String(next));}catch{setQuoteIndex(Math.floor(Math.random()*quotes.length));}
  }, []);
  function moveQuote(delta:number){setQuoteIndex(i=>{const next=(i+delta+quotes.length)%quotes.length;try{localStorage.setItem("ks-quote-index",String(next));}catch{}return next;});}
  useEffect(()=>{if(!visible)return;const timer=window.setInterval(()=>moveQuote(1),60000);return()=>window.clearInterval(timer);},[visible]);
  const quote = quotes[quoteIndex];
  const date = now ? new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" }).format(now) : "";
  const time = now ? new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Europe/Istanbul" }).format(now) : "--:--";
  function closeQuote() {
    setVisible(false);
    try { window.sessionStorage.setItem("kurumsal-motivation-dismissed", "1"); } catch { /* session storage is optional */ }
  }
  return <aside className="welcome-motivation-card" aria-label="Panel karşılama alanı">
    <div className="welcome-card-heading"><div><h1>Hoş geldiniz{firstName ? `, ${firstName}` : ""}</h1><p>{now?panelGreeting(now):'Paneliniz hazır.'} Sınav süreçlerinizi buradan yönetebilirsiniz.</p></div><div className="welcome-clock"><time>{time}</time><span>{date}</span></div></div>
    {visible ? <div className="welcome-quote"><span className="motivation-mark" aria-hidden="true">“</span><div><blockquote>{quote.text}</blockquote><p>— {quote.author} {quote.source&&<a data-help-id="panel-motivation-banner-1" href={quote.source} target="_blank" rel="noreferrer" title={quote.note}>Kaynak <UiIcon name="arrow"/></a>}</p></div><div className="quote-controls"><button data-help-id="panel-motivation-banner-2" type="button" aria-label="Önceki söz" onClick={() => moveQuote(-1)}><UiIcon name="arrow-left"/></button><span>{quoteIndex + 1} / {quotes.length}</span><button data-help-id="panel-motivation-banner-3" type="button" aria-label="Sonraki söz" onClick={() => moveQuote(1)}><UiIcon name="arrow-right"/></button><button data-help-id="panel-motivation-banner-4" type="button" className="quote-close" aria-label="Özlü sözü kapat" onClick={closeQuote}><UiIcon name="close"/></button></div></div> : <button data-help-id="panel-motivation-banner-5" type="button" className="quote-toggle" onClick={() => { setVisible(true); try { sessionStorage.removeItem("kurumsal-motivation-dismissed"); } catch { /* session storage is optional */ } }}>Günün sözünü göster</button>}
  </aside>;
}
