import {supportingName,opticalSchoolCode} from "./optical-student-matching";
import { canonicalJson } from "./canonical-json";
import { opticalQuestionsSchema,opticalSummary,type OpticalData,type OpticalStudent } from "./optical-core";
import { studentNumberKey } from "./result-identity";
import {lessonIdentity} from "../lib/evaluation-compatibility";
import {keyFingerprint,type Snapshot} from "./optical-review";
export type ResultSnapshot=Snapshot&{deletedAt?:string;mergeSessions?:boolean};
export const isDeleted=(snapshot:unknown)=>!!(snapshot as ResultSnapshot)?.deletedAt;
/** Empty numbers and generated row/TC identifiers are not student numbers. */
const number=(s:OpticalStudent)=>{
 const value=(s.studentNo??s.id).trim();
 if(!value||/^(?:tc-|row-)/.test(value)||/^(?:0+|[*—-]+)$/.test(value))return '';
 return `${s.branch.split('-')[0]}:${studentNumberKey(value)}`;
};
export const snapshotFingerprint=(s:ResultSnapshot)=>s.keyFingerprint??keyFingerprint(s.data.questions,s.penalty);
/** Matching requires compatible institution and reliable identity fields. */
export function compatibleStudent(a:OpticalStudent,b:OpticalStudent){
 if(a.matchingIssue||b.matchingIssue)return false;
 if(a.institutionId&&b.institutionId&&a.institutionId!==b.institutionId)return false;
 if(!(a.institutionId&&a.institutionId===b.institutionId)&&a.school!==b.school)return false;
 if(a.schoolCode&&b.schoolCode&&opticalSchoolCode(a.schoolCode)!==opticalSchoolCode(b.schoolCode))return false;
 if(a.rosterKey&&b.rosterKey&&a.rosterKey!==b.rosterKey)return false;
 if(a.identityHash&&b.identityHash&&a.identityHash!==b.identityHash)return false;
 // Exact physical source evidence also preserves an explicitly reviewed manual repair.
 if(a.sourceRecordKeys?.some(k=>b.sourceRecordKeys?.includes(k)))return true;
 const aToken=a.identityHash??a.unverifiedIdentityHash,bToken=b.identityHash??b.unverifiedIdentityHash;
 if(aToken&&bToken&&aToken!==bToken)return false;
 if(a.identityHash&&b.identityHash)return true;
 if(a.rosterKey&&a.rosterKey===b.rosterKey)return true;
 if(!number(a)||!number(b))return false;
 return number(a)===number(b)&&supportingName(a.name,b.name)&&
  (a.branch===b.branch||a.branch==="Belirtilmedi"||b.branch==="Belirtilmedi"||!a.branch.includes("-")||!b.branch.includes("-"));
}
/** Superset index: always apply the original predicate before accepting a match. */
export function studentMatcher(initial:OpticalStudent[]){
 const records=new Map<string,Set<OpticalStudent>>();
 const rosters=new Map<string,Set<OpticalStudent>>();
 const numbers=new Map<string,Set<OpticalStudent>>(),identities=new Map<string,Set<OpticalStudent>>(),ids=new Map<string,Set<OpticalStudent>>(),order=new Map<OpticalStudent,number>();
 const add=(student:OpticalStudent)=>{if(!order.has(student))order.set(student,order.size);for(const [map,key]of [[numbers,number(student)],[identities,student.identityHash],[ids,student.id],[rosters,student.rosterKey]] as const){if(!key)continue;let bucket=map.get(key);if(!bucket){bucket=new Set();map.set(key,bucket);}bucket.add(student);}for(const key of student.sourceRecordKeys??[]){let bucket=records.get(key);if(!bucket){bucket=new Set();records.set(key,bucket);}bucket.add(student);}};
 initial.forEach(add);
 return {add,matches:(student:OpticalStudent)=>{const no=number(student)?[...(numbers.get(number(student))??[])].filter(s=>(s.institutionId&&student.institutionId?s.institutionId===student.institutionId:s.school===student.school)&&(!s.schoolCode||!student.schoolCode||opticalSchoolCode(s.schoolCode)===opticalSchoolCode(student.schoolCode))):[],tc=student.identityHash?[...(identities.get(student.identityHash)??[])]:[];if(tc.length&&no.some(s=>s.identityHash&&s.identityHash!==student.identityHash))return [];return [...new Set([...(student.sourceRecordKeys??[]).flatMap(k=>[...(records.get(k)??[])]),...(rosters.get(student.rosterKey??"")??[]),...(numbers.get(number(student))??[]),...(student.identityHash?identities.get(student.identityHash)??[]:[])])].sort((a,b)=>order.get(a)!-order.get(b)!).filter(s=>compatibleStudent(s,student));},hasNumber:(student:OpticalStudent)=>
   // Preserve legacy missing-number review diagnostics without indexing the empty key.
   (!(student.studentNo??student.id).trim()&&initial.some(s=>!(s.studentNo??s.id).trim()&&s.branch.split('-')[0]===student.branch.split('-')[0]))||[...(rosters.get(student.rosterKey??"")??[]),...(numbers.get(number(student))??[])].some(s=>!!number(student)&&number(s)===number(student)),hasId:(id:string)=>[...(ids.get(id)??[])].some(s=>s.id===id)};
}
/** Pick complete session records, including their blanks and booklet; never mix lessons in one session. */
export function mergeStudentData(previous:OpticalData,next:OpticalData,replaceStudent?:(student:OpticalStudent)=>boolean):OpticalData{
 const beforeQuestions=opticalQuestionsSchema.parse(previous.questions),afterQuestions=opticalQuestionsSchema.parse(next.questions);
 const withoutScore=(rows:typeof beforeQuestions)=>rows.map(({weight,scoreBase,...q})=>q);
 const generalUpgrade=!!next.generalScoreGrade&&beforeQuestions.every(q=>q.weight===null&&q.scoreBase===undefined)&&canonicalJson(withoutScore(beforeQuestions))===canonicalJson(withoutScore(afterQuestions));
 if(canonicalJson(beforeQuestions)!==canonicalJson(afterQuestions)&&!generalUpgrade)throw new Error("Oturumların cevap anahtarları farklı. Aynı anahtarla yeniden yükleyin.");
 const students=structuredClone(previous.students),mergeWarnings=[...previous.warnings,...next.warnings];
 const matcher=studentMatcher(students);
 let duplicateRecords=0;
 for(const sourceStudent of next.students){
  const incoming=structuredClone(sourceStudent);
  const matches=incoming.separateSession?[]:matcher.matches(incoming).filter(s=>!s.separateSession);
  const old=matches.length===1?matches[0]:undefined;
  if(!old){
   if(matches.length>1||matcher.hasNumber(incoming))mergeWarnings.push(`${incoming.studentNo??incoming.id}: aynı numarada kimlik çelişkisi / belirsiz eşleşme; kayıt ayrı tutuldu.`);
   const copy=structuredClone(incoming);copy.sourceLines=copy.sourceLines.map(l=>l+previous.lineCount);
   if(matcher.hasId(copy.id)){if(!copy.id.startsWith("tc-")&&!copy.id.startsWith("row-"))copy.studentNo??=copy.id;copy.id=`${copy.id}-R${students.length+1}`;}students.push(copy);matcher.add(copy);continue;
  }
  // A lone 7108/8050 row may contain real blank fields. Only complementary reads of
  // the same matched student establish split sessions across separate uploads.
  const narrow=(s:OpticalStudent)=>{const group=s.provisionalSession;if(!group)return;const lessons=previous.questions.map(q=>q.lesson).filter(l=>["MATEMATIK","FEN"].includes(lessonIdentity(l))===(group==="numeric"));const present=new Set(lessons);const record=s.sessions?.single;if(!record)return;s.sessions={[group]:{...record,lessons:[...present]}};s.booklets=Object.fromEntries(Object.entries(s.booklets).filter(([l])=>present.has(l)));s.answers=s.answers.map((a,i)=>present.has(previous.questions[i].lesson)?a:"");s.missingLessons=[...new Set(previous.questions.map(q=>q.lesson))].filter(l=>!present.has(l));delete s.provisionalSession;};
  const opposite=(s:OpticalStudent)=>s.provisionalSession==="numeric"?"verbal":"numeric";
  if(old.provisionalSession&&(incoming.provisionalSession===opposite(old)||incoming.sessions?.[opposite(old)]))narrow(old);
  if(incoming.provisionalSession&&old.sessions?.[opposite(incoming)])narrow(incoming);
  if(old.id.startsWith("tc-")&&!incoming.id.startsWith("tc-")){old.id=incoming.id;old.studentNo=incoming.studentNo;}
  if(incoming.institutionId)old.institutionId??=incoming.institutionId;if(incoming.rosterKey)old.rosterKey??=incoming.rosterKey;old.name||=incoming.name;if(old.branch==="Belirtilmedi"||!old.branch.includes("-")&&incoming.branch.startsWith(old.branch+"-"))old.branch=incoming.branch;
  if(old.sourceRecordKeys?.length||incoming.sourceRecordKeys?.length)old.sourceRecordKeys=[...new Set([...(old.sourceRecordKeys??[]),...(incoming.sourceRecordKeys??[])])];
  old.identityHash??=incoming.identityHash;old.identityEncrypted??=incoming.identityEncrypted;old.schoolCode??=incoming.schoolCode;matcher.add(old);
  const groups=incoming.sessions??Object.fromEntries(Object.keys(incoming.booklets).map(l=>[l,{lessons:[l],marks:previous.questions.reduce((n,q,i)=>n+(q.lesson===l&&incoming.answers[i]?1:0),0),sourceLine:incoming.sourceLines[0]}]));
  const current=old.sessions??Object.fromEntries(Object.keys(old.booklets).map(l=>[l,{lessons:[l],marks:previous.questions.reduce((n,q,i)=>n+(q.lesson===l&&old.answers[i]?1:0),0),sourceLine:old.sourceLines[0]}]));
  for(const [session,record]of Object.entries(groups)){
   const allLessons=[...new Set(previous.questions.map(q=>q.lesson))];
   const stableSession=record.lessons.length===allLessons.length?'single':record.lessons.every(l=>['MATEMATIK','FEN'].includes(lessonIdentity(l)))?'numeric':record.lessons.every(l=>!['MATEMATIK','FEN'].includes(lessonIdentity(l)))?'verbal':'lessons:'+record.lessons.map(lessonIdentity).sort().join('|');
   const overlapping=Object.entries(current).filter(([,r])=>r.lessons.some(l=>record.lessons.includes(l)));
   if(overlapping.length){
    duplicateRecords++;
    const overlapLessons=new Set(overlapping.flatMap(([,r])=>r.lessons));
    const conflict=previous.questions.some((q,i)=>overlapLessons.has(q.lesson)&&record.lessons.includes(q.lesson)&&old.answers[i]!==incoming.answers[i]);
    const replace=replaceStudent?.(incoming)===true;
    if(conflict&&!replace){mergeWarnings.push(`${incoming.studentNo??incoming.id}: çelişkili cevaplar: ${record.lessons.filter(l=>overlapLessons.has(l)).join(', ')}. Mevcut cevaplar korundu; kontrollü yeniden yükleme ile güncelleyin.`);continue;}
    if(conflict)mergeWarnings.push(`${incoming.studentNo??incoming.id}: onaylı yeniden yüklemede çakışan derslerin cevapları güncellendi; önceki sürüm geçmişte korunur.`);
    if(!conflict&&record.lessons.every(l=>overlapLessons.has(l))){mergeWarnings.push(`${incoming.studentNo??incoming.id}: aynı oturum tekrarında aynı kanonik cevaplar doğrulandı; mevcut bütün kayıt korundu.`);continue;}
   }
   // Preserve other lessons when an explicitly reviewed update overlaps one session.
   for(const [k,r]of overlapping){
    const retained=r.lessons.filter(l=>!record.lessons.includes(l));
    if(retained.length)current[k]={...r,lessons:retained};else delete current[k];
   }
   for(const lesson of record.lessons){previous.questions.forEach((q,i)=>{if(q.lesson===lesson)old.answers[i]=incoming.answers[i];});old.booklets[lesson]=incoming.booklets[lesson];}
   current[stableSession]={...record,sourceLine:record.sourceLine+previous.lineCount};
  }
  old.sessions=current;old.missingLessons=[...new Set(previous.questions.map(q=>q.lesson))].filter(l=>!old.booklets[l]);
  old.identityMarks=Object.values(current).reduce((n,r)=>n+r.marks,0);
  old.recordBooklets=[...new Set([...Object.values(old.booklets)])];old.sourceLines.push(...incoming.sourceLines.map(l=>l+previous.lineCount));
 }
 const missingWarnings=students.flatMap(s=>s.missingLessons?.length?[`${s.studentNo??s.id}: eksik oturum / okunamayan dersler: ${s.missingLessons.join(", ")}; puan hesaplanmadı.`]:[]);
 const warnings=[...new Set([...mergeWarnings.filter(w=>!w.includes("eksik oturum / okunamayan dersler:")),...missingWarnings])];
 const diagnostics={rejectedLines:[...(previous.diagnostics?.rejectedLines??[]),...(next.diagnostics?.rejectedLines??[]).map(r=>({...r,line:r.line+previous.lineCount}))],duplicateRecords:(previous.diagnostics?.duplicateRecords??0)+(next.diagnostics?.duplicateRecords??0)+duplicateRecords,
 missingVerbal:students.filter(s=>s.missingLessons?.some(l=>!["MATEMATIK","FEN"].includes(lessonIdentity(l)))).length,missingNumeric:students.filter(s=>s.missingLessons?.some(l=>["MATEMATIK","FEN"].includes(lessonIdentity(l)))).length};
 return {...next,students,lineCount:previous.lineCount+next.lineCount,warnings,diagnostics,status:!students.length?"failed":warnings.length?"completed_with_warnings":"completed"};
}
/** Normalize legacy duplicate rows before a new upload is persisted. */
export function reconcileStudentData(data:OpticalData){return mergeStudentData({...data,students:[],lineCount:0,warnings:[],diagnostics:undefined},data);}
export function aggregateResults(rows:Array<{id:string;schoolId:string;snapshot:unknown;createdAt:Date;keyId?:string}>){
  if(new Set(rows.map(r=>r.schoolId)).size>1||new Set(rows.flatMap(r=>r.keyId?[r.keyId]:[])).size>1)throw Error("Farklı kurum veya sınavların sonuçları birleştirilemez.");
  const active=rows.filter(r=>!isDeleted(r.snapshot)).sort((a,b)=>+new Date(a.createdAt)-+new Date(b.createdAt));if(!active.length)return null;
  const latest=active.at(-1)!,base=latest.snapshot as ResultSnapshot;
  let data:OpticalData|undefined;
  for(const row of active){const snapshot=row.snapshot as ResultSnapshot;
    if(snapshotFingerprint(snapshot)!==snapshotFingerprint(base))throw new Error("Aynı sınavın yüklemeleri farklı cevap anahtarları kullanıyor. Önce güncel anahtarla tekrar değerlendirin.");
    const normalized=structuredClone(snapshot.data);for(const student of normalized.students){student.institutionId=row.schoolId;delete student.separateSession;}
    // Separate imports remain immutable in storage; exam-level views merge the same person's sessions.
    const empty={...normalized,students:[],lineCount:0,warnings:[],diagnostics:undefined};
    data=data?mergeStudentData(data,normalized):mergeStudentData(empty,normalized);
  }
  data={...data!,students:data!.students.map((s,i)=>({...s,studentNo:(s.studentNo??s.id).startsWith("tc-")?"—":s.studentNo??s.id,id:`r${i+1}`}))};
  const sourceStudents=active.reduce((n,r)=>n+(r.snapshot as ResultSnapshot).data.students.length,0);
  let offset=0;const spans=active.flatMap(row=>{const part=(row.snapshot as ResultSnapshot).data;const rows=part.students.map(s=>s.sourceLines.map(line=>line+offset));offset+=part.lineCount;return rows;});
  const mergedStudents=data.students.flatMap(s=>{const lines=new Set(s.sourceLines),sources=spans.filter(span=>span.some(line=>lines.has(line))).length;return sources>1?[{studentId:s.id,name:s.name,sourceRecords:sources,missingLessons:s.missingLessons??[]}]:[];});
  const reconciliation={mergedStudents,sourceStudents,students:data.students.length,mergedRecords:sourceStudents-data.students.length,complete:data.students.filter(s=>!s.missingLessons?.length).length,incomplete:data.students.filter(s=>s.missingLessons?.length).length};
  return {...base,reconciliation,keyFingerprint:snapshotFingerprint(base),data,summary:opticalSummary(data,base.penalty),sourceResultIds:active.map(r=>r.id),schoolId:latest.schoolId};
}
export function safeSnapshot<T extends {data:OpticalData}>(snapshot:T){return {...snapshot,data:{...snapshot.data,students:snapshot.data.students.map(({identityHash,identityEncrypted,unverifiedIdentityHash,rosterKey,sourceRecordKeys,...student})=>({...student,...(/^\d{11}$/.test(student.studentNo??student.id)?{studentNo:"***********"}:{}),hasIdentity:!!identityEncrypted}))}};}
