'use client';
import {useEffect,useState} from 'react';
import type {CountdownSettings} from '../../api/src/countdown-settings';
import {countdownRemaining} from '../lib/countdown';
export default function HeroCountdown({settings,yks=null}:{settings:CountdownSettings|null;yks?:CountdownSettings|null}){
 const [now,setNow]=useState<number|null>(null);
 const enabled=!!(settings?.enabled&&settings.date||yks?.enabled&&yks.date);
 useEffect(()=>{if(!enabled)return;let timer:ReturnType<typeof setInterval>|undefined;const sync=()=>{clearInterval(timer);if(!document.hidden){setNow(Date.now());timer=setInterval(()=>setNow(Date.now()),1000)}};sync();document.addEventListener('visibilitychange',sync);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',sync)}},[enabled]);
 const active=[{settings,name:'LGS'},{settings:yks,name:'YKS · TYT'}].filter(v=>v.settings?.enabled&&v.settings.date&&countdownRemaining(v.settings.date,v.settings.time));if(!active.length)return null;return <div className="hero-countdowns">{active.map(v=><CountdownCard key={v.name} settings={v.settings!} name={v.name} now={now}/>)}</div>;
}
function CountdownCard({settings,name,now}:{settings:CountdownSettings;name:string;now:number|null}){
 const remaining=now===null?null:countdownRemaining(settings.date,settings.time,now);
 return <aside className="hero-countdown" aria-label={`${name} geri sayımı`}><small>{name==='LGS'?'LGS’ye kalan süre':'YKS · TYT’ye kalan süre'}</small><div className="hero-countdown-units" aria-live="off">{(['days','hours','minutes','seconds'] as const).map((unit,i)=><div key={unit}><strong key={remaining?.[unit]??'wait'}>{remaining?String(remaining[unit]).padStart(2,'0'):'—'}</strong><span>{['Gün','Saat','Dakika','Saniye'][i]}</span></div>)}</div><p>{remaining?.finished?'Sınav zamanı geldi. ':''}{new Intl.DateTimeFormat('tr-TR',{dateStyle:'long',timeZone:'Europe/Istanbul'}).format(new Date(settings.date+'T12:00:00+03:00'))} · {settings.time} (Türkiye saati)</p>{/^https?:\/\//i.test(settings.source)&&<a href={settings.source} target="_blank" rel="noreferrer">{settings.official?'Resmî duyuru':'Kaynak'}</a>}</aside>;
}
