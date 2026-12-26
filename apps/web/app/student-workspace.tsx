"use client";
import {useEffect,useRef,useState,type ReactNode} from 'react';
import dynamic from 'next/dynamic';
const VoiceDock=dynamic(()=>import('./kai-voice-dock'));
const StudyHub=dynamic(()=>import('./student-study-hub'));
const StudyPlan=dynamic(()=>import('./kai-study-plan'));
import KaiInternetCardView from './kai-internet-card';
import {validInternetCard,type KaiInternetCard} from '../../api/lib/kai-internet';
import './assistant-workspace.css';
import './assistant-modern.css';
import './kai-workspace.css';
import ResultObservations,{type ResultObservation} from './result-observations';
import UiIcon from './ui-icon';
import AnnouncementTime from './announcement-time';
import {answerKeyPath} from '../lib/answer-key';
import type {StudentNotice} from '../../api/lib/student-notices';
import {ProgressiveContent,SequentialDetails} from "./assistant-progressive";
import AssistantWelcome from './assistant-welcome';
import AssistantSurface from './assistant-surface';
import AssistantThinking from './assistant-thinking';
import AssistantComposer from './assistant-composer';
import AssistantContent from './assistant-content';
import {appendReply,messageId,type ConversationMessage} from '../lib/student-conversation';
import {validKaiToolCommand,type StudyToolCommand} from '../../api/lib/kai-tools';
import type {AssistantAction} from '../../api/src/student-assistant';
import {assistantVoiceAnswer} from '../lib/voice-understanding';
import LearningSearchLink from './learning-search-link';
import StudentLearningQuestions from './student-learning-questions';
import StudentAssistantQuestionPicker from './student-assistant-question-picker';
const mainQuestions=['Son sınav sonucumu göster','Hangi konulara tekrar çalışmalıyım?','Son sınavımın konu videolarını göster'];
import type {StudentExam} from '../../api/src/student-insights';
import {API_URL} from '../lib/api';
import type {Insights} from '../../api/src/student-insights';
import type {AssistantContext} from '../../api/src/student-assistant';
type Reply={internet?:KaiInternetCard;observations?:ResultObservation[];metrics?:{label:string;value:string}[];wrongQuestions?:StudentExam['wrongQuestions'];text:string;suggestions?:string[];table?:{label:string;value:string}[];actions?:AssistantAction[]};
const number=(v:number|null)=>v===null?'Hesaplanmadı':v.toLocaleString('tr-TR',{maximumFractionDigits:2});
export type StudentDataProvider={request:(kind:'welcome'|'insights'|'assistant',body?:any,signal?:AbortSignal)=>Promise<any>};
type WorkspaceProps={renderReport?:(id:string)=>ReactNode;onPreviewReport?:(id:string,signal:AbortSignal)=>Promise<unknown>;studyScopeId?:string;onStudyTool?:(tool:'notes'|'wrong'|'timer',request?:StudyToolCommand)=>void;provider?:StudentDataProvider;role?:string;examContextId?:string;displayName?:string;showAnalysisInitially?:boolean;token:string;portal?:boolean;onReport:(id:string)=>void;onResults:()=>void;onNavigate?:(kind:'exams'|'files')=>void;publicWelcome?:{announcements:{id:string;title:string;summary:string;date?:string;updatedAt?:string}[]};onRequirePersonal?:(question?:string)=>void;initialQuestion?:string;onQuestionHandled?:()=>void};
export default function StudentWorkspace(props:WorkspaceProps){
 const scope=useRef({token:props.token,portal:props.portal,version:0});
 if(scope.current.token!==props.token||scope.current.portal!==props.portal)scope.current={token:props.token,portal:props.portal,version:scope.current.version+1};
 return <StudentWorkspaceSession key={scope.current.version} {...props}/>;
}
function StudentWorkspaceSession({renderReport,onPreviewReport,studyScopeId,onStudyTool,provider,token,portal=false,onReport,onResults,showAnalysisInitially=false,publicWelcome,onRequirePersonal,initialQuestion,onQuestionHandled,onNavigate,displayName,examContextId,role='STUDENT'}:WorkspaceProps){
 const [voice,setVoice]=useState(false),[right,setRight]=useState<'internet'|'report'|'study'|'plan'|null>(null),[internet,setInternet]=useState<KaiInternetCard|null>(null),[reportId,setReportId]=useState(''),[studyTab,setStudyTab]=useState('wrong'),[toolRequest,setToolRequest]=useState<StudyToolCommand>();
 const voicePause=useRef<()=>void>(()=>{}),[panelLoading,setPanelLoading]=useState(false),[reportVerified,setReportVerified]=useState('');const reportRequest=useRef<AbortController|null>(null),reportGeneration=useRef(0);
 const [insightLimit,setInsightLimit]=useState<3|5|10>(5);
 const [welcome,setWelcome]=useState<{examCount?:number;message:string;highlights:string[];latest:{id:string;date:string}|null;announcements:StudentNotice[]}|null>(null),[insights,setInsights]=useState<Insights|null>(null),[showAnalysis,setShowAnalysis]=useState(false),[chat,setChat]=useState<ConversationMessage<Reply>[]>([]),[message,setMessage]=useState(''),[context,setContext]=useState<AssistantContext>(examContextId?{examId:examContextId}:{}),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const lock=useRef(false),analysis=useRef<HTMLElement>(null),generation=useRef(0),conversation=useRef<HTMLDivElement>(null),followChat=useRef(true),followFrame=useRef(0);
 const [pendingQuestion,setPendingQuestion]=useState(''),[requestNotice,setRequestNotice]=useState('');
 const [newReply,setNewReply]=useState(false),[activeReply,setActiveReply]=useState<string|null>(null);
 const pendingRequest=useRef<AbortController|null>(null),completed=useRef(new Set<string>());
 const voiceContext=useRef(context);useEffect(()=>{voiceContext.current=context},[context]);
 const previousExamContext=useRef(examContextId);
 function cancelRequest(){generation.current++;pendingRequest.current?.abort();pendingRequest.current=null;lock.current=false;setBusy(false);setPendingQuestion('')}
 function cancelReport(){reportGeneration.current++;reportRequest.current?.abort();reportRequest.current=null;setPanelLoading(false);setReportVerified('')}
 useEffect(()=>()=>{reportGeneration.current++;reportRequest.current?.abort()},[]);
 function closePanel(){if(!window.dispatchEvent(new Event('ks-panel-before-navigate',{cancelable:true})))return false;cancelReport();setRight(null);setShowAnalysis(false);return true}
 function clearConversation(){voicePause.current();cancelRequest();cancelAnimationFrame(followFrame.current);setChat([]);completed.current.clear();setActiveReply(null);setContext(examContextId?{examId:examContextId}:{});setMessage('');setError('');setRequestNotice('');setNewReply(false);followChat.current=true}
 function receiveReply(reply:Reply&{context?:AssistantContext}){if(reply.internet&&validInternetCard(reply.internet)){if(!window.dispatchEvent(new Event('ks-panel-before-navigate',{cancelable:true}))){setRequestNotice('Açık not taslağını tamamladığında arama kartını yanıttan açabilirsin.');return}cancelReport();setInternet(reply.internet);setRight('internet');setShowAnalysis(false)}}
 async function request(kind:'welcome'|'insights'|'assistant',body?:unknown,signal?:AbortSignal){if(provider)return provider.request(kind,body,signal);const path=portal?`/api/student-portal/${kind}`:`/api/student-${kind}`,r=await fetch(API_URL+path+(kind==='insights'?'?limit='+insightLimit+'&comparable=true':''),{method:body?'POST':'GET',cache:'no-store',signal:AbortSignal.any([...(signal?[signal]:[]),AbortSignal.timeout(20000)]),headers:{Authorization:`Bearer ${token}`,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok)throw Error(d.error??(r.status===429?'Çok sık istek gönderildi. Bir dakika bekleyip yeniden dene.':'İşlem tamamlanamadı.'));return d;}
 useEffect(()=>{const c=new AbortController();if(!token&&!provider){setWelcome({message:'Hoş geldin! Yayımlanmış sonuç özetlerin seni bekliyor.',highlights:[],latest:null,announcements:(publicWelcome?.announcements??[]).map(a=>({...a,kind:'GENERAL' as const,date:a.date??''}))});return;}
 void request('welcome',undefined,c.signal).then(d=>{if(c.signal.aborted)return;try{const key='ks-student-welcome-seen';if(d.latest?.id){if(sessionStorage.getItem(key)===d.latest.id)d.highlights=[];sessionStorage.setItem(key,d.latest.id);}}catch{}setWelcome(d)}).catch(e=>{if(!c.signal.aborted)setError(e.message)});
 return()=>{c.abort();generation.current++;pendingRequest.current?.abort();cancelAnimationFrame(followFrame.current)};},[token,portal]);
 useEffect(()=>{if(previousExamContext.current===examContextId)return;previousExamContext.current=examContextId;cancelRequest();setActiveReply(null);setContext(examContextId?{examId:examContextId}:{});},[examContextId]);
 async function openAnalysis(requestedLimit?:3|5|10){if(!token&&!provider){onRequirePersonal?.('Analizim');return;}setShowAnalysis(true);if(insights&&!requestedLimit)return;if(lock.current)return;lock.current=true;setBusy(true);setError('');const version=generation.current,c=new AbortController();pendingRequest.current=c;try{const d=await (provider?provider.request('insights',{limit:requestedLimit??insightLimit},c.signal):requestedLimit?fetch(API_URL+(portal?'/api/student-portal/insights':'/api/student-insights')+'?limit='+requestedLimit+'&comparable=true',{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.any([c.signal,AbortSignal.timeout(20000)])}).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error||'Analiz alınamadı.');return d;}):request('insights',undefined,c.signal));if(version===generation.current)setInsights(d);}catch(e){if(version===generation.current)setError(((e as Error).name==='TimeoutError'?'Yanıt zaman aşımına uğradı. Yeniden deneyebilirsin.':(e as Error).message));}finally{if(version===generation.current){lock.current=false;setBusy(false);}}}
 useEffect(()=>{if(showAnalysisInitially)void openAnalysis();},[showAnalysisInitially]);
 async function ask(question:string,signal?:AbortSignal){if(!token&&!provider){onRequirePersonal?.(question);return;}if(lock.current||!question.trim())return;voicePause.current();
 setMessage(current=>current.trim()===question.trim()?'':current);
 setPendingQuestion(question);setRequestNotice('');lock.current=true;setBusy(true);setError('');const version=generation.current,c=new AbortController();pendingRequest.current=c;
 const abort=()=>c.abort();signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)c.abort();
 try{const reply=await request('assistant',{message:question,context},c.signal);if(version!==generation.current||c.signal.aborted)return;
 const history=conversation.current;followChat.current=!history||history.scrollHeight-history.scrollTop-history.clientHeight<48;
 const id=messageId();setActiveReply(id);setChat(current=>{const next=appendReply(current,{id,question,reply});completed.current=new Set([...completed.current].filter(key=>next.some(m=>m.id===key)));return next});
 setContext(reply.context??{});voiceContext.current=reply.context??{};receiveReply(reply);setMessage(current=>current.trim()===question.trim()?'':current);onQuestionHandled?.();return [reply.text,...(reply.table??[]).map((row:{label:string;value:string})=>row.label+': '+row.value)].join('\n');
 }catch(e){if(version===generation.current&&!c.signal.aborted){setMessage(current=>current||question);setError(((e as Error).name==='TimeoutError'?'Yanıt zaman aşımına uğradı. Yeniden deneyebilirsin.':(e as Error).message))}}finally{signal?.removeEventListener('abort',abort);if(version===generation.current){lock.current=false;setBusy(false);setPendingQuestion('');pendingRequest.current=null}}
 }
 async function askVoice(question:string,signal:AbortSignal){
  if((!token&&!provider)||lock.current||!question.trim())throw Error('Sesli yanıt şu anda alınamıyor.');
  const version=generation.current,c=new AbortController();pendingRequest.current=c;lock.current=true;setBusy(true);
  const abort=()=>c.abort();signal.addEventListener('abort',abort,{once:true});if(signal.aborted)c.abort();
  try{const reply=await request('assistant',{message:question,context:voiceContext.current},c.signal);if(version!==generation.current||c.signal.aborted)throw new DOMException('İptal edildi.','AbortError');
   const answer=assistantVoiceAnswer(reply);if(!answer.clarification){setContext(reply.context??{});voiceContext.current=reply.context??{}}
   receiveReply(reply);
   // Spoken and typed responses share the same bounded in-memory history. Raw ASR text stays hidden.
   const id=messageId();completed.current.add(id);setChat(current=>appendReply(current,{id,question:'Sesli istek',reply}));
   const toolAction=(['tool','internet','report','latest'].includes(reply.context?.lastIntent??''))?reply.actions?.[0] as AssistantAction|undefined:undefined;return {...answer,...(!answer.clarification&&toolAction?{afterSpeech:()=>{if(version!==generation.current||c.signal.aborted)return false;action(toolAction);return false}}:{})};
  }finally{signal.removeEventListener('abort',abort);if(version===generation.current){lock.current=false;setBusy(false);pendingRequest.current=null}}
 }
 useEffect(()=>{const history=conversation.current;if(!history||!chat.length)return;if(followChat.current){history.scrollTop=history.scrollHeight;setNewReply(false);}else setNewReply(true);},[chat,pendingQuestion]);
 useEffect(()=>{
  const history=conversation.current;if(!history)return;
  const observer=new ResizeObserver(()=>{if(followChat.current){history.scrollTop=history.scrollHeight;}});
  for(const child of history.children)observer.observe(child);
  return()=>observer.disconnect();
 },[chat,pendingQuestion]);
 useEffect(()=>{const viewport=window.visualViewport;const update=()=>document.documentElement.style.setProperty('--assistant-viewport',`${viewport?.height??window.innerHeight}px`);update();viewport?.addEventListener('resize',update);return()=>{viewport?.removeEventListener('resize',update);document.documentElement.style.removeProperty('--assistant-viewport');};},[]);
 useEffect(()=>{if((token||provider)&&initialQuestion)void ask(initialQuestion);},[token,initialQuestion]);
 function action(a:AssistantAction){
  if(!window.dispatchEvent(new Event('ks-panel-before-navigate',{cancelable:true}))){setRequestNotice('Açık işlemini tamamlayıp yeniden deneyebilirsin.');return false}
  if(a.command&&!validKaiToolCommand(a.command))return false;
  cancelReport();
  if(a.kind==='study'&&['notes','wrong','timer'].includes(a.id??'')){if(!provider&&!studyScopeId){onStudyTool?.(a.id as 'notes'|'wrong'|'timer',a.command?{id:crypto.randomUUID(),command:a.command}:undefined);return !!onStudyTool}setToolRequest(a.command?{id:crypto.randomUUID(),command:a.command}:undefined);setStudyTab(a.id!);setShowAnalysis(false);setRight('study');if(provider&&!insights)void request('insights').then(setInsights).catch(e=>setError(e.message));return true}
  if(a.kind==='plan'){setShowAnalysis(false);setRight('plan');return true}
  if(a.kind==='analysis'){setRight(null);void openAnalysis()}else if(a.kind==='report'&&a.id){if(renderReport){const id=a.id;setReportId(id);setShowAnalysis(false);setRight('report');if(onPreviewReport){const c=new AbortController(),version=++reportGeneration.current;reportRequest.current=c;setPanelLoading(true);void onPreviewReport(id,c.signal).then(()=>{if(version===reportGeneration.current&&!c.signal.aborted)setReportVerified(id)}).catch(e=>{if(version===reportGeneration.current&&!c.signal.aborted)setError(e.message)}).finally(()=>{if(version===reportGeneration.current){reportRequest.current=null;setPanelLoading(false)}})}else if(provider)setReportVerified(id)}else onReport(a.id)}else if(a.kind==='exams'||a.kind==='files')onNavigate?.(a.kind);else onResults();return true;
 }
 const analysisPanel=showAnalysis&&<section ref={analysis} className="student-insights" aria-label="Analizim"><div className="studio-actions"><h2>Analizim</h2><label>Karşılaştırılabilir sınav sayısı<select data-help-id="student-workspace-7x" aria-label="Gelişim sınav sayısı" disabled={busy} value={insightLimit} onChange={e=>{const limit=Number(e.target.value) as 3|5|10;setInsightLimit(limit);setInsights(null);void openAnalysis(limit);}}>{[3,5,10].map(n=><option key={n}>{n}</option>)}</select></label><button data-help-id="student-workspace-8" className="button button-quiet" onClick={()=>setShowAnalysis(false)}>Sohbete dön</button>{!insights&&!busy&&<button data-help-id="student-workspace-9" className="button button-quiet" onClick={()=>void openAnalysis()}>Yeniden dene</button>}</div>{!insights?<p role="status">Analiz verileri hazırlanıyor.</p>:<><p>{insights.evidence.examCount} sınavdaki {insights.evidence.questionCount} değerlendirilen soru. {insights.evidence.from&&new Date(insights.evidence.from).toLocaleDateString('tr-TR')} – {insights.evidence.to&&new Date(insights.evidence.to).toLocaleDateString('tr-TR')} · Sonuç kayıt tarihleri.</p><p className="field-help">{insights.comparisonNote}</p>{!insights.exams.length&&<p>Henüz analiz için yayımlanmış sonuç yok.</p>}
 <div className="student-trends">{[...insights.exams].reverse().map(e=><article key={e.id}><h3>{e.name}</h3><p>{number(e.net)} net · {number(e.score)} puan</p><div className="student-answer-trend" role="img" aria-label={`${e.correct} doğru, ${e.wrong} yanlış, ${e.blank} boş`}>{(['correct','wrong','blank'] as const).map((key,i)=><span key={key} data-state={key} style={{flex:Math.max(.01,e[key])}} title={`${['Doğru','Yanlış','Boş'][i]} ${e[key]}`}/>)}</div><small>D {e.correct} / Y {e.wrong} / B {e.blank}</small><dl>{e.lessons.map(l=><div key={l.lesson}><dt>{l.lesson}</dt><dd>{l.missing?'Oturum yok':number(l.net)+' net'}</dd></div>)}</dl><button data-help-id="student-workspace-10" className="button button-quiet" onClick={()=>action({kind:'report',id:e.id,label:'Sonucu aç'})}>Sonucu aç</button></article>)}</div>
 <StudentNetChart insights={insights}/><h3>Ders netleri · Seçilen karşılaştırılabilir sınavlar</h3><div className="table-scroll"><table className="result-table"><thead><tr><th>Ders</th>{[...insights.exams].reverse().map(e=><th key={e.id}>{e.name}</th>)}</tr></thead><tbody>{[...new Set(insights.exams.flatMap(e=>e.lessons.map(l=>l.lesson)))].map(lesson=><tr key={lesson}><th>{lesson}</th>{[...insights.exams].reverse().map(e=>{const l=e.lessons.find(l=>l.lesson===lesson);return <td key={e.id}>{l&&!l.missing?number(l.net):'—'}</td>;})}</tr>)}</tbody></table></div>
 <h3>Öğrenme Açığı Haritası</h3>{!insights.outcomes.length&&<p>Kazanım verisi bulunmuyor; konu başarısı çıkarılmadı.</p>}<div className="student-outcomes">{insights.outcomes.map((o,i)=><article key={i}><strong>{o.lesson} · {o.name}</strong><p>{({strong:'Güçlü gözlem',improving:'Aynı içerikte gelişen gözlem',repeat:'Tekrarlayan zorlanma',practice:'Tekrar alanı',insufficient:'Yetersiz veri'} as Record<string,string>)[o.status]}</p><progress max="100" value={o.success} aria-label={`${o.name} doğru oranı`}/><small>%{number(o.success)} · {o.evidence}</small><p className="field-help">{o.note}</p><LearningSearchLink lesson={o.lesson} outcome={o.name} grade={insights.exams.find(exam=>exam.outcomes.some(value=>value.lesson===o.lesson&&value.code===o.code&&value.name===o.name))?.grade}/></article>)}</div>
 <h3>Dikkat edilebilecek alanlar</h3>{insights.warnings.length?<ul>{insights.warnings.map((w,i)=><li key={i}>{w}</li>)}</ul>:<p>Mevcut eşiklerle erken uyarı oluşmadı. Bu bir akademik teşhis değildir.</p>}</>}
 </section>;
 const latestReply=chat.at(-1)?.reply;
 const contextualSuggestions=[...new Set(latestReply?.suggestions?.length?latestReply.suggestions:context.lesson?['Peki '+context.lesson+'?','Konu eksiklerimi göster','Yanlış defterimi aç']:['Bir bilmece sor','İngilizce pratik yapalım','Günlük hedef belirle'])].slice(0,4);
 const hasLeft=chat.length>0,hasRight=showAnalysis||!!right;
 return <section className="student-workspace assistant-workspace-v186 assistant-workspace-v212 assistant-workspace-v213 assistant-workspace-v214" aria-label="Öğrenci çalışma alanı">
 <div className="student-assistant assistant-v169" data-has-conversation={voice||chat.length>0||busy}><AssistantSurface demo={!!provider} name={displayName} role={role} conversation={voice||chat.length>0||!!pendingQuestion} actions={<><button type="button" className="text-link" aria-expanded={showAnalysis} disabled={busy} onClick={()=>action({kind:'analysis',label:'Analizim'})} data-help-id="student-analysis-open">Analizim</button><button data-help-id="student-workspace-7" type="button" className="assistant-clear" onClick={clearConversation} aria-label="Yeni sohbet başlat" disabled={!chat.length&&!pendingQuestion&&!error} title="Yeni sohbet"><UiIcon name="add"/><span>Yeni sohbet</span></button></>}>
 <div className="kai-workbench" data-left={hasLeft} data-right={hasRight}>
 {hasLeft&&<details className="kai-context-panel" open><summary data-help-id="student-workspace-7xx">Bir sonraki adım</summary><small>{context.lesson??(context.activity?'Birlikte vakit geçirelim':'Sohbetimize göre')}</small>{contextualSuggestions.map(q=><button data-help-id="student-workspace-8x" type="button" key={q} disabled={busy} onClick={()=>void ask(q)}>{q}<span aria-hidden="true">↗</span></button>)}{latestReply?.actions?.map((a,i)=><button data-help-id="student-workspace-9x" type="button" key={i} onClick={()=>action(a)}>{a.label}<span aria-hidden="true">→</span></button>)}</details>}
 <div className="kai-center-panel" data-has-chat={chat.length>0}>
 <VoiceDock enabled={!!token||!!provider} onActive={setVoice} onPauseReady={pause=>{voicePause.current=pause}} onAsk={askVoice} onLocalReply={text=>{const id=messageId();completed.current.add(id);setChat(current=>appendReply(current,{id,question:'Sesli netleştirme',reply:{text}}))}}/>
 <div ref={conversation} className="assistant-conversation" role="log" aria-label="Asistan yanıtları" aria-live="polite" onScroll={e=>{const el=e.currentTarget;followChat.current=el.scrollHeight-el.scrollTop-el.clientHeight<48;if(followChat.current)setNewReply(false)}}>
 {!chat.length&&!pendingQuestion&&<div className="assistant-empty"><AssistantWelcome name={token||provider?displayName:undefined}/><div className="assistant-quick-actions">{mainQuestions.map((q,i)=><button data-help-id="student-workspace-3" type="button" className="student-quick-option" data-example={i} key={q} disabled={busy} onClick={()=>void ask(q)}>{q}</button>)}</div><details className="assistant-more-questions"><summary data-help-id="student-workspace-3x">Diğer sorular</summary><StudentAssistantQuestionPicker examCount={insights?.exams.length??welcome?.examCount??0} onSelect={setMessage}/></details></div>}
 {chat.map(c=><article key={c.id} data-message-id={c.id}><p className="assistant-question">{c.question}</p><AssistantReply reply={c.reply} id={c.id} animate={activeReply===c.id&&!completed.current.has(c.id)} onComplete={()=>{completed.current.add(c.id);setActiveReply(current=>current===c.id?null:current);if(followChat.current){cancelAnimationFrame(followFrame.current);followFrame.current=requestAnimationFrame(()=>{const el=conversation.current;if(el)el.scrollTop=el.scrollHeight})}}} onAction={action} onAsk={ask} onInternet={card=>receiveReply({text:'',internet:card})} busy={busy} question={c.question}/></article>)}
 {pendingQuestion&&<article className="assistant-pending"><p className="assistant-question">{pendingQuestion}</p><div className="assistant-loading"><AssistantThinking/></div></article>}

 </div><div className="assistant-footer">{error&&<div role="alert" className="assistant-error">{error}<button data-help-id="student-workspace-11" type="button" className="text-link" disabled={busy} onClick={()=>void ask(message||mainQuestions[0])}>Tekrar dene</button></div>}{newReply&&<button data-help-id="student-workspace-12" type="button" className="assistant-new-reply" onClick={()=>{const el=conversation.current;if(el)el.scrollTop=el.scrollHeight;followChat.current=true;setNewReply(false)}}>Yeni yanıt ↓</button>}
 <AssistantComposer placeholder="Bir soru sor, sohbet et veya bir araç aç…" docked={chat.length>0||!!pendingQuestion} value={message} onChange={setMessage} role={role} busy={busy} onSend={()=>void ask(message)} onStop={()=>{setMessage(pendingQuestion||message);cancelRequest();setRequestNotice('Yanıt bekleme durduruldu. Sorunu düzenleyip yeniden gönderebilirsin.');}}/>
 <p className="assistant-footer-note" role="status">{requestNotice|| (provider?'Kurgusal demo · Gerçek öğrenci verisi içermez.':token?'Yalnız sana açılmış sonuçlar · Oturum başına en fazla 12 soru.':'Kişisel öneriler için kendi sonuç erişiminle giriş yap.')}</p></div>
 </div>
 {hasRight&&<section className="kai-right-panel" aria-label="KAI çalışma paneli"><header><h2>{showAnalysis?'Analizim':right==='internet'?'İnterneti keşfet':right==='report'?'Karnem':right==='plan'?'Çalışma planım':'Çalışma aracım'}</h2><button data-help-id="student-workspace-14" type="button" aria-label="Sağ paneli kapat" onClick={closePanel}><UiIcon name="close"/></button></header><div className="kai-panel-body">
 {showAnalysis?analysisPanel:right==='internet'&&internet?<KaiInternetCardView card={internet}/>:right==='report'?panelLoading?<p role="status">Karne erişimi doğrulanıyor…</p>:reportVerified===reportId?renderReport?.(reportId):<p role="status">Bu karne şu anda erişime açık değil. Yeniden açmayı deneyebilirsin.</p>:right==='plan'?<StudyPlan/>:right==='study'?provider&&!insights?<p role="status">Örnek çalışma alanı hazırlanıyor…</p>:<StudyHub key={studyTab} token={token} portal={portal} scopeId={studyScopeId??'fictional-demo'} demoInsights={provider?insights??undefined:undefined} initialTab={studyTab} toolRequest={toolRequest} onToolHandled={id=>setToolRequest(old=>old?.id===id?undefined:old)} onAsk={text=>void ask(text)}/>:null}
 {right==='study'&&internet&&<details className="kai-last-search"><summary data-help-id="student-workspace-15">Son arama: {internet.query}</summary><KaiInternetCardView card={internet}/></details>}
 </div></section>}
 </div>
 </AssistantSurface></div>
 {<StudentNotices notices={welcome?.announcements} onReport={onReport}/>}
 {!!welcome?.highlights?.length&&<div className="student-welcome-highlights" role="status">{welcome.highlights.map((text,i)=><p key={i}>{text}</p>)}</div>}

