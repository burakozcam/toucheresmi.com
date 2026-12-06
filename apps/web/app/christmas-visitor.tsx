"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import "./christmas-visitor.css";

const DISMISSED_KEY = "ks-christmas-dismissed";
const AUDIO_CLIP = "/seasonal/jingle-bells-01-39.m4a";
let dismissedInMemory = false;
const colors = ["#d85870", "#4eaaa0", "#e8bb57", "#9083d2", "#6ba4d5", "#ef9971", "#a0c66d"];

export default function ChristmasVisitor() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let dismissed = dismissedInMemory;
    try { dismissed ||= sessionStorage.getItem(DISMISSED_KEY) === "1"; } catch { /* In-memory fallback. */ }
    try { dismissed ||= document.cookie.split(";").some(value => value.trim() === `${DISMISSED_KEY}=1`); } catch { /* Storage fallback above. */ }
    setVisible(!dismissed);
  }, []);
  function dismiss() {
    dismissedInMemory = true;
    try { sessionStorage.setItem(DISMISSED_KEY, "1"); } catch { /* In-memory fallback. */ }
    // A session cookie also covers newly opened tabs in this browser session.
    try { document.cookie = `${DISMISSED_KEY}=1; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`; } catch { /* In-memory/storage fallback. */ }
    setVisible(false);
  }
  return visible ? <Visitor onDismiss={dismiss}/> : null;
}

