'use client';
import {useEffect,useRef,useState} from 'react';
import {LightForm} from '../../../design-reviews/v213-ai/light-form.js';
import type {VoiceState} from '../lib/voice-conversation';
import {silentVoiceAudio,type VoiceAudioFrame} from '../lib/voice-audio';

/** Local review only. The selection is never persisted or accepted as a brand decision. */
export default function VoiceVisualPreview({concept,state,getAudio}:{concept:number;state:VoiceState;getAudio?:()=>VoiceAudioFrame}){
 const canvas=useRef<HTMLCanvasElement>(null),form=useRef<LightForm|null>(null),current=useRef({concept,state,getAudio});current.current={concept,state,getAudio};
 const [error,setError]=useState('');
 const [signal,setSignal]=useState({source:'none',available:false});
 const activity=(s:VoiceState)=>s==='listening'?1:s==='processing'?2:['speaking','clarifying'].includes(s)?3:0;
 useEffect(()=>{
  if(!canvas.current)return;const node=canvas.current;let view:LightForm|null=null;const motion=matchMedia('(prefers-reduced-motion: reduce)');
  // Reserve the smallest devices for speech. No software raster work or signal claim.
  if(navigator.hardwareConcurrency<=2||((navigator as Navigator&{deviceMemory?:number}).deviceMemory??8)<=2){setError('Bu cihazda hafif görünüm kullanılıyor.');const pause=()=>node.parentElement?.style.setProperty('--kai-fallback-play',document.hidden?'paused':'running');pause();document.addEventListener('visibilitychange',pause);return()=>document.removeEventListener('visibilitychange',pause)}
  const sync=()=>{if(!view)return;const {state,concept}=current.current;view.setConcept(concept);view.setTheme(document.documentElement.dataset.theme!=='dark');view.setActivity(activity(state));view.setMotion(state==='processing'?1.3:state==='listening'?.55:.9);view.setRunning(!motion.matches&&!['muted','ended','error'].includes(state))};
  const theme=new MutationObserver(sync);
  try{view=new LightForm(canvas.current,setError);if(process.env.NODE_ENV==='development')(node as HTMLCanvasElement&{__kaiStats?:()=>unknown}).__kaiStats=()=>view?.stats();form.current=view;view.setAudioSampler(()=>current.current.getAudio?.()??silentVoiceAudio());view.setSignalListener(setSignal);sync();theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});motion.addEventListener('change',sync)}catch{setError('Lütfen WebGL 2 destekleyen bir tarayıcıda önizle.');view?.dispose()}
  return()=>{theme.disconnect();motion.removeEventListener('change',sync);view?.dispose();delete (node as HTMLCanvasElement&{__kaiStats?:()=>unknown}).__kaiStats;form.current=null;queueMicrotask(()=>{if(!node.isConnected)view?.gl.getExtension('WEBGL_lose_context')?.loseContext()})};
 },[]);
 useEffect(()=>{const view=form.current;if(!view)return;view.setConcept(concept);view.setActivity(activity(state));view.setMotion(state==='processing'?1.3:state==='listening'?.55:.9);view.setRunning(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!['muted','ended','error'].includes(state))},[concept,state]);
 return <div className="voice-visual-preview" data-state={state} data-preview-only="true" data-audio-source={signal.source} data-audio-measured={String(signal.available)}><canvas ref={canvas} hidden={!!error} aria-label={`${['Gelgit','İpek','Nefes'][concept]} · KAI görsel önizlemesi`}/>{error&&<div className="voice-visual-fallback" role="img" aria-label="KAI hafif görünüm"/>}<small hidden>{error||(signal.available?(signal.source==='piper'?'Piper sesinin gerçek analizi':'Mikrofonun gerçek analizi'):signal.source==='native-tts'?'Cihaz sesi: ses verisine erişim yok; durum hareketi':'Durum hareketi · ses sinyali yok')}</small></div>;
}