</section>;
}

function AssistantReply({reply,id,animate,onComplete,onAction,onAsk,onInternet,busy,question}:{reply:Reply;id:string;animate:boolean;onComplete:()=>void;onAction:(a:NonNullable<Reply['actions']>[number])=>void;onAsk:(q:string)=>Promise<unknown>;onInternet?:(card:KaiInternetCard)=>void;busy:boolean;question:string}){
 const [copyState,setCopyState]=useState('');
 async function copy(){try{await navigator.clipboard.writeText([reply.text,...(reply.table??[]).map(row=>row.label+': '+row.value)].join('\n'));setCopyState('Yanıt kopyalandı.');}catch{setCopyState('Yanıt kopyalanamadı. Metni seçerek kopyalayabilirsin.');}}

 return <div className="assistant-answer-block"><div className="assistant-answer" aria-label="Asistan yanıtı"><ProgressiveContent text={reply.text} animate={animate} onComplete={()=>{}}><SequentialDetails identity={id} animate={animate} onComplete={onComplete} footer={<div className="studio-actions">{[...new Set(/^sana ne sorabilirim/i.test(question)?[]:reply.suggestions??[])].filter(q=>!mainQuestions.includes(q)).slice(0,3).map(q=><button data-help-id="student-workspace-4x" data-reply-stage className="button button-quiet" key={q} disabled={busy} onClick={()=>void onAsk(q)}>{q}</button>)}{reply.actions?.map((a,j)=><button data-help-id="student-workspace-4" data-reply-stage key={j} className="button button-quiet" onClick={()=>onAction(a)}>{a.label}</button>)}</div>}>
 {!!reply.metrics?.length&&<div className="student-score-cards">{reply.metrics.map(metric=><div key={metric.label}><span>{metric.label}</span><strong>{metric.value}</strong></div>)}</div>}{!!reply.observations?.length&&<ResultObservations items={reply.observations}/>}
 {reply.wrongQuestions&&<StudentLearningQuestions questions={reply.wrongQuestions} staged/>}
 {!!reply.table?.length&&<div className="table-scroll"><table className="result-table"><caption>Sonuç karşılaştırması</caption><tbody>{reply.table.map(r=><tr data-reply-stage key={r.label}><th>{r.label}</th><td>{r.value}</td></tr>)}</tbody></table></div>}

 </SequentialDetails>{reply.internet&&<button data-help-id="student-workspace-17" type="button" className="text-link" onClick={()=>onInternet?.(reply.internet!)}>Arama kartını aç</button>}<div className="assistant-message-actions"><button data-help-id="student-workspace-copy" type="button" onClick={()=>void copy()} aria-label="Yanıtı kopyala" title="Yanıtı kopyala"><UiIcon name="copy"/><span>Kopyala</span></button>{copyState&&<small role="status">{copyState}</small>}</div>
 </ProgressiveContent></div></div>;
}

