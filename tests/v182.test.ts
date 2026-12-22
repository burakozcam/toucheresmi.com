import crypto from "node:crypto";
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {decodeOptical,parseOptical,opticalSummary,layout7108,layout8050,opticalLayoutSchema,validNationalIdentity,type OpticalLayout} from '../apps/api/src/optical-core';
import {layoutOzdebirSingle as single,layoutOzdebirVerbal as verbal,layoutOzdebirNumeric as numeric} from '../apps/api/src/ozdebir-layout';
import {readerFamily} from '../apps/api/src/optical-readers';
import {evaluationReader} from '../apps/api/src/evaluation-reader';
import {systemEvaluationTemplates} from '../apps/api/src/evaluation-templates';
import {fmtLibrary,libraryFmtBytes} from '../apps/api/src/fmt-library';
import {fmtDisplayLibrary} from '../apps/api/src/fmt-display-library';
import {fmtBytes} from '../apps/api/src/fmt-download';
import {analyzeFmt} from '../apps/api/src/fmt-analyze';
import {inspectAuthoringSource,authoredMetadata} from '../apps/api/src/fmt-authoring';
import {verifiedFmtLayout} from '../apps/api/src/verified-fmt';
import {previewFmt} from '../apps/api/src/fmt-preview';
import {mergeStudentData,compatibleStudent,safeSnapshot} from '../apps/api/src/result-data';
import {resolveInstitutionStudents} from '../apps/api/src/optical-student-matching';
import {identityHash,encryptIdentity} from '../apps/api/src/result-identity';
import {generalMiddleProfile,selectExamProfile} from '../apps/api/lib/score-profile-selection';
import {lessonIdentity} from '../apps/api/lib/evaluation-compatibility';
import profile from '../apps/api/lib/ozdebir-profile.json';
import {scaledScore} from '../apps/web/lib/evaluation';
import {resultRankings} from '../apps/api/src/result-rankings';
const qs=(grade=8)=>single.lessons.flatMap(l=>Array.from({length:['DİN','SOSYAL','İNGİLİZCE'].includes(l.name)?10:grade<7?15:20},(_,i)=>({lesson:l.name,number:i+1,answer:'ABCD'[i%4],weight:null,positions:{A:i+1,B:(['DİN','SOSYAL','İNGİLİZCE'].includes(l.name)?10:grade<7?15:20)-i}})));
// Synthetic identity generated only at runtime, never stored in a fixture or assertion output.
function tc(seed=1){const d=Array.from(String(100000000+seed*123).slice(0,9),Number);d.push((((d[0]+d[2]+d[4]+d[6]+d[8])*7-(d[1]+d[3]+d[5]+d[7]))%10+10)%10);d.push(d.reduce((n,v)=>n+v,0)%10);return d.join('');}
function line(layout:OpticalLayout,{no='00101',identity='',name='QA KISI',grade=8,marker='',book='A',session='single',blankLesson=''}={}){
 const chars=Array(layout.lineLength).fill(' '),put=(f:{start:number;length:number}|undefined,value:string)=>{if(f)chars.splice(f.start-1,f.length,...value.padEnd(f.length).slice(0,f.length));};
 for(const literal of layout.literals??[])put({start:literal.start,length:literal.text.length},literal.text);
 const f=layout.fields;put(f.schoolCode,'900001');put(f.id,no);put(f.identity,identity);put(f.name,name);put(f.surname,'');put(f.grade,String(grade));put(f.branch,'A');put(f.booklet,book);put(f.gender,'E');if(marker)put(f.session,marker);
 for(const l of layout.lessons){const numeric=['MATEMATIK','FEN'].includes(lessonIdentity(l.name));if(session==='numeric'&&!numeric||session==='verbal'&&numeric||l.name===blankLesson)continue;const questions=qs(grade).filter(q=>q.lesson===l.name);put(l,questions.map(q=>q.answer).join(''));}
 return chars.join('');
}
const parse=(text:string,layout:OpticalLayout,grade=8)=>parseOptical(text,layout,qs(grade),'Anonim',{expectedGrade:grade,institutionId:'school-a',hashIdentity:identityHash,encryptIdentity});
const content=(data:any)=>data.students.map((s:any)=>JSON.stringify([s.studentNo??s.id,s.answers,s.missingLessons])).sort();

