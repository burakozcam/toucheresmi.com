import type {Recognition} from './voice-conversation';
import {ownVoiceAudioContext} from './voice-browser';
import {voskClientAssets} from './vosk-client-assets';
import type {VoiceWord} from './voice-understanding';

type DecoderMessage={result?:{text?:string;partial?:string;result?:{word?:string;start?:number;end?:number;conf?:number}[]};error?:string};
export function voskWords(input:unknown):VoiceWord[]{return Array.isArray(input)?input.slice(0,120).flatMap(word=>word&&typeof word.word==='string'&&word.word.length<=80&&Number.isFinite(word.start)&&Number.isFinite(word.end)&&word.start>=0&&word.end>=word.start?[{text:word.word,start:word.start,end:word.end,...(typeof word.conf==='number'&&Number.isFinite(word.conf)&&word.conf>=0&&word.conf<=1?{confidence:word.conf}:{})}]:[]):[]}
export type VoicePreparationProgress={phase:'download'|'verify'|'prepare';loaded:number;total:number;cached?:boolean};
export type VoskDecoder={on:(type:'result'|'partialresult'|'error',callback:(message:DecoderMessage)=>void)=>void;setWords?:(enabled:boolean)=>void;acceptWaveformFloat:(data:Float32Array,rate:number)=>void;retrieveFinalResult:()=>void;remove:()=>void};
export type VoskModel={ready:boolean;KaldiRecognizer:new(rate:number)=>VoskDecoder;terminate:()=>void;worker?:Worker;on:(type:string,callback:(event:{result?:boolean;error?:string}&Partial<VoicePreparationProgress>)=>void)=>void};
type VoskWindow=Window&{Vosk?:{Model:new(url:string,logLevel:number)=>VoskModel}};
const consentKey='ks-vosk-consent-'+voskClientAssets.modelSha256.slice(0,12);
let scriptPromise:Promise<void>|null=null,loading:Promise<void>|null=null,model:VoskModel|null=null,version=0,modelLoadMs:number|null=null;
let preparationCancel:(()=>void)|null=null;
const active=new Set<ClientVoskRecognition>();
export const hasVoskConsent=()=>{try{return localStorage.getItem(consentKey)==='yes'}catch{return false}};
export const supportsVoskClient=()=>typeof window!=='undefined'&&!!window.AudioContext&&!!window.AudioWorkletNode&&typeof WebAssembly!=='undefined'&&typeof Worker!=='undefined';
export function voskClientStatus(){return {ready:!!model?.ready,loading:!!loading,workers:model?1:0,recognizers:active.size,modelLoadMs,assetBytes:voskClientAssets.modelBytes+voskClientAssets.scriptBytes+voskClientAssets.workerBytes,engine:'vosk-browser-0.0.8',processing:'device-web-worker',rawAudioStored:false}}
async function loadScript(){
 if((window as VoskWindow).Vosk)return;
 if(!scriptPromise)scriptPromise=new Promise<void>((resolve,reject)=>{
  const script=document.createElement('script');script.src=voskClientAssets.scriptPath;script.integrity=voskClientAssets.scriptIntegrity;script.crossOrigin='anonymous';script.async=true;
  script.onload=()=>{script.onload=script.onerror=null;resolve()};script.onerror=()=>{script.remove();scriptPromise=null;reject(Error('Vosk çalışma dosyası yüklenemedi.'))};document.head.append(script);
 });
 await scriptPromise;
}
/** Only a voice-specific user action calls this. Never run on homepage hydration. */
export async function prepareVoskClient(userApproved=false,onProgress?:(event:VoicePreparationProgress)=>void):Promise<void>{
 if(!supportsVoskClient())throw Error('Bu tarayıcı cihaz üstü Vosk için gereken özellikleri sunmuyor.');
 if(!userApproved&&!hasVoskConsent())throw Error('İlk kullanım için cihaz üstü Türkçe model hazırlığına onay gerekiyor.');
 if(userApproved)try{localStorage.setItem(consentKey,'yes')}catch{}
 if(model?.ready)return;if(loading)return loading;
 const epoch=version,started=performance.now();
 loading=(async()=>{
  await loadScript();if(epoch!==version)throw new DOMException('Hazırlık iptal edildi.','AbortError');
  const current=new (window as VoskWindow).Vosk!.Model(new URL(voskClientAssets.modelPath,location.origin).href,-2);model=current;
  current.on('progress',event=>{if(epoch===version&&['download','verify','prepare'].includes(event.phase??'')&&Number.isFinite(event.loaded)&&event.total===voskClientAssets.modelBytes)onProgress?.(event as VoicePreparationProgress)});
  await new Promise<void>((resolve,reject)=>{
   const timeout=setTimeout(()=>{cleanup();reject(Error('Türkçe model hazırlanamadı. Yeniden deneyebilirsin.'))},120000);
   const cleanup=()=>{clearTimeout(timeout);if(epoch===version)preparationCancel=null};
   preparationCancel=()=>{cleanup();reject(new DOMException('Hazırlık iptal edildi.','AbortError'))};
   current.on('load',event=>{cleanup();if(event.result)resolve();else reject(Error('Türkçe model açılamadı.'))});
   current.on('error',()=>{cleanup();reject(Error('Türkçe model tarayıcıda hazırlanamadı.'))});
  });
  if(epoch!==version)throw new DOMException('Hazırlık iptal edildi.','AbortError');modelLoadMs=performance.now()-started;
 })();
 try{await loading}catch(error){if(epoch===version)releaseVoskClient();throw error}finally{if(epoch===version)loading=null}
}
export function releaseVoskClient(){
 version++;preparationCancel?.();preparationCancel=null;for(const rec of [...active])rec.abort();
 const previous=model;model=null;loading=null;if(previous){try{previous.terminate()}catch{}previous.worker?.terminate()}
}

