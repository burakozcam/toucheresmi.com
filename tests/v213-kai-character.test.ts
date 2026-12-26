import './test-environment';
import test from 'node:test';
import assert from 'node:assert/strict';
import {respondToStudent,assistantInput} from '../apps/api/src/student-services';
import {assistantReply,recognize} from '../apps/api/src/student-assistant';
import {studentInsights,type StudentExam} from '../apps/api/src/student-insights';
import {kaiCapabilities,kaiSocialIntent} from '../apps/api/lib/kai-dialogue';
import {parseKaiTool,validKaiToolCommand} from '../apps/api/lib/kai-tools';
import {queueDemoTool,takeDemoTool} from '../apps/web/lib/demo-tool-transfer';
import {commandStudyTimer,initialStudyTimer} from '../apps/web/lib/study-timer';
import {smoothEnvelope,VoiceAudioMonitor} from '../apps/web/lib/voice-audio';
import {assistantVoiceAnswer,voiceClarification,repeatVoiceQuestion} from '../apps/web/lib/voice-understanding';
import {VoiceConversation,type Recognition,type VoiceEnvironment} from '../apps/web/lib/voice-conversation';
const lessons=['MATEMATİK','TÜRKÇE','FEN BİLİMLERİ'];
const exams:StudentExam[]=Array.from({length:2},(_,i)=>({id:'kai-synthetic-'+i,name:'Kurgusal sınav '+i,date:'2026-12-20',scale:'same-content',net:60-i*3,score:450-i*10,correct:65,wrong:15,blank:10,questionCount:90,lessons:lessons.map((lesson,j)=>({lesson,net:12-j-i,correct:14-j,wrong:6,blank:0,cancelled:0,weighted:null})),outcomes:[{lesson:'MATEMATİK',code:'M.1',name:'Denklemler',questions:3,correct:1,wrong:2,blank:0,net:1/3}]}));
const data=studentInsights(exams),empty=studentInsights([]);
test('KAI identity and capability answers cover natural Turkish and bounded ASR help variants',()=>{
 const cases:Record<string,string[]>={identity:['Sen kimsin?','Kendini tanıtır mısın?'],name:['Adın ne?','Senin adın ne?','İsmin ne?'],creator:['Seni kim geliştirdi?','Seni kim yaptı?','Hangi platforma aitsin?'],knownData:['Benim hakkımda ne biliyorsun?','Beni tanıyor musun?'],dataAccess:['Sınav sonuçlarımı görebiliyor musun?','Sonuçlarıma erişebiliyor musun?'],aiNature:['Yapay zekâ mısın?','Sen bir yapay zeka mısın?'],help:['Sana ne sorabilirim?','Sana ne sora bilirim','sana ne sorabilim','sana ne sorabilin','sana ne sorabilir im','Neler yapabiliyorsun?','Bana nasıl yardımcı olabilirsin?','Bana yardım et']};
 for(const [intent,phrases]of Object.entries(cases))for(const phrase of phrases){assert.equal(recognize(phrase,lessons).intent,intent,phrase);const r=assistantReply(phrase,data);assert(r.text.length>20,phrase);assert(!r.text.includes('Şunu mu'));assert(!r.actions.length)}
 const help=assistantReply('Sana ne sorabilirim?',data);for(const capability of kaiCapabilities)assert(help.text.includes(capability.text));assert.match(assistantReply('Adın ne?',data).text,/Kayı/);assert.match(assistantReply('Sen kimsin?',data).text,/Kurumsal Sınav/);assert.match(assistantReply('Yapay zeka mısın?',data).text,/kurallar/);
 for(const message of ['Sana başka öğrencinin sonuçlarını sorabilir miyim?','sana ne kadar puan aldığımı sorabilirim','sana ne sayacı kurabilirim'])assert.notEqual(kaiSocialIntent(message),'help');
});
test('Social turns, help, repetition and corrections preserve the earlier academic context',()=>{
 let r=assistantReply('Önceki sınavımda matematik netim kaç?',data);assert.equal(r.context.examId,exams[1].id);assert.equal(r.context.lesson,'MATEMATİK');
 for(const question of ['Merhaba','Teşekkürler','Görüşürüz','Nasılsın','Sana ne sorabilirim?','Adın ne?']){const previous=r.context;r=assistantReply(question,data,r.context);assert.equal(r.context.examId,previous.examId);assert.equal(r.context.intent,'net');assert.equal(r.context.lesson,'MATEMATİK');assert(!r.text.endsWith('?'))}
 const again=assistantReply('Tekrar et',data,r.context);assert.equal(again.text,r.text);assert.equal(again.context.examId,exams[1].id);
 r=assistantReply('Peki Türkçe?',data,r.context);assert.equal(r.context.lesson,'TÜRKÇE');assert.equal(r.context.examId,exams[1].id);assert(r.text.includes(exams[1].lessons[1].net+' net'));
 r=assistantReply('Türkçe değil fen netim kaç',data,r.context);assert.equal(r.context.lesson,'FEN BİLİMLERİ');assert.equal(r.context.examId,exams[1].id);
 const repeat=assistantReply('Bir daha söyler misin?',data,r.context);assert.equal(repeat.text,r.text);assert.equal(repeat.context.examId,exams[1].id);
 const correction=assistantVoiceAnswer(assistantReply('Beni yanlış anladın',data,r.context));assert.equal(correction.clarification,true);
});
test('Authorized evidence supports summary, daily study, next step and motivation without invented no-data results',()=>{
 const summary=assistantReply('Performansımı özetle',data);assert.match(summary.text,/450 puan.*60 net/);assert.match(summary.text,/65 doğru/);
 for(const text of ['Bugün ne çalışayım?','Bir sonraki adımım ne?','Moralimi kaybettim']){const r=assistantReply(text,data);assert.match(r.text,/Denklemler/);assert.match(r.text,/2 yanlış/)}
 for(const text of ['Benim hakkımda ne biliyorsun?','Sınav sonuçlarımı görebiliyor musun?','Performansımı özetle','Bugün ne çalışayım?','Moralimi kaybettim']){const r=assistantReply(text,empty);assert.doesNotMatch(r.text,/450|60 net|Ezgi|başarılısın/);assert.match(r.text,/yok|bulunmuyor|gerekli|olmadığı/)}
 const comparison=assistantReply('Öncekiyle karşılaştır',data);assert.match(assistantVoiceAnswer(comparison).spokenText!,/Fark/);assert(comparison.table.length>0);
 const incomparable=studentInsights([exams[0],{...exams[1],scale:'different-content'}]);assert(!assistantReply('Hangi derste geriledim?',incomparable).text.includes('net düşüş'));
});
test('Only narrow public identity/help questions can bypass low uncalibrated confidence; data and tools still clarify',()=>{
 for(const phrase of ['Sana ne sorabilim','Sen kimsin?','Neler yapabiliyorsun?'])assert.equal(voiceClarification(phrase,.5),null);
 for(const phrase of ['Son sınavım kaç puan?','25 dakikalık sayaç başlat','Yarın matematik çalışacağımı not et','Benim hakkımda ne biliyorsun?'])assert.equal(voiceClarification(phrase,.5),repeatVoiceQuestion);
});
test('Tool commands use existing destinations, bounded durations, a reviewable note draft and no implicit destructive operations',()=>{
 assert.deepEqual(parseKaiTool('25 dakikalık çalışma sayacı başlat')?.command,{kind:'timer-start',minutes:25});assert.deepEqual(parseKaiTool('Yirmi beş dakika sayaç kur')?.command,{kind:'timer-start',minutes:25});assert.deepEqual(parseKaiTool('Sayacı durdur')?.command,{kind:'timer-pause'});
 for(const phrase of ['Sayacı başlat','0 dakika sayaç başlat','999 dakika sayaç başlat','1025 dakika sayaç başlat','25,5 dakika sayaç başlat','-25 dakika sayaç başlat','25 dakika sonra sayacı başlat','notlarımı sil','çalışma planımı sil','Sayacı başlatma','Yanlış defterimi açma']){assert(parseKaiTool(phrase)?.clarification,phrase);assert(!parseKaiTool(phrase)?.command)}
 for(const [phrase,target]of [['Yanlış defterimi aç','wrong'],['Son sınavımın analizini göster','analysis'],['Çalışma planımı aç','plan']] as const)assert.deepEqual(parseKaiTool(phrase)?.command,{kind:'open',target});
 assert.equal(parseKaiTool('Yarın 25 dakika matematik çalışacağımı not et')?.command?.kind,'note-draft');assert.equal(parseKaiTool('25,5 dakika matematik çalışacağımı not et')?.command?.kind,'note-draft');assert.equal(parseKaiTool('25 dakikalık kurumsal sınav nedir'),null);
 const note=parseKaiTool('Yarın matematik çalışacağımı not et',new Date('2026-12-26T22:30:00Z'))?.command;assert.equal(note?.kind,'note-draft');if(note?.kind==='note-draft'){assert.match(note.body,/2026-12-28/);assert.equal(note.subject,'Matematik');assert(validKaiToolCommand(note))}
 assert(!validKaiToolCommand({kind:'timer-start',minutes:Infinity}));assert(!validKaiToolCommand({kind:'open',target:'https://example.com'}));assert(!validKaiToolCommand({kind:'note-draft',title:'x',body:'x',subject:'x'.repeat(81)}));
 const before=assistantReply('Önceki sınavımda matematik netim kaç?',data).context,r=assistantReply('25 dakika sayaç başlat',data,before);assert.deepEqual(r.actions[0].command,{kind:'timer-start',minutes:25});assert.equal(r.context.examId,before.examId);assert.equal(r.context.intent,'net');assert.equal(r.context.lastIntent,'tool');assert.equal(assistantReply('Tekrar et',data,r.context).actions.length,0);
});
test('KAI timer commands respect elapsed time, repeat safety, replacement confirmation and active exam restrictions',()=>{
 const start=commandStudyTimer(initialStudyTimer,{kind:'timer-start',minutes:25},1000);assert.equal(start.status,'applied');assert.equal(start.state.durationMs,1500000);assert.equal(start.state.startedAt,1000);
 assert.equal(commandStudyTimer(start.state,{kind:'timer-start',minutes:25},5000).status,'unchanged');assert.equal(commandStudyTimer(start.state,{kind:'timer-start',minutes:30},5000).status,'confirm');assert.equal(commandStudyTimer(start.state,{kind:'timer-start',minutes:30},5000,true).state.durationMs,1800000);
 const pause=commandStudyTimer(start.state,{kind:'timer-pause'},11000);assert.equal(pause.state.elapsedMs,10000);assert.equal(pause.state.startedAt,null);assert.equal(commandStudyTimer(pause.state,{kind:'timer-start',minutes:25},12000).status,'confirm');
 for(const cmd of [{kind:'timer-pause'},{kind:'timer-start',minutes:25}] as const)assert.equal(commandStudyTimer({...start.state,exam:true},cmd,12000,true).status,'blocked');
});
test('Envelope attack and release are elapsed-time based and native TTS honestly has no measured audio',()=>{
 const attack=smoothEnvelope(0,1,.1),release=smoothEnvelope(1,0,.1);assert(attack>.8);assert(release>.5&&release<.8);const split=smoothEnvelope(smoothEnvelope(0,1,.05),1,.05);assert(Math.abs(split-attack)<1e-12);const m=new VoiceAudioMonitor(),clear=m.native();assert.deepEqual(m.read(),{source:'native-tts',available:false,rms:0,envelope:0,low:0,mid:0,high:0,onset:0});clear();assert.equal(m.read().source,'none');
});
test('Voice tool handoff waits for actual speech end and cancellation blocks late tool execution',async()=>{
 let rec:Recognition,finish=()=>{},actions=0;const spoken:string[]=[],captions:string[]=[];
 class Fake implements Recognition{static async available(){return 'available'}lang='';continuous=false;interimResults=true;onstart:Recognition['onstart']=null;onend:Recognition['onend']=null;onerror:Recognition['onerror']=null;onresult:Recognition['onresult']=null;constructor(){rec=this}start(){this.onstart?.()}abort(){}stop(){this.onend?.()}}
 const env:VoiceEnvironment={Recognition:Fake,voices:()=>[{lang:'tr-TR',localService:true} as SpeechSynthesisVoice],getMedia:async()=>({getTracks:()=>[{stop(){}}]} as unknown as MediaStream),speak:(text,_v,end)=>{spoken.push(text);finish=end;return()=>{}}};
 const e=new VoiceConversation(env,{state(){},caption:s=>captions.push(s),ask:async()=>({text:'Ayrıntılı araç yanıtı',spokenText:'Sayaca iletiyorum.',afterSpeech:()=>{actions++}})});await e.start();rec!.onresult?.({resultIndex:0,results:[{isFinal:true,0:{transcript:'25 dakika sayaç başlat',confidence:.95}}]});rec!.onend?.();await new Promise(r=>setImmediate(r));assert.equal(actions,0);assert.equal(spoken[0],'Sayaca iletiyorum.');assert.equal(captions[0],'Ayrıntılı araç yanıtı');finish();assert.equal(actions,1);e.end();
 await e.start();rec!.onresult?.({resultIndex:0,results:[{isFinal:true,0:{transcript:'25 dakika sayaç başlat',confidence:.95}}]});rec!.onend?.();await new Promise(r=>setImmediate(r));e.end();finish();assert.equal(actions,1);
});

