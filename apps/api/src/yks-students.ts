import crypto from 'node:crypto';
import {env} from './config';
import type {YksRow,YksScoredRow} from '../lib/yks-core';
export const normalizeYksName=(v:string)=>v.normalize('NFC').trim().toLocaleUpperCase('tr-TR').replace(/\s+/g,' ');
const digest=(v:unknown)=>crypto.createHmac('sha256',env.JWT_SECRET).update('yks-student:'+JSON.stringify(v)).digest('hex');
const number=(v:string)=>v.replace(/^0+(?=\d)/,'');
export function yksStudentToken(s:YksScoredRow,raw:YksRow){
 const identityHash=s.identityKind==='national'?digest(['identity',raw.identityOrPhone]):null;
 const matchToken=identityHash?digest(['national',identityHash]):s.studentNo?digest(['number',number(s.studentNo),normalizeYksName(s.name),s.grade,s.branch]):null;
 return {identityHash,matchToken};
}
export type ExistingYksStudent={id:string;schoolId:string;identityHash:string|null;matchToken:string|null;name:string;studentNo:string;grade:string;branch:string};
/** Every candidate list must already be scoped to the selected school. No fuzzy/name-only match. */
export function matchYksStudent(s:YksScoredRow,raw:YksRow,candidates:ExistingYksStudent[]){
 const tokens=yksStudentToken(s,raw),name=normalizeYksName(s.name),same=(v:ExistingYksStudent)=>normalizeYksName(v.name)===name&&v.grade===s.grade&&v.branch===s.branch&&(!v.studentNo||!s.studentNo||number(v.studentNo)===number(s.studentNo));
 if(s.studentId){const selected=candidates.find(v=>v.id===s.studentId);if(!selected)return {tokens,issue:'Seçilen öğrenci bu kurumda bulunamadı.'};return {tokens,student:selected,manual:true};}
 const matches=tokens.identityHash?candidates.filter(v=>v.identityHash===tokens.identityHash):s.studentNo?candidates.filter(v=>number(v.studentNo)===number(s.studentNo)):[];
 if(matches.length>1)return {tokens,issue:'Birden fazla kurum öğrencisi eşleşiyor; açık öğrenci seçimi gerekli.'};
 if(matches.length===1){if(!same(matches[0]))return {tokens,issue:'Kurum öğrenci kaydında ad/numara/sınıf/şube çelişkisi var; açık seçim gerekli.'};return {tokens,student:matches[0]};}
 return {tokens};
}