/** Same conversation contract as Web Speech. PCM stays in this browser's worker. */
export class ClientVoskRecognition implements Recognition {
 static usesSharedStream=true;
 static async available(){return model?.ready?'available':'unavailable'}
 lang='tr-TR';continuous=false;interimResults=true;processLocally=true;
 onstart:Recognition['onstart']=null;onend:Recognition['onend']=null;onerror:Recognition['onerror']=null;onresult:Recognition['onresult']=null;onspeechend:Recognition['onspeechend']=null;
 private stream:MediaStream|null=null;private context:AudioContext|null=null;private source:MediaStreamAudioSourceNode|null=null;private node:AudioWorkletNode|null=null;private decoder:VoskDecoder|null=null;private releaseContext:(()=>void)|null=null;
 private stopped=true;private stopping=false;private epoch=0;private timer:ReturnType<typeof setTimeout>|null=null;private finalTimer:ReturnType<typeof setTimeout>|null=null;private pending=0;private parts:string[]=[];private wordParts:VoiceWord[][]=[];private confidences:(number|undefined)[]=[];private endNotified=false;
 private audioObserver:((context:AudioContext,node:AudioNode)=>()=>void)|null=null;private releaseAnalysis:(()=>void)|null=null;
 useStream(stream:MediaStream){this.stream=stream}
 useAudioObserver(observer:(context:AudioContext,node:AudioNode)=>()=>void){this.audioObserver=observer}
 start(){if(!this.stopped)throw Error('Tanıma zaten çalışıyor.');this.stopped=false;this.stopping=false;this.endNotified=false;this.parts=[];this.wordParts=[];this.confidences=[];this.pending=0;active.add(this);const epoch=++this.epoch;void this.begin(epoch)}
 private current(epoch:number){return !this.stopped&&epoch===this.epoch}
 private async begin(epoch:number){
  try{
   if(!model?.ready||!this.stream||!this.processLocally||this.lang!=='tr-TR')throw Error('Model veya mikrofon hazır değil.');
   const context=new AudioContext({sampleRate:16000});this.context=context;this.releaseContext=ownVoiceAudioContext();
   await context.audioWorklet.addModule('/voice-pcm-worklet.js');if(!this.current(epoch))return;
   await context.resume();if(!this.current(epoch))return;
   this.decoder=new model.KaldiRecognizer(context.sampleRate);
   this.decoder.setWords?.(true);
   this.decoder.on('partialresult',message=>{if(!this.current(epoch))return;this.pending=Math.max(0,this.pending-1);if(!this.stopping){const partial=message.result?.partial??'';if(partial&&this.finalTimer){clearTimeout(this.finalTimer);this.finalTimer=null}this.emit(partial)}});
   this.decoder.on('result',message=>{if(!this.current(epoch))return;const audioResponse=this.pending>0;this.pending=Math.max(0,this.pending-1);const text=message.result?.text?.trim();if(text){this.parts.push(text);this.wordParts.push(voskWords(message.result?.result));const values=(message.result?.result??[]).flatMap(word=>typeof word.conf==='number'&&Number.isFinite(word.conf)&&word.conf>=0&&word.conf<=1?[word.conf]:[]);this.confidences.push(values.length?values.reduce((n,v)=>n+v,0)/values.length:undefined)}this.emit('');if(this.stopping&&!audioResponse)this.finish();else if(!this.stopping&&text){if(this.finalTimer)clearTimeout(this.finalTimer);this.finalTimer=setTimeout(()=>{if(this.current(epoch)&&!this.stopping){this.endNotified=true;this.onspeechend?.();this.stop()}},700)}});
   this.decoder.on('error',()=>{if(this.current(epoch))this.fail('service-not-allowed')});
   this.node=new AudioWorkletNode(context,'ks-voice-pcm');
   this.node.port.onmessage=event=>{if(!this.current(epoch)||this.stopping)return;const data=new Float32Array(event.data as ArrayBuffer);if(++this.pending>20){this.fail('resource-exhausted');return}this.decoder?.acceptWaveformFloat(data,context.sampleRate)};
   this.source=context.createMediaStreamSource(this.stream);this.source.connect(this.node);this.node.connect(context.destination);try{this.releaseAnalysis=this.audioObserver?.(context,this.source)??null}catch{this.releaseAnalysis=null}
   this.timer=setTimeout(()=>{if(this.current(epoch))this.stop()},40000);this.onstart?.();
  }catch{if(this.current(epoch))this.fail('audio-capture')}
 }
 private emit(interim:string){const results=[...this.parts.map((text,i)=>({isFinal:true,0:{transcript:text,...(this.wordParts[i]?.length?{words:this.wordParts[i]}:{}),...(this.confidences[i]!==undefined?{confidence:this.confidences[i]}:{})}})),...(interim?[{isFinal:false,0:{transcript:interim}}]:[])];this.onresult?.({resultIndex:0,results})}
 private releaseAudio(){
  this.releaseAnalysis?.();this.releaseAnalysis=null;
  if(this.timer)clearTimeout(this.timer);this.timer=null;if(this.finalTimer)clearTimeout(this.finalTimer);this.finalTimer=null;
  if(this.node){this.node.port.onmessage=null;this.node.port.close();this.node.disconnect();this.node=null}this.source?.disconnect();this.source=null;
  const context=this.context;this.context=null;if(context)void context.close().catch(()=>{});this.releaseContext?.();this.releaseContext=null;
  this.stream?.getTracks().forEach(track=>track.stop());this.stream=null;
 }
 stop(){if(this.stopped||this.stopping)return;this.stopping=true;this.releaseAudio();if(!this.decoder){this.finish();return}this.finalTimer=setTimeout(()=>this.fail('service-not-allowed'),10000);this.decoder.retrieveFinalResult()}
 private finish(){if(this.stopped)return;this.stopped=true;this.releaseAudio();this.decoder?.remove();this.decoder=null;active.delete(this);this.onend?.()}
 private fail(error:string){if(this.stopped)return;const onend=this.onend;this.onerror?.({error});if(!this.stopped){this.abort();onend?.()}}
 abort(){this.epoch++;this.stopped=true;this.stopping=false;this.releaseAudio();this.decoder?.remove();this.decoder=null;this.parts=[];this.wordParts=[];this.confidences=[];active.delete(this)}
}
