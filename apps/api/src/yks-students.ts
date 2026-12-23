import crypto from 'node:crypto';
import {env} from './config';
import {exactStudentNumber,studentNameKey,sameStudentIdentity} from '../lib/student-identity';
import type {YksRow,YksScoredRow} from '../lib/yks-core';
export const normalizeYksName=studentNameKey;
const digest=(v:unknown)=>crypto.createHmac('sha256',env.JWT_SECRET).update('yks-student:'+JSON.stringify(v)).digest('hex');
export function yksStudentToken(s:YksScoredRow,raw:YksRow){
 const identityHash=null;
 const matchToken=exactStudentNumber(s.studentNo)&&normalizeYksName(s.name)?digest(['number-name-v2',exactStudentNumber(s.studentNo),normalizeYksName(s.name)]):null;
 return {identityHash,matchToken};
}
export type ExistingYksStudent={id:string;schoolId:string;identityHash:string|null;matchToken:string|null;name:string;studentNo:string;grade:string;branch:string};
/** Every candidate list must already be scoped to the selected school. No fuzzy/name-only match. */
export function matchYksStudent(s:YksScoredRow,raw:YksRow,candidates:ExistingYksStudent[],schoolId?:string){
 const tokens=yksStudentToken(s,raw);
 if(schoolId)candidates=candidates.filter(v=>v.schoolId===schoolId);
 if(new Set(candidates.map(v=>v.schoolId)).size>1)return {tokens,issue:'Kurum kapsamı belirsiz; otomatik eşleştirme yapılmadı.'};
 if(s.studentId){const selected=candidates.find(v=>v.id===s.studentId);if(!selected)return {tokens,issue:'Seçilen öğrenci bu kurumda bulunamadı.'};if(!sameStudentIdentity(s,selected))return {tokens,issue:'Seçilen öğrencinin numarası ve ad soyadı kaynakla birlikte eşleşmeli; önce açık düzeltme yapın.'};return {tokens,student:selected,manual:true};}
 if(!/^\d+$/.test(exactStudentNumber(s.studentNo))||!normalizeYksName(s.name))return {tokens,issue:'Öğrenci numarası ve ad soyad birlikte gerekli; manuel kontrol edin.'};
 const sameNumber=candidates.filter(v=>exactStudentNumber(v.studentNo)===exactStudentNumber(s.studentNo));
 const matches=sameNumber.filter(v=>sameStudentIdentity(s,v));
 if(sameNumber.length&&!matches.length)return {tokens,issue:'Öğrenci numarası aynı fakat ad soyad farklı; manuel kontrol gerekli.'};
 if(matches.length>1)return {tokens,issue:'Birden fazla kurum öğrencisi eşleşiyor; açık öğrenci seçimi gerekli.'};
 if(!matches.length&&candidates.some(v=>normalizeYksName(v.name)===normalizeYksName(s.name)))return {tokens,issue:'Ad soyad aynı fakat öğrenci numarası farklı; manuel kontrol gerekli.'};
 if(matches.length===1)return {tokens,student:matches[0]};
 return {tokens};
}