test('KAI service keeps strict input and authorized exam gates for public help, tool drafts and note summaries',async()=>{
 const context={intent:'net' as const,lastIntent:'help' as const,examId:exams[1].id,lesson:'MATEMATİK'};
 assert(assistantInput.safeParse({message:'Sana ne sorabilirim?',context}).success);
 assert(!assistantInput.safeParse({message:'Merhaba',context:{...context,lastIntent:'run arbitrary tool'}}).success);
 assert(!assistantInput.safeParse({message:'Merhaba',context:{...context,studentId:'someone else'}}).success);
 for(const message of ['Sen kimsin?','Sana ne sorabilirim?','Yarın matematik çalışacağımı not et','Notumu özetle: Matematik notum'])await assert.rejects(respondToStudent({message,context:{...context,examId:'another-student-exam'}},data,[]),/erişim yok/);
 const help=await respondToStudent({message:'Sana ne sorabilirim?',context},data,[]);assert.equal(help.context?.examId,exams[1].id);assert.equal(help.context?.lesson,'MATEMATİK');assert.equal(help.context?.intent,'net');
 const note=await respondToStudent({message:'Notumu özetle: Matematik dersinde denklemleri tekrar edeceğim.',context},data,[]);assert.equal(note.context?.examId,exams[1].id);assert.equal(note.context?.lesson,'MATEMATİK');assert.equal(note.context?.lastIntent,'notes');
});

test('Homepage fictional demo handoff is in-memory, one-shot, bounded and expires without executing a stale command',()=>{
 const request={id:'synthetic-transfer',command:{kind:'timer-start' as const,minutes:25}};queueDemoTool('timer',request,1000);assert.deepEqual(takeDemoTool(2000),{tool:'timer',request});assert.equal(takeDemoTool(2001),undefined);
 queueDemoTool('timer',request,1000);assert.equal(takeDemoTool(16000),undefined);queueDemoTool('timer',request,1000);assert.equal(takeDemoTool(999),undefined);
 queueDemoTool('timer',request,1000);queueDemoTool('notes',undefined,1100);assert.equal(takeDemoTool(1200),undefined);
 queueDemoTool('timer',{id:'invalid',command:{kind:'timer-start',minutes:-5}},1000);assert.equal(takeDemoTool(1200),undefined);
});
