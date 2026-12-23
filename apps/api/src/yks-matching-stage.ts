import crypto from 'node:crypto';
import type {YksRow,YksScoredRow} from '../lib/yks-core';
import {exactStudentNumber,studentNameKey} from '../lib/student-identity';
import {matchYksStudent,type ExistingYksStudent} from './yks-students';

/** An index only narrows candidates; the original exact identity predicate still
 * decides every match, including conflicting numbers and names. */
function candidateIndex(candidates:ExistingYksStudent[],schoolId:string){
 const numbers=new Map<string,ExistingYksStudent[]>(),names=new Map<string,ExistingYksStudent[]>(),ids=new Map<string,ExistingYksStudent>();
 const add=(person:ExistingYksStudent)=>{if(person.schoolId!==schoolId)return;ids.set(person.id,person);for(const [map,key]of [[numbers,exactStudentNumber(person.studentNo)],[names,studentNameKey(person.name)]] as const){const rows=map.get(key)??[];rows.push(person);map.set(key,rows);}};candidates.forEach(add);
 return {add,forStudent:(student:YksScoredRow)=>student.studentId?(ids.has(student.studentId)?[ids.get(student.studentId)!]:[]):[...new Map([...(numbers.get(exactStudentNumber(student.studentNo))??[]),...(names.get(studentNameKey(student.name))??[])].map(person=>[person.id,person])).values()]};
}
/** Identity failures never become academic errors. Caller IDs still require the
 * complete school/number/name identity; TC and phone are never candidates. */
export function previewYksMatching(students:YksScoredRow[],rows:YksRow[],candidates:ExistingYksStudent[]|null,schoolId:string){
 const index=candidates?candidateIndex(candidates,schoolId):null;
 for(const student of students){
  if(student.held||student.issues.length)continue;
  if(!index){delete student.studentId;student.matching={status:'unavailable',reason:'Öğrenci eşleştirmesi şu anda kullanılamıyor; değerlendirme ve karne işlemleri devam edebilir.'};continue;}
  const match=matchYksStudent(student,rows[student.line-1],index.forStudent(student),schoolId);delete student.studentId;
  if(match.issue)student.matching={status:'review',reason:match.issue};else if(match.student){student.studentId=match.student.id;student.matching={status:'matched'};}else student.matching={status:'new'};
 }
}
/** The caller holds the school lock. A savepoint contains all optional writes;
 * failure to recover a broken connection still aborts the academic transaction. */
export async function persistYksMatching(tx:any,students:YksScoredRow[],rows:YksRow[],schoolId:string){
 const fresh=new Set<string>();await tx.$executeRawUnsafe('SAVEPOINT yks_identity_stage');
 try{
  const candidates:ExistingYksStudent[]=await tx.yksStudent.findMany({where:{schoolId}});previewYksMatching(students,rows,candidates,schoolId);const index=candidateIndex(candidates,schoolId),additions:ExistingYksStudent[]=[];
  for(const student of students){
   if(student.held||student.issues.length||student.matching?.status!=='new')continue;
   const match=matchYksStudent(student,rows[student.line-1],index.forStudent(student),schoolId);if(match.issue){student.matching={status:'review',reason:match.issue};continue;}
   const person=match.student??{id:crypto.randomUUID(),schoolId,...match.tokens,name:student.name,studentNo:student.studentNo,grade:student.grade,branch:student.branch};
   if(!match.student){additions.push(person);index.add(person);fresh.add(person.id);}student.studentId=person.id;student.matching={status:match.student?'matched':'new'};
  }
  for(let start=0;start<additions.length;start+=250)await tx.yksStudent.createMany({data:additions.slice(start,start+250)});
  await tx.$executeRawUnsafe('RELEASE SAVEPOINT yks_identity_stage');return {fresh:fresh.size+students.filter(s=>!s.held&&!s.issues.length&&s.matching?.status==='review').length,freshStudentIds:[...fresh],unavailable:false};
 }catch{
  await tx.$executeRawUnsafe('ROLLBACK TO SAVEPOINT yks_identity_stage');await tx.$executeRawUnsafe('RELEASE SAVEPOINT yks_identity_stage');previewYksMatching(students,rows,null,schoolId);return {fresh:students.filter(s=>!s.held&&!s.issues.length).length,freshStudentIds:[],unavailable:true};
 }
}
