import type {OpticalData,OpticalStudent} from './optical-core';
import {studentNumberKey} from '../lib/student-number';

export const opticalName=(value:string)=>value.toLocaleUpperCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/İ|ı/g,'I').replace(/[^A-Z0-9]/g,'');
/** Supporting evidence only: never finds a student by a fuzzy name. */
export function supportingName(a:string,b:string){
 const first=opticalName(a),second=opticalName(b);
 if(!first||!second||first===second)return true;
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