function StudentNotices({notices,onReport}:{notices?:StudentNotice[];onReport:(id:string)=>void}){
 const [expanded,setExpanded]=useState(false),[filter,setFilter]=useState('ALL');
 const filtered=notices?.filter(n=>filter==='ALL'||n.kind===filter).slice().sort((a,b)=>(Date.parse(b.date)||0)-(Date.parse(a.date)||0)),visible=expanded?filtered:filtered?.slice(0,3);
 const labels={RESULT:'Yeni Sonuç',ANSWER_KEY:'Cevap Anahtarı',EXAM:'Yeni Sınav',GENERAL:'Duyuru'},icons={RESULT:'results',ANSWER_KEY:'key',EXAM:'book',GENERAL:'calendar'};
 return <section className="student-notices" aria-label="Duyurular"><header><h3>Duyuruların</h3>{!!notices&&notices.length>3&&<button data-help-id="student-workspace-2" className="text-link" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?'Daha az göster':'Tüm duyuruları gör'} ({notices.length})</button>}</header><div className="student-notice-filters" role="group" aria-label="Duyuru filtreleri">{[['ALL','Tümü'],['ANSWER_KEY','Yeni Eklenen Cevap Anahtarları'],['RESULT','Yeni Eklenen Sonuçlar']].map(([id,label])=><button data-help-id="student-workspace-13" type="button" key={id} data-kind={id} aria-pressed={filter===id} onClick={()=>{setFilter(id);setExpanded(false);}}>{label}</button>)}</div>{notices&&filtered?.length===0&&<p>Bu filtrede duyuru bulunmuyor.</p>}{!notices?<p role="status">Duyurular yükleniyor…</p>:!notices.length?<p>Şu anda sana açık güncel duyuru yok.</p>:<div className="student-notice-rows">{visible?.map(notice=><article className="student-notice-row" data-kind={notice.kind} key={notice.id}><span className="student-notice-icon"><UiIcon name={icons[notice.kind]}/></span><div className="student-notice-copy"><span className="student-notice-tag">{labels[notice.kind]}</span><h4 title={notice.title}>{notice.title}</h4><p>{notice.summary}</p><AnnouncementTime value={notice.date}/>{notice.updatedAt&&<small>Güncellendi: <AnnouncementTime value={notice.updatedAt}/></small>}</div><div className="student-notice-actions">{notice.reportId&&<button data-help-id="student-workspace-notice-report" className="button button-quiet" onClick={()=>onReport(notice.reportId!)}>Karnemi Aç</button>}{notice.answerKey&&<a data-help-id="student-workspace-notice-answer" className="button button-quiet" href={answerKeyPath(notice.answerKey)} target="_blank" rel="noopener noreferrer">Cevap Anahtarını Aç</a>}</div></article>)}</div>}</section>;
}

