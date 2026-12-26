import {DeviceTts} from './device-tts';
import {VoiceAudioMonitor} from './voice-audio';
import {ownVoiceAudioContext,speakInBrowser} from './voice-browser';
import {turkishSpeechText} from './turkish-speech';
import recordings from './kai-recordings.json';
import {kaiRecordingTexts} from './kai-recording-texts';
import type {KaiPreferences} from './kai-preferences';
export const sedaDownloadBytes=207105758;
export const sedaCache='ks-seda-2c83ccb242af28cf35c4c908e6d92faedcbdb908';
type Clip={path:string;bytes:number;sha256:string;durationMs:number};
const files=recordings.files as Partial<Record<keyof typeof kaiRecordingTexts,Clip>>;
export function standardRecording(text:string){const normalized=turkishSpeechText(text);return Object.entries(kaiRecordingTexts).find(([,value])=>turkishSpeechText(value)===normalized)?.[0] as keyof typeof kaiRecordingTexts|undefined}
export type OutputNotice={kind:'recording'|'system'|'summary';text:string;spokenText?:string};
/** One unlocked playback context per conversation; all model inference lives in its worker. */
export class KaiVoiceOutput{
 readonly monitor=new VoiceAudioMonitor();
 readonly tts=new DeviceTts('/voice-engine/seda-worker.js',sedaDownloadBytes);
 private context:AudioContext|null=null;private releaseContext:(()=>void)|null=null;
 private stopped=false;private cancelCurrent:(()=>void)|null=null;private sedaApproved=false;
 constructor(private preferences:()=>KaiPreferences,private notice:(notice:OutputNotice)=>void){
  this.context=new AudioContext();this.releaseContext=ownVoiceAudioContext();void this.context.resume().catch(()=>{});
 }
 status(){return {tts:this.tts.status(),playbackContexts:this.context?1:0,playing:!!this.cancelCurrent}}
 async prepareSeda(approved:boolean,progress?:Parameters<DeviceTts['prepare']>[1]){await this.tts.prepare(approved,progress);this.sedaApproved=approved}
 speak(text:string,end:()=>void,error:()=>void,start?:()=>void){
  this.cancelCurrent?.();let cancelled=false,node:AudioBufferSourceNode|null=null,releaseAnalysis:(()=>void)|null=null,nativeCancel:(()=>void)|null=null;
  const controller=new AbortController();
  const cleanup=()=>{releaseAnalysis?.();releaseAnalysis=null;if(node){node.onended=null;try{node.stop()}catch{}node.disconnect();node=null}this.cancelCurrent=null};
  const finish=(failed=false)=>{if(cancelled||this.stopped)return;cancelled=true;cleanup();if(failed)error();else end()};
  const cancel=()=>{cancelled=true;controller.abort();nativeCancel?.();cleanup();if(this.tts.status().pending)this.tts.dispose()};this.cancelCurrent=cancel;
  void(async()=>{try{
   const pref=this.preferences();let pcm:Float32Array|undefined,buffer:AudioBuffer|undefined,sampleRate=22050;
   if(pref.voice==='seda'){
    if(!this.tts.status().ready)await this.tts.prepare(this.sedaApproved);
    if(cancelled)return;
    const result=await this.tts.synthesize(text.slice(0,800),pref.rate);pcm=result.pcm;sampleRate=result.sampleRate;
   }else{
    const exact=standardRecording(text),native=window.speechSynthesis?.getVoices().filter(v=>/^tr(?:-|$)/i.test(v.lang)&&v.localService).sort((a,b)=>Number(b.default)-Number(a.default))[0];
    if(pref.voice==='system'||!exact&&native){
     if(!native)throw Error('no-native-voice');
     this.notice({kind:'system',text:'Cihazın yerel Türkçe sesi.'});
     nativeCancel=speakInBrowser(text,native,pref.rate,()=>finish(),()=>finish(true),start,this.monitor);return;
    }
    const id=exact??(/için arama bağlantısını hazırladım/.test(text)?'internet':'dynamic'),file=files[id];
    if(!file)throw Error('recording-unavailable');
    this.notice({kind:exact?'recording':'summary',spokenText:kaiRecordingTexts[id],text:exact?'Seda ile hazırlanmış standart kayıt.':id==='internet'?'Standart ses bağlantıyı bildirir; arama metni sağdaki kartta.':'Standart kayıt bu değişken yanıtı okuyamıyor. Tam metin sohbette; Seda ile dinleyebilirsin.'});
    const cache=await caches.open('ks-kai-recordings-'+recordings.revision),url=new URL(file.path,location.origin).href;
    let response=await cache.match(url),cached=!!response;if(!response)response=await fetch(url,{signal:controller.signal,cache:'no-store',credentials:'omit',redirect:'error'});
    if(!response.ok||Number(response.headers.get('Content-Length')||file.bytes)>file.bytes)throw Error('recording-response');
    const reader=response.body?.getReader();if(!reader)throw Error('recording-stream');const data=new Uint8Array(file.bytes);let offset=0;
    try{while(true){const {done,value}=await reader.read();if(done)break;if(offset+value.length>file.bytes)throw Error('recording-limit');data.set(value,offset);offset+=value.length}}catch(e){await reader.cancel();throw e}
    const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(b=>b.toString(16).padStart(2,'0')).join('');
    if(offset!==file.bytes||hash!==file.sha256){await cache.delete(url);throw Error('recording-integrity')}
    if(cancelled)return;if(!cached)try{await cache.put(url,new Response(data))}catch{/* Playback can continue without a persistent clip cache. */}
    if(cancelled||!this.context)return;buffer=await this.context.decodeAudioData(data.buffer);
   }
   if(cancelled||this.stopped||!this.context)return;const ctx=this.context;
   if(pcm){buffer=ctx.createBuffer(1,pcm.length,sampleRate);buffer.copyToChannel(new Float32Array(pcm),0)}
   node=ctx.createBufferSource();node.buffer=buffer!;if(pref.voice!=='seda')node.playbackRate.value=pref.rate;
   node.connect(ctx.destination);releaseAnalysis=this.monitor.attach(ctx,node,'device-tts');node.onended=()=>finish();
   await ctx.resume();if(cancelled||!node)return;if(ctx.state!=='running')throw Error('audio-blocked');node.start();start?.();
  }catch{if(!cancelled)finish(true)}})();
  return cancel;
 }
 dispose(){this.stopped=true;this.cancelCurrent?.();this.cancelCurrent=null;this.tts.dispose();const ctx=this.context;this.context=null;if(ctx)void ctx.close().catch(()=>{});this.releaseContext?.();this.releaseContext=null}
}