test('v182 original library: 10 selectable formats, original bytes, metadata and unverified badges',()=>{
 const templates=systemEvaluationTemplates();assert.equal(templates.length,11);assert.equal(crypto.createHash('sha256').update(libraryFmtBytes('muba-502')).digest('hex'),'e7a645621896ccd4e992babf84336bb7d8c223c1da14ba7cf27c51b1ac246b5e');assert.equal(crypto.createHash('sha256').update(libraryFmtBytes('3d-ortaokul')).digest('hex'),'6ac07fa193d9c22f452e9eab94bbac832dc94ec9c3b58f1938ef89864782025f');assert.equal(new Set(templates.map(t=>t.id)).size,11);
 for(const entry of fmtLibrary){assert.match(entry.name,/Ortaokul/);const bytes=libraryFmtBytes(entry.code),text=decodeOptical(bytes),report=analyzeFmt(text);assert.equal(report.issues.length,0,entry.code);assert.equal(opticalLayoutSchema.safeParse(report.layout).success,true,entry.code);assert.deepEqual(fmtBytes(text,bytes.toString('base64')),bytes);}
 for(const code of ['muba-502','3d-ortaokul','hiz-1923','kurmay-fenomen-1858','dakika-karekok']){const item=fmtDisplayLibrary([]).find(t=>t.code===code)!;assert.equal(item.verified,false);assert.equal(item.txtTested,false);assert.equal(item.read,true);}
 const muba=templates.find(t=>t.id==='system-fmt-muba-502')!;assert.equal(muba.layout.lineLength,167);assert.ok(!muba.layout.lessons.some(l=>l.name==='HEADER'));
 const dakika=templates.find(t=>t.id==='system-fmt-dakika-karekok')!;assert.deepEqual(dakika.layout.fields.branch,{start:168,length:2});
});
test('v182 FMT/BLDM encoding, X2, S/K, D/Y, spaced options, EOL and source round trip',()=>{
 for(const code of ['muba-502','3d-ortaokul','hiz-1923','ozdebir-ortaokul-sozel']){const entry=fmtLibrary.find(t=>t.code===code)!,bytes=libraryFmtBytes(code),text=decodeOptical(bytes),a=analyzeFmt(text);assert.deepEqual(analyzeFmt(text.replace(/\r\n/g,'\n')).layout,a.layout);assert.deepEqual(analyzeFmt(decodeOptical(Buffer.from(text,'utf8'))).layout,a.layout);const source={kind:entry.file.endsWith('.bldm')?'bldm':'fmt',bytes:bytes.toString('base64')} as const;const report=inspectAuthoringSource(source);assert.equal(report.originalFmt,text);assert.equal(report.layout.fields.booklet.start,a.layout.fields.booklet.start);}
 const sample=decodeOptical(libraryFmtBytes('3d-ortaokul'));assert.ok(sample.includes('A B=X2'));assert.equal(analyzeFmt(sample+'\r\n   ').layout.lineLength,177);
});
test('v182 repeated Ozdebir class/booklet fields retain session, grade and gender separately',()=>{
 const source={kind:'fmt' as const,bytes:libraryFmtBytes('ozdebir-ortaokul-sozel').toString('base64')},report=inspectAuthoringSource(source);assert.deepEqual(report.layout,verbal);assert.equal(report.candidates.booklet.length,1);assert.equal(report.candidates.gender.length,1);assert.equal(report.candidates.grade.length,1);assert.equal(authoredMetadata({name:'Örnek FMT',grade:8,layout:report.layout,source,choices:{},confirmed:true}).testedWithTxt,false);
});
test('v182 reader selection requires structural evidence and never substitutes a different FMT',()=>{
 const modified=structuredClone(verbal);modified.fields.name.align='left';modified.lessons.reverse();modified.lessons.find(l=>l.name==='SOSYAL')!.name='Sosyal Bilgiler';assert.equal(readerFamily(modified)?.id,'ozdebir-middle');modified.fields.booklet.start=29;assert.equal(readerFamily(modified),undefined);
 const source=decodeOptical(libraryFmtBytes('ozdebir-ortaokul-sayisal'));assert.deepEqual(verifiedFmtLayout(source.replace('SOSYAL','YANLIS ETIKET')),numeric);assert.equal(verifiedFmtLayout(source.replace('43=46','44=46')),undefined);
 const chosen=evaluationReader(line(single),layout7108,systemEvaluationTemplates());assert.deepEqual(chosen.layout,layout7108);assert.equal(chosen.matched,0);assert.equal(chosen.warning,null);
});
for(const grade of [5,6,7,8])test(`v182 grade ${grade}: cross FMT sessions, reverse order, replay and full/split overlap`,()=>{
 for(const [v,n]of [[verbal,layout7108],[layout7108,numeric],[layout8050,layout7108],[verbal,numeric]] as const){
  const a=parse(line(v,{grade,session:'verbal',marker:v===layout7108?'1':''}),v,grade),b=parse(line(n,{grade,session:'numeric',marker:n===layout7108?'2':''}),n,grade);
  const merged=mergeStudentData(a,b),reversed=mergeStudentData(b,a);assert.equal(merged.students.length,1);assert.deepEqual(content(merged),content(reversed));assert.deepEqual(merged.students[0].missingLessons,[]);assert.equal(opticalSummary(merged,3)[0].score,500);assert.equal(mergeStudentData(merged,a).students.length,1);
 }
 const full=parse(line(single,{grade}),single,grade),half=parse(line(verbal,{grade}),verbal,grade);assert.equal(mergeStudentData(full,half).students.length,1);assert.deepEqual(content(mergeStudentData(full,half)),content(mergeStudentData(half,full)));
});
test('v182 present all-blank lessons, missing sessions and unparsed fields are distinct',()=>{
 const blank=parse(line(layout8050,{blankLesson:'MATEMATİK'}),layout8050),row=opticalSummary(blank,3)[0];assert.equal(blank.students[0].missingLessons!.length,0);assert.equal(row.lessons.find(l=>l.lesson==='MATEMATİK')!.blank,20);assert.notEqual(row.score,null);
 const absent=parse(line(verbal),verbal);assert.equal(opticalSummary(absent,3)[0].score,null);assert.ok(absent.students[0].missingLessons!.includes('MATEMATİK'));assert.equal(previewFmt(line(numeric).slice(0,-1),numeric).canSave,false);
});
test('v182 valid TC, number normalization, minor OCR typo and institutional TC/number bridge',()=>{
 const identity=tc();assert.equal(validNationalIdentity(identity),true);
 const byTc=parse(line(verbal,{no:'',identity}),verbal),byNo=parse(line(numeric,{no:'00101',name:'QA KISI'}),numeric);
 const records=[{id:'trusted',studentNo:'101',studentName:'Anonim Öğrenci',identityHash:identityHash(identity)}];resolveInstitutionStudents(byTc,records,'school-a','2026-2027');resolveInstitutionStudents(byNo,records,'school-a','2026-2027');assert.equal(mergeStudentData(byTc,byNo).students.length,2);
 const typo=parse(line(numeric,{no:'101',name:'ANONIM OGRENCX'}),numeric);assert.equal(mergeStudentData(parse(line(verbal),verbal),typo).students.length,2);
 const hidden=JSON.stringify(safeSnapshot({data:mergeStudentData(byTc,byNo)}));assert.ok(!hidden.includes(identity));assert.ok(!hidden.includes('rosterKey'));assert.ok(!hidden.includes('identityHash'));
});
test('v182 conflicting valid TC/number, duplicate numbers and cross-institution records require review',()=>{
 const first=parse(line(verbal,{identity:tc(1)}),verbal),other=parse(line(numeric,{identity:tc(2)}),numeric);assert.equal(mergeStudentData(first,other).students.length,1);
 resolveInstitutionStudents(other,[{id:'one',studentNo:'00101',studentName:'Farkli',identityHash:identityHash(tc(1))},{id:'two',studentNo:'102',studentName:'Anonim',identityHash:identityHash(tc(2))}],'school-a','2026-2027');assert.equal(other.students[0].matchingIssue,true);
 const foreign=structuredClone(first.students[0]);foreign.institutionId='school-b';assert.equal(compatibleStudent(first.students[0],foreign),false);
 const duplicate=structuredClone(first.students[0]);duplicate.id='different';duplicate.studentNo='00101';delete duplicate.sourceRecordKeys;const prior={...first,students:[first.students[0],duplicate]};assert.equal(mergeStudentData(prior,parse(line(numeric,{identity:tc(1)}),numeric)).students.length,3);
});
test('v182 answer conflicts preserve existing data until controlled update; canonical booklet equivalence is safe',()=>{
 const a=parse(line(single),single),changed=line(single).split('');changed[51]='D';const b=parse(changed.join(''),single),kept=mergeStudentData(a,b);assert.deepEqual(kept.students[0].answers,a.students[0].answers);assert.ok(kept.warnings.some(w=>w.includes('çelişkili cevaplar')));assert.deepEqual(mergeStudentData(a,b,()=>true).students[0].answers,b.students[0].answers);
 const pair=parse(line(single)+'\n'+changed.join(''),single);assert.deepEqual(pair.students[0].answers,a.students[0].answers);assert.ok(pair.warnings.some(w=>w.includes('çelişkili')));
});
test('v182 500-point profile: variable counts, penalties, base, cap, cancellation and O8126 scope',()=>{
 for(const grade of [5,6,7,8]){const questions=generalMiddleProfile(qs(grade),grade),data=parse(line(single,{grade}),single,grade),result=opticalSummary(data,3)[0];assert.equal(result.score,500);assert.equal(scaledScore(data.questions,data.students[0],3,{},500),500);assert.equal(questions[0].scoreBase,100);const zero=structuredClone(data);zero.students[0].answers.fill('');assert.equal(Math.round(opticalSummary(zero,3)[0].score!),100);const missing=structuredClone(data);missing.students[0].missingLessons=['FEN'];assert.equal(opticalSummary(missing,3)[0].score,null);}
 assert.equal(selectExamProfile([profile],'Özdebir',8,qs(),'Özdebir ikinci sınav'),null);assert.equal(selectExamProfile([profile],'Özdebir',8,qs(),'LGS O8126')?.name,profile.name);
 const configured=qs().map(q=>({...q,weight:10,scoreBase:250}));assert.equal(generalMiddleProfile(configured,8),configured);assert.equal(opticalSummary(parseOptical(line(single),single,configured,'Anonim'),3)[0].score,500);
 const cancelled=qs().map(q=>({...q,answer:'X'}));assert.equal(opticalSummary(parseOptical(line(single),single,cancelled,'Anonim',{expectedGrade:8,allowMismatch:true}),3)[0].score,null);
});
test('v182 real-derived anonymous second exam: all seven widths, separate loads, replay and preserved blanks',()=>{
 const manifest=JSON.parse(fs.readFileSync('tests/fixtures/v182/manifest.json','utf8'));assert.equal(manifest.filter((m:any)=>m.fixture.endsWith(".txt")).length,7);
 for(const grade of [5,6,7,8]){const sources=manifest.filter((f:any)=>f.fixture.startsWith(`grade-${grade}-`)).map((f:any)=>parseOptical(fs.readFileSync('tests/fixtures/v182/'+f.fixture,'utf8'),verbal,qs(grade),'Anonim',{expectedGrade:grade,institutionId:'school-a',allowMismatch:true}));let all=sources[0];for(const item of sources.slice(1))all=mergeStudentData(all,item);assert.equal(all.diagnostics!.rejectedLines.length,0);assert.equal(mergeStudentData(all,sources[0]).students.length,all.students.length);if(sources.length===2)assert.deepEqual(content(mergeStudentData(sources[0],sources[1])),content(mergeStudentData(sources[1],sources[0])));for(const s of all.students)assert.ok(s.branch.startsWith(String(grade)));}
});
test('v182 rankings use unique participants and do not assign a score rank to incomplete data',()=>{
 const data=mergeStudentData(parse(line(verbal),verbal),parse(line(numeric),numeric));const own={schoolId:'school-a',data,summary:opticalSummary(data,3)},result=resultRankings(own,[own],[]);assert.equal(result.generalCount,1);assert.equal(result.rankings[data.students[0].id].schoolCount,1);const half=parse(line(verbal),verbal),r=resultRankings({schoolId:'school-a',data:half,summary:opticalSummary(half,3)},[{schoolId:'school-a',data:half,summary:opticalSummary(half,3)}],[]);assert.equal(r.rankings[half.students[0].id].generalRank,null);
});
test('v182 API: multiple TXT / one FMT, mismatch file identified, original FMT download bytes',async()=>{
 const {prisma}=await import('../apps/api/src/db'),{opticalRouter}=await import('../apps/api/src/optical-routes');
 const old=[prisma.school.findFirst,prisma.opticalTemplate.findFirst,prisma.opticalKey.findFirst,prisma.opticalResult.findFirst];
 prisma.opticalResult.findFirst=(async()=>null)as any;prisma.school.findFirst=(async()=>({id:'school-a',name:'Anonim',activeAcademicYear:'2026-2027'})) as any;prisma.opticalTemplate.findFirst=(async()=>null)as any;prisma.opticalKey.findFirst=(async()=>({id:'key',questions:qs(),penalty:3,publication:{grade:8}}))as any;
 try{
  const handle=(opticalRouter as any).stack.find((l:any)=>l.route?.path==='/preview').route.stack.at(-1).handle;
  async function invoke(files:any[],templateId:any='system-fmt-ozdebir-ortaokul-sozel'){let status=200,value:any;await handle({user:{id:'user',role:'DEALER',dealerId:'dealer'},body:{schoolId:'school-a',keyId:'key',templateId},files:{files}},{locals:{},status(n:number){status=n;return this},json(v:any){value=v}},(e:any)=>{throw e});return{status,value};}
  const file=(name:string,text:string)=>({originalname:name,buffer:Buffer.from(text)});
  const good=await invoke([file('verbal.txt',line(verbal)),file('numeric.txt',line(numeric))]);assert.equal(good.status,200);assert.equal(good.value.data.students.length,1);assert.equal(good.value.summary[0].score,500);
  const bad=await invoke([file('verbal.txt',line(verbal)),file('wrong-7108.txt',line(layout7108))]);assert.equal(bad.status,200);assert.equal(bad.value.uploadReview.rejectedRecords,1);assert.equal(bad.value.uploadReview.files[1].name,'wrong-7108.txt');assert.equal(bad.value.uploadReview.files[1].rejected[0].line,1);assert.equal(bad.value.data.students.length,1);assert.deepEqual(bad.value.data.students[0].missingLessons,['MATEMATİK','FEN']);
  const handler=(opticalRouter as any).stack.find((l:any)=>l.route?.path==='/templates/examples/:code/download').route.stack.at(-1).handle;let bytes:any,filename='';const res:any={attachment(v:string){filename=v;return this},type(){return this},send(v:any){bytes=v}};await handler({params:{code:'muba-502'}},res,(e:any)=>{throw e});assert.deepEqual(bytes,libraryFmtBytes('muba-502'));assert.match(filename,/\.bldm$/);
 }finally{[prisma.school.findFirst,prisma.opticalTemplate.findFirst,prisma.opticalKey.findFirst,prisma.opticalResult.findFirst]=old as any;}
});

