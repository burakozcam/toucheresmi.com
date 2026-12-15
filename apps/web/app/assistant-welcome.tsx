'use client';
import {useEffect,useState} from 'react';
import AssistantAvatar from './assistant-avatar';
export default function AssistantWelcome({name}:{name?:string}){
 const [greeting,setGreeting]=useState('Merhaba');
 useEffect(()=>{const hour=Number(new Intl.DateTimeFormat('tr-TR',{hour:'numeric',hourCycle:'h23',timeZone:'Europe/Istanbul'}).format(new Date()));setGreeting(hour<6?'İyi geceler':hour<12?'Günaydın':hour<18?'İyi günler':'İyi akşamlar')},[]);
 return <div className="assistant-welcome-copy"><AssistantAvatar/><h4>{greeting}{name?`, ${name.trim().split(/\s+/)[0]}!`:'!'}</h4><p>Bugün hangi konuyu birlikte çalışalım?</p><small>Sana açılan sonuçlardan başlayarak bir sonraki adımı bulalım.</small></div>;
}
