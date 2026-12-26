'use client';
import {useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
import UiIcon from './ui-icon';
import {modalKeyboard} from '../lib/modal-keyboard';
import {VoiceConversation,type VoiceState,type LocalPiperVoice,type ConversationVoice} from '../lib/voice-conversation';
import {browserVoiceEnvironment,isLoopback,localPiperVoices,type SpeechWindow} from '../lib/voice-browser';
import {turkishRecognitionAvailability,installTurkishRecognition,type RecognitionAvailability} from '../lib/turkish-speech';
import {ClientVoskRecognition,prepareVoskClient,releaseVoskClient,hasVoskConsent} from '../lib/vosk-client';
import type {VoiceAnswer,VoiceTranscript} from '../lib/voice-understanding';
import './voice-conversation.css';
const VisualPreview=dynamic(()=>import('./voice-visual-preview'),{ssr:false});
const labels:Record<VoiceState,string>={idle:'Konuşmaya hazır mısın?', 'requesting-permission':'Mikrofon açılıyor…',listening:'Dinliyorum…',processing:'Düşünüyorum…',speaking:'Seni yanıtlıyorum…',clarifying:'Birlikte netleştirelim…',muted:'Mikrofon kapalı.',reconnecting:'Yeniden dinlemeye geçiyorum…',ended:'Görüşme sona erdi.',error:'Sesli sohbet duraklatıldı.'};
const unsupported='Tarayıcınız sesli sohbeti desteklemiyor. Yazarak devam edebilirsiniz.';
export default function VoicePanel({name,onAsk,onClose,welcome=true,onWelcome}:{welcome?:boolean;onWelcome?:()=>void;name?:string;onAsk:(text:string,signal:AbortSignal)=>Promise<VoiceAnswer>;onClose:()=>void}){
 const [state,setState]=useState<VoiceState>('idle'),[notice,setNotice]=useState(''),[caption,setCaption]=useState(''),[captions,setCaptions]=useState(false),[consent,setConsent]=useState<'local'|null>(null);
 const [detailsOpen,setDetailsOpen]=useState(false),[transcript,setTranscript]=useState<VoiceTranscript|null>(null),[concept,setConcept]=useState('0'),[previewState,setPreviewState]=useState('live');
 const transcriptRef=useRef<VoiceTranscript|null>(null),detailsRef=useRef(false);
 const [pack,setPack]=useState<RecognitionAvailability|null>(null),[installing,setInstalling]=useState(false),[nativeVoices,setNativeVoices]=useState<SpeechSynthesisVoice[]>([]),[piper,setPiper]=useState<LocalPiperVoice[]>([]),[voiceId,setVoiceId]=useState(''),[rate,setRate]=useState(1),[localLab,setLocalLab]=useState(false);
 const [backend,setBackend]=useState('soda'),[modelConsent,setModelConsent]=useState(false);
 const recognition=()=>backend==='vosk'&&localLab?ClientVoskRecognition:((window as SpeechWindow).SpeechRecognition??(window as SpeechWindow).webkitSpeechRecognition);
 const selected=useRef({voiceId,rate,piper});selected.current={voiceId,rate,piper};
 const [settingsOpen,setSettingsOpen]=useState(false);const settings=useRef<HTMLDialogElement>(null);
 const panel=useRef<HTMLDialogElement>(null),engine=useRef<VoiceConversation|null>(null),epoch=useRef(0),ask=useRef(onAsk),mounted=useRef(true);ask.current=onAsk;
 useEffect(()=>{const node=panel.current;if(!node)return;const prior=document.activeElement as HTMLElement|null,overflow=document.documentElement.style.overflow;node.showModal();document.documentElement.style.overflow='hidden';return()=>{settings.current?.close();node.close();document.documentElement.style.overflow=overflow;if(prior?.isConnected)prior.focus()}},[]);
 useEffect(()=>{const node=settings.current;if(!node)return;if(settingsOpen&&!node.open)node.showModal();else if(!settingsOpen&&node.open)node.close()},[settingsOpen]);
 useEffect(()=>{mounted.current=true;const hide=()=>{if(document.hidden)engine.current?.pause('Hazır olduğunda mikrofonu açabilirsin.')};document.addEventListener('visibilitychange',hide);const leave=()=>{engine.current?.end();releaseVoskClient()};window.addEventListener('pagehide',leave);return()=>{mounted.current=false;epoch.current++;engine.current?.end(false);releaseVoskClient();document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',leave)}},[]);
 useEffect(()=>{setLocalLab(process.env.NODE_ENV==='development'&&isLoopback());if(!window.speechSynthesis)return;const refresh=()=>setNativeVoices(speechSynthesis.getVoices().filter(v=>/^tr(?:-|$)/i.test(v.lang)&&v.localService));refresh();speechSynthesis.addEventListener('voiceschanged',refresh);return()=>speechSynthesis.removeEventListener('voiceschanged',refresh)},[]);
 useEffect(()=>{const element=panel.current;if(!element)return;const observer=new MutationObserver(()=>{if(element.closest('[hidden]')||getComputedStyle(element).visibility==='hidden'){epoch.current++;engine.current?.end();releaseVoskClient();setConsent(null);setModelConsent(false);setInstalling(false)}});let ancestor:Element|null=element;while(ancestor){observer.observe(ancestor,{attributes:true,attributeFilter:['hidden','class','style']});ancestor=ancestor.parentElement}return()=>observer.disconnect()},[]);
 function finish(){epoch.current++;engine.current?.end();releaseVoskClient();setConsent(null);setModelConsent(false);setInstalling(false);transcriptRef.current=null;detailsRef.current=false;setTranscript(null);setDetailsOpen(false);setCaption('');setPreviewState('live')}
 async function prepareModel(approved:boolean){const version=++epoch.current;setModelConsent(false);setInstalling(true);setNotice('Türkçe bu cihazda hazırlanıyor… Mikrofon kapalı.');try{await prepareVoskClient(approved);if(version===epoch.current&&mounted.current){setNotice('');setConsent('local')}}catch(e){if(version===epoch.current&&mounted.current)setNotice((e as Error).message)}finally{if(version===epoch.current&&mounted.current)setInstalling(false)}}
 async function begin(){const version=++epoch.current,Recognition=recognition();
  if(!Recognition||!navigator.mediaDevices?.getUserMedia){setNotice(unsupported);return}
  if(Recognition===ClientVoskRecognition){if(hasVoskConsent())await prepareModel(false);else setModelConsent(true);return}
  setNotice('');const availability=await turkishRecognitionAvailability(Recognition);
  if(version!==epoch.current||!mounted.current)return;
  setPack(availability);
  if(availability!=='available'){setNotice(availability==='downloadable'?'Türkçe tanıma paketi için aşağıdaki indirme onayı gerekiyor.':availability==='downloading'?'Türkçe tanıma paketi indiriliyor. Tamamlandığında yeniden kontrol edebilirsin.':'Bu tarayıcıda cihaz üstü Türkçe tanıma hazır değil. Yazarak devam edebilirsiniz.');return}
  setConsent('local');
 }
 async function installPack(){const Recognition=(window as SpeechWindow).SpeechRecognition??(window as SpeechWindow).webkitSpeechRecognition;if(!Recognition)return;const version=++epoch.current;setInstalling(true);setNotice('Türkçe tanıma paketi tarayıcı tarafından hazırlanıyor…');
  // Start synchronously inside this explicit click so transient activation survives.
  const installation=installTurkishRecognition(Recognition);
  try{const ok=await installation,availability=await turkishRecognitionAvailability(Recognition);if(version!==epoch.current||!mounted.current)return;setPack(availability);setNotice(ok&&availability==='available'?'Türkçe paket hazır. Görüşmeyi başlatabilirsin.':'Paket henüz hazır değil veya kurulum reddedildi. Yeniden kontrol edebilirsin.')}catch{if(version===epoch.current&&mounted.current)setNotice('Paket kurulamadı. Tarayıcı iznini ve bağlantını kontrol et.')}finally{if(version===epoch.current&&mounted.current)setInstalling(false)}
 }
 async function inspectLocalVoices(){try{const voices=await localPiperVoices();if(mounted.current){setPiper(voices);setNotice(voices.length?'Yerel deneme sesleri bulundu. Ses ayarlarından geçici bir aday seçebilirsin.':'Yerel ses modelleri hazır değil.')}}catch{if(mounted.current)setNotice('Yerel ses laboratuvarı açık değil. İnceleme sayfasındaki başlatma yönergesini kullan.')}}
 async function start(local:boolean){setConsent(null);const version=++epoch.current,Recognition=recognition();if(!Recognition)return;
  // Voices can arrive after hydration. This wait never asks for microphone access.
  if(window.speechSynthesis&&!speechSynthesis.getVoices().length&&!selected.current.piper.some(v=>v.id===selected.current.voiceId))await new Promise<void>(resolve=>{let timer:ReturnType<typeof setTimeout>;const done=()=>{clearTimeout(timer);speechSynthesis.removeEventListener('voiceschanged',done);resolve()};speechSynthesis.addEventListener('voiceschanged',done);timer=setTimeout(done,1200)});
  if(version!==epoch.current||!mounted.current)return;
  const env=browserVoiceEnvironment(Recognition,()=>{const choice=selected.current;const all:ConversationVoice[]=[...(window.speechSynthesis?speechSynthesis.getVoices():[]).filter(v=>/^tr(?:-|$)/i.test(v.lang)&&v.localService),...(localLab?choice.piper:[])];const found=all.find(v=>('engine' in v?v.id:v.voiceURI)===choice.voiceId);return found?[found]:all.filter(v=>!('engine' in v))},()=>selected.current.rate);
  setCaption('');transcriptRef.current=null;setTranscript(null);
  engine.current?.end(false);engine.current=new VoiceConversation(env,{state:(next,message)=>{if(mounted.current){setState(next);setNotice(message??'')}},caption:text=>{if(mounted.current)setCaption(text)},transcript:value=>{if(mounted.current){transcriptRef.current=value;if(detailsRef.current)setTranscript(value)}},ask:(text,signal)=>ask.current(text,signal),greeted:onWelcome},local);await engine.current.start(welcome?`Merhaba${name?' '+name.trim().split(/\s+/)[0].slice(0,40):''}, ben KAI. Bugün sana nasıl yardımcı olabilirim?`:undefined);
 }
 const active=!['idle','ended','error'].includes(state);
 const visualState=localLab&&previewState!=='live'?previewState as VoiceState:state;
 const micOpen=state==='listening',micPaused=state==='muted';
 function closeSettings(){detailsRef.current=false;setDetailsOpen(false);setTranscript(null);setSettingsOpen(false)}
 function close(){finish();onClose()}
 return <dialog ref={panel} className="voice-panel" aria-label="KAI ile konuş" onCancel={e=>{e.preventDefault();close()}} onKeyDown={modalKeyboard}>
 <header className="voice-top"><div className="voice-brand"><strong>KAI</strong><small>by Kurumsal Sınav</small></div><div className="voice-top-actions"><button data-help-id="voice-conversation-1x" type="button" className="voice-icon-button" aria-label="Ses ayarları" title="Ses ayarları" onClick={()=>setSettingsOpen(true)}><UiIcon name="settings"/></button><button data-help-id="voice-conversation-1" type="button" className="voice-icon-button" aria-label="Sohbete dön" title="Sohbete dön" onClick={close}><UiIcon name="close"/></button></div></header>
 <div className="voice-center" data-state={state}>
 <VisualPreview concept={Number(concept)} state={visualState} getAudio={()=>engine.current?.audio()??{source:'none',available:false,rms:0,envelope:0,low:0,mid:0,high:0,onset:0}}/>
 <div className="voice-status"><h2 role="status">{visualState==='listening'?'Seni dinliyorum':visualState==='idle'?'Birlikte ne çalışalım?':labels[visualState]}</h2>{notice&&<p className="voice-notice" role={state==='error'?'alert':'status'}>{notice}</p>}
 {captions&&<p className="voice-caption" aria-label="KAI yanıt altyazısı" aria-live="polite">{caption}</p>}</div>
 </div>
 <footer className="voice-bottom"><div className="voice-controls" role="group" aria-label="Görüşme kontrolleri">
 <button data-help-id="voice-conversation-10" type="button" className="voice-control" aria-label={captions?'Altyazıyı kapat':'Altyazıyı aç'} title={captions?'Altyazıyı kapat':'Altyazıyı aç'} aria-pressed={captions} onClick={()=>setCaptions(v=>!v)}><UiIcon name="captions"/></button>
 {!active?<button data-help-id="voice-conversation-6" type="button" className="voice-control voice-start" disabled={installing} onClick={()=>void begin()}><UiIcon name="mic"/><span>Görüşmeyi başlat</span></button>:<button data-help-id="voice-conversation-7" type="button" className={`voice-control voice-mic ${micOpen?'is-on':micPaused?'is-off':'is-waiting'}`} data-mic-state={micOpen?'open':micPaused?'paused':'waiting'} aria-label={micPaused?'Mikrofonu aç':'Mikrofonu kapat'} title={micPaused?'Mikrofonu aç':'Mikrofonu kapat'} aria-pressed={micPaused} onClick={()=>micPaused?engine.current?.resume():engine.current?.pause()}><UiIcon name={micPaused?'micOff':'mic'}/></button>}
 <button data-help-id="voice-conversation-9" type="button" className="voice-control voice-end" aria-label="Görüşmeyi bitir" title="Görüşmeyi bitir" onClick={close}><UiIcon name="callEnd"/></button>
 {['speaking','clarifying'].includes(state)&&<button data-help-id="voice-conversation-8" type="button" className="voice-control voice-interrupt" aria-label="Söz al" title="Söz al" onClick={()=>engine.current?.interrupt()}><UiIcon name="hand"/></button>}
 </div></footer>
 {(!active&&backend==='soda'&&['downloadable','downloading'].includes(pack??'')||modelConsent||consent||installing)&&<div className="voice-consent" role="group" aria-label={consent?'Mikrofon bilgilendirmesi':'Türkçe ses hazırlığı'}>
 {!active&&backend==='soda'&&(pack==='downloadable'||pack==='downloading')&&<><p>Türkçe tanıma paketi bu cihaza hazırlanır. Bu adım mikrofonu açmaz ve konuşmanı dışarı göndermez.</p><button data-help-id="voice-conversation-2" type="button" disabled={installing} onClick={()=>void installPack()}>{installing?'Hazırlanıyor…':'Onaylıyorum, Türkçe paketini hazırla'}</button></>}
 {modelConsent&&<><p>İlk kullanımda yaklaşık 43 MB Türkçe tanıma dosyası cihazına hazırlanır. Konuşman tarayıcıda işlenir; mikrofon henüz kapalıdır.</p><button data-help-id="voice-conversation-15" type="button" onClick={()=>void prepareModel(true)}>Onaylıyorum, cihazımda Türkçeyi hazırla</button><button data-help-id="voice-conversation-16" type="button" onClick={finish}>Vazgeç</button></>}
 {installing&&backend==='vosk'&&<><p>Türkçe hazırlanıyor. Mikrofon kapalı.</p><button data-help-id="voice-conversation-17" type="button" onClick={finish}>Hazırlığı iptal et</button></>}
 {consent&&<><p>Konuşman bu cihazda metne çevrilir. Ses kaydı saklanmaz. Seçtiğin yerel ses, KAI yanıtını okur.</p><button data-help-id="voice-conversation-4" type="button" onClick={()=>void start(true)}>Anladım, görüşmeyi başlat</button><button data-help-id="voice-conversation-5" type="button" onClick={()=>setConsent(null)}>Vazgeç</button></>}
 </div>}
 <dialog ref={settings} className="voice-settings-sheet" aria-labelledby="kai-settings-title" onKeyDown={e=>{e.stopPropagation();modalKeyboard(e)}} onCancel={e=>{e.preventDefault();e.stopPropagation();closeSettings()}} onClose={e=>{e.stopPropagation();closeSettings()}}><header><h2 id="kai-settings-title">Ses ayarları</h2><button data-help-id="voice-conversation-14x" type="button" className="voice-icon-button" aria-label="Ayarları kapat" onClick={closeSettings}><UiIcon name="close"/></button></header>
 <div className="voice-settings">
 <label>Türkçe ses<select aria-label="Türkçe ses" data-help-id="voice-conversation-11" disabled={active} value={voiceId} onChange={e=>setVoiceId(e.target.value)}><option value="">Cihazın yerel Türkçe sesi</option>{nativeVoices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}{localLab&&piper.map(v=><option key={v.id} value={v.id}>{v.name} · yerel deneme</option>)}</select></label>
 <label>Konuşma hızı<select aria-label="Konuşma hızı" data-help-id="voice-conversation-12" value={rate} onChange={e=>setRate(Number(e.target.value))}>{[.85,.95,1,1.05,1.1].map(v=><option key={v} value={v}>{v.toLocaleString('tr-TR')}×</option>)}</select></label>
 {!nativeVoices.length&&!piper.length&&<p>Bu cihazda yerel Türkçe ses bulunamadı. Sesli görüşme için cihazında Türkçe ses desteği gerekir.</p>}
 <details className="voice-details" open={detailsOpen} onToggle={e=>{const open=e.currentTarget.open;detailsRef.current=open;setDetailsOpen(open);setTranscript(open?transcriptRef.current:null)}}><summary data-help-id="voice-conversation-21">Konuşma ayrıntıları</summary>{detailsOpen&&<><p>Cihazda tanınan son metin hatalı veya geçici olabilir. Kaydedilmez.</p>{transcript?.text?<p className="voice-transcript">{transcript.text}<small>{transcript.final?'Son tanıma':'Geçici tanıma'}</small></p>:<p>Henüz bir konuşma tanınmadı.</p>}</>}</details>
 {localLab&&<details className="voice-local-review"><summary data-help-id="voice-conversation-18x">Yerel tasarım incelemesi</summary><p>Geçici önizleme. Nihai animasyon ve ses seçilmedi.</p><div className="voice-preview-options" aria-label="KAI animasyon incelemesi"><label>Animasyon adayı<select data-help-id="voice-conversation-19" aria-label="Animasyon adayı" value={concept} onChange={e=>setConcept(e.target.value)}><option value="0">Gelgit</option><option value="1">İpek</option><option value="2">Nefes</option></select></label><label>Görsel durum<select data-help-id="voice-conversation-20" aria-label="Görsel durum" value={previewState} onChange={e=>setPreviewState(e.target.value)}><option value="live">Görüşmeyi izle</option><option value="listening">Dinleme</option><option value="processing">Düşünme</option><option value="speaking">Konuşma</option><option value="muted">Mikrofon kapalı</option></select></label></div>
 <label>Tanıma motoru<select aria-label="Tanıma motoru" data-help-id="voice-conversation-18" disabled={active||installing} value={backend} onChange={e=>{finish();setBackend(e.target.value);setPack(null);setNotice('')}}><option value="soda">Chrome SODA · cihazda</option><option value="vosk">Vosk · cihazda yerel deneme</option></select></label><button data-help-id="voice-conversation-13" type="button" disabled={active} onClick={()=>void inspectLocalVoices()}>Yerel deneme seslerini kontrol et</button><a data-help-id="voice-conversation-14" href="http://127.0.0.1:3223/" target="_blank" rel="noreferrer">Türkçe ses laboratuvarı ↗</a></details>}
 </div></dialog>
 </dialog>;
}