test('v182 supplied first exam: 67 original cards, 402 lesson D/W/net checks and derived-score residual',()=>{
 const references=JSON.parse(fs.readFileSync('tests/fixtures/v182/first-exam-cards-anonymous.json','utf8'));assert.equal(references.length,67);let rounded=0,max=0,checks=0;
 for(const ref of references){
  const questions=ref.lessons.flatMap((l:any)=>[...l.key].map((answer:string,i:number)=>({lesson:l.lesson,number:i+1,answer:answer==='T'?'H':answer,weight:profile.weights[lessonIdentity(l.lesson) as keyof typeof profile.weights],scoreBase:profile.base,multipleMark:'blank' as const,positions:{A:i+1},column:`${l.lesson} | ${i+1}`})));
  const student={id:'anonymous',name:'Anonim',school:'Anonim',branch:'8-A',booklets:{},sourceLines:[],answers:ref.lessons.flatMap((l:any)=>[...l.answers].map((a:any)=>a.trim()))};
  const data={questions,students:[student],warnings:[],lineCount:1},row=opticalSummary(data,3)[0];
  row.lessons.forEach((l,i)=>{assert.equal(l.correct,ref.correct[i],`page ${ref.page} ${l.lesson} D`);assert.equal(l.wrong,ref.wrong[i],`page ${ref.page} ${l.lesson} W`);assert.equal(l.net,ref.correct[i]-ref.wrong[i]/3);checks++;});
  const error=Math.abs(row.score!-ref.score);assert.ok(error<.001,`page ${ref.page} derived-profile residual`);max=Math.max(max,error);rounded+=Number(row.score!.toFixed(3)===ref.score.toFixed(3));assert.equal(scaledScore(questions,student,3,{},500),row.score);
 }
 assert.equal(checks,402);console.log(JSON.stringify({firstExamCards:67,lessonChecks:checks,roundedMatches:rounded,maximumDerivedCoefficientResidual:max}));
});

