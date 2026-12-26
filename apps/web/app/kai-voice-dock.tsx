'use client';
import {useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
import UiIcon from './ui-icon';
import {modalKeyboard} from '../lib/modal-keyboard';
import {VoiceConversation,type VoiceState,type ConversationVoice} from '../lib/voice-conversation';
import {browserVoiceEnvironment,browserVoiceResources,isLoopback} from '../lib/voice-browser';
import {ClientVoskRecognition,prepareVoskClient,releaseVoskClient,supportsVoskClient,hasVoskConsent,voskClientStatus,type VoicePreparationProgress} from '../lib/vosk-client';
import {voskClientAssets} from '../lib/vosk-client-assets';
import {KaiVoiceOutput,sedaDownloadBytes,sedaCache} from '../lib/kai-voice-output';
import {defaultKaiPreferences,readKaiPreferences,kaiPreferenceKey,type KaiPreferences} from '../lib/kai-preferences';
import type {VoiceAnswer} from '../lib/voice-understanding';
import './voice-conversation.css';
const Orb=dynamic(()=>import('./voice-visual-preview'),{ssr:false});
const statuses:Record<VoiceState,string>={idle:'Birlikte ne yapalım?',ended:'İstediğinde yeniden konuşabiliriz.',error:'Görüşme duraklatıldı.',muted:'Duraklatıldı · Mikrofon kapalı',listening:'Seni dinliyorum',processing:'Düşünüyorum',speaking:'Konuşuyorum',clarifying:'Birlikte netleştirelim',reconnecting:'Yeniden dinlemeye hazırlanıyorum','requesting-permission':'Mikrofon izni bekleniyor'};
const mb=(n:number)=>(n/1000000).toLocaleString('tr-TR',{maximumFractionDigits:2})+' MB';
const sedaConsentKey='ks-kai-seda-approved-2c83ccb242af';
export default function KaiVoiceDock({onAsk,onActive,onPauseReady,onTranscript,onLocalReply,enabled=true}:{enabled?:boolean;onAsk:(text:string,signal:AbortSignal)=>Promise<VoiceAnswer>;onActive:(active:boolean)=>void;onPauseReady?:(pause:()=>void)=>void;onTranscript?:(text:string)=>void;onLocalReply?:(text:string)=>void}){
 const [preferences,setPreferences]=useState<KaiPreferences>(defaultKaiPreferences),[ready,setReady]=useState(false),[state,setState]=useState<VoiceState>('idle'),[notice,setNotice]=useState(''),[caption,setCaption]=useState(''),[delivery,setDelivery]=useState('');
 const [settingsOpen,setSettingsOpen]=useState(false),[consent,setConsent]=useState<null|'asr'|'seda'>(null),[progress,setProgress]=useState<VoicePreparationProgress|null>(null),[preparing,setPreparing]=useState(false),[nativeAvailable,setNativeAvailable]=useState(false);
 const engine=useRef<VoiceConversation|null>(null),output=useRef<KaiVoiceOutput|null>(null),generation=useRef(0),mounted=useRef(false),owned=useRef(false),welcomed=useRef(false),root=useRef<HTMLDivElement>(null),settings=useRef<HTMLDialogElement>(null),settingsButton=useRef<HTMLButtonElement>(null);
 const ask=useRef(onAsk),activeCallback=useRef(onActive),transcriptCallback=useRef(onTranscript),localReplyCallback=useRef(onLocalReply),selection=useRef(preferences);ask.current=onAsk;activeCallback.current=onActive;transcriptCallback.current=onTranscript;localReplyCallback.current=onLocalReply;selection.current=preferences;
 function stop(_notify=true){generation.current++;engine.current?.end(false);engine.current=null;output.current?.dispose();output.current=null;if(owned.current)releaseVoskClient();owned.current=false;if(mounted.current){setPreparing(false);setProgress(null);setConsent(null);setCaption('');setDelivery('');setState('ended');activeCallback.current(false)}}
 function pause(){engine.current?.pause('Yazılı sohbete geçtin. Hazır olduğunda mikrofonu yeniden açabilirsin.')}
 useEffect(()=>{mounted.current=true;setPreferences(readKaiPreferences(localStorageSafe()));setReady(true);onPauseReady?.(pause);
  const voices=()=>setNativeAvailable(!!window.speechSynthesis?.getVoices().some(v=>/^tr(?:-|$)/i.test(v.lang)&&v.localService));voices();window.speechSynthesis?.addEventListener('voiceschanged',voices);
  const hidden=()=>{if(document.hidden){if(owned.current&&preparingRef.current)stop();else engine.current?.pause('Sekme arka plana geçti. Hazır olduğunda mikrofonu açabilirsin.')}};
  const leave=()=>stop(false),another=(event:Event)=>{if((event as CustomEvent).detail!==root.current)stop(false)};
  const sync=()=>setPreferences(readKaiPreferences(localStorageSafe()));
  document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',leave);window.addEventListener('ks-kai-voice-start',another);window.addEventListener('storage',sync);window.addEventListener('ks-kai-preferences',sync);
  const observer=new MutationObserver(()=>{if(root.current?.closest('[hidden]'))stop(false)});let ancestor:Element|null=root.current;while(ancestor){observer.observe(ancestor,{attributes:true,attributeFilter:['hidden']});ancestor=ancestor.parentElement}
  return()=>{mounted.current=false;stop(false);observer.disconnect();document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',leave);window.removeEventListener('ks-kai-voice-start',another);window.removeEventListener('storage',sync);window.removeEventListener('ks-kai-preferences',sync);window.speechSynthesis?.removeEventListener('voiceschanged',voices)};
 },[]);
 const preparingRef=useRef(preparing);preparingRef.current=preparing;
 const metrics=useRef<{type:string;durationMs:number}[]>([]),stateRef=useRef(state);stateRef.current=state;
 useEffect(()=>{const node=root.current as (HTMLDivElement&{__kaiVoiceStats?:()=>unknown})|null;if(!node||process.env.NODE_ENV!=='development'||!isLoopback())return;node.__kaiVoiceStats=()=>({state:stateRef.current,preparing:preparingRef.current,metrics:metrics.current.slice(-80),voice:browserVoiceResources(),vosk:voskClientStatus(),output:output.current?.status()??null,audio:engine.current?.audio()});return()=>{delete node.__kaiVoiceStats}},[]);
 useEffect(()=>{if(ready){try{localStorage.setItem(kaiPreferenceKey,JSON.stringify(preferences))}catch{/* Preferences remain usable in this tab. */}}},[preferences,ready]);
 useEffect(()=>{const node=settings.current;if(!node)return;if(settingsOpen){if(!node.open)node.showModal()}else if(node.open)node.close()},[settingsOpen]);
 function update(patch:Partial<KaiPreferences>){setPreferences(current=>({...current,...patch}))}
 function closeSettings(){setSettingsOpen(false);settingsButton.current?.focus()}
 async function begin(approvedAsr=false,approvedSeda=false){
  if(!enabled){setNotice('Sesli görüşme için kişisel öğrenci erişiminle giriş yap.');return}
  if(!supportsVoskClient()||!navigator.mediaDevices?.getUserMedia||!window.isSecureContext){setState('error');setNotice('Bu tarayıcıda güvenli mikrofon, Web Audio veya WASM desteği yok. Güncel bir tarayıcıda HTTPS ile açabilir ya da yazarak devam edebilirsin.');return}
  if(selection.current.voice==='system'&&!nativeAvailable){setState('error');setNotice('Cihazda yerel Türkçe ses yok. Standart veya Seda sesini seçebilirsin.');return}
  if(!approvedAsr&&!hasVoskConsent()){setConsent('asr');return}
  let remembered=false;try{remembered=localStorage.getItem(sedaConsentKey)==='yes'}catch{}
  if(selection.current.voice==='seda'&&!approvedSeda&&!remembered){setConsent('seda');return}
  stop(false);window.dispatchEvent(new CustomEvent('ks-kai-voice-start',{detail:root.current}));owned.current=true;const epoch=++generation.current;
  setState('idle');setNotice('Ses paketi hazırlanıyor. Mikrofon kapalı.');setPreparing(true);setConsent(null);activeCallback.current(true);
  const current=()=>mounted.current&&epoch===generation.current;
  try{
   // Unlock playback synchronously in the user's click, before any model awaits.
   const speech=new KaiVoiceOutput(()=>selection.current,value=>{if(current()){setDelivery(value.text);if(value.spokenText)setCaption(value.spokenText)}});output.current=speech;
   if(selection.current.voice==='seda'){
    await speech.prepareSeda(approvedSeda||remembered,event=>{if(current()){setProgress(event);setNotice(event.phase==='download'?'Seda modeli indiriliyor.':event.phase==='verify'?'Seda dosyaları doğrulanıyor.':'Seda ses motoru hazırlanıyor.')}});
    if(current()&&approvedSeda)try{localStorage.setItem(sedaConsentKey,'yes')}catch{}
   }
   if(!current())return;
   setProgress(null);setNotice('Türkçe tanıma hazırlanıyor. Mikrofon kapalı.');
   await prepareVoskClient(approvedAsr,event=>{if(current()){setProgress(event);setNotice(event.phase==='download'?'Türkçe tanıma modeli indiriliyor.':event.phase==='verify'?'Türkçe tanıma modeli doğrulanıyor.':'Türkçe tanıma motoru hazırlanıyor.')}});
   if(!current())return;setProgress(null);setPreparing(false);setNotice('Dinlemeye hazır.');
   const voices=():ConversationVoice[]=>[{engine:selection.current.voice==='seda'?'device-tts':'recordings',id:selection.current.voice,name:selection.current.voice==='seda'?'Seda':'Standart',lang:'tr-TR',localService:true,default:true}];
   const env=browserVoiceEnvironment(ClientVoskRecognition,voices,()=>selection.current.rate);env.waitForPlayback=true;env.readAudio=()=>speech.monitor.read();env.observeRecognitionAudio=(ac,node)=>speech.monitor.attach(ac,node,'microphone');env.speak=(text,_voice,end,error,start)=>speech.speak(text,end,error,start);
   const conversation=new VoiceConversation(env,{metric:metric=>{if(current()){metrics.current.push(metric);if(metrics.current.length>80)metrics.current.shift()}},state:(next,message)=>{if(current()){setState(next);setNotice(message??'');if(next==='error'){setTimeout(()=>{if(current()){const text=message??'';stop(false);setState('error');setNotice(text+' Ses paketinin hazır olduğundan, mikrofon izninden ve boş depolama alanından emin olup yeniden deneyebilirsin.')}},0)}}},caption:text=>{if(current())setCaption(text)},localReply:text=>{if(current())localReplyCallback.current?.(text)},transcript:value=>{if(current()&&value.final)transcriptCallback.current?.(value.text)},ask:(text,signal)=>ask.current(text,signal),greeted:()=>{if(current())welcomed.current=true}});
   engine.current=conversation;await conversation.start(welcomed.current?undefined:'Merhaba, ben KAI. Bugün sana nasıl yardımcı olabilirim?');
  }catch(error){if(current()){stop(false);setState('error');setNotice((error as Error).name==='AbortError'?'Hazırlık iptal edildi.':(error as Error).message+' Bağlantını ve boş depolama alanını kontrol edip yeniden deneyebilir ya da yazarak devam edebilirsin.')}}
 }
 async function deleteSeda(){stop();try{await caches.delete(sedaCache);localStorage.removeItem(sedaConsentKey);update({voice:'standard'});setNotice('Seda paketi silindi. Ortak Türkçe tanıma paketi korunuyor.')}catch{setNotice('Paket silinemedi. Diğer KAI sekmelerini kapatıp yeniden dene.')}}
 const active=!['idle','ended','error'].includes(state),visual=preparing?'processing':state;
 return <div ref={root} className="kai-voice-dock" data-voice-state={state} data-preparing={preparing}>
  <div className="kai-orb-stage"><Orb preferSpeech concept={preferences.orb} state={visual} quality={preferences.quality} getAudio={()=>engine.current?.audio()??output.current?.monitor.read()??{source:'none',available:false,rms:0,envelope:0,low:0,mid:0,high:0,onset:0}}/></div>
  <div className="kai-voice-status" role="status">{preparing?notice:statuses[state]}</div>
  {!preparing&&notice&&<p className="kai-voice-notice" role={state==='error'?'alert':'status'}>{notice}</p>}
  {preferences.captions&&caption&&<p className="kai-caption" aria-label="KAI yanıt altyazısı">{caption}</p>}
  {delivery&&<small className="kai-delivery" role="status">{delivery}</small>}
  {progress&&<div className="kai-download" role="status"><span>{progress.phase==='download'?`${mb(progress.loaded)} / ${mb(progress.total)}`:progress.phase==='verify'?'Model doğrulanıyor':progress.cached?'Doğrulanmış önbellek açılıyor':'Ses motoru hazırlanıyor'}</span>{progress.phase==='download'&&<progress aria-label="Gerçek model indirme ilerlemesi" value={progress.loaded} max={progress.total}/>}</div>}
  <div className="kai-voice-actions">
   {preparing?<button data-help-id="kai-voice-dock-1" type="button" onClick={()=>stop()}>Hazırlığı iptal et</button>:!active?<button data-help-id="kai-voice-dock-2" type="button" className="kai-primary" onClick={()=>void begin()}><UiIcon name="mic"/>Sesli başlat</button>:<><button data-help-id="kai-voice-dock-3" type="button" aria-label={state==='muted'?'Mikrofonu aç':'Mikrofonu kapat'} onClick={()=>state==='muted'?engine.current?.resume():engine.current?.pause()}><UiIcon name={state==='muted'?'micOff':'mic'}/></button>{['speaking','clarifying'].includes(state)&&<button data-help-id="kai-voice-dock-4" type="button" onClick={()=>engine.current?.interrupt()}><UiIcon name="hand"/>Söz al</button>}<button data-help-id="kai-voice-dock-5" type="button" className="kai-end" aria-label="Görüşmeyi bitir" onClick={()=>stop()}><UiIcon name="callEnd"/></button></>}
   <button data-help-id="kai-voice-dock-6" ref={settingsButton} type="button" className="kai-voice-choice" aria-label="KAI ses ve görünüm ayarları" onClick={()=>setSettingsOpen(true)}><UiIcon name="settings"/>{preferences.voice==='seda'?'Seda':preferences.voice==='system'?'Cihaz sesi':'Standart'}<span aria-hidden="true">⌄</span></button>
  </div>
  {consent&&<div className="kai-pack-consent" role="group" aria-label="Ses paketi onayı"><p>{consent==='asr'?`İlk kullanımda ${mb(voskClientAssets.modelBytes+voskClientAssets.scriptBytes+voskClientAssets.workerBytes)} Türkçe tanıma dosyası hazırlanır. Standart ses kayıtları gerektiğinde yüklenir. Mikrofon ancak hazırlık bitince izninle açılır; ses kaydı saklanmaz.`:`Seda tam dinamik ses için ek ${mb(sedaDownloadBytes)} indirir. Kaliteli model değiştirilmedi. Ortak tanıma paketi yeniden indirilmez. Bu seçenek belleği düşük cihazlarda kullanılamayabilir.`}</p><button data-help-id="kai-voice-dock-7" type="button" className="kai-primary" onClick={()=>void begin(true,consent==='seda')}>Onaylıyorum, hazırla</button><button data-help-id="kai-voice-dock-8" type="button" onClick={()=>setConsent(null)}>Vazgeç</button></div>}
  <dialog ref={settings} className="voice-settings-sheet kai-settings" aria-labelledby="kai-voice-settings" onKeyDown={modalKeyboard} onCancel={e=>{e.preventDefault();closeSettings()}} onClose={()=>setSettingsOpen(false)}><header><h2 id="kai-voice-settings">KAI ayarları</h2><button data-help-id="kai-voice-dock-9" type="button" className="voice-icon-button" aria-label="Ayarları kapat" onClick={closeSettings}><UiIcon name="close"/></button></header><div className="voice-settings">
   <label>Orb<select data-help-id="kai-voice-dock-10" aria-label="Orb seçimi" value={preferences.orb} onChange={e=>update({orb:Number(e.target.value) as 0|1|2})}><option value="0">Gelgit</option><option value="1">İpek</option><option value="2">Nefes</option></select></label>
   <label>Ses<select data-help-id="kai-voice-dock-11" aria-label="Ses seçimi" value={preferences.voice} disabled={active||preparing} onChange={e=>update({voice:e.target.value as KaiPreferences['voice']})}><option value="standard">Standart · hazır Seda kayıtları</option><option value="seda">Seda · tam dinamik</option><option value="system">Cihazın Türkçe sesi</option></select></label>
   <p>{preferences.voice==='standard'?'Standart ses, hazırlanmış yanıtları okur. Diğer yanıtlar için varsa cihazın Türkçe sesini kullanır. İsim ve değişken sonuçların tam okunması sistem sesi olmayan cihazda Seda gerektirir.':preferences.voice==='seda'?`İsteğe bağlı ${mb(sedaDownloadBytes)}. Bu yerel önizlemede model cihazında çalışır; ilk kullanımda ayrıca onayın alınır.`:nativeAvailable?'Bu cihazda yerel Türkçe ses var.':'Bu cihazda yerel Türkçe ses bulunamadı. Standart veya Seda seçebilirsin.'}</p>
   <label>Konuşma hızı<select data-help-id="kai-voice-dock-12" aria-label="Konuşma hızı" value={preferences.rate} onChange={e=>update({rate:Number(e.target.value)})}>{[.85,.95,1,1.05,1.1].map(v=><option value={v} key={v}>{v.toLocaleString('tr-TR')}×</option>)}</select></label>
   <label><span><input data-help-id="kai-voice-dock-13" type="checkbox" checked={preferences.captions} onChange={e=>update({captions:e.target.checked})}/> KAI altyazıları</span></label>
   <label>Animasyon kalitesi<select data-help-id="kai-voice-dock-14" aria-label="Animasyon kalitesi" value={preferences.quality} onChange={e=>update({quality:e.target.value as KaiPreferences['quality']})}><option value="auto">Cihazıma göre</option><option value="balanced">Dengeli</option><option value="light">Hafif</option></select></label>
   <button data-help-id="kai-voice-dock-15" type="button" onClick={()=>void deleteSeda()}>Seda paketini sil</button>
   <a data-help-id="kai-voice-dock-16" href="/voice-engine/NOTICE.md" target="_blank" rel="noopener noreferrer">Yapay ses ve lisans bilgileri</a>
  </div></dialog>
 </div>;
}
function localStorageSafe(){try{return localStorage.getItem(kaiPreferenceKey)}catch{return null}}
