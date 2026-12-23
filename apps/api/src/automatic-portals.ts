import {initializeResultLinks} from './result-student-links';
import {currentAcademicYear} from "../lib/academic-year";
import crypto from "node:crypto";
import type {Prisma} from "@prisma/client";
import {env} from "./config";
import {studentNumberKey} from "./result-identity";
import {exactStudentNumber,studentNameKey,sameStudentIdentity} from '../lib/student-identity';
import {withResultSnapshots} from "./result-snapshot-storage";

export const portalCode=()=>crypto.randomBytes(18).toString("base64url");
export const portalHash=(value:string)=>crypto.createHmac("sha256",env.JWT_SECRET).update(`student-portal:${value}`).digest("hex");
export const legacyStudentKey=(s:any)=>portalHash(JSON.stringify([s.identityHash??null,s.studentNo??s.id,s.name.trim().toLocaleUpperCase("tr-TR")]));
const nameKey=(name:string)=>name.trim().toLocaleUpperCase("tr-TR").replace(/\s+/g," ");
export const portalStudentKey=(s:any)=>portalHash(JSON.stringify([exactStudentNumber(s.studentNo??s.id),studentNameKey(s.name??"")]));
export const matchesPortalStudent=(student:any,key:string)=>key===portalStudentKey(student);

/** Optional portal work is isolated from the already valid academic result.
 * A broken connection cannot recover a savepoint and still fails the save. */
export async function attachResultPortalsSafely(tx:Prisma.TransactionClient,result:{id:string;schoolId:string;academicYear?:string|null},snapshot:any,selectedYear?:string){
  await tx.$executeRaw`SAVEPOINT optical_identity_stage`;
  try{
    const status=await attachResultPortals(tx,result,snapshot,selectedYear);
    const source=await tx.opticalResult.findUnique({where:{id:result.id},select:{id:true,seriesId:true,schoolId:true,academicYear:true,createdById:true}});if(source)await initializeResultLinks(tx,{kind:'LGS',sourceId:source.seriesId,schoolId:source.schoolId,academicYear:source.academicYear??'legacy'},snapshot.data.students,source.createdById);
    await tx.$executeRaw`RELEASE SAVEPOINT optical_identity_stage`;
    return status;
  }catch{
    await tx.$executeRaw`ROLLBACK TO SAVEPOINT optical_identity_stage`;
    await tx.$executeRaw`RELEASE SAVEPOINT optical_identity_stage`;
    return {attached:0,warnings:['Öğrenci bağlantısı hazırlanamadı. Değerlendirme kaydedildi; yetkili kullanıcı karne ve kurum raporu alabilir. Eşleştirmeyi daha sonra inceleyin.']};
  }
}

/** Runs inside the result transaction. A single identity conflict never blocks other pupils. */
export async function attachResultPortals(tx:Prisma.TransactionClient,result:{id:string;schoolId:string;academicYear?:string|null},snapshot:any,selectedYear?:string){
  const school=await tx.school.findUniqueOrThrow({where:{id:result.schoolId},select:{activeAcademicYear:true}});
  const academicYear=selectedYear??result.academicYear??school.activeAcademicYear??currentAcademicYear();
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"portal-year:"+result.schoolId+":"+academicYear}))`;
  const settings=await tx.schoolResultYear.upsert({where:{schoolId_academicYear:{schoolId:result.schoolId,academicYear}},create:{schoolId:result.schoolId,academicYear},update:{}});
  await tx.opticalResult.update({where:{id:result.id},data:{academicYear}});
  if(settings.closedAt)return {attached:0,warnings:[`${academicYear} öğrenci erişimi kapalı.`]};
  let attached=0;
  const warnings:string[]=[];
  const groups=new Map<string,any[]>();
  for(const student of snapshot.data.students){
    const number=exactStudentNumber(String(student.studentNo??student.id??""));
    if(!/^\d+$/.test(number)||!student.name?.trim()){warnings.push(`${student.name?.trim()||"Adsız öğrenci"}: geçerli öğrenci numarası ve ad bilgisi eksik; portal hazırlanamadı.`);continue;}
    groups.set(number,[...(groups.get(number)??[]),student]);
  }
  const candidates=await tx.studentPortal.findMany({where:{schoolId:result.schoolId,academicYear}});
  const byNumber=new Map<string,typeof candidates>();
  for(const candidate of candidates){
    const key=exactStudentNumber(candidate.studentNo);
    byNumber.set(key,[...(byNumber.get(key)??[]),candidate]);
  }
  for(const [studentNo,students] of groups){
    const student=students[0],key=portalStudentKey(student);
    const matches=byNumber.get(studentNo)??[];
    let portal=matches[0];
    let conflict=students.length!==1||matches.length>1||!!portal&&!sameStudentIdentity({studentNo,name:student.name},{studentNo:portal.studentNo,name:portal.studentName});
    if(portal&&!portal.identityKey){
      const previous=await tx.studentPortalGrant.findFirst({where:{portalId:portal.id},select:{identityKey:true,resultId:true,studentId:true}});
      if(previous){
        const [old]=await withResultSnapshots(tx,[{id:previous.resultId}]);
        const person=old.snapshot.data.students.find((s:any)=>s.id===previous.studentId);
        conflict||=!person||!sameStudentIdentity({studentNo,name:student.name},{studentNo:person.studentNo??person.id,name:person.name});
      }
    }
    if(conflict){
      const message=`${studentNo}: kimlik bilgileri çelişiyor. Yalnız bu öğrenci için elle eşleştirmeyi kontrol edin.`;
      await tx.portalMatchIssue.upsert({where:{resultId_studentNo:{resultId:result.id,studentNo}},create:{schoolId:result.schoolId,academicYear,resultId:result.id,studentNo,message},update:{message}});
      warnings.push(message);continue;
    }
    if(!portal)portal=await tx.studentPortal.create({data:{schoolId:result.schoolId,academicYear,studentNo,identityKey:key,studentName:student.name}});
    else if(!portal.identityKey)portal=await tx.studentPortal.update({where:{id:portal.id},data:{identityKey:key,studentName:student.name}});
    await tx.studentPortalGrant.upsert({where:{portalId_resultId:{portalId:portal.id,resultId:result.id}},create:{portalId:portal.id,resultId:result.id,studentId:student.id,identityKey:key},update:{studentId:student.id,identityKey:key}});
    await tx.portalMatchIssue.deleteMany({where:{resultId:result.id,studentNo}});
    attached++;
  }
  return {attached,warnings};
}