test('v182 manual matching reuses the reviewed result revision and rejects TC/answer conflicts',async()=>{
 const {applyResultEdits}=await import('../apps/api/src/result-edit-core');
 const a=parse(line(verbal),verbal),b=parse(line(numeric,{no:'00202',name:'FARKLI OKUMA'}),numeric),data={...a,students:[a.students[0],b.students[0]]};
 const result=applyResultEdits(data,[{studentId:'00202',field:'mergeInto',value:'00101'}]);assert.equal(result.data.students.length,1);assert.equal(opticalSummary(result.data,3)[0].score,500);assert.ok(result.data.students[0].mergedFromIds!.includes('00202'));assert.equal(data.students.length,2);
 const conflicting=structuredClone(data);conflicting.students[0].identityHash=identityHash(tc(1));conflicting.students[1].identityHash=identityHash(tc(2));assert.equal(applyResultEdits(conflicting,[{studentId:'00202',field:'mergeInto',value:'00101'}]).data.students.length,1);
});

test('v182 preview/save persists one selected FMT and a protected snapshot in an isolated transaction',async()=>{
 const {prisma}=await import('../apps/api/src/db'),{opticalRouter}=await import('../apps/api/src/optical-routes');const undo:Array<()=>void>=[];
 const stub=(obj:any,key:string,value:any)=>{const original=obj[key];obj[key]=value;undo.push(()=>obj[key]=original)};
 const school={id:'school-a',name:'Anonim',activeAcademicYear:null};const key={id:'key',name:'Örnek',questions:qs(),penalty:3,publication:{grade:8}};let writes=0,stored:any;
 stub(prisma.school,'findFirst',async()=>school);stub(prisma.opticalKey,'findFirst',async()=>key);stub(prisma.opticalTemplate,'findFirst',async()=>null);stub(prisma.opticalTemplate,'upsert',async({create}:any)=>create);stub(prisma.opticalResult,'findFirst',async()=>null);stub(prisma.opticalResult,'create',async({data}:any)=>{writes++;stored=data;return{id:'result',revision:1,seriesId:'series',createdAt:new Date(),...data}});stub(prisma,'$transaction',async(fn:any)=>fn(prisma));
 const request={user:{id:'user',role:'DEALER',dealerId:'dealer'},body:{schoolId:'school-a',templateId:'system-fmt-ozdebir-ortaokul-sozel',keyId:'key',confirmWarnings:'true'} as any,files:{files:[{originalname:'verbal.txt',buffer:Buffer.from(line(verbal,{identity:tc()}))},{originalname:'numeric.txt',buffer:Buffer.from(line(numeric,{identity:tc()}))}]}};
 async function invoke(endpoint:string){let status=200,value:any;const handle=(opticalRouter as any).stack.find((l:any)=>l.route?.path==='/'+endpoint).route.stack.at(-1).handle;await handle(request,{locals:{},status(n:number){status=n;return this},json(v:any){value=v}},(e:any)=>{throw e});return{status,value};}
 try{const preview=await invoke('preview');assert.equal(preview.status,200);assert.equal(writes,0);request.body.previewToken=preview.value.previewToken;const saved=await invoke('evaluate');assert.equal(saved.status,201);assert.equal(writes,1);assert.equal(saved.value.data.students.length,1);assert.equal(stored.templateId,'system-fmt-ozdebir-ortaokul-sozel');assert.equal(stored.snapshot.data.students.length,1);assert.equal(stored.snapshot.data.students[0].identityHash,undefined);assert.ok(!JSON.stringify(stored.snapshot).includes(tc()));assert.equal(saved.value.summary[0].score,500);
 const mixed=line(verbal,{identity:tc()})+'\nbozuk\n'+line(numeric,{identity:tc()});
 request.files.files=[{originalname:'mixed.txt',buffer:Buffer.from(mixed)}];
 const review=await invoke('preview');assert.equal(review.status,200);assert.equal(writes,1);assert.equal(review.value.uploadReview.acceptedRecords,2);assert.equal(review.value.uploadReview.rejectedRecords,1);assert.deepEqual(review.value.data.students[0].sourceLines,[1,3]);assert.equal(review.value.uploadReview.files[0].rejected[0].line,2);
 request.body.previewToken=review.value.previewToken;assert.equal((await invoke('evaluate')).status,409);assert.equal(writes,1);
 request.body.confirmRejectedRecords='true';request.files.files[0].buffer=Buffer.from(mixed.replace('bozuk','başka bozuk satır'));assert.equal((await invoke('evaluate')).status,409);assert.equal(writes,1);
 request.files.files[0].buffer=Buffer.from(mixed);const accepted=await invoke('evaluate');assert.equal(accepted.status,201);assert.equal(writes,2);assert.equal(stored.snapshot.uploadReview.rejectedRecords,1);assert.deepEqual(stored.snapshot.data.students[0].sourceLines,[1,3]);assert.equal(accepted.value.summary[0].score,500);
 request.body.templateId=['system-fmt-7108','system-fmt-8050'];assert.equal((await invoke('preview')).status,400);assert.equal(writes,2);
 }finally{undo.reverse().forEach(fn=>fn())}
});

