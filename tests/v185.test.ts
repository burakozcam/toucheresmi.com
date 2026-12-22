import './test-environment';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseOptical,opticalSummary,layout7108,layout8050,type OpticalLayout,type OpticalData} from '../apps/api/src/optical-core';
import {layoutOzdebirSingle as single,layoutOzdebirVerbal as verbal,layoutOzdebirNumeric as numeric} from '../apps/api/src/ozdebir-layout';
import {mergeStudentData,aggregateResults,safeSnapshot,compatibleStudent} from '../apps/api/src/result-data';
import {applyResultEdits} from '../apps/api/src/result-edit-core';
import {identityHash,encryptIdentity} from '../apps/api/src/result-identity';
import {resolveInstitutionStudents,supportingName} from '../apps/api/src/optical-student-matching';
import {resultRankings} from '../apps/api/src/result-rankings';
import {evaluationChanges} from '../apps/api/src/evaluation-changes';
const qs=single.lessons.flatMap(l=>Array.from({length:['DİN','SOSYAL','İNGİLİZCE'].includes(l.name)?10:20},(_,i)=>({lesson:l.name,number:i+1,answer:'ABCD'[i%4],weight:null,positions:{A:i+1,B:i+1}})));
function tc(seed=1){const d=Array.from(String(100000000+seed*321).slice(0,9),Number);d.push((((d[0]+d[2]+d[4]+d[6]+d[8])*7-(d[1]+d[3]+d[5]+d[7]))%10+10)%10);d.push(d.reduce((n,v)=>n+v,0)%10);return d.join('');}
function line(layout:OpticalLayout,{no='101',identity='',name='QA KISI',branch='',school='',session='',book='A',blank=false}={}){
 const chars=Array(layout.lineLength).fill(' '),put=(f:{start:number;length:number}|undefined,v:string)=>{if(f)chars.splice(f.start-1,f.length,...v.padEnd(f.length).slice(0,f.length));};
 for(const lit of layout.literals??[])put({start:lit.start,length:lit.text.length},lit.text);
 const f=layout.fields;put(f.id,no);put(f.identity,identity);put(f.name,name);put(f.surname,'');put(f.grade,'8');put(f.branch,branch);put(f.booklet,book);put(f.schoolCode,school);put(f.session,session);
 for(const field of layout.lessons){const isNumeric=['MATEMATİK','FEN'].includes(field.name);if(session==='1'&&isNumeric||session==='2'&&!isNumeric||blank)continue;put(field,qs.filter(q=>q.lesson===field.name).map(q=>q.answer).join(''));}
 return chars.join('');
}
const parse=(txt:string,layout:OpticalLayout)=>parseOptical(txt,layout,qs,'Anonim',{institutionId:'school-a',expectedGrade:8,hashIdentity:identityHash,encryptIdentity,allowMismatch:true});
const shape=JSON.parse(fs.readFileSync('tests/fixtures/v185/anonymous-source-shape.json','utf8'));
function sourceParts(){return ['verbal','numeric'].map(session=>parse(shape.filter((r:any)=>r.session===session).map((r:any)=>line(session==='verbal'?verbal:numeric,{no:r.number?String(100+r.number):'',identity:r.identity?(r.validIdentity?tc(r.identity):tc(r.identity).slice(0,-1)+String((Number(tc(r.identity).at(-1))+1)%10)):'',name:`ANONIM OGRENCI ${r.name}`,branch:r.branch,book:r.book})).join('\n'),session==='verbal'?verbal:numeric));}
const counts=(d:OpticalData)=>[d.students.length,d.students.filter(s=>!s.missingLessons?.length).length];
test('v185 real-source shape: empty numbers cannot poison valid TC session matching in either upload order',()=>{
 const [a,b]=sourceParts();assert.equal(a.students.length,21);assert.equal(b.students.length,21);
 for(const [first,second]of [[a,b],[b,a]]){const d=mergeStudentData(first,second);assert.deepEqual(counts(d),[38,4]);assert.equal(d.students.filter(s=>s.missingLessons?.length).length,34);assert.equal(d.students.reduce((n,s)=>n+Object.keys(s.booklets).length,0),126);}
});
test('v185 replay with a rejected identity is idempotent without making that identity trustworthy',()=>{
 const [a,b]=sourceParts(),d=mergeStudentData(a,b),again=mergeStudentData(mergeStudentData(d,a),b);assert.deepEqual(counts(again),[38,4]);assert.deepEqual(again.students.map(s=>s.answers),d.students.map(s=>s.answers));assert.equal(evaluationChanges(d,again).added,0);assert.equal(evaluationChanges(d,again).updated,0);
});
test('v185 one selected Ozdebir family reader joins all source-shape sessions with source answers unchanged',()=>{
 const [a,b]=sourceParts(),txt=shape.map((r:any)=>line(r.session==='verbal'?verbal:numeric,{no:r.number?String(100+r.number):'',identity:r.validIdentity?tc(r.identity):tc(r.identity).slice(0,-1)+String((Number(tc(r.identity).at(-1))+1)%10),name:`ANONIM OGRENCI ${r.name}`,branch:r.branch,book:r.book})).join('\n'),together=parse(txt,verbal);assert.deepEqual(counts(together),[38,4]);const d=mergeStudentData(a,b);assert.deepEqual(together.students.map(s=>s.answers),d.students.map(s=>s.answers));
});
for(const [label,v,n]of [['Ozdebir',verbal,numeric],['Ozdebir/7108',verbal,layout7108],['7108/Ozdebir',layout7108,numeric],['8050/7108',layout8050,layout7108]] as const)test(`v185 ${label}: numberless TC sessions, mixed booklets, reverse order and replay`,()=>{
 const a=parse(line(v,{identity:tc(1),session:v===verbal?'':'1',book:'A'}),v),b=parse(line(n,{identity:tc(1),session:n===numeric?'':'2',book:'B'}),n);
 for(const [first,second]of [[a,b],[b,a]]){const merged=mergeStudentData(first,second);assert.deepEqual(counts(merged),[1,1]);assert.equal(merged.students[0].answers.length,90);assert.equal(opticalSummary(merged,3)[0].score,500);assert.equal(mergeStudentData(merged,first).students.length,1);assert.equal(new Set(Object.values(merged.students[0].booklets)).size,2);}
});
test('v185 verified TC allows differing numbers; same number and compatible names allow an absent TC',()=>{
 const a=parse(line(verbal,{no:'00101',identity:tc(2)}),verbal),b=parse(line(numeric,{no:'00202',identity:tc(2)}),numeric);assert.deepEqual(counts(mergeStudentData(a,b)),[2,0]);
 const noTc=parse(line(numeric,{no:'00101',name:'QA KISI'}),numeric);assert.deepEqual(counts(mergeStudentData(a,noTc)),[1,1]);
});
test('v185 number evidence supports Turkish, whitespace, word order and independent fixed-width truncation',()=>{
 for(const [a,b]of [['Şükrü Çalışkan',' CALISKAN   SUKRU '],['ABDULLAHCANER KARAHISARLI','ABDULLAHCA KARAHISARL'],['Anonim Öğrenci','ÖĞRENCİ ANONİM']])assert.equal(supportingName(a,b),true);
 const a=parse(line(verbal,{no:'00101',name:'ŞÜKRÜ ÇALIŞKAN',school:'000123'}),verbal),b=parse(line(numeric,{no:'00101',name:' SUKRU  CALISKAN ',school:'123'}),numeric);assert.deepEqual(counts(mergeStudentData(a,b)),[1,1]);
});
test('v185 a TC-only/number-only bridge requires authorized institution records; names alone never bridge',()=>{
 const a=parse(line(verbal,{no:'',identity:tc(3)}),verbal),b=parse(line(numeric,{no:'101'}),numeric);assert.equal(mergeStudentData(a,b).students.length,2);const roster=[{id:'trusted',studentNo:'101',studentName:'QA KISI',identityHash:identityHash(tc(3))}];resolveInstitutionStudents(a,roster,'school-a','2026-2027');resolveInstitutionStudents(b,roster,'school-a','2026-2027');assert.deepEqual(counts(mergeStudentData(a,b)),[2,0]);assert.equal(a.students[0].matchingIssue,true);
});
test('v185 masked or invalid TC cannot establish a match; a reliable number remains usable',()=>{
 const a=parse(line(verbal,{no:'00101',identity:'***********'}),verbal),b=parse(line(numeric,{no:'00101'}),numeric);assert.deepEqual(counts(mergeStudentData(a,b)),[1,1]);
 const blank=parse(line(verbal,{no:''}),verbal),other=parse(line(numeric,{no:''}),numeric);assert.equal(mergeStudentData(blank,other).students.length,2);
 const zeros=parse(line(verbal,{no:'00000'}),verbal),zeroOther=parse(line(numeric,{no:'0'}),numeric);assert.equal(mergeStudentData(zeros,zeroOther).students.length,2);
});
test('v185 same-name students with conflicting verified TC, number collision or foreign institution stay separate',()=>{
 const a=parse(line(verbal,{no:'101',identity:tc(4)}),verbal),b=parse(line(numeric,{no:'101',identity:tc(5)}),numeric);assert.equal(mergeStudentData(a,b).students.length,1);
 const foreign=structuredClone(a.students[0]);foreign.institutionId='school-b';assert.equal(compatibleStudent(a.students[0],foreign),false);
 assert.throws(()=>aggregateResults([{id:'a',schoolId:'a',snapshot:{data:a,penalty:3},createdAt:new Date()},{id:'b',schoolId:'b',snapshot:{data:b,penalty:3},createdAt:new Date()}]),/Farklı kurum/);
 assert.throws(()=>aggregateResults([{id:'a',schoolId:'a',keyId:'one',snapshot:{data:a,penalty:3},createdAt:new Date()},{id:'b',schoolId:'a',keyId:'two',snapshot:{data:b,penalty:3},createdAt:new Date()}]),/sınav/);
});
test('v185 a real numbered identity collision still blocks otherwise matching TC evidence',()=>{
 const a=parse(line(verbal,{no:'101',identity:tc(6)})+'\n'+line(verbal,{no:'202',identity:tc(7)}),verbal),b=parse(line(numeric,{no:'202',identity:tc(6)}),numeric);assert.equal(mergeStudentData(a,b).students.length,2);
});
test('v185 historical split records are reconciled by the same predicate before scoring/ranking without writes',()=>{
 const [a,b]=sourceParts(),rows=[a,b].map((data,i)=>({id:`old-${i}`,schoolId:'school-a',keyId:'key',createdAt:new Date(i),snapshot:{data,summary:opticalSummary(data,3),penalty:3}})),before=structuredClone(rows),view=aggregateResults(rows)!;assert.deepEqual(counts(view.data),[38,4]);assert.equal(view.reconciliation.mergedRecords,4);assert.deepEqual(rows,before);const own={schoolId:'school-a',data:view.data,summary:view.summary};assert.equal(resultRankings(own,[own],[]).generalCount,38);assert.equal(view.summary.filter(s=>s.score!==null).length,4);
 const repaired=applyResultEdits(view.data,[{studentId:'*',field:'reconcile',value:'trusted'}],view.reconciliation.mergedRecords);assert.deepEqual(counts(repaired.data),[38,4]);const again=aggregateResults([{...rows[0],snapshot:{...rows[0].snapshot,data:repaired.data}}])!;assert.equal(again.reconciliation.mergedRecords,0);assert.throws(()=>applyResultEdits(again.data,[{studentId:'*',field:'reconcile',value:'trusted'}],0),/yok/);
});
test('v185 manual reviewed merge handles an invalid optical token but blocks valid identity and answer contradictions',()=>{
 const a=parse(line(verbal,{identity:tc(8).slice(0,-1)+'9'}),verbal),b=parse(line(numeric,{no:'202',identity:tc(9)}),numeric),d={...a,students:[a.students[0],b.students[0]]};
 const out=applyResultEdits(d,[{studentId:b.students[0].id,field:'mergeInto',value:a.students[0].id}]);assert.deepEqual(counts(out.data),[1,1]);assert.ok(out.data.students[0].mergedFromIds?.includes(b.students[0].id));
 const x=parse(line(single,{no:'101'}),single),y=parse(line(single,{no:'202',blank:true}),single);assert.throws(()=>applyResultEdits({...x,students:[...x.students,...y.students]},[{studentId:'202',field:'mergeInto',value:'101'}]),/cevapları çelişiyor/);
});
test('v185 true absence remains absent and a present entirely blank session is scored as blank',()=>{
 const a=parse(line(verbal,{identity:tc(10),blank:true}),verbal),b=parse(line(numeric,{identity:tc(10),blank:true}),numeric);assert.equal(opticalSummary(a,3)[0].score,null);const merged=mergeStudentData(a,b);assert.deepEqual(counts(merged),[1,1]);assert.equal(opticalSummary(merged,3)[0].lessons.reduce((n,l)=>n+l.blank,0),90);assert.equal(opticalSummary(merged,3)[0].score,100);
});
test('v185 source fingerprints remain internal and do not affect portal identity or public DTOs',()=>{
 const a=parse(line(verbal,{identity:tc(11)}),verbal);assert.equal(a.students[0].sourceRecordKeys?.length,1);const dto=JSON.stringify(safeSnapshot({data:a}));for(const field of ['sourceRecordKeys','identityEncrypted','identityHash','rosterKey'])assert.equal(dto.includes(field),false);
});
test('v185 replaying the exact invalid source after an explicit manual repair does not recreate the split student',()=>{
 const raw=line(verbal,{identity:tc(12).slice(0,-1)+String((Number(tc(12).at(-1))+1)%10)}),a=parse(raw,verbal),b=parse(line(numeric,{no:'202',identity:tc(13)}),numeric);
 const repaired=applyResultEdits({...a,students:[a.students[0],b.students[0]]},[{studentId:b.students[0].id,field:'mergeInto',value:a.students[0].id}]).data;
 assert.deepEqual(counts(mergeStudentData(repaired,parse(raw,verbal))),[1,1]);
});
test('v185 save worker normalizes a legacy duplicate snapshot before persisting a later upload',async()=>{
 const {cpuJob}=await import('../apps/api/src/cpu-jobs');const a=parse(line(verbal,{identity:tc(15)}),verbal),b=parse(line(numeric,{identity:tc(15)}),numeric);
 const legacy={...a,students:[a.students[0],{...b.students[0],id:'old-split',studentNo:'101'}],lineCount:2};
 const out:any=await cpuJob({kind:'summary',previous:legacy,data:b,replaceKeys:[],penalty:3});assert.deepEqual(counts(out.data),[1,1]);assert.equal(out.summary[0].score,500);assert.equal(legacy.students.length,2);
});
test('v185 reviewed repair route previews without writes, saves revisions and preserves both account and portal grants',async()=>{
 const {prisma}=await import('../apps/api/src/db'),{resultEditRouter}=await import('../apps/api/src/result-edit'),{portalStudentKey}=await import('../apps/api/src/automatic-portals');
 const a=parse(line(verbal,{no:'101',identity:tc(16)}),verbal),b=parse(line(numeric,{no:'101',identity:tc(16)}),numeric),rows=[a,b].map((data,i)=>({id:`old-${i}`,schoolId:'school-a',keyId:'key',templateId:'fmt-'+i,academicYear:'2026-2027',seriesId:'series-'+i,revision:1,filename:'anonymous.txt',createdAt:new Date(i),snapshot:{data,summary:opticalSummary(data,3),penalty:3}})),original=structuredClone(rows);
 const undo:Array<()=>void>=[],created:any[]=[],snapshots:any[]=[],accountWrites:any[]=[],portalWrites:any[]=[];
 const stub=(o:any,k:string,v:any)=>{const old=o[k];o[k]=v;undo.push(()=>o[k]=old)};
 let issues=0;stub(prisma.portalMatchIssue,'upsert',async()=>{issues++;return{}});
 const portals=rows.map((r,i)=>({id:'portal-'+i,schoolId:'school-a',academicYear:'2026-2027',studentNo:r.snapshot.data.students[0].id,studentName:r.snapshot.data.students[0].name,identityKey:portalStudentKey(r.snapshot.data.students[0]),identityHash:r.snapshot.data.students[0].identityHash}));
 stub(prisma.school,'findFirst',async()=>({id:'school-a'}));stub(prisma.school,'findUniqueOrThrow',async()=>({activeAcademicYear:'2026-2027'}));stub(prisma.school,'findUnique',async()=>({city:null,district:null}));stub(prisma.opticalResult,'findMany',async()=>rows);stub(prisma.opticalKey,'findUnique',async()=>({questions:a.questions,penalty:3}));stub(prisma.auditLog,'findMany',async()=>[]);stub(prisma.auditLog,'create',async()=>({}));stub(prisma.dealerActivity,'create',async()=>({}));
 stub(prisma,'$transaction',async(fn:any)=>fn(prisma));stub(prisma,'$executeRaw',async(strings:any,...values:any[])=>{if(String(strings[0]).startsWith('UPDATE "OpticalResult" SET "snapshot"'))snapshots.push(JSON.parse(values[0]));return 1});
 stub(prisma.opticalResult,'create',async(q:any)=>{created.push(q.data);return{id:'new-'+created.length}});stub(prisma.opticalResult,'update',async()=>({}));stub(prisma.opticalResult,'updateMany',async()=>({count:2}));stub(prisma.schoolResultYear,'upsert',async()=>({closedAt:null}));stub(prisma.studentPortal,'findMany',async()=>portals);stub(prisma.studentPortalGrant,'upsert',async(q:any)=>{portalWrites.push(q);return{}});stub(prisma.portalMatchIssue,'deleteMany',async()=>({}));
 stub(prisma.studentPortalGrant,'findMany',async()=>rows.map((r,i)=>({portalId:portals[i].id,portal:portals[i],resultId:r.id,studentId:r.snapshot.data.students[0].id,identityKey:portalStudentKey(r.snapshot.data.students[0])})));
 stub(prisma.studentResultAccess,'findMany',async()=>rows.map((r,i)=>({userId:'account-'+i,resultId:r.id,studentNo:r.snapshot.data.students[0].id})));stub(prisma.studentResultAccess,'createMany',async(q:any)=>{accountWrites.push(...q.data);return{count:q.data.length}});
 async function invoke(mode:string,body:any={}){const method=mode==='edit'&&!body.version?'get':'post';const route=(resultEditRouter as any).stack.find((r:any)=>r.route?.path===`/result-exams/:id/${mode}`&&r.route.methods[method]).route;let status=200,value:any;await route.stack.at(-1).handle({method:mode==='edit'&&!body.version?'GET':'POST',params:{id:'key'},query:{schoolId:'school-a'},body,user:{id:'reviewer',role:'SUPER_ADMIN'}},{status(n:number){status=n;return this},json(v:any){value=v}},(e:any)=>{throw e});return{status,value};}
 try{
  const loaded=await invoke('edit');assert.equal(loaded.status,200,loaded.value?.error);assert.equal(loaded.value.reconciliation.mergedRecords,1);assert.equal(created.length,0);
  const input={schoolId:'school-a',version:loaded.value.editVersion,edits:[{studentId:'*',field:'reconcile',value:'trusted'}]},preview=await invoke('edit-preview',input);assert.equal(preview.status,200);assert.equal(preview.value.summary[0].score,500);assert.equal(created.length,0);
  assert.equal((await invoke('edit',{...input,previewToken:'0'.repeat(64),expires:preview.value.expires})).status,409);assert.equal(created.length,0);
  const saved=await invoke('edit',{...input,previewToken:preview.value.previewToken,expires:preview.value.expires});assert.equal(saved.status,201,saved.value?.error);assert.equal(created.length,2);assert.deepEqual(created.map(r=>r.supersedesId),rows.map(r=>r.id));assert(created.every(r=>r.revision===2&&r.studentPublished===false));assert.equal(issues,1);assert.equal(snapshots[0].data.students.length,1);assert.equal(snapshots[1].data.students.length,0);assert.equal(accountWrites.length,2);assert(accountWrites.every(g=>g.resultId==='new-1'&&g.studentNo==='r1'));assert(portalWrites.some(g=>g.create.portalId==='portal-1'&&g.create.resultId==='new-1'&&g.create.studentId==='r1'));assert.deepEqual(rows,original);assert.equal(snapshots[0].editMetadata.sourceResultIds.length,2);
 }finally{undo.reverse().forEach(fn=>fn())}
});
test('v185 later upload carries an existing portal grant after same-TC records with different numbers merge',async()=>{
 const {carryReaderGrants}=await import('../apps/api/src/reader-grants'),{portalStudentKey}=await import('../apps/api/src/automatic-portals');
 const a=parse(line(verbal,{no:'101',identity:tc(17)}),verbal),b=parse(line(numeric,{no:'101',identity:tc(17)}),numeric),data=mergeStudentData(a,b),source=b.students[0],writes:any[]=[],portal={id:'existing',schoolId:'school-a',academicYear:'2026-2027',identityHash:source.identityHash};
 const db={studentResultAccess:{findMany:async()=>[],createMany:async()=>({})},studentPortalGrant:{findMany:async()=>[{studentId:source.id,identityKey:portalStudentKey(source),portal}],upsert:async(v:any)=>{writes.push(v)}}};
 await carryReaderGrants(db,{id:'previous',schoolId:'school-a',academicYear:'2026-2027',snapshot:{data:b}},'next',data);assert.equal(writes.length,1);assert.equal(writes[0].create.studentId,data.students[0].id);assert.equal(writes[0].create.identityKey,portalStudentKey(data.students[0]));assert.equal(portal.identityHash,source.identityHash);
 const foreign={...portal,schoolId:'foreign'};db.studentPortalGrant.findMany=async()=>[{studentId:source.id,identityKey:portalStudentKey(source),portal:foreign}];await assert.rejects(()=>carryReaderGrants(db,{id:'previous',schoolId:'school-a',snapshot:{data:b}},'next',data),/Portal bağlantısı/);assert.equal(writes.length,1);
});
test('v185 differing nonempty school codes remain separate even inside a selected institution',()=>{
 const a=parse(line(verbal,{identity:tc(18),school:'00123'}),verbal),b=parse(line(numeric,{identity:tc(18),school:'00456'}),numeric);assert.equal(mergeStudentData(a,b).students.length,2);
 const renamed=structuredClone(a.students[0]);renamed.school='Kurumun güncel adı';assert.equal(compatibleStudent(a.students[0],renamed),true);
});
test('v185 repair preview separates conflicting valid identities from insufficient evidence without exposing hashes',async()=>{
 const {studentMatchReview}=await import('../apps/api/src/optical-student-matching');const a=parse(line(verbal,{no:'101',identity:tc(19)}),verbal),b=parse(line(numeric,{no:'202',identity:tc(20)}),numeric),students=[...a.students,...b.students],before=structuredClone(students),review=studentMatchReview(students);assert.equal(review.length,1);assert.match(review[0].reason,/tek başına yeterli değil/);assert.equal(review[0].count,2);assert(!JSON.stringify(review).includes('identityHash'));assert.deepEqual(students,before);
 const noTc=students.map(s=>({...s,identityHash:undefined,identityEncrypted:undefined}));assert.match(studentMatchReview(noTc)[0].reason,/tek başına yeterli değil/);
});
test('v185 a missing section is completed from the matched session in either order for class ranking',()=>{
 const a=parse(line(verbal,{no:'101',branch:''}),verbal),b=parse(line(numeric,{no:'101',branch:'A'}),numeric);
 for(const [first,second]of [[a,b],[b,a]]){const data=mergeStudentData(first,second);assert.deepEqual(counts(data),[1,1]);assert.equal(data.students[0].branch,'8-A');const own={schoolId:'school-a',data,summary:opticalSummary(data,3)};assert.equal(resultRankings(own,[own],[]).rankings[data.students[0].id].classCount,1);}
});
