"use client";
import {useEffect,useRef,useState} from 'react';
import {IconBox} from './design-system';
import UiIcon from './ui-icon';
import AnnouncementTime from './announcement-time';
import {answerKeyPath} from '../lib/answer-key';
import type {StudentNotice} from '../../api/lib/student-notices';
import {ProgressiveContent,SequentialDetails} from "./assistant-progressive";
import {TypedSentence} from './student-assistant-greeting';
import AssistantSurface from './assistant-surface';
import AssistantThinking from './assistant-thinking';
import AssistantComposer from './assistant-composer';
import AssistantContent from './assistant-content';
import PanelGreeting from './panel-greeting';
import {appendReply,messageId,type ConversationMessage} from '../lib/student-conversation';
import LearningSearchLink from './learning-search-link';
import StudentLearningQuestions from './student-learning-questions';
import StudentAssistantQuestionPicker from './student-assistant-question-picker';
const mainQuestions=['Son sınav sonucumu göster','Hangi konulara tekrar çalışmalıyım?','Son sınavımın konu videolarını göster'];
import type {StudentExam} from '../../api/src/student-insights';
import KMascot from './k-mascot';
import {API_URL} from '../lib/api';
import type {Insights} from '../../api/src/student-insights';
import type {AssistantContext} from '../../api/src/student-assistant';
type Reply={wrongQuestions?:StudentExam['wrongQuestions'];text:string;suggestions?:string[];table?:{label:string;value:string}[];actions?:{kind:'analysis'|'results'|'report'|'exams'|'files';id?:string;label:string}[]};
const number=(v:number|null)=>v===null?'Hesaplanmadı':v.toLocaleString('tr-TR',{maximumFractionDigits:2});
type WorkspaceProps={role?:string;examContextId?:string;displayName?:string;showAnalysisInitially?:boolean;token:string;portal?:boolean;onReport:(id:string)=>void;onResults:()=>void;onNavigate?:(kind:'exams'|'files')=>void;publicWelcome?:{announcements:{id:string;title:string;summary:string;date?:string;updatedAt?:string}[]};onRequirePersonal?:(question?:string)=>void;initialQuestion?:string;onQuestionHandled?:()=>void};
export default function StudentWorkspace(props:WorkspaceProps){
 const scope=useRef({token:props.token,portal:props.portal,version:0});
 if(scope.current.token!==props.token||scope.current.portal!==props.portal)scope.current={token:props.token,portal:props.portal,version:scope.current.version+1};
 return <StudentWorkspaceSession key={scope.current.version} {...props}/>;
}
function StudentWorkspaceSession({token,portal=false,onReport,onResults,showAnalysisInitially=false,publicWelcome,onRequirePersonal,initialQuestion,onQuestionHandled,onNavigate,displayName,examContextId,role='STUDENT'}:WorkspaceProps){
 const [welcome,setWelcome]=useState<{message:string;highlights:string[];latest:{id:string;date:string}|null;announcements:StudentNotice[]}|null>(null),[insights,setInsights]=useState<Insights|null>(null),[showAnalysis,setShowAnalysis]=useState(false),[chat,setChat]=useState<ConversationMessage<Reply>[]>([]),[message,setMessage]=useState(''),[context,setContext]=useState<AssistantContext>(examContextId?{examId:examContextId}:{}),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const lock=useRef(false),analysis=useRef<HTMLElement>(null),generation=useRef(0),conversation=useRef<HTMLDivElement>(null),followChat=useRef(true),followFrame=useRef(0);
 const [pendingQuestion,setPendingQuestion]=useState(''),[requestNotice,setRequestNotice]=useState('');
 const [newReply,setNewReply]=useState(false),[activeReply,setActiveReply]=useState<string|null>(null);
 const pendingRequest=useRef<AbortController|null>(null),completed=useRef(new Set<string>());
 function cancelRequest(){generation.current++;pendingRequest.current?.abort();pendingRequest.current=null;lock.current=false;setBusy(false);setPendingQuestion('')}
 function clearConversation(){cancelRequest();cancelAnimationFrame(followFrame.current);setChat([]);completed.current.clear();setActiveReply(null);setContext(examContextId?{examId:examContextId}:{});setMessage('');setError('');setRequestNotice('');setNewReply(false)}
 async function request(kind:'welcome'|'insights'|'assistant',body?:unknown,signal?:AbortSignal){const path=portal?`/api/student-portal/${kind}`:`/api/student-${kind}`,r=await fetch(API_URL+path,{method:body?'POST':'GET',cache:'no-store',signal:AbortSignal.any([...(signal?[signal]:[]),AbortSignal.timeout(20000)]),headers:{Authorization:`Bearer ${token}`,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();if(!r.ok)throw Error(d.error??(r.status===429?'Çok sık istek gönderildi. Bir dakika bekleyip yeniden dene.':'İşlem tamamlanamadı.'));return d;}
 useEffect(()=>{const c=new AbortController();if(!token){setWelcome({message:'Hoş geldin! Yayımlanmış sonuç özetlerin seni bekliyor.',highlights:[],latest:null,announcements:(publicWelcome?.announcements??[]).map(a=>({...a,kind:'GENERAL' as const,date:a.date??''}))});return;}
 void request('welcome',undefined,c.signal).then(d=>{if(c.signal.aborted)return;try{const key='ks-student-welcome-seen';if(d.latest?.id){if(sessionStorage.getItem(key)===d.latest.id)d.highlights=[];sessionStorage.setItem(key,d.latest.id);}}catch{}setWelcome(d)}).catch(e=>{if(!c.signal.aborted)setError(e.message)});
 return()=>{c.abort();generation.current++;pendingRequest.current?.abort();cancelAnimationFrame(followFrame.current)};},[token,portal]);
 useEffect(()=>{cancelRequest();setActiveReply(null);setContext(examContextId?{examId:examContextId}:{});},[examContextId]);
 async function openAnalysis(){if(!token){onRequirePersonal?.('Analizim');return;}setShowAnalysis(true);if(insights){analysis.current?.scrollIntoView({block:'start'});return;}if(lock.current)return;lock.current=true;setBusy(true);setError('');const version=generation.current,c=new AbortController();pendingRequest.current=c;try{const d=await request('insights',undefined,c.signal);if(version===generation.current)setInsights(d);}catch(e){if(version===generation.current)setError(((e as Error).name==='TimeoutError'?'Yanıt zaman aşımına uğradı. Yeniden deneyebilirsin.':(e as Error).message));}finally{if(version===generation.current){lock.current=false;setBusy(false);}}}
 useEffect(()=>{if(showAnalysisInitially)void openAnalysis();},[showAnalysisInitially]);
 async function ask(question:string){if(!token){onRequirePersonal?.(question);return;}if(lock.current||!question.trim())return;
 setPendingQuestion(question);setRequestNotice('');lock.current=true;setBusy(true);setError('');const version=generation.current,c=new AbortController();pendingRequest.current=c;
 try{const reply=await request('assistant',{message:question,context},c.signal);if(version!==generation.current||c.signal.aborted)return;
 const history=conversation.current;followChat.current=!history||history.scrollHeight-history.scrollTop-history.clientHeight<48;
 const id=messageId();setActiveReply(id);setChat(current=>{const next=appendReply(current,{id,question,reply});completed.current=new Set([...completed.current].filter(key=>next.some(m=>m.id===key)));return next});
 setContext(reply.context??{});setMessage(current=>current.trim()===question.trim()?'':current);onQuestionHandled?.();
 }catch(e){if(version===generation.current&&!c.signal.aborted)setError(((e as Error).name==='TimeoutError'?'Yanıt zaman aşımına uğradı. Yeniden deneyebilirsin.':(e as Error).message))}finally{if(version===generation.current){lock.current=false;setBusy(false);setPendingQuestion('');pendingRequest.current=null}}
 }
 useEffect(()=>{const history=conversation.current;if(!history||!chat.length)return;if(followChat.current){history.scrollTop=history.scrollHeight;setNewReply(false);}else setNewReply(true);},[chat,pendingQuestion]);
 useEffect(()=>{
  const history=conversation.current;if(!history)return;
  const observer=new ResizeObserver(()=>{if(followChat.current){history.scrollTop=history.scrollHeight;}});
  for(const child of history.children)observer.observe(child);
  return()=>observer.disconnect();
 },[chat,pendingQuestion]);
 useEffect(()=>{const viewport=window.visualViewport;const update=()=>document.documentElement.style.setProperty('--assistant-viewport',`${viewport?.height??window.innerHeight}px`);update();viewport?.addEventListener('resize',update);return()=>{viewport?.removeEventListener('resize',update);document.documentElement.style.removeProperty('--assistant-viewport');};},[]);
 useEffect(()=>{if(token&&initialQuestion)void ask(initialQuestion);},[token,initialQuestion]);
 function action(a:NonNullable<Reply['actions']>[number]){if(a.kind==='analysis')void openAnalysis();else if(a.kind==='report'&&a.id)onReport(a.id);else if(a.kind==='exams'||a.kind==='files')onNavigate?.(a.kind);else onResults();}
 return <section className="student-workspace" aria-label="Öğrenci çalışma alanı"><header className="student-workspace-heading"><div><span className="hero-tag">KENDİ SONUÇLARINLA ÇALIŞ</span><h2>{displayName?`Hoş geldin, ${displayName}.`:'Hoş geldin.'}</h2><PanelGreeting/><p>{welcome?.message??'Yayımlanmış sonuçların ve duyuruların kontrol ediliyor…'}</p></div><button className="button button-navy" disabled={busy} onClick={()=>void openAnalysis()} data-help-id="student-analysis-open">Analizim</button></header>

 <div className="student-assistant assistant-v169" data-has-conversation={chat.length>0||busy}><AssistantSurface name={displayName} role={role} conversation={chat.length>0||!!pendingQuestion}>
 <div className="ks-coach-overview" aria-label="Öğrenme özeti"><article data-tone="purple"><IconBox icon="results" tone="purple"/><strong>{insights?`${insights.evidence.examCount} sınav · ${insights.evidence.questionCount} soru`:welcome?.latest?'Son sınavın hazır':'Sonuçlarınla başlayalım'}</strong><p>{welcome?.latest?new Date(welcome.latest.date).toLocaleDateString('tr-TR')+' tarihli sonuç':token?'Yayımlanmış verilerinden öneriler.':'Kendi sonuçlarınla giriş yap.'}</p></article><article data-tone="teal"><IconBox icon="book" tone="teal"/><strong>{insights?.outcomes.find(o=>o.status==='strong')?.lesson??'Güçlü yönlerini keşfet'}</strong><p>{insights?.outcomes.find(o=>o.status==='strong')?.name??'Analizim ile mevcut kazanım gözlemlerini incele.'}</p></article><article data-tone="blue"><IconBox icon="calendar" tone="blue"/><strong>{insights?.outcomes.find(o=>o.status==='repeat'||o.status==='practice')?.lesson??'Tekrar rotanı oluştur'}</strong><p>{insights?.outcomes.find(o=>o.status==='repeat'||o.status==='practice')?.name??'Yanlış ve boşlarından sonraki çalışma konunu seç.'}</p></article></div>
 {(examContextId||welcome?.latest)&&<span className="assistant-context">{examContextId?'Seçili sınav bağlamı':'Son sınavın'}</span>}
 <p className="ks-assistant-intro">Sonuçlarını anlamana ve çalışma konunu seçmene yardımcı olabilirim. Başlamak için bir soruyu seç.</p><div className="assistant-quick-actions">{mainQuestions.map((q,i)=><button data-help-id="student-workspace-3" type="button" className="student-quick-option" data-example={i} key={q} disabled={busy} onClick={()=>void ask(q)}>{q}</button>)}</div>
 <details className="assistant-more-questions"><summary data-help-id="student-workspace-3x">Diğer örnek sorular</summary><StudentAssistantQuestionPicker onSelect={setMessage}/></details>
 <div hidden={!chat.length&&!pendingQuestion} ref={conversation} className="assistant-conversation" role="log" aria-label="Asistan yanıtları" aria-live="polite" onScroll={e=>{const el=e.currentTarget;followChat.current=el.scrollHeight-el.scrollTop-el.clientHeight<48;if(followChat.current)setNewReply(false)}}>
 {chat.map(c=><article key={c.id} data-message-id={c.id}><p className="assistant-question">{c.question}</p><AssistantReply reply={c.reply} id={c.id} animate={activeReply===c.id&&!completed.current.has(c.id)} onComplete={()=>{completed.current.add(c.id);setActiveReply(current=>current===c.id?null:current);if(followChat.current){cancelAnimationFrame(followFrame.current);followFrame.current=requestAnimationFrame(()=>{const el=conversation.current;if(el)el.scrollTop=el.scrollHeight})}}} onAction={action} onAsk={ask} busy={busy} question={c.question}/></article>)}
 {pendingQuestion&&<article className="assistant-pending"><p className="assistant-question">{pendingQuestion}</p><p className="assistant-loading"><AssistantThinking/></p></article>}
 </div>{newReply&&<button data-help-id="student-workspace-12" type="button" className="assistant-new-reply" onClick={()=>{const el=conversation.current;if(el)el.scrollTop=el.scrollHeight;followChat.current=true;setNewReply(false)}}>Yeni yanıt ↓</button>}
 <AssistantComposer value={message} onChange={setMessage} role={role} busy={busy} onSend={()=>void ask(message)} onStop={()=>{cancelRequest();setRequestNotice('Yanıt bekleme durduruldu. Sorunu düzenleyip yeniden gönderebilirsin.');}}/>
 {requestNotice&&<p className="assistant-request-notice" role="status">{requestNotice}</p>}
 {error&&<div role="alert" className="notice error">{error}<button data-help-id="student-workspace-11" type="button" className="button button-quiet" disabled={busy} onClick={()=>void ask(message||mainQuestions[0])}>Tekrar dene</button></div>}
 <p className="field-help">{token?'Sana bağlı, yayımlanmış son beş uygun sonuç · Bu oturumda en fazla 12 soru.':'Kişisel öneriler için kendi sonuç erişiminle giriş yap.'}</p>
 {(chat.length>0||busy)&&<button data-help-id="student-workspace-7" type="button" className="text-link assistant-clear" onClick={clearConversation} aria-label="Yeni sohbet başlat" title="Konuşmayı temizle"><UiIcon name="add"/> Yeni sohbet</button>}
 </AssistantSurface></div>
 <StudentNotices notices={welcome?.announcements} onReport={onReport}/>
 {!!welcome?.highlights?.length&&<div className="student-welcome-highlights" role="status">{welcome.highlights.map((text,i)=><p key={i}>{text}</p>)}</div>}

 {showAnalysis&&<section ref={analysis} className="student-insights" aria-label="Analizim"><div className="studio-actions"><h2>Analizim</h2><button data-help-id="student-workspace-8" className="button button-quiet" onClick={()=>setShowAnalysis(false)}>Kapat</button>{!insights&&!busy&&<button data-help-id="student-workspace-9" className="button button-quiet" onClick={()=>void openAnalysis()}>Yeniden dene</button>}</div>{!insights?<p role="status">Analiz verileri hazırlanıyor.</p>:<><p>{insights.evidence.examCount} sınavdaki {insights.evidence.questionCount} değerlendirilen soru. {insights.evidence.from&&new Date(insights.evidence.from).toLocaleDateString('tr-TR')} – {insights.evidence.to&&new Date(insights.evidence.to).toLocaleDateString('tr-TR')} · Sonuç kayıt tarihleri.</p><p className="field-help">{insights.comparisonNote}</p>{!insights.exams.length&&<p>Henüz analiz için yayımlanmış sonuç yok.</p>}
 <div className="student-trends">{[...insights.exams].reverse().map(e=><article key={e.id}><h3>{e.name}</h3><p>{number(e.net)} net · {number(e.score)} puan</p><div className="student-answer-trend" role="img" aria-label={`${e.correct} doğru, ${e.wrong} yanlış, ${e.blank} boş`}>{(['correct','wrong','blank'] as const).map((key,i)=><span key={key} data-state={key} style={{flex:Math.max(.01,e[key])}} title={`${['Doğru','Yanlış','Boş'][i]} ${e[key]}`}/>)}</div><small>D {e.correct} / Y {e.wrong} / B {e.blank}</small><dl>{e.lessons.map(l=><div key={l.lesson}><dt>{l.lesson}</dt><dd>{l.missing?'Oturum yok':number(l.net)+' net'}</dd></div>)}</dl><button data-help-id="student-workspace-10" className="button button-quiet" onClick={()=>onReport(e.id)}>Sonucu aç</button></article>)}</div>
 <StudentNetChart insights={insights}/><h3>Ders netleri · Son beş sınav</h3><div className="table-scroll"><table className="result-table"><thead><tr><th>Ders</th>{[...insights.exams].reverse().map(e=><th key={e.id}>{e.name}</th>)}</tr></thead><tbody>{[...new Set(insights.exams.flatMap(e=>e.lessons.map(l=>l.lesson)))].map(lesson=><tr key={lesson}><th>{lesson}</th>{[...insights.exams].reverse().map(e=>{const l=e.lessons.find(l=>l.lesson===lesson);return <td key={e.id}>{l&&!l.missing?number(l.net):'—'}</td>;})}</tr>)}</tbody></table></div>
 <h3>Öğrenme Açığı Haritası</h3>{!insights.outcomes.length&&<p>Kazanım verisi bulunmuyor; konu başarısı çıkarılmadı.</p>}<div className="student-outcomes">{insights.outcomes.map((o,i)=><article key={i}><strong>{o.lesson} · {o.name}</strong><p>{({strong:'Güçlü gözlem',improving:'Aynı içerikte gelişen gözlem',repeat:'Tekrarlayan zorlanma',practice:'Tekrar alanı',insufficient:'Yetersiz veri'} as Record<string,string>)[o.status]}</p><progress max="100" value={o.success} aria-label={`${o.name} doğru oranı`}/><small>%{number(o.success)} · {o.evidence}</small><p className="field-help">{o.note}</p><LearningSearchLink lesson={o.lesson} outcome={o.name} grade={insights.exams.find(exam=>exam.outcomes.some(value=>value.lesson===o.lesson&&value.code===o.code&&value.name===o.name))?.grade}/></article>)}</div>
 <h3>Dikkat edilebilecek alanlar</h3>{insights.warnings.length?<ul>{insights.warnings.map((w,i)=><li key={i}>{w}</li>)}</ul>:<p>Mevcut eşiklerle erken uyarı oluşmadı. Bu bir akademik teşhis değildir.</p>}</>}
 </section>}</section>;
}

function AssistantReply({reply,id,animate,onComplete,onAction,onAsk,busy,question}:{reply:Reply;id:string;animate:boolean;onComplete:()=>void;onAction:(a:NonNullable<Reply['actions']>[number])=>void;onAsk:(q:string)=>Promise<void>;busy:boolean;question:string}){
 const [ready,setReady]=useState(!animate),[copyState,setCopyState]=useState('');
 async function copy(){try{await navigator.clipboard.writeText([reply.text,...(reply.table??[]).map(row=>row.label+': '+row.value)].join('\n'));setCopyState('Yanıt kopyalandı.');}catch{setCopyState('Yanıt kopyalanamadı. Metni seçerek kopyalayabilirsin.');}}
 useEffect(()=>{if(!animate)setReady(true)},[animate]);
 return <div className="assistant-answer-block"><div className="assistant-answer" aria-label="Asistan yanıtı"><ProgressiveContent text={reply.text} animate={animate} onComplete={()=>setReady(true)}/></div>{ready&&<><SequentialDetails identity={id} animate={animate} onComplete={onComplete}>
 {reply.wrongQuestions&&<StudentLearningQuestions questions={reply.wrongQuestions} staged/>}
 {!!reply.table?.length&&<div className="table-scroll"><table className="result-table"><caption>Sonuç karşılaştırması</caption><tbody>{reply.table.map(r=><tr data-reply-stage key={r.label}><th>{r.label}</th><td>{r.value}</td></tr>)}</tbody></table></div>}
 <div className="studio-actions">{[...new Set(/^sana ne sorabilirim/i.test(question)?[]:reply.suggestions??[])].filter(q=>!mainQuestions.includes(q)).slice(0,3).map(q=><button data-help-id="student-workspace-4x" data-reply-stage className="button button-quiet" key={q} disabled={busy} onClick={()=>void onAsk(q)}>{q}</button>)}{reply.actions?.map((a,j)=><button data-help-id="student-workspace-4" data-reply-stage key={j} className="button button-quiet" onClick={()=>onAction(a)}>{a.label}</button>)}</div>
 </SequentialDetails><div className="assistant-message-actions"><button data-help-id="student-workspace-copy" type="button" onClick={()=>void copy()} aria-label="Yanıtı kopyala" title="Yanıtı kopyala"><UiIcon name="copy"/><span>Kopyala</span></button>{copyState&&<small role="status">{copyState}</small>}</div>
 </>}</div>;
}

function StudentNotices({notices,onReport}:{notices?:StudentNotice[];onReport:(id:string)=>void}){
 const [expanded,setExpanded]=useState(false),[filter,setFilter]=useState('ALL');
 const filtered=notices?.filter(n=>filter==='ALL'||n.kind===filter).slice().sort((a,b)=>(Date.parse(b.date)||0)-(Date.parse(a.date)||0)),visible=expanded?filtered:filtered?.slice(0,3);
 const labels={RESULT:'Yeni Sonuç',ANSWER_KEY:'Cevap Anahtarı',EXAM:'Yeni Sınav',GENERAL:'Duyuru'},icons={RESULT:'results',ANSWER_KEY:'key',EXAM:'book',GENERAL:'calendar'};
 return <section className="student-notices" aria-label="Duyurular"><header><h3>Duyuruların</h3>{!!notices&&notices.length>3&&<button data-help-id="student-workspace-2" className="text-link" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?'Daha az göster':'Tüm duyuruları gör'} ({notices.length})</button>}</header><div className="student-notice-filters" role="group" aria-label="Duyuru filtreleri">{[['ALL','Tümü'],['ANSWER_KEY','Yeni Eklenen Cevap Anahtarları'],['RESULT','Yeni Eklenen Sonuçlar']].map(([id,label])=><button data-help-id="student-workspace-13" type="button" key={id} data-kind={id} aria-pressed={filter===id} onClick={()=>{setFilter(id);setExpanded(false);}}>{label}</button>)}</div>{notices&&filtered?.length===0&&<p>Bu filtrede duyuru bulunmuyor.</p>}{!notices?<p role="status">Duyurular yükleniyor…</p>:!notices.length?<p>Şu anda sana açık güncel duyuru yok.</p>:<div className="student-notice-rows">{visible?.map(notice=><article className="student-notice-row" data-kind={notice.kind} key={notice.id}><span className="student-notice-icon"><UiIcon name={icons[notice.kind]}/></span><div className="student-notice-copy"><span className="student-notice-tag">{labels[notice.kind]}</span><h4 title={notice.title}>{notice.title}</h4><p>{notice.summary}</p><AnnouncementTime value={notice.date}/>{notice.updatedAt&&<small>Güncellendi: <AnnouncementTime value={notice.updatedAt}/></small>}</div><div className="student-notice-actions">{notice.reportId&&<button data-help-id="student-workspace-notice-report" className="button button-quiet" onClick={()=>onReport(notice.reportId!)}>Karnemi Aç</button>}{notice.answerKey&&<a data-help-id="student-workspace-notice-answer" className="button button-quiet" href={answerKeyPath(notice.answerKey)} target="_blank" rel="noopener noreferrer">Cevap Anahtarını Aç</a>}</div></article>)}</div>}</section>;
}

function StudentNetChart({insights}:{insights:Insights}){
 const exams=[...insights.exams].reverse(),lessons=[...new Set(exams.flatMap(e=>e.lessons.map(l=>l.lesson)))];
 return <div className="student-trends" aria-label="Bağımsız net gözlemleri">{['Genel net',...lessons].map(lesson=><article key={lesson}><h3>{lesson}</h3><svg viewBox="0 0 320 150" role="img" aria-label={`${lesson}, son beş yayımlanmış sonuç; kesin gelişim karşılaştırması değildir`}><path d="M15 100H310" stroke="var(--line)"/>{exams.map((e,i)=>{const row=lesson==='Genel net'?e:e.lessons.find(l=>l.lesson===lesson),missing=!row||'missing'in row&&row.missing,value=missing?null:row.net,total=missing?1:row.correct+row.wrong+row.blank,height=value===null?0:Math.max(-25,Math.min(80,value/Math.max(1,total)*80)),x=28+i*57;return <g key={e.id}><rect x={x} y={height>=0?100-height:100} width="25" height={Math.abs(height)} rx="3" fill="var(--blue)"/><text x={x+12} y={height>=0?90-height:119-height} textAnchor="middle" fill="var(--ink)" fontSize="10">{number(value)}</text><text x={x+12} y="143" textAnchor="middle" fill="var(--muted)" fontSize="10">{i+1}. kayıt</text></g>;})}</svg><small>Çubuk yüksekliği soru sayısına göre net oranı; değerler gerçek netlerdir.</small></article>)}</div>;
}