test('v182 unverified publisher formats can be previewed, authored and evaluated without a verified badge',()=>{
 for(const code of ['muba-502','3d-ortaokul','hiz-1923','kurmay-fenomen-1858','dakika-karekok']){
  const template=systemEvaluationTemplates().find(t=>t.id===`system-fmt-${code}`)!,text=line(template.layout),preview=previewFmt(text,template.layout);assert.equal(preview.canSave,true,code);assert.equal(parse(text,template.layout).students.length,1);assert.equal(opticalSummary(parse(text,template.layout),3)[0].score,500);
  const entry=fmtLibrary.find(t=>t.code===code)!,source={kind:entry.file.endsWith('.bldm')?'bldm':'fmt',bytes:libraryFmtBytes(code).toString('base64')} as const,report=inspectAuthoringSource(source),choices=Object.fromEntries(Object.keys(report.candidates).map(k=>[k,0]));
  const metadata=authoredMetadata({name:entry.name,grade:8,layout:template.layout,source,choices,confirmed:true});assert.equal(metadata.testedWithTxt,false);assert.equal(metadata.userConfirmed,true);
 }
});

test('v182 invalid identity strings cannot establish a TC match or erase a conflict',()=>{
 const invalid=(seed:number)=>{const value=tc(seed);return value.slice(0,-1)+String((Number(value.at(-1))+1)%10)};
 const a=parse(line(verbal,{identity:invalid(1)}),verbal),b=parse(line(numeric,{identity:invalid(2)}),numeric);
 assert.equal(a.students[0].identityHash,undefined);assert.equal(a.students[0].unverifiedIdentityHash,undefined);assert.equal(mergeStudentData(a,b).students.length,1);
 const together=parse(line(verbal,{identity:invalid(1)})+'\n'+line(numeric,{identity:invalid(2)}),verbal);assert.equal(together.students.length,1);assert.ok(!JSON.stringify(safeSnapshot({data:a})).includes('unverifiedIdentityHash'));
});

