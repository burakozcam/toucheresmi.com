import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {analyzeFmt} from '../apps/api/src/fmt-analyze';
import {decodeOptical,opticalLayoutSchema,parseOptical} from '../apps/api/src/optical-core';
import {previewFmt} from '../apps/api/src/fmt-preview';
import {rosterDecision,rosterYear,type EvaluatedPerson} from '../apps/api/src/student-roster';
import {learningSearch} from '../apps/api/lib/learning-search';
import {announcementDate} from '../apps/web/app/announcement-time';
import {publicationWindow,announcementInput} from '../apps/api/src/announcement-core';
const bytes=fs.readFileSync('tests/fixtures/v165/7108-anonymous.txt'),text=decodeOptical(bytes),layout=analyzeFmt(decodeOptical(fs.readFileSync('tests/fixtures/v165/7108.fmt'))).layout;
test('v165 generic 7108 parser derives identity, session, booklet and six capacities; cp1254 and CRLF remain intact',()=>{
 assert.equal(layout.lineLength,171);assert.deepEqual(layout.fields.id,{start:11,length:5});assert.deepEqual(layout.fields.schoolCode,{start:5,length:6});assert.deepEqual(layout.fields.session,{start:50,length:1});assert.deepEqual(layout.fields.booklet,{start:51,length:1});assert.deepEqual(layout.lessons.map(l=>[l.start,l.length]),[[52,20],[72,20],[92,20],[112,20],[132,20],[152,20]]);
 assert(text.includes('ÇAĞRI'));assert.equal(bytes.toString('latin1').match(/\r\n/g)?.length,51);assert.equal(previewFmt(text,layout).canSave,true);
 const questions=layout.lessons.flatMap((l,lesson)=>Array.from({length:[20,10,10,10,20,20][lesson]},(_,i)=>({lesson:l.name,number:i+1,answer:'ABCD'[i%4],weight:1,positions:{A:i+1},multipleMark:'blank' as const})));
 const result=parseOptical(text,layout,questions,'Örnek Kurum',{mergeSessions:true,allowMismatch:true});assert(result.students.length<51);assert(result.students.every(s=>s.answers.length===90));assert.equal(result.lineCount,51);assert.equal(previewFmt(text,layout).rows.length,5);
});
test('v165 TXT preview distinguishes short/long rows, invalid marks and allowed empty/multiple marks',()=>{
 const line=text.split('\r\n')[0];assert.equal(previewFmt(line.slice(0,-1),layout).canSave,false);assert.equal(previewFmt(line+' ',layout).canSave,false);
 const invalid=line.slice(0,51)+'?'+line.slice(52);assert.equal(previewFmt(invalid,layout).canSave,false);
 const multi=line.slice(0,51)+'*'+line.slice(52);assert.equal(previewFmt(multi,layout).canSave,true);
 const wrongBook=line.slice(0,50)+'Z'+line.slice(51);assert.equal(previewFmt(wrongBook,layout).canSave,false);
 const overlap=structuredClone(layout);overlap.fields.id={start:16,length:5};assert.equal(opticalLayoutSchema.safeParse(overlap).success,false);
});
const row={studentNo:'00123',firstName:'Örnek',lastName:'Öğrenci',grade:8,branch:'A'};
const person:EvaluatedPerson={studentNo:'00123',name:'ÖRNEK ÖĞRENCİ',branch:'8-A',identityHash:'same-hash',schoolCode:'',resultId:'result-1',studentId:'00123'};
test('v165 roster matches exact text numbers, tolerates blank school code and refuses identity/zero/legacy conflicts',()=>{
 assert.equal(rosterDecision(row,[person],[]).status,'matched');
 assert.equal(rosterDecision({...row,studentNo:'123'},[person],[]).status,'review');
 assert.equal(rosterDecision({...row,firstName:'Farklı'},[person],[]).status,'review');
 assert.equal(rosterDecision(row,[person,{...person,identityHash:'other'}],[]).status,'matched');
 assert.equal(rosterDecision(row,[{...person,schoolCode:'other'}],[],[],'school-code').status,'review');
 assert.equal(rosterDecision(row,[],[],[{studentNo:'00123'}]).status,'review');
 assert.equal(rosterDecision(row,[],[{id:'enrolled',studentNo:'00123',user:{firstName:'Örnek',lastName:'Öğrenci'}}]).status,'existing');
 assert.equal(rosterYear({activeAcademicYear:'2026-2027'}),'2026-2027');assert.equal(rosterYear({},'legacy'),'legacy');assert.throws(()=>rosterYear({},'2026-2029'));
});
test('v165 shared YouTube query contains real curriculum metadata, no opaque outcome code or contact URLs',()=>{
 const url=new URL(learningSearch(8,'Türkçe','Deyim, atasözü ve özdeyişlerin metne katkısını belirler'));
 assert.equal(url.origin,'https://www.youtube.com');assert.equal(url.searchParams.size,1);assert.match(url.searchParams.get('search_query')!,/8\. sınıf Türkçe.*Deyim.*konu anlatımı/);
 assert(!decodeURIComponent(learningSearch(5,'Matematik','M.5.1.2')).includes('M.5.1.2'));
 const cleaned=decodeURIComponent(learningSearch(8,'Fen','Kuvvet https://example.invalid/private user@example.invalid 11111111111'));assert.doesNotMatch(cleaned,/11111111111|user@|example.invalid/);
});
test('v165 Istanbul announcement time and explicit duration/custom end/unlimited precedence are stable',()=>{
 assert.match(announcementDate('2026-12-05T19:40:00Z'),/5 Aralık 2026.*22:40/);assert.equal(announcementDate(null),'Yayın tarihi bilinmiyor');
 const input=announcementInput.parse({title:'Örnek',summary:'Duyuru özeti',content:'Duyuru içeriği',category:'GENERAL',startsAt:'2026-12-05T22:40:00+03:00',endsAt:'2026-12-06T22:40:00+03:00'});assert.equal(+publicationWindow(input).endsAt!,Date.parse('2026-12-06T19:40:00Z'));assert.equal(publicationWindow({...input,unlimited:true}).endsAt,null);
});

