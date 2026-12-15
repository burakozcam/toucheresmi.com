'use client';
import {useEffect,useState} from 'react';
import type {CountdownSettings} from '../../api/src/countdown-settings';
import {countdownRemaining} from '../lib/countdown';
export default function HeroCountdown({settings}:{settings:CountdownSettings|null}){
 const [remaining,setRemaining]=useState<ReturnType<typeof countdownRemaining>>(null);
 useEffect(()=>{if(!settings?.enabled||!settings.date)return;let timer:ReturnType<typeof setInterval>|undefined;const tick=()=>setRemaining(countdownRemaining(settings.date,settings.time));const sync=()=>{clearInterval(timer);if(!document.hidden){tick();timer=setInterval(tick,1000)}};sync();document.addEventListener('visibilitychange',sync);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',sync)}},[settings?.date,settings?.time,settings?.enabled]);
 if(!settings?.enabled||!settings.date)return <aside className="hero-countdown countdown-unset"><small>LGS takvimi</small><p>Doğrulanmış sınav tarihi ayarlandığında geri sayım burada görünecek.</p></aside>;
 return <aside className="hero-countdown" aria-label="LGS geri sayımı"><small>LGS’ye kalan süre</small><div className="hero-countdown-units" aria-live="off">{(['days','hours','minutes','seconds'] as const).map((unit,i)=><div key={unit}><strong key={remaining?.[unit]??'wait'}>{remaining?String(remaining[unit]).padStart(2,'0'):'—'}</strong><span>{['Gün','Saat','Dakika','Saniye'][i]}</span></div>)}</div><p>{remaining?.finished?'Sınav zamanı geldi. ':''}{new Intl.DateTimeFormat('tr-TR',{dateStyle:'long',timeZone:'Europe/Istanbul'}).format(new Date(settings.date+'T12:00:00+03:00'))} · {settings.time} (Türkiye saati)</p><a href={settings.source} target="_blank" rel="noreferrer">{settings.official?'MEB kaynaklı tarih':'Planlanan tarih · resmî olarak doğrulanmadı'}</a></aside>;
}
