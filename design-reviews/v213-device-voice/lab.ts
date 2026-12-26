import {DeviceTts} from '../../apps/web/lib/device-tts';
import {VoiceConversation} from '../../apps/web/lib/voice-conversation';
import {browserVoiceEnvironment,browserVoiceResources} from '../../apps/web/lib/voice-browser';
import {VoiceAudioMonitor} from '../../apps/web/lib/voice-audio';
import {ClientVoskRecognition,prepareVoskClient,releaseVoskClient,voskClientStatus} from '../../apps/web/lib/vosk-client';
import {turkishSpeechText} from '../../apps/web/lib/turkish-speech';
import {assistantReply} from '../../apps/api/src/student-assistant';
import fixture from '../../apps/web/lib/student-demo.json';
import {LightForm} from '../v213-ai/light-form.js';
// Local technical workbench only; the student premium interface is unchanged.
const tts=new DeviceTts('/device/worker.js',195130040),monitor=new VoiceAudioMonitor();
const canvas=document.querySelector('canvas')!;let form:LightForm|null=null;try{form=new LightForm(canvas,()=>{})}catch{canvas.hidden=true}
let engine:VoiceConversation|null=null,context:any={},turns=0,state='idle',captures=0,openContexts=0,liveTracks=0,playback=0,metrics:any[]=[],audioMeasured=false;
form?.setAudioSampler(()=>{const value=engine?.audio()??monitor.read();if(value.available&&value.source==='device-tts'&&value.rms>.005)audioMeasured=true;return value});
const flag=()=>new URLSearchParams(location.search).has('synthetic');
async function prepare(approved=false){if(!approved)throw Error('Onay gerekli');try{await tts.prepare(true);await prepareVoskClient(true)}catch(error){releaseVoskClient();tts.dispose();throw error}}
function speak(text:string,_voice:any,end:()=>void,error:()=>void,start?:()=>void){let cancelled=false,node:AudioBufferSourceNode|null=null,ac:AudioContext|null=null,release:(()=>void)|null=null;const cleanup=()=>{release?.();release=null;if(node){node.onended=null;try{node.stop()}catch{}node.disconnect();node=null}if(ac){openContexts--;void ac.close();ac=null}playback=0};
 void tts.synthesize(text,1).then(result=>{if(cancelled)return;ac=new AudioContext();openContexts++;const buffer=ac.createBuffer(1,result.pcm.length,result.sampleRate);buffer.copyToChannel(result.pcm,0);node=ac.createBufferSource();node.buffer=buffer;const gain=ac.createGain();gain.gain.value=flag()?0:1;node.connect(gain);gain.connect(ac.destination);release=monitor.attach(ac,node,'device-tts');node.onended=()=>{cleanup();if(!cancelled)end()};void ac.resume().then(()=>{if(cancelled||!node)return;playback=1;node.start();start?.()})}).catch(()=>{cleanup();if(!cancelled)error()});
 return()=>{cancelled=true;cleanup();if(tts.status().pending)tts.dispose()};
}
async function start(){
 if(!tts.status().ready)throw Error('Önce ses hazırlığı gerekiyor');engine?.end();
 const env=browserVoiceEnvironment(ClientVoskRecognition,()=>[{engine:'local-piper',id:'seda-v03',lang:'tr-TR',localService:true,default:true,name:'Seda · yerel aday'}],()=>1);env.readAudio=()=>monitor.read();env.observeRecognitionAudio=(ac,node)=>monitor.attach(ac,node,'microphone');env.speak=speak;
 if(flag())env.getMedia=async()=>{const ac=new AudioContext();openContexts++;await ac.resume();const dest=ac.createMediaStreamDestination(),source=ac.createBufferSource();source.buffer=await ac.decodeAudioData(await(await fetch('/synthetic-input.wav')).arrayBuffer());source.connect(dest);source.start(ac.currentTime+.4);captures++;liveTracks++;const track=dest.stream.getAudioTracks()[0],stop=track.stop.bind(track);let stopped=false;track.stop=()=>{if(stopped)return;stopped=true;liveTracks--;openContexts--;stop();source.disconnect();void ac.close()};return dest.stream};
 engine=new VoiceConversation(env,{state:s=>{state=s;document.querySelector('#status')!.textContent=s;form?.setActivity(s==='listening'?1:s==='processing'?2:s==='speaking'?3:0);form?.setRunning(!['muted','ended','error'].includes(s))},caption(){turns++},metric:m=>{metrics.push(m);metrics=metrics.slice(-300)},ask:async text=>{const reply=assistantReply(text,fixture.insights as any,context);context=reply.context;return {text:reply.text,spokenText:reply.spokenText??reply.text}}});await engine.start();
}
function stop(){engine?.end();releaseVoskClient();tts.dispose();form?.setRunning(false)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)engine?.pause()});window.addEventListener('pagehide',stop);
const stats=()=>({state,turns,captures,liveTracks,openContexts,playback,metrics,tts:tts.status(),asr:voskClientStatus(),voice:browserVoiceResources(),form:form?.stats()??{frames:0,renderer:'unavailable',profile:{name:'no-webgl'}},audioMeasured});
(window as any).deviceLab={prepare,start,stop,stats,synthesize:async(text:string)=>tts.synthesize(turkishSpeechText(text)),tts,releaseAsr:releaseVoskClient,reprepareAsr:()=>prepareVoskClient(true),disposeForm:()=>form?.dispose()};
document.querySelector('#prepare')!.addEventListener('click',()=>{void prepare(true).then(()=>{document.querySelector('#status')!.textContent='Hazır'}).catch(()=>{document.querySelector('#status')!.textContent='Bu cihazda hazırlık tamamlanamadı; yerel Türkçe sistem sesi veya yazılı sohbet kullanılabilir.'})});
document.querySelector('#start')!.addEventListener('click',()=>void start());document.querySelector('#stop')!.addEventListener('click',stop);