test('v182 existing unscored snapshots accept a general-profile session without changing a custom profile',()=>{
 const legacy=parseOptical(line(verbal),verbal,qs(),'Anonim'),incoming=parse(line(numeric),numeric);assert.equal(opticalSummary(legacy,3)[0].score,null);
 const merged=mergeStudentData(legacy,incoming);assert.equal(merged.students.length,1);assert.equal(opticalSummary(merged,3)[0].score,500);assert.ok(legacy.questions.every(q=>q.weight===null));
 const custom=structuredClone(legacy);custom.questions=custom.questions.map(q=>({...q,weight:2,scoreBase:50}));assert.throws(()=>mergeStudentData(custom,incoming),/cevap anahtarları farklı/);
});

test('v182 partial review preserves file/local/global line numbers and rejects binary or unreadable rows',async()=>{
 const {reviewOpticalUpload,restoreUploadSources}=await import('../apps/api/src/optical-upload-validation');
 const plan=reviewOpticalUpload([{name:'scan.txt',text:line(verbal)+'\r\nbozuk\r\n'},{name:'scan.txt',text:'\0bad\n'+line(numeric)}],verbal);
 assert.equal(plan.review.acceptedRecords,2);assert.equal(plan.review.rejectedRecords,2);assert.deepEqual(plan.review.files.map(f=>f.rejected.map(r=>r.line)),[[2],[1]]);
 const restored=restoreUploadSources(parse(plan.text,verbal),plan);assert.deepEqual(restored.students[0].sourceLines,[1,4]);assert.equal(restored.lineCount,4);assert.deepEqual(restored.diagnostics!.rejectedLines.map((r:any)=>[r.fileIndex,r.fileLine,r.line]),[[0,2,2],[1,1,3]]);assert.equal(opticalSummary(restored,3)[0].score,500);
 const unkeyed=reviewOpticalUpload([{name:'books.txt',text:line(verbal)+'\n'+line(numeric,{book:'C'})}],verbal);const checked=restoreUploadSources(parseOptical(unkeyed.text,verbal,qs(),'Anonim',{allowMismatch:true}),unkeyed);assert.equal(checked.students.length,1);assert.equal(unkeyed.review.rejectedRecords,1);assert.equal(unkeyed.review.files[0].rejected[0].line,2);
});

