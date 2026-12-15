import type {OpticalData,OpticalStudent} from './optical-core';
import {studentNumberKey} from '../lib/student-number';

export const opticalName=(value:string)=>value.toLocaleUpperCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/İ|ı/g,'I').replace(/[^A-Z0-9]/g,'');
export const opticalSchoolCode=(value:string)=>/^\d+$/.test(value.trim())?studentNumberKey(value):opticalName(value);
const nameParts=(value:string)=>value.trim().split(/\s+/).map(opticalName).filter(Boolean);
/** Supporting evidence only: never finds a student by a fuzzy name. */
export function supportingName(a:string,b:string){
 const first=opticalName(a),second=opticalName(b);
 if(!first||!second||first===second)return true;
 const left=nameParts(a),right=nameParts(b);
 // Fixed-width surname/name fields may be reversed or independently truncated.
 if(left.length===right.length&&left.length>1){
  const remaining=[...right];
  if(left.every(part=>{const index=remaining.findIndex(other=>part===other||Math.min(part.length,other.length)>=8&&(part.startsWith(other)||other.startsWith(part)));if(index<0)return false;remaining.splice(index,1);return true;}))return true;
 }
 if(Math.min(first.length,second.length)>=8&&(first.startsWith(second)||second.startsWith(first)))return true;
 if(Math.min(first.length,second.length)<6||Math.abs(first.length-second.length)>1)return false;
 let i=0,j=0,edits=0;
 while(i<first.length&&j<second.length){if(first[i]===second[j]){i++;j++;continue;}if(++edits>1)return false;if(first.length>=second.length)i++;if(second.length>=first.length)j++;}
 return edits+first.length-i+second.length-j<=1;
}
type InstitutionalStudent={id:string;studentNo:string;studentName:string|null;identityHash:string|null};
/** Call only after school authorization, with institution/year-scoped trusted records.
 * Portal hashes are the existing protected link between number and national identity. */
export function resolveInstitutionStudents(data:OpticalData,records:InstitutionalStudent[],schoolId:string,year:string):OpticalData{
 const number=(s:OpticalStudent)=>studentNumberKey(s.studentNo??(s.id.startsWith('tc-')?'':s.id));
 for(const student of data.students){
  const byTc=student.identityHash?records.filter(r=>r.identityHash===student.identityHash):[];
  const byNo=number(student)?records.filter(r=>studentNumberKey(r.studentNo)===number(student)):[];
  const conflict=byTc.length>1||byNo.length>1||byTc.length===1&&byNo.length===1&&byTc[0].id!==byNo[0].id||byNo.some(r=>r.identityHash&&student.identityHash&&r.identityHash!==student.identityHash);
  if(conflict){student.matchingIssue=true;data.warnings.push(`${student.id}: TC ve öğrenci numarası kurum kayıtlarında çelişiyor veya benzersiz değil; manuel eşleştirme gerekli.`);continue;}
  const trusted=byTc[0]??byNo[0];if(!trusted)continue;
  if(student.name&&trusted.studentName&&!supportingName(student.name,trusted.studentName))data.warnings.push(`${student.id}: benzersiz kurum kimliği eşleşti; ad yazımı kurum kaydından farklı, kontrol edin.`);
  student.rosterKey=JSON.stringify([schoolId,year,trusted.id]);
  student.studentNo=trusted.studentNo;student.identityHash??=trusted.identityHash??undefined;
  if(student.id.startsWith('tc-'))student.id=trusted.studentNo;
 }
 return data;
}
/** Review candidates are suggestions only. This function never changes or joins a record. */
export function studentMatchReview(students:OpticalStudent[]){
 const groups=new Map<string,Set<OpticalStudent>>();
 for(const s of students){
  const no=(s.studentNo??s.id).trim(),name=nameParts(s.name).sort().join('|');
  for(const key of [...(name?['name:'+name]:[]),...(!no||/^(?:tc-|row-|r\d+$|[*—-]+$|0+$)/.test(no)?[]:['number:'+s.branch.split('-')[0]+':'+studentNumberKey(no)])]){
   let group=groups.get(key);if(!group){group=new Set();groups.set(key,group);}group.add(s);
  }
 }
 const seen=new Set<string>(),review=[];
 for(const group of groups.values()){
  if(group.size<2)continue;const people=[...group],key=people.map(s=>s.id).sort().join('|');if(seen.has(key))continue;seen.add(key);
  const tokens=new Set(people.flatMap(s=>s.identityHash?[s.identityHash]:[]));
  const reason=tokens.size>1?'Geçerli TC kimlikleri çelişiyor; birleştirme engelli.':people.some(s=>s.matchingIssue)?'Kurum öğrenci bağlantısı çelişiyor; kaynak kayıt kontrolü gerekli.':people.some(s=>s.unverifiedIdentityHash)?'Kimlik alanı doğrulanamadı; kurum listesinden kontrol gerekli.':'Ad veya numara benzerliği tek başına yeterli değil; kurum kaydıyla doğrulayın.';
  review.push({reason,count:people.length,students:people.slice(0,20).map(s=>({studentId:s.id,name:s.name,studentNo:s.studentNo??s.id,branch:s.branch}))});if(review.length>=100)break;
 }
 return review;
}
