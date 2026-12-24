import {Prisma} from '@prisma/client';
import {prisma} from './db';
import {portalCode,portalHash} from './automatic-portals';
import {sealPortalCode} from './portal-code-vault';
import {SecurityError} from './security-errors';
import type {AuthenticatedRequest} from './auth';
import {managedLinkSchool} from './result-link-routes';

/** Short transactions and one SQL update per bounded batch. A later failure cannot undo a committed batch. */
export async function issueMissingPortalCodes(q:AuthenticatedRequest,input:{schoolId:string;academicYear:string;portalIds?:string[];limit:number}){
 await managedLinkSchool(prisma,q,input.schoolId);
 const items:{portalId:string;studentNo:string;code:string}[]=[],failed:{portalId:string;code:string}[]=[];
 // Stable candidate snapshot; filters are reapplied under the existing year lock.
 const candidates=await prisma.studentPortal.findMany({where:{schoolId:input.schoolId,academicYear:input.academicYear,codeHash:null,disabledAt:null,OR:[{yearProfileId:null},{yearProfile:{archivedAt:null}}],...(input.portalIds?{id:{in:input.portalIds}}:{})},select:{id:true},orderBy:{id:'asc'},take:input.limit});
 for(let start=0;start<candidates.length;start+=100){
  const ids=candidates.slice(start,start+100).map(row=>row.id);
  try{
   const batch=await prisma.$transaction(async tx=>{
    await managedLinkSchool(tx,q,input.schoolId,true);
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'portal-year:'+input.schoolId+':'+input.academicYear}))`;
    const settings=await tx.schoolResultYear.findUnique({where:{schoolId_academicYear:{schoolId:input.schoolId,academicYear:input.academicYear}}});
    if(settings?.closedAt)throw new SecurityError(409,'Bu yılın öğrenci erişimi kapalı.');
    const portals=await tx.studentPortal.findMany({where:{id:{in:ids},schoolId:input.schoolId,academicYear:input.academicYear,codeHash:null,disabledAt:null,OR:[{yearProfileId:null},{yearProfile:{archivedAt:null}}]}});
    const next=portals.map(portal=>{const code=portalCode();return {portal,code,hash:portalHash(code),ciphertext:sealPortalCode(code,portal)}});
    if(next.length){
     await tx.$executeRaw(Prisma.sql`UPDATE "StudentPortal" p SET "codeHash"=v.hash,"codeCiphertext"=v.ciphertext,"updatedAt"=NOW() FROM (VALUES ${Prisma.join(next.map(row=>Prisma.sql`(${row.portal.id},${row.hash},${row.ciphertext})`))}) AS v(id,hash,ciphertext) WHERE p.id=v.id AND p."schoolId"=${input.schoolId} AND p."academicYear"=${input.academicYear} AND p."codeHash" IS NULL AND p."disabledAt" IS NULL`);
     await tx.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'STUDENT_PORTAL_CODES_BATCH',targetType:'School',targetId:input.schoolId,summary:JSON.stringify({academicYear:input.academicYear,issued:next.length})}});
    }
    return next.map(({portal,code})=>({portalId:portal.id,studentNo:portal.studentNo,code}));
   },{maxWait:5000,timeout:15000});
   items.push(...batch);
  }catch(e){
   // Authorization, closed year, unavailable database and encryption configuration are request failures.
   if(e instanceof SecurityError||!['P2002','P2004','P2010','P2028','P2034'].includes(String((e as any)?.code)))throw e;
   failed.push(...ids.map(portalId=>({portalId,code:'BATCH_RETRY_REQUIRED'})));
  }
 }
 const remaining=await prisma.studentPortal.count({where:{schoolId:input.schoolId,academicYear:input.academicYear,codeHash:null,disabledAt:null,OR:[{yearProfileId:null},{yearProfile:{archivedAt:null}}],...(input.portalIds?{id:{in:input.portalIds}}:{})}});
 return {codes:items,created:items.length,processed:candidates.length,failed,remaining,complete:remaining===0};
}
