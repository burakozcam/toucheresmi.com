'use client';
import {useEffect,useState} from 'react';
import KMascot from './k-mascot';
import {useVisualTyping} from './use-visual-typing';
import {givenName} from '../../api/lib/given-name';
const welcomeText=['Bugün hangi konuyu birlikte çalışalım?'];
export default function AssistantWelcome({name}:{name?:string}){
 const typing=useVisualTyping(welcomeText,true,false);
 const [greeting,setGreeting]=useState('Merhaba');
 useEffect(()=>{const hour=Number(new Intl.DateTimeFormat('tr-TR',{hour:'numeric',hourCycle:'h23',timeZone:'Europe/Istanbul'}).format(new Date()));setGreeting(hour<6?'İyi geceler':hour<12?'Günaydın':hour<18?'İyi günler':'İyi akşamlar')},[]);
 return <div className="assistant-welcome-copy"><div className="assistant-welcome-mascot" data-playing={typing.running}><KMascot wave/></div><h4>{greeting}{givenName(name)?`, ${givenName(name)}!`:'!'}</h4><p className="welcome-typing"><span className="sr-only">Bugün hangi konuyu birlikte çalışalım?</span><span ref={typing.root} aria-hidden="true">{typing.text}<i/></span></p><small>Sana açılan sonuçlardan başlayarak bir sonraki adımı bulalım.</small></div>;
}
