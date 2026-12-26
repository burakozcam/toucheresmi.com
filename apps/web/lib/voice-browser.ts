import type {ConversationVoice,LocalPiperVoice,RecognitionConstructor,VoiceEnvironment} from './voice-conversation';
import {VoiceAudioMonitor} from './voice-audio';
export type SpeechWindow=Window&{SpeechRecognition?:RecognitionConstructor;webkitSpeechRecognition?:RecognitionConstructor};
export const localVoiceOrigin='http://127.0.0.1:3223';
const resources={tracks:0,contexts:0,audioElements:0,objectUrls:0};
export const browserVoiceResources=()=>({...resources});
export function ownVoiceAudioContext(){resources.contexts++;let released=false;return()=>{if(!released){released=true;resources.contexts--}}}
export const isLoopback=()=>typeof location!=='undefined'&&['127.0.0.1','localhost','[::1]'].includes(location.hostname);
export async function localPiperVoices():Promise<LocalPiperVoice[]>{
 if(!isLoopback())return [];
 const response=await fetch(localVoiceOrigin+'/health',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(5000)});
 if(!response.ok)throw Error('Yerel ses motoruna erişilemiyor.');
 const result=await response.json();
 return (result.voices??[]).filter((v:{id:string;ready:boolean})=>v.ready&&['fahrettin','ilkiz'].includes(v.id)).map((v:{id:string;name:string})=>({engine:'local-piper',id:v.id,name:v.name,lang:'tr-TR',localService:true,default:false}));
}
export function speakInBrowser(text:string,voice:ConversationVoice,rate:number,end:()=>void,error:()=>void,start?:()=>void,monitor?:VoiceAudioMonitor):()=>void{
 let stopped=false,started=false,objectUrl='',audio:HTMLAudioElement|null=null;
 const controller=new AbortController();let elementCounted=false;
 let releaseAnalysis:(()=>void)|null=null,playbackContext:AudioContext|null=null,releaseContext:(()=>void)|null=null,playbackSource:MediaElementAudioSourceNode|null=null;
 const startedOnce=()=>{if(!stopped&&!started){started=true;start?.()}};
 const release=()=>{releaseAnalysis?.();releaseAnalysis=null;playbackSource?.disconnect();playbackSource=null;const ctx=playbackContext;playbackContext=null;if(ctx)void ctx.close().catch(()=>{});releaseContext?.();releaseContext=null;if(audio){audio.onended=audio.onerror=audio.onplaying=null;audio.pause();audio.removeAttribute('src');audio.load();audio=null}if(elementCounted){resources.audioElements--;elementCounted=false}if(objectUrl){URL.revokeObjectURL(objectUrl);resources.objectUrls--;objectUrl=''}};
 const finish=(failed:boolean)=>{if(stopped)return;stopped=true;release();if(failed)error();else end()};
 if('engine' in voice){
  if(voice.engine!=='local-piper'){queueMicrotask(()=>finish(true));return()=>{stopped=true}}
  if(!isLoopback()){queueMicrotask(()=>finish(true));return()=>{stopped=true}}
  void (async()=>{try{
   const response=await fetch(localVoiceOrigin+'/synthesize',{method:'POST',headers:{'Content-Type':'application/json','X-KS-Voice':'1'},credentials:'omit',cache:'no-store',body:JSON.stringify({voice:voice.id,text,rate}),signal:controller.signal});
   if(!response.ok)throw Error('Yerel sentez başarısız.');const blob=await response.blob();if(stopped)return;
   objectUrl=URL.createObjectURL(blob);resources.objectUrls++;audio=new Audio(objectUrl);resources.audioElements++;elementCounted=true;audio.onended=()=>finish(false);audio.onerror=()=>finish(true);audio.onplaying=startedOnce;
   if(monitor)try{const ctx=new AudioContext();playbackContext=ctx;releaseContext=ownVoiceAudioContext();await ctx.resume();if(stopped)return;if(ctx.state==='running'){const source=ctx.createMediaElementSource(audio);playbackSource=source;source.connect(ctx.destination);releaseAnalysis=monitor.attach(ctx,source,'piper')}}catch{if(playbackSource)throw Error('Ses çıkış yolu kurulamadı.');/* An unredirected media element can still play without analysis. */}
   if(!stopped)await audio!.play();
  }catch{if(!stopped)finish(true)}})();
 }else{
  releaseAnalysis=monitor?.native()??null;
  // Short utterances avoid long native synthesis stalls; captions keep the original reply.
  const sentences=text.match(/[^.!?]+[.!?]?/g)??[text],chunks:string[]=[];
  for(const sentence of sentences){let rest=sentence.trim();while(rest.length>230){const at=rest.lastIndexOf(' ',230);chunks.push(rest.slice(0,at>0?at:230));rest=rest.slice(at>0?at:230).trim()}if(rest)chunks.push(rest)}
  let index=0,utterance:SpeechSynthesisUtterance|null=null;
  const next=()=>{if(stopped)return;if(index>=chunks.length){finish(false);return}utterance=new SpeechSynthesisUtterance(chunks[index++]);utterance.lang='tr-TR';utterance.voice=voice;utterance.rate=rate;utterance.onstart=startedOnce;utterance.onend=next;utterance.onerror=()=>finish(true);speechSynthesis.speak(utterance)};
  speechSynthesis.cancel();next();
  return()=>{stopped=true;release();if(utterance)utterance.onstart=utterance.onend=utterance.onerror=null;speechSynthesis.cancel()};
 }
 return()=>{stopped=true;controller.abort();release()};
}
export function browserVoiceEnvironment(Recognition:RecognitionConstructor,voices:()=>ConversationVoice[],rate:()=>number):VoiceEnvironment{
 const monitor=new VoiceAudioMonitor();
 return {Recognition,voices,getMedia:async()=>{
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
  for(const track of stream.getTracks()){resources.tracks++;let released=false;const stop=track.stop.bind(track),done=()=>{if(!released){released=true;resources.tracks--}};track.stop=()=>{done();stop()};track.addEventListener?.('ended',done,{once:true})}return stream;
 },readAudio:()=>monitor.read(),observeRecognitionAudio:(context,node)=>monitor.attach(context,node,'microphone'),speak:(text,voice,end,error,start)=>speakInBrowser(text,voice,rate(),end,error,start,monitor),meter:Recognition.usesSharedStream?undefined:stream=>{
  const context=new AudioContext();resources.contexts++;let closed=false;const closeContext=()=>{if(closed)return;closed=true;resources.contexts--;void context.close().catch(()=>{})};
  try{const source=context.createMediaStreamSource(stream),release=monitor.attach(context,source,'microphone');void context.resume().catch(()=>{});return {read:()=>monitor.read().envelope,close:()=>{release();source.disconnect();closeContext()}}}catch(error){closeContext();throw error}
 }};
}
