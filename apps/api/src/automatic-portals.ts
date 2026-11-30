import {currentAcademicYear} from "../lib/academic-year";
import crypto from "node:crypto";
import type {Prisma} from "@prisma/client";
import {env} from "./config";
import {studentNumberKey} from "./result-identity";
import {withResultSnapshots} from "./result-snapshot-storage";

export const portalCode=()=>crypto.randomBytes(18).toString("base64url");
export const portalHash=(value:string)=>crypto.createHmac("sha256",env.JWT_SECRET).update(`student-portal:${value}`).digest("hex");
export const legacyStudentKey=(s:any)=>portalHash(JSON.stringify([s.identityHash??null,s.studentNo??s.id,s.name.trim().toLocaleUpperCase("tr-TR")]));
const nameKey=(name:string)=>name.trim().toLocaleUpperCase("tr-TR").replace(/\s+/g," ");
export const portalStudentKey=(s:any)=>portalHash(JSON.stringify([studentNumberKey(s.studentNo??s.id),nameKey(s.name??"")]));
export const matchesPortalStudent=(student:any,key:string)=>key===portalStudentKey(student)||key===legacyStudentKey(student);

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
    const number=studentNumberKey(String(student.studentNo??student.id??""));
    if(!number||number==="—"||number.startsWith("tc-")||!student.name?.trim()){warnings.push(`${student.name?.trim()||"Adsız öğrenci"}: geçerli öğrenci numarası ve ad bilgisi eksik; portal hazırlanamadı.`);continue;}
    groups.set(number,[...(groups.get(number)??[]),student]);
  }
  const candidates=await tx.studentPortal.findMany({where:{schoolId:result.schoolId,academicYear}});
  const byNumber=new Map<string,typeof candidates>();
  for(const candidate of candidates){
    const key=studentNumberKey(candidate.studentNo);
    byNumber.set(key,[...(byNumber.get(key)??[]),candidate]);
  }
  for(const [studentNo,students] of groups){
    const student=students[0],key=portalStudentKey(student);
    const matches=byNumber.get(studentNo)??[];
    let portal=matches[0];
    let conflict=students.length!==1||matches.length>1||!!portal?.identityKey&&portal.identityKey!==key||!!portal?.identityHash&&!!student.identityHash&&portal.identityHash!==student.identityHash;
    if(portal&&!portal.identityKey){
      const previous=await tx.studentPortalGrant.findFirst({where:{portalId:portal.id},select:{identityKey:true,resultId:true,studentId:true}});
      if(previous){
        const [old]=await withResultSnapshots(tx,[{id:previous.resultId}]);
        const person=old.snapshot.data.students.find((s:any)=>s.id===previous.studentId);
        conflict||=!person||portalStudentKey(person)!==key||!!person.identityHash&&!!student.identityHash&&person.identityHash!==student.identityHash;
      }
    }
    if(conflict){
      const message=`${studentNo}: kimlik bilgileri çelişiyor. Yalnız bu öğrenci için elle eşleştirmeyi kontrol edin.`;
      await tx.portalMatchIssue.upsert({where:{resultId_studentNo:{resultId:result.id,studentNo}},create:{schoolId:result.schoolId,academicYear,resultId:result.id,studentNo,message},update:{message}});
      warnings.push(message);continue;
    }
    if(!portal)portal=await tx.studentPortal.create({data:{schoolId:result.schoolId,academicYear,studentNo,identityKey:key,identityHash:student.identityHash,studentName:student.name}});
    else if(!portal.identityKey)portal=await tx.studentPortal.update({where:{id:portal.id},data:{identityKey:key,identityHash:student.identityHash,studentName:student.name}});
    if(!portal.identityHash&&student.identityHash)await tx.studentPortal.update({where:{id:portal.id},data:{identityHash:student.identityHash}});
    await tx.studentPortalGrant.upsert({where:{portalId_resultId:{portalId:portal.id,resultId:result.id}},create:{portalId:portal.id,resultId:result.id,studentId:student.id,identityKey:key},update:{studentId:student.id,identityKey:key}});
    await tx.portalMatchIssue.deleteMany({where:{resultId:result.id,studentNo}});
    attached++;
  }
  return {attached,warnings};
}