function Visitor({ onDismiss }: { onDismiss: () => void }) {
  const root = useRef<HTMLElement>(null), traveler = useRef<HTMLDivElement>(null), santaHead=useRef<SVGGElement>(null);
  const effects = useRef<HTMLDivElement>(null), audio = useRef<HTMLAudioElement | null>(null);
  const requested = useRef(false), generation = useRef(0), fireworksBusy = useRef(false);
  const fire = useRef<() => void>(() => {}), greet = useRef<(active: boolean) => void>(() => {});
  const [playing, setPlaying] = useState(false), [status, setStatus] = useState("");

  const stopAudio = useCallback(() => {
    requested.current = false;
    generation.current++;
    if (audio.current) { audio.current.pause(); audio.current.currentTime = 0; }
    setPlaying(false);
  }, []);

  function toggleMusic() {
    if (requested.current) { stopAudio(); setStatus("Müzik durduruldu."); return; }
    if (!audio.current) {
      // No src, audio element or preload request exists before the first gesture.
      const player = new Audio();
      player.preload = "none";
      player.loop = false;
      player.src = AUDIO_CLIP;
      player.addEventListener("playing", () => {
        if (!requested.current || document.hidden) { stopAudio(); return; }
        setPlaying(true); setStatus("Jingle Bells Ukulele çalıyor. Durdurmak için tekrar tıklayın.");
      });
      player.addEventListener("waiting", () => setPlaying(false));
      player.addEventListener("pause", () => setPlaying(false));
      player.addEventListener("ended", () => { stopAudio(); setStatus("Müzik bitti."); });
      player.addEventListener("error", () => { stopAudio(); setStatus("Müzik oynatılamadı. Yeniden deneyebilirsiniz."); });
      // This separate, finite clip ends at exactly 38 s (original 00:39), even
      // while JS timers are throttled. Native ended handles the UI cleanup.
      audio.current = player;
    }
    requested.current = true;
    const attempt = ++generation.current;
    audio.current.currentTime = 0;
    void audio.current.play().catch(() => {
      if (generation.current !== attempt) return;
      stopAudio(); setStatus("Müzik oynatılamadı. Yeniden deneyebilirsiniz.");
    });
  }

  useEffect(() => {
    const scene = root.current!, actor = traveler.current!, layer = effects.current!,head=santaHead.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)"), mobile = matchMedia("(max-width: 600px)"),finePointer=matchMedia("(hover: hover) and (pointer: fine)");
    let disposed = false, direction = 1, travel: Animation | null = null,headFrame=0,headAngle=0,pointerX=0,pointerY=0,hasPointer=false;
    let hoverTimer: ReturnType<typeof setTimeout> | undefined;
    let greeting = false, giftBusy = false;
    const transient = new Set<Animation>();
    const canTrackHead=()=>!disposed&&!document.hidden&&!motion.matches&&!mobile.matches&&finePointer.matches;
    function trackHead(){
      headFrame=0;
      if(!canTrackHead()){head.style.transform="rotate(0deg)";headAngle=0;return;}
      const bounds=head.getBoundingClientRect(),dx=(pointerX-(bounds.left+bounds.width/2))*(scene.dataset.direction==="left"?-1:1),dy=pointerY-(bounds.top+bounds.height/2);
      const target=hasPointer?Math.max(-12,Math.min(12,Math.atan2(dy,dx)*180/Math.PI)):0;
      headAngle+=(target-headAngle)*.12;
      head.style.transform=`rotate(${headAngle}deg)`;
      headFrame=requestAnimationFrame(trackHead);
    }
    function startHead(){if(canTrackHead()&&!headFrame)headFrame=requestAnimationFrame(trackHead);}
    function stopHead(){if(headFrame)cancelAnimationFrame(headFrame);headFrame=0;headAngle=0;head.style.transform="rotate(0deg)";}
    function pointerMove(event:PointerEvent){if(event.pointerType!=="mouse"||!canTrackHead())return;pointerX=event.clientX;pointerY=event.clientY;hasPointer=true;startHead();}
    const blocked = () => document.hidden || motion.matches;
    const limit = () => Math.max(0, scene.clientWidth - actor.offsetWidth - (mobile.matches ? 86 : 116) - 12);
    function syncPause() {
      const paused = document.hidden || greeting || motion.matches;
      scene.dataset.paused = String(paused);
      if (travel) { if (paused) travel.pause(); else travel.play(); }
    }
    function walk(from: number) {
      if (disposed) return;
      if(motion.matches){travel?.cancel();actor.style.transform=`translateX(${Math.min(120,limit())}px)`;scene.dataset.paused='true';return;}
      const end = direction === 1 ? limit() : 0;
      scene.dataset.direction = direction === 1 ? "right" : "left";
      travel = actor.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${end}px)` }], {
        duration: Math.max(100, Math.abs(end - from) / (mobile.matches ? 25 : 34) * 1000), fill: "forwards", easing: "linear",
      });
      travel.onfinish = () => { travel?.cancel(); actor.style.transform = `translateX(${end}px)`; direction *= -1; walk(end); };
      syncPause();
    }
    function resize() {
      const x = new DOMMatrixReadOnly(getComputedStyle(actor).transform).m41;
      travel?.cancel();
      walk(Math.min(Math.max(0, x), limit()));
      if(canTrackHead())startHead();else stopHead();
    }
    function clearEffects() {
      for (const animation of transient) animation.cancel();
      transient.clear(); layer.replaceChildren();
      giftBusy = false; fireworksBusy.current = false;
    }
    function animate(node: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) {
      layer.append(node);
      const animation = node.animate(frames, options);
      transient.add(animation);
      return animation.finished.then(() => {}).catch(() => {}).finally(() => { transient.delete(animation); node.remove(); });
    }
    function gifts() {
      if (blocked() || greeting || giftBusy) return;
      giftBusy = true;
      const box = actor.getBoundingClientRect(), bounds = scene.getBoundingClientRect();
      const origin = direction === 1 ? box.left + box.width * .3 : box.right - box.width * .3;
      const count = Math.random() < .5 ? 6 : 7, scale = mobile.matches ? .65 : 1;
      const jobs: Promise<void>[] = [];
      for (let i = 0; i < count; i++) {
        const distance = (38 + i * 17 + Math.random() * 22) * scale;
        const height = (28 + (i % 3) * 31 + Math.random() * 24) * scale;
        const dx = -direction * distance, duration = 1100 + i * 95 + Math.random() * 200;
        const particle = document.createElement("span"); particle.className = "christmas-gift";
        particle.style.cssText = `left:${origin - bounds.left}px;top:${box.top - bounds.top + box.height * .5}px;--gift-color:${colors[i]};--trail-angle:${direction === 1 ? 0 : 180}deg`;
        const trail = document.createElement("i"); trail.className = "christmas-wind"; particle.append(trail);
        const gift = document.createElement("b"); gift.className = "christmas-gift-box"; particle.append(gift);
        // The trail follows the tangent of each segment of the ballistic arc.
        const angleUp = Math.atan2(-height, dx) * 180 / Math.PI + 180;
        const angleDown = Math.atan2(height + box.height * .4, dx * .55) * 180 / Math.PI + 180;
        const trailAnimation = trail.animate([
          { transform: `rotate(${angleUp}deg) scaleX(.3)`, opacity: 0 },
          { transform: `rotate(${angleUp}deg) scaleX(1)`, opacity: .48, offset: .2 },
          { transform: `rotate(${angleDown}deg) scaleX(.7)`, opacity: .25, offset: .75 },
          { transform: `rotate(${angleDown}deg) scaleX(.1)`, opacity: 0 },
        ], { duration, delay: i * 45, fill: "both" });
        transient.add(trailAnimation);
        void trailAnimation.finished.catch(() => {}).finally(() => transient.delete(trailAnimation));
        gift.style.transform = `rotate(${i * 19 - 40}deg)`;
        jobs.push(animate(particle, [
          { transform: "translate(0,0)", opacity: 0 },
          { transform: `translate(${dx * .18}px,${-height * .55}px)`, opacity: 1, offset: .17 },
          { transform: `translate(${dx * .55}px,${-height}px)`, opacity: 1, offset: .45 },
          { transform: `translate(${dx}px,${box.height * .4}px)`, opacity: 0 },
        ], { duration, delay: i * 45, fill: "both", easing: "linear" }));
      }
      void Promise.all(jobs).finally(() => { giftBusy = false; });
    }
    fire.current = () => {
      if (blocked() || fireworksBusy.current) return;
      fireworksBusy.current = true;
      const jobs: Promise<void>[] = [];
      const bursts = mobile.matches ? 2 : 3, sparks = mobile.matches ? 9 : 16;
      for (let b = 0; b < bursts; b++) {
        const x = scene.clientWidth * (.22 + b * .25), y = scene.clientHeight - (mobile.matches ? 125 : 195) - b % 2 * 45;
        const rocket = document.createElement("span"); rocket.className = "christmas-rocket"; rocket.style.cssText = `left:${x}px;top:${scene.clientHeight}px;background:${colors[b]}`;
        jobs.push(animate(rocket, [{ transform: "translateY(0)", opacity: 0 }, { opacity: 1, offset: .15 }, { transform: `translateY(${y - scene.clientHeight}px)`, opacity: 0 }], { duration: 650, delay: b * 180, fill: "both", easing: "ease-out" }));
        for (let i = 0; i < sparks; i++) {
          const angle = i / sparks * Math.PI * 2, radius = (mobile.matches ? 40 : 65) + Math.random() * 24;
          const spark = document.createElement("span"); spark.className = "christmas-spark"; spark.style.cssText = `left:${x}px;top:${y}px;background:${colors[(i + b) % colors.length]};color:${colors[(i + b) % colors.length]}`;
          jobs.push(animate(spark, [
            { transform: "translate(0,0) scale(.2)", opacity: 0 },
            { transform: `translate(${Math.cos(angle) * radius * .12}px,${Math.sin(angle) * radius * .12}px) scale(1)`, opacity: 1, offset: .12 },
            { transform: `translate(${Math.cos(angle) * radius}px,${Math.sin(angle) * radius + 26}px) scale(.25)`, opacity: 0 },
          ], { duration: 1000, delay: 550 + b * 180, fill: "both", easing: "cubic-bezier(.15,.6,.4,1)" }));
        }
      }
      void Promise.all(jobs).finally(() => { fireworksBusy.current = false; });
    };
    greet.current = active => {
      clearTimeout(hoverTimer);
      greeting = active && !motion.matches;
      scene.dataset.greeting = String(greeting); syncPause();
      if (greeting) hoverTimer = setTimeout(() => { greeting = false; scene.dataset.greeting = "false"; syncPause(); }, 2200);
    };
    function visibility() {
      if (document.hidden) { clearEffects(); stopAudio(); setStatus(""); greet.current(false);stopHead(); } else startHead();
      syncPause();
    }
    function preference() { clearEffects(); greet.current(false); resize();if(canTrackHead())startHead();else stopHead(); }
    const observer = new ResizeObserver(resize); observer.observe(scene);
    const giftTimer = setInterval(gifts, 10500);
    // Keep every underlying page control usable as the visitor crosses the viewport.
    const avoidControls=()=>{const box=actor.getBoundingClientRect();const overlap=[...document.querySelectorAll<HTMLElement>('a,button,input,select,textarea')].some(node=>{if(scene.contains(node))return false;const r=node.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>box.top-34&&r.top<box.bottom&&r.right>box.left-10&&r.left<box.right+20;});actor.style.visibility=overlap?'hidden':'';};
    const controlTimer=setInterval(avoidControls,250);avoidControls();

    document.addEventListener("visibilitychange", visibility);
    motion.addEventListener("change", preference);
    mobile.addEventListener("change",preference);
    finePointer.addEventListener("change",preference);
    window.addEventListener("pointermove",pointerMove,{passive:true});
    walk(0);
    return () => {
      disposed = true; clearTimeout(hoverTimer); clearInterval(giftTimer);clearInterval(controlTimer); observer.disconnect();
      document.removeEventListener("visibilitychange", visibility); motion.removeEventListener("change", preference);
      mobile.removeEventListener("change",preference);finePointer.removeEventListener("change",preference);window.removeEventListener("pointermove",pointerMove);stopHead();
      travel?.cancel(); clearEffects(); fire.current = () => {}; greet.current = () => {};
      stopAudio();
      if (audio.current) { audio.current.removeAttribute("src"); audio.current.load(); audio.current = null; }
    };
  }, [stopAudio]);

  const parts = "/seasonal/santa-parts.svg";
  return <aside ref={root} className="christmas-scene" aria-label="Noel Baba sürprizi" data-playing={playing} data-direction="right">
    <div ref={effects} className="christmas-effects" aria-hidden="true"/>
    <div ref={traveler} className="christmas-traveler">
      <div className="christmas-facing">
        <img className="christmas-cart" src="/seasonal/gift-cart.svg" width="110" height="100" alt="" draggable={false}/>
        <button type="button" className="christmas-music" aria-label={playing ? "Noel müziğini durdur" : "Noel müziğini başlat"} aria-pressed={playing} onClick={toggleMusic} title="Müziği başlat / durdur">
          <span aria-hidden="true">{playing ? "Ⅱ" : "♫"}</span>
        </button>
        <div className="christmas-notes" aria-hidden="true"><i>♪</i><i>♫</i><i>♬</i></div>
        <button type="button" className="christmas-santa" aria-label="Noel Baba: havai fişek ve müziği başlat veya durdur" onClick={() => { toggleMusic(); fire.current(); }}
          onPointerEnter={event => { if (event.pointerType === "mouse") greet.current(true); }} onPointerLeave={() => greet.current(false)} onFocus={() => greet.current(true)} onBlur={() => greet.current(false)}>
          <svg viewBox="0 0 80 116" aria-hidden="true" focusable="false">
            <ellipse cx="40" cy="112" rx="28" ry="3" fill="#233b48" opacity=".14"/>
            <g className="christmas-leg christmas-leg-back"><use href={`${parts}#leg`}/></g>
            <g className="christmas-leg christmas-leg-front"><use href={`${parts}#leg`}/></g>
            <g className="christmas-body"><use href={`${parts}#body`}/><g ref={santaHead} className="christmas-head"><g className="christmas-head-side"><use href={`${parts}#head`}/></g><g className="christmas-head-front"><use href={`${parts}#front`}/></g></g><g className="christmas-arm"><use href={`${parts}#arm`}/></g></g>
          </svg>
        </button>
      </div>
      <button type="button" className="christmas-close" aria-label="Noel Baba animasyonunu kapat" onClick={() => { stopAudio(); onDismiss(); }} title="Bu oturum için kapat"><span aria-hidden="true">×</span></button>
    </div>
    <span className="sr-only" role="status" aria-live="polite">{status}</span>
  </aside>;
}