test('v165 personal view caches cannot cross session or rights changes',async()=>{
 const c=await import('../apps/web/lib/session-view-cache');c.activateViewSession('first');c.writeSessionView('first','txt',[{name:'private'}]);assert(c.readSessionView('first','txt'));assert.equal(c.readSessionView('other','txt'),undefined);c.updateViewScope('first','allowed');c.updateViewScope('first','revoked');assert.equal(c.readSessionView('first','txt'),undefined);c.writeSessionView('first','school','s1');c.activateViewSession('second');assert.equal(c.readSessionView('second','school'),undefined);c.clearSessionViews();
});
test('v165 private comparison uses only grade aggregates, distinguishes missing and never leaks peer records',async()=>{
 const {privateResult}=await import('../apps/api/src/reader-core');const person=(id:string,branch:string)=>({id,name:id,school:'Example',branch,answers:['A']});
 const snapshot={expectedGrade:8,penalty:3,schoolName:'Example',keyName:'Example',templateName:'Example',data:{questions:[],students:[person('own','8-A'),person('peer','8-B'),person('other-grade','7-A')]},summary:[{id:'own',score:100,net:2,lessons:[{lesson:'MATEMATİK',net:2}]},{id:'peer',score:50,net:0,lessons:[{lesson:'MATEMATİK',net:0}]},{id:'other-grade',score:500,net:20,lessons:[{lesson:'MATEMATİK',net:20}]}]};const actual=privateResult(snapshot,'own');assert.equal(actual.comparison.lessonMeans['MATEMATİK'],1);assert.equal(actual.data.students.length,1);assert.equal(actual.summary.length,1);assert(!JSON.stringify(actual).includes('other-grade'));
});
test('v165 FMT warnings distinguish blank metadata and real duplicate sessions from fatal layout errors',()=>{
 const line=text.split('\r\n')[0],report=previewFmt(line+'\r\n'+line,layout);assert.equal(report.canSave,true);assert(report.warnings.some(w=>w.includes('aynı numara ve oturum')));assert(report.warnings.length<=30);assert.equal(report.rows.length,2);
});
test('v165 quote pool contains twenty source-attributed unique short entries',()=>{
 const quotes=JSON.parse(fs.readFileSync('apps/web/data/motivational-quotes.json','utf8'));assert(quotes.length>=20);assert.equal(new Set(quotes.map((q:any)=>q.text)).size,quotes.length);assert(quotes.every((q:any)=>q.text.length<300&&q.source.startsWith('https://www.gutenberg.org/')&&q.note));
});
test('v165 exact last-exam video shortcut overrides result intent and stale exam/topic context',async()=>{
 const {respondToStudent}=await import('../apps/api/src/student-services'),{studentInsights}=await import('../apps/api/src/student-insights');
 const exam=(id:string,date:string,topic:string)=>({id,name:id,date,grade:8,scale:id,net:1,score:100,correct:1,wrong:1,blank:0,questionCount:2,lessons:[{lesson:'TÜRKÇE',correct:1,wrong:1,blank:0,net:1}],outcomes:[],wrongQuestions:[{lesson:'TÜRKÇE',number:1,outcome:topic,code:'T.8.1',grade:8,searchUrl:''}]});
 const insights=studentInsights([exam('latest','2026-12-05','Deyimler'),exam('previous','2026-12-01','Eski konu')]);const reply=await respondToStudent({message:'Son sınavımın konu videolarını göster',context:{intent:'videos',examId:'previous',lesson:'MATEMATİK',outcome:'Eski konu'}},insights,[]);assert.equal(reply.context?.examId,'latest');assert('wrongQuestions' in reply&&reply.wrongQuestions?.[0]?.outcome==='Deyimler');
});
test('v165 homepage public cache deduplicates anonymous widgets and rejects every private path',async()=>{
 const original=globalThis.fetch;let calls=0;globalThis.fetch=async()=>{calls++;return new Response(JSON.stringify({open:true}),{status:200,headers:{'Content-Type':'application/json'}});};
 try{const {homePublic}=await import('../apps/web/lib/home-public-cache');const [a,b]=await Promise.all([homePublic('/api/store/status'),homePublic('/api/store/status')]);assert.deepEqual(a,{open:true});assert.deepEqual(a,b);assert.equal(calls,1);await assert.rejects(()=>homePublic('/api/account'));assert.equal(calls,1);}finally{globalThis.fetch=original;}
});
test('v165 unlimited announcement ignores a stale end time; scheduled edit date stays separate',async()=>{
 const {studentNotices}=await import('../apps/api/lib/student-notices');const parsed=announcementInput.parse({title:'Örnek',summary:'Örnek özet',content:'Örnek içerik',category:'GENERAL',startsAt:'2026-12-10T10:00:00+03:00',endsAt:'2026-12-01T10:00:00+03:00',unlimited:true});assert.equal(publicationWindow(parsed).endsAt,null);const [notice]=studentNotices([{id:'notice',title:'Örnek',summary:'Özet',source:'MANUAL',startsAt:'2026-12-10T07:00:00Z',createdAt:'2026-12-01T07:00:00Z',updatedAt:'2026-12-02T07:00:00Z'}],[]);assert.equal(notice.date,'2026-12-10T07:00:00.000Z');assert.equal(notice.updatedAt,'2026-12-02T07:00:00.000Z');
});
test('v165 offline reporter retains dynamic cases and failures without publishing paths outside tests',async()=>{
 const reporter=require('./reporters/test-center.cjs'),events=[{type:'test:pass',data:{name:'v151 fmt kaynak sırası',file:process.cwd()+'/tests/v151.test.ts',details:{duration_ms:2}}},{type:'test:fail',data:{name:'dynamic failure',file:'/tmp/outside-repo.ts',details:{duration_ms:3}}}],rows=[];for await(const row of reporter(events))rows.push(JSON.parse(row));assert.equal(rows.length,2);assert.equal(rows[0].file,'tests/v151.test.ts');assert.equal(rows[0].status,'passed');assert.equal(rows[1].status,'failed');assert.equal(rows[1].file,undefined);
});
