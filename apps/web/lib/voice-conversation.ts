import {turkishSpeechText} from './turkish-speech';
import {voiceClarification,type VoiceAnswer,type VoiceTranscript,type VoiceWord} from './voice-understanding';
import {silentVoiceAudio,type VoiceAudioFrame} from './voice-audio';
export type VoiceState='idle'|'requesting-permission'|'listening'|'processing'|'speaking'|'clarifying'|'muted'|'reconnecting'|'ended'|'error';
export type LocalPiperVoice={engine:'local-piper';id:string;name:string;lang:'tr-TR';localService:true;default:boolean};
export type DeviceConversationVoice={engine:'device-tts'|'recordings';id:string;name:string;lang:'tr-TR';localService:true;default:boolean};
export type ConversationVoice=SpeechSynthesisVoice|LocalPiperVoice|DeviceConversationVoice;
export type VoiceMetric={type:'recognition-ready'|'endpoint'|'answer'|'speech-start'|'response-latency';durationMs:number};
export interface Recognition {
 lang:string;continuous:boolean;interimResults:boolean;processLocally?:boolean;
 onstart:(()=>void)|null;onend:(()=>void)|null;onerror:((event:{error:string})=>void)|null;
 onspeechend?:(()=>void)|null;
 useStream?:(stream:MediaStream)=>void;
 useAudioObserver?:(observer:(context:AudioContext,node:AudioNode)=>()=>void)=>void;
 onresult:((event:{resultIndex:number;results:ArrayLike<{isFinal:boolean;0:{transcript:string;confidence?:number;words?:VoiceWord[]}}>})=>void)|null;
 start():void;abort():void;stop():void;
}
export type RecognitionConstructor={new():Recognition;available?:(options:{langs:string[];processLocally:boolean})=>Promise<string>;install?:(options:{langs:string[];processLocally:boolean})=>Promise<boolean>;usesSharedStream?:boolean};
export type VoiceEnvironment={
 Recognition:RecognitionConstructor;getMedia:()=>Promise<MediaStream>;
 waitForPlayback?:boolean;
 voices:()=>ConversationVoice[];speak:(text:string,voice:ConversationVoice,onEnd:()=>void,onError:()=>void,onStart?:()=>void)=>()=>void;
 now?:()=>number;
 meter?:(stream:MediaStream)=>{read:()=>number;close:()=>void};
 observeRecognitionAudio?:(context:AudioContext,node:AudioNode)=>()=>void;
 readAudio?:()=>VoiceAudioFrame;
};
/** Half duplex, one recognizer at a time; every async continuation belongs to an epoch. */
export class VoiceConversation {
 private epoch=0;private active=false;private muted=false;private recognition:Recognition|null=null;private stream:MediaStream|null=null;
 private meter:ReturnType<NonNullable<VoiceEnvironment['meter']>>|null=null;private cancelSpeech:(()=>void)|null=null;
 private timer:ReturnType<typeof setTimeout>|null=null;private watchdog:ReturnType<typeof setTimeout>|null=null;private endpoint:ReturnType<typeof setTimeout>|null=null;private restarts=0;private state:VoiceState='idle';
 private controller:AbortController|null=null;private turn=0;
 constructor(private env:VoiceEnvironment,private callbacks:{state:(s:VoiceState,message?:string)=>void;caption:(text:string)=>void;localReply?:(text:string)=>void;transcript?:(value:VoiceTranscript)=>void;ask:(text:string,signal:AbortSignal)=>Promise<VoiceAnswer>;metric?:(m:VoiceMetric)=>void;greeted?:()=>void},private local=true){}
 private now(){return this.env.now?.()??performance.now()}
 level=()=>this.state==='listening'?(this.meter?.read()??0):0;
 audio=()=>this.env.readAudio?.()??silentVoiceAudio();
 private set(state:VoiceState,message?:string){this.state=state;this.callbacks.state(state,message)}
 private clearTimers(){if(this.timer)clearTimeout(this.timer);if(this.watchdog)clearTimeout(this.watchdog);if(this.endpoint)clearTimeout(this.endpoint);this.timer=this.watchdog=this.endpoint=null}
 private releaseMic(){this.meter?.close();this.meter=null;this.stream?.getTracks().forEach(t=>{t.onended=null;t.stop()});this.stream=null}
 private stopRecognition(){const rec=this.recognition;this.recognition=null;if(rec){rec.onstart=rec.onend=rec.onerror=rec.onresult=rec.onspeechend=null;try{rec.abort()}catch{}}this.releaseMic()}
 private fail(message:string){this.active=false;this.epoch++;this.turn++;this.clearTimers();this.controller?.abort();this.controller=null;this.stopRecognition();this.cancelSpeech?.();this.cancelSpeech=null;this.set('error',message)}
 async start(greeting?:string){this.end(false);this.active=true;this.muted=false;this.restarts=0;const epoch=++this.epoch;
  this.set('requesting-permission');
  if(!this.env.voices().some(v=>/^tr(?:-|$)/i.test(v.lang)&&v.localService)){this.fail('Bu cihazda Türkçe ses bulunamadı. Yazarak devam edebilirsin.');return}
  if(this.local){try{if(!this.env.Recognition.available||await this.env.Recognition.available({langs:['tr-TR'],processLocally:true})!=='available'){if(epoch===this.epoch)this.fail('Bu cihazda Türkçe sesli sohbet kullanılamıyor. Yazarak devam edebilirsin.');return}}catch{if(epoch===this.epoch)this.fail('Türkçe sesli sohbet başlatılamadı. Yazarak devam edebilirsin.');return}}
  if(epoch===this.epoch){if(greeting?.trim())await this.answer('',epoch,null,null,{text:greeting.trim().slice(0,250)});else await this.listen(epoch);}
 }
 private async listen(epoch:number){if(!this.active||this.muted||epoch!==this.epoch||this.recognition)return;
  this.set('requesting-permission');let stream:MediaStream;
  try{stream=await this.env.getMedia()}catch{if(epoch===this.epoch)this.fail('Mikrofon izni alınamadı. Yazarak devam edebilirsin.');return}
  if(epoch!==this.epoch||!this.active||this.muted){stream.getTracks().forEach(t=>t.stop());return}
  this.stream=stream;for(const track of stream.getTracks())track.onended=()=>{if(epoch===this.epoch&&this.active)this.fail('Mikrofon bağlantısı kesildi. Yeniden başlatabilirsin.')};
  try{this.meter=this.env.meter?.(stream)??null}catch{this.meter=null}
  let rec:Recognition;try{rec=new this.env.Recognition();rec.useStream?.(stream);if(this.env.observeRecognitionAudio)rec.useAudioObserver?.(this.env.observeRecognitionAudio)}catch{this.fail('Sesli sohbet başlatılamadı.');return}this.recognition=rec;
  rec.lang='tr-TR';rec.continuous=false;rec.interimResults=true;if(this.local)rec.processLocally=true;
  const finalParts=new Map<number,string>(),confidences=new Map<number,number>();let finalWords:VoiceWord[]=[],failure='',speechEnd:number|null=null;const requested=this.now(),current=()=>epoch===this.epoch&&this.active&&this.recognition===rec&&!this.muted;
  rec.onstart=()=>{if(!current())return;this.clearTimers();this.callbacks.metric?.({type:'recognition-ready',durationMs:this.now()-requested});this.set('listening');this.watchdog=setTimeout(()=>{if(current())this.pause('Biraz ara verdik. Hazır olduğunda mikrofonu açabilirsin.')},45000)};
  rec.onresult=event=>{if(!current())return;const interim:string[]=[],words:VoiceWord[]=[];for(let i=0;i<event.results.length;i++){const result=event.results[i];if(result.isFinal){finalParts.set(i,result[0].transcript);words.push(...(result[0].words??[]));const c=result[0].confidence;if(c!==undefined&&Number.isFinite(c)&&c>=0&&c<=1)confidences.set(i,c);else confidences.delete(i)}else interim.push(result[0].transcript)}finalWords=words.slice(0,120);this.callbacks.transcript?.({text:[...finalParts.values(),...interim].join(' ').trim().slice(0,500),final:!interim.length&&finalParts.size>0,...(confidences.size?{confidence:Math.min(...confidences.values())}:{}),...(finalWords.length?{words:finalWords}:{})})};
  rec.onspeechend=()=>{if(!current())return;speechEnd=this.now();if(this.endpoint)clearTimeout(this.endpoint);this.endpoint=setTimeout(()=>{if(current())try{rec.stop()}catch{this.fail('Konuşma sonlandırılamadı. Yeniden başlatabilirsin.')}},250)};
  rec.onerror=event=>{if(!current())return;failure=event.error;if(['not-allowed','service-not-allowed','audio-capture','language-not-supported','resource-exhausted'].includes(failure))this.fail(failure==='not-allowed'?'Mikrofon izni kapalı. Yazarak devam edebilirsin.':failure==='resource-exhausted'?'Ses tanıma bu cihazda yetişemiyor. Yazarak devam edebilirsin.':'Sesli sohbet bu cihazda kullanılamıyor. Yazarak devam edebilirsin.')};
  rec.onend=()=>{if(!current())return;const final=[...finalParts.values()].join(' ').trim();if(speechEnd!==null)this.callbacks.metric?.({type:'endpoint',durationMs:this.now()-speechEnd});this.clearTimers();this.stopRecognition();if(final){this.restarts=0;const clarification=voiceClarification(final,confidences.size?Math.min(...confidences.values()):undefined,finalWords);void this.answer(final.slice(0,500),epoch,speechEnd,clarification)}else if(++this.restarts<=2){this.set('reconnecting');this.timer=setTimeout(()=>void this.listen(epoch),failure==='network'?1200:400)}else this.pause('Ses alınamadı. Hazır olduğunda mikrofonu açabilirsin.')};
  try{this.watchdog=setTimeout(()=>{if(current())this.fail('Mikrofon başlatılamadı. Yeniden deneyebilirsin.')},10000);rec.start()}catch{this.fail('Mikrofon başlatılamadı. Yeniden deneyebilirsin.')}
 }
 private async answer(text:string,epoch:number,speechEnd:number|null,clarify:string|null=null,provided?:VoiceAnswer){const turn=++this.turn,requested=this.now();this.set(clarify?'clarifying':'processing');this.controller=new AbortController();
  try{const answer:VoiceAnswer=provided??(clarify?{text:clarify,clarification:true}:await this.callbacks.ask(text,this.controller.signal));if(epoch!==this.epoch||turn!==this.turn||!this.active||this.muted)return;this.controller=null;const reply=typeof answer==='string'?answer:answer.text,clarification=typeof answer!=='string'&&!!answer.clarification;if(clarify)this.callbacks.localReply?.(reply);this.callbacks.caption(reply);
   this.callbacks.metric?.({type:'answer',durationMs:this.now()-requested});const voice=this.env.voices().filter(v=>/^tr(?:-|$)/i.test(v.lang)&&v.localService).sort((a,b)=>Number(b.default)-Number(a.default))[0];if(!voice){this.fail('Türkçe ses bulunamadı. Yanıtı sohbette okuyabilirsin.');return}
   this.set(clarification?'clarifying':this.env.waitForPlayback?'processing':'speaking');this.watchdog=setTimeout(()=>{if(epoch===this.epoch&&turn===this.turn)this.fail('Sesli yanıt tamamlanamadı. Sohbetten devam edebilirsin.')},90000);
   const spoken=typeof answer==='string'?answer:answer.spokenText??answer.text,afterSpeech=typeof answer==='string'?undefined:answer.afterSpeech;
   const speechRequested=this.now();this.cancelSpeech=this.env.speak(turkishSpeechText(spoken.slice(0,3000)),voice,()=>{if(epoch!==this.epoch||turn!==this.turn||!this.active||this.muted)return;this.clearTimers();this.cancelSpeech=null;if(afterSpeech)try{if(afterSpeech()!==false){this.end();return}}catch{this.fail('Araç açılamadı. Yeniden deneyebilirsin.');return}this.timer=setTimeout(()=>void this.listen(epoch),350)},()=>{if(epoch===this.epoch&&turn===this.turn)this.fail('Sesli yanıt okunamadı. Sohbetten devam edebilirsin.')},()=>{if(epoch===this.epoch&&turn===this.turn&&this.active&&!this.muted){if(this.env.waitForPlayback)this.set(clarification?'clarifying':'speaking');if(provided)this.callbacks.greeted?.();this.callbacks.metric?.({type:'speech-start',durationMs:this.now()-speechRequested});if(speechEnd!==null)this.callbacks.metric?.({type:'response-latency',durationMs:this.now()-speechEnd})}});
  }catch(error){if(epoch===this.epoch&&turn===this.turn&&this.active&&!this.muted)this.fail(error instanceof Error&&error.name==='AbortError'?'Görüşme durduruldu.':'Yanıt alınamadı. Sohbetten yeniden deneyebilirsin.')}
 }
 pause(message?:string){if(!this.active)return;this.muted=true;this.epoch++;this.turn++;this.clearTimers();this.stopRecognition();this.cancelSpeech?.();this.cancelSpeech=null;this.controller?.abort();this.controller=null;this.set('muted',message)}
 resume(){if(!this.active)return;this.muted=false;this.restarts=0;void this.listen(++this.epoch)}
 interrupt(){if(!this.active)return;this.pause();this.resume()}
 end(notify=true){this.active=false;this.muted=false;this.epoch++;this.turn++;this.clearTimers();this.stopRecognition();this.cancelSpeech?.();this.cancelSpeech=null;this.controller?.abort();this.controller=null;if(notify)this.set('ended')}
}