function StudentNetChart({insights}:{insights:Insights}){
 const exams=[...insights.exams].reverse(),lessons=[...new Set(exams.flatMap(e=>e.lessons.map(l=>l.lesson)))];
 return <div className="student-trends" aria-label="Bağımsız net gözlemleri">{['Genel net',...lessons].map(lesson=><article key={lesson}><h3>{lesson}</h3><svg viewBox="0 0 320 150" role="img" aria-label={`${lesson}, seçili yayımlanmış sonuçlar; kesin gelişim karşılaştırması değildir`}><path d="M15 100H310" stroke="var(--line)"/>{exams.map((e,i)=>{const row=lesson==='Genel net'?e:e.lessons.find(l=>l.lesson===lesson),missing=!row||'missing'in row&&row.missing,value=missing?null:row.net,total=missing?1:row.correct+row.wrong+row.blank,height=value===null?0:Math.max(-25,Math.min(80,value/Math.max(1,total)*80)),x=20+i*(280/Math.max(1,exams.length));return <g key={e.id}><rect x={x} y={height>=0?100-height:100} width={Math.min(25,220/Math.max(1,exams.length))} height={Math.abs(height)} rx="3" fill="var(--blue)"/><text x={x+12} y={height>=0?90-height:119-height} textAnchor="middle" fill="var(--ink)" fontSize="10">{number(value)}</text><text x={x+12} y="143" textAnchor="middle" fill="var(--muted)" fontSize="10">{i+1}. kayıt</text></g>;})}</svg><small>Çubuk yüksekliği soru sayısına göre net oranı; değerler gerçek netlerdir.</small></article>)}</div>;
}
