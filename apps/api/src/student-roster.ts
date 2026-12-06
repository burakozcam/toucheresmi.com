import {Prisma} from '@prisma/client';
import {currentAcademicYear} from '../lib/academic-year';
import {SecurityError} from './security-errors';
import type {z} from 'zod';
import type {rosterRow} from './digital-exam-core';
export type RosterRow=z.infer<typeof rosterRow>;
export const rosterName=(value:string)=>value.trim().replace(/\s+/g,' ').toLocaleUpperCase('tr-TR');
export function rosterYear(school:{activeAcademicYear?:string|null},value?:unknown){
 const year=value===undefined?school.activeAcademicYear??currentAcademicYear():String(value);
 if(year!=='legacy'&&!/^20\d{2}-20\d{2}$/.test(year))throw new SecurityError(400,'Geçerli akademik yıl seçin.');
 if(year!=='legacy'&&Number(year.slice(5))!==Number(year.slice(0,4))+1)throw new SecurityError(400,'Akademik yıl ardışık iki yıl olmalı.');return year;
}
export type EvaluatedPerson={studentNo:string;name:string;branch:string;identityHash:string|null;schoolCode:string|null;resultId:string;studentId:string};
/** Only scoped identity metadata crosses the DB boundary; no answer arrays or plaintext identities. */
export async function evaluatedPeople(db:any,schoolId:string,year:string):Promise<EvaluatedPerson[]>{
 const rows=await db.$queryRaw(Prisma.sql`SELECT COALESCE(p->>'studentNo',p->>'id') AS "studentNo",p->>'name' AS name,p->>'branch' AS branch,p->>'identityHash' AS "identityHash",p->>'schoolCode' AS "schoolCode",r.id AS "resultId",p->>'id' AS "studentId"
 FROM "OpticalResult" r CROSS JOIN LATERAL (SELECT CASE WHEN jsonb_typeof(r.snapshot)='string' AND pg_input_is_valid(r.snapshot #>> '{}','jsonb') THEN (r.snapshot #>> '{}')::jsonb ELSE r.snapshot END AS doc) d CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(d.doc->'data'->'students')='array' THEN d.doc->'data'->'students' ELSE '[]'::jsonb END) p
 WHERE r."schoolId"=${schoolId} AND COALESCE(r."academicYear",'legacy')=${year} AND d.doc->>'deletedAt' IS NULL AND NOT EXISTS(SELECT 1 FROM "OpticalResult" n WHERE n."supersedesId"=r.id)
 ORDER BY r."createdAt" DESC LIMIT 5001`) as EvaluatedPerson[];
 if(rows.length>5000)throw new SecurityError(422,'Bu dönemde 5.000 kaynak öğrenci kaydı sınırı aşıldı. Kaynak kapsamını kurum yöneticisiyle daraltın.');
 return rows.map(r=>({...r,studentNo:r.studentNo?.trim()??'',name:r.name?.trim()??'',branch:r.branch??''})).filter(r=>r.studentNo&&!r.studentNo.startsWith('tc-')&&r.studentNo!=='—');
}
export function rosterDecision(row:RosterRow,people:EvaluatedPerson[],enrollments:any[],legacy:any[]=[],schoolCode?:string|null){
 const name=rosterName(`${row.firstName} ${row.lastName}`),sources=people.filter(p=>p.studentNo===row.studentNo),existing=enrollments.filter(e=>e.studentNo===row.studentNo);
 const issue=(message:string)=>({status:'review' as const,message,sources,existing:undefined});
 if(sources.some(p=>rosterName(p.name)!==name)||new Set(sources.map(p=>p.identityHash).filter(Boolean)).size>1)return issue('Aynı kurum ve dönemde bu numaranın kimlik bilgileri çelişiyor. Otomatik birleştirme yapılmadı.');
 if(schoolCode&&sources.some(p=>p.schoolCode?.trim()&&p.schoolCode.trim()!==schoolCode.trim()))return issue('TXT okul kodu seçilen kurumun koduyla çelişiyor.');
 if(existing.length>1||existing.some(e=>rosterName(`${e.user.firstName} ${e.user.lastName}`)!==name))return issue('Mevcut öğrenci adı bu numarayla eşleşmiyor.');
 if(!existing.length&&legacy.some(e=>e.studentNo===row.studentNo))return issue('Bu numaranın dönemi bilinmeyen eski kaydı var. Eski kaydı dönem seçicisinden inceleyin; otomatik birleştirme yapılmadı.');
 const numeric=(v:string)=>/^\d+$/.test(v)?v.replace(/^0+(?=\d)/,''):null;
 if(!existing.length&&!sources.length&&numeric(row.studentNo)&&[...people,...enrollments].some(p=>p.studentNo!==row.studentNo&&numeric(p.studentNo)===numeric(row.studentNo)))return issue('Numaranın başındaki sıfırlar kaynak kayıtla farklı. Excel hücresini metin olarak düzeltin; sıfır tahmin edilmedi.');
 return {status:existing[0]?'existing' as const:sources.length?'matched' as const:'new' as const,message:'',sources,existing:existing[0]};
}
export async function rosterContext(db:any,school:any,year:string){
 const [people,enrollments,legacy]=await Promise.all([evaluatedPeople(db,school.id,year),db.studentEnrollment.findMany({where:{schoolId:school.id,academicYear:year},include:{user:{select:{id:true,firstName:true,lastName:true,email:true,active:true}}}}),year==='legacy'?[]:db.studentEnrollment.findMany({where:{schoolId:school.id,academicYear:'legacy'},include:{user:{select:{firstName:true,lastName:true}}}})]);
 return {people,enrollments,legacy,decide:(row:RosterRow)=>rosterDecision(row,people,enrollments,legacy,school.code)};
}
export async function linkEvaluatedStudent(db:any,schoolId:string,year:string,entry:{id:string;userId:string;studentNo:string},sources:EvaluatedPerson[]){
 // A portal with the same number but a conflicting name/hash is never stolen.
 if(!sources.length)return;
 const portals=await db.studentPortal.findMany({where:{schoolId,academicYear:year,OR:[{studentNo:entry.studentNo},{grants:{some:{OR:sources.map(s=>({resultId:s.resultId,studentId:s.studentId}))}}}]}});
 const sourceNames=new Set(sources.map(s=>rosterName(s.name))),hashes=new Set(sources.map(s=>s.identityHash).filter(Boolean));
 for(const portal of portals){if(portal.enrollmentId&&portal.enrollmentId!==entry.id||portal.studentName&&!sourceNames.has(rosterName(portal.studentName))||portal.identityHash&&hashes.size&&!hashes.has(portal.identityHash))throw new SecurityError(409,'Öğrenci portalı kimliği çelişiyor; erişimler değiştirilmedi.');}
 for(const source of sources)await db.studentResultAccess.upsert({where:{userId_resultId_studentNo:{userId:entry.userId,resultId:source.resultId,studentNo:source.studentId}},create:{userId:entry.userId,resultId:source.resultId,studentNo:source.studentId,studentName:source.name},update:{}});
 if(sources.length)await db.studentPortal.updateMany({where:{id:{in:portals.map((p:any)=>p.id)},schoolId,academicYear:year},data:{enrollmentId:entry.id}});
}