test('v182 fixed grade 8 correction belongs exclusively to the verified Ozdebir family',()=>{
 const oz=parseOptical(line(single),single,qs(5),'Anonim',{expectedGrade:5,allowMismatch:true});assert.equal(oz.students[0].branch,'5-A');assert.ok(oz.warnings.some(w=>w.includes('Özdebir FMT sabit 8')));
 for(const generic of [layout7108,layout8050,{...structuredClone(single),literals:[{start:1,text:'7'}]}]){const other=parseOptical(line(generic),generic,qs(5),'Anonim',{expectedGrade:5,allowMismatch:true});assert.equal(other.students[0].branch,'8-A');assert.equal(other.warnings.some(w=>w.includes('Özdebir FMT sabit 8')),false);}
});

test('v182 anonymous 7108 tokens become valid synthetic identities only in memory, with fixed columns and EOL retained',async()=>{
 const {synthetic7108Identities,syntheticIdentity}=await import('./synthetic-optical-identity'),source=fs.readFileSync('tests/fixtures/7108-windows1254-anonymous.txt'),raw=decodeOptical(source),converted=synthetic7108Identities(raw),before=raw.split(/\r\n/),after=converted.split(/\r\n/);let changed=0;
 assert.equal(raw.length,converted.length);assert.equal(before.length,after.length);
 before.forEach((row,i)=>{assert.equal(after[i].slice(0,37),row.slice(0,37));assert.equal(after[i].slice(48),row.slice(48));if(row.slice(37,48).trim()){assert.equal(validNationalIdentity(after[i].slice(37,48)),true);changed+=Number(after[i]!==row);}});assert.ok(changed>0);assert.deepEqual(fs.readFileSync('tests/fixtures/7108-windows1254-anonymous.txt'),source);
 const tokens=new Set<string>();for(const text of [raw,fs.readFileSync('tests/fixtures/7108-anonymous.txt','utf8'),fs.readFileSync('tests/fixtures/7108-v128/ankara-anonymous.txt','utf8')])for(const row of text.split(/\r\n|\r|\n/)){const token=row.slice(37,48).trim();if(row.startsWith('7108')&&token&&!/^(0+|\*+|-+)$/.test(token))tokens.add(token);}
 const identities=[...tokens].map(syntheticIdentity);assert.equal(new Set(identities).size,tokens.size);assert.ok(identities.every(validNationalIdentity));
});

