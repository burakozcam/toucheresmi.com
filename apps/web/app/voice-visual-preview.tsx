'use client';
import {useEffect,useRef,useState} from 'react';
import {LightForm} from '../../../design-reviews/v213-ai/light-form.js';
import type {VoiceState} from '../lib/voice-conversation';
import {silentVoiceAudio,type VoiceAudioFrame} from '../lib/voice-audio';

/** The three existing forms share real audio analysis and the adaptive render budget. */
export default function VoiceVisualPreview({concept,state,getAudio,quality='auto',preferSpeech=false}:{concept:number;state:VoiceState;getAudio?:()=>VoiceAudioFrame;quality?:'auto'|'light'|'balanced';preferSpeech?:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null),form=useRef<LightForm|null>(null),current=useRef({concept,state,getAudio});current.current={concept,state,getAudio};
 const [error,setError]=useState('');
 const [signal,setSignal]=useState({source:'none',available:false});
 const activity=(s:VoiceState)=>s==='listening'?1:s==='processing'?2:['speaking','clarifying'].includes(s)?3:0;
 useEffect(()=>{
  if(!canvas.current)return;const node=canvas.current;let view:LightForm|null=null;const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const watchFallback=()=>{let visible=true;const pause=()=>node.parentElement?.style.setProperty('--kai-fallback-play',document.hidden||!visible?'paused':'running');const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;pause()});observer.observe(node.parentElement??node);pause();document.addEventListener('visibilitychange',pause);return()=>{observer.disconnect();document.removeEventListener('visibilitychange',pause)}};
  // Reserve the smallest devices for speech. No software raster work or signal claim.
  if(quality==='light'||navigator.hardwareConcurrency<=2||((navigator as Navigator&{deviceMemory?:number}).deviceMemory??8)<=2){setError('Bu cihazda hafif görünüm kullanılıyor.');return watchFallback()}
  const sync=()=>{if(!view)return;const {state,concept}=current.current;view.setConcept(concept);view.setTheme(document.documentElement.dataset.theme!=='dark');view.setActivity(activity(state));view.setMotion(state==='processing'?1.3:state==='listening'?.55:.9);view.setRunning(!motion.matches&&!['muted','ended','error'].includes(state))};
  const theme=new MutationObserver(sync);
  try{setError('');view=new LightForm(canvas.current,setError,quality==='balanced'?{tier:1}:undefined);
   // A software GPU competes with ASR/TTS on the CPU. Keep the existing honest
   // state-only CSS fallback for the integrated assistant on those renderers.
   if(preferSpeech&&/SwiftShader|llvmpipe|software/i.test(view.stats().renderer)){view.dispose();form.current=null;setError('Yazılım çizimi yerine hafif görünüm kullanılıyor.');setSignal({source:'none',available:false});const releaseVisibility=watchFallback();return()=>{releaseVisibility();view?.dispose();queueMicrotask(()=>{if(!node.isConnected)view?.gl.getExtension('WEBGL_lose_context')?.loseContext()})}}
   if(process.env.NODE_ENV==='development')(node as HTMLCanvasElement&{__kaiStats?:()=>unknown}).__kaiStats=()=>view?.stats();form.current=view;view.setAudioSampler(()=>current.current.getAudio?.()??silentVoiceAudio());view.setSignalListener(setSignal);sync();theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});motion.addEventListener('change',sync)}catch{setError('Lütfen WebGL 2 destekleyen bir tarayıcıda önizle.');view?.dispose()}
  return()=>{theme.disconnect();motion.removeEventListener('change',sync);view?.dispose();delete (node as HTMLCanvasElement&{__kaiStats?:()=>unknown}).__kaiStats;form.current=null;queueMicrotask(()=>{if(!node.isConnected)view?.gl.getExtension('WEBGL_lose_context')?.loseContext()})};
 },[quality,preferSpeech]);
 useEffect(()=>{const view=form.current;if(!view)return;view.setConcept(concept);view.setActivity(activity(state));view.setMotion(state==='processing'?1.3:state==='listening'?.55:.9);view.setRunning(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!['muted','ended','error'].includes(state))},[concept,state]);
 return <div className="voice-visual-preview" data-state={state} data-preview-only="true" data-audio-source={signal.source} data-audio-measured={String(signal.available)}><canvas ref={canvas} hidden={!!error} aria-label={`${['Gelgit','İpek','Nefes'][concept]} · KAI görsel önizlemesi`}/>{error&&<div className="voice-visual-fallback" role="img" aria-label="KAI hafif görünüm"/>}<small hidden>{error||(signal.available?(signal.source==='piper'?'Piper sesinin gerçek analizi':signal.source==='device-tts'?'KAI yanıt sesinin gerçek analizi':'Mikrofonun gerçek analizi'):signal.source==='native-tts'?'Cihaz sesi: ses verisine erişim yok; durum hareketi':'Durum hareketi · ses sinyali yok')}</small></div>;
}