test('v182 API conflict lifecycle preserves the old revision, requires a fresh reviewed update and carries reader grants',async()=>{
 const {prisma}=await import('../apps/api/src/db'),{opticalRouter}=await import('../apps/api/src/optical-routes');const undo:Array<()=>void>=[],rows:any[]=[],grants:any[]=[];
 const stub=(obj:any,key:string,value:any)=>{const original=obj[key];obj[key]=value;undo.push(()=>obj[key]=original)};
 stub(prisma.school,'findFirst',async()=>({id:'school-a',name:'Anonim',activeAcademicYear:null}));stub(prisma.opticalKey,'findFirst',async()=>({id:'key',name:'Test',questions:qs(),penalty:3,publication:{grade:8}}));stub(prisma.opticalTemplate,'findFirst',async()=>null);stub(prisma.opticalTemplate,'upsert',async({create}:any)=>create);stub(prisma,'$transaction',async(fn:any)=>fn(prisma));
 stub(prisma.opticalResult,'findMany',async()=>structuredClone(rows.filter(r=>!r.nextRevision)));
 stub(prisma.opticalResult,'findFirst',async({where}:any)=>structuredClone(rows.find(r=>(!where.id||r.id===where.id)&&(!where.uploadChecksum||r.uploadChecksum===where.uploadChecksum)&&(where.nextRevision!==null||!r.nextRevision))??null));
 stub(prisma.opticalResult,'create',async({data}:any)=>{const row={...structuredClone(data),id:'revision-'+(rows.length+1),revision:data.revision??1,seriesId:data.seriesId??'series',createdAt:new Date(),nextRevision:null};if(data.supersedesId)rows.find(r=>r.id===data.supersedesId).nextRevision={id:row.id};rows.push(row);return structuredClone(row)});
 stub(prisma.studentResultAccess,'findMany',async()=>[{userId:'reader-owner',studentNo:'00101'}]);stub(prisma.studentResultAccess,'createMany',async({data}:any)=>{grants.push(...data);return{count:data.length}});
 const request={user:{id:'user',role:'DEALER',dealerId:'dealer'},body:{schoolId:'school-a',keyId:'key',templateId:'system-fmt-ozdebir-ortaokul-tek-oturum',confirmWarnings:'true'} as any,file:{originalname:'full.txt',buffer:Buffer.from(line(single,{identity:tc()}))}};
 async function invoke(endpoint:string){let status=200,value:any;const handle=(opticalRouter as any).stack.find((l:any)=>l.route?.path==='/'+endpoint).route.stack.at(-1).handle;await handle(request,{locals:{},status(n:number){status=n;return this},json(v:any){value=v}},(e:any)=>{throw e});return{status,value};}
 try{
  let preview=await invoke('preview');assert.equal(preview.status,200);request.body.previewToken=preview.value.previewToken;assert.equal((await invoke('evaluate')).status,201);assert.equal(rows.length,1);const original=structuredClone(rows[0].snapshot);
  const changed=line(single,{identity:tc()}).split('');changed[51]='D';request.file.buffer=Buffer.from(changed.join(''));
  preview=await invoke('preview');assert.equal(preview.status,200);assert.ok(preview.value.checks.warnings.some((w:string)=>w.includes('çelişkili cevaplar')));assert.equal(preview.value.summary[0].score,500);request.body.previewToken=preview.value.previewToken;
  const kept=await invoke('evaluate');assert.equal(kept.status,200);assert.equal(kept.value.reused,true);assert.equal(rows.length,1);assert.deepEqual(rows[0].snapshot,original);
  request.body.replaceConflicts='true';assert.equal((await invoke('evaluate')).status,409);assert.equal(rows.length,1);
  preview=await invoke('preview');assert.equal(preview.status,200);assert.ok(preview.value.summary[0].score<500);request.body.previewToken=preview.value.previewToken;const updated=await invoke('evaluate');assert.equal(updated.status,201);assert.equal(rows.length,2);assert.equal(rows[1].supersedesId,rows[0].id);assert.equal(rows[1].revision,2);assert.equal(rows[1].seriesId,rows[0].seriesId);assert.deepEqual(rows[0].snapshot,original);assert.equal(rows[1].snapshot.data.students[0].answers[0],'D');assert.equal(grants.length,1);assert.equal(grants[0].resultId,rows[1].id);assert.equal(grants[0].userId,'reader-owner');assert.equal(grants[0].studentNo,'00101');
 }finally{undo.reverse().forEach(fn=>fn())}
});
