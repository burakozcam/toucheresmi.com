import express from 'express';
import {batchYear,overlayResultRows} from './result-student-links';
import {SecurityError} from './security-errors';
import {yks129} from '../lib/yks-format';
import {YKS_ENGINE_VERSION} from '../lib/yks-core';
import {Prisma} from '@prisma/client';
import {z} from 'zod';
import {prisma} from './db';
import {studentYksPortals,authorizedYksStudentGrant} from './yks-student-access';
import {reportContext} from './yks-routes';
import {yksStudentReport,yksReportPdf} from './yks-report';
import {academicDevelopment,academicSignature} from '../lib/academic-development';
import {sameStudentIdentity} from '../lib/student-identity';
import {RequestLimiter} from './rate-limit';
import {acquireCpuLease} from './resource-admission';
import type {AuthenticatedRequest} from './auth';
export const yksStudentRouter=express.Router();
const wrap=(fn:(q:AuthenticatedRequest,r:express.Response)=>Promise<unknown>):express.RequestHandler=>async(q,r,n)=>{try{r.setHeader('Cache-Control','private, no-store');r.setHeader('X-Robots-Tag','noindex, nofollow');await fn(q as AuthenticatedRequest,r);}catch(e){if(e instanceof z.ZodError){r.status(400).json({error:'Sınav türü, tarih ve karşılaştırma aralığını kontrol edin.'});return;}n(e);}};
const filter=z.object({examType:z.enum(['TYT','AYT','YDT','LISE_GENEL']).optional(),from:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),to:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),limit:z.coerce.number().pipe(z.union([z.literal(3),z.literal(5),z.literal(10)])).default(5)}).strict();
async function records(q:AuthenticatedRequest){
 const input=filter.parse(q.query),portals=await studentYksPortals(q);if(!portals.length)return {items:[],input,truncated:false};
 const {examDateBounds}=await import('../lib/exam-date-filter');const bounds=examDateBounds({dateFrom:input.from,dateTo:input.to});
 const rows=await prisma.$queryRaw<any[]>(Prisma.sql`SELECT g.id,g."portalId",g."portalVersion",g."studentId",g."evaluationId",b."createdAt",b.id AS "batchId",b."schoolId",b."academicYear",e.snapshot->>'linkAuthorityVersion' AS "linkRequired",k.metadata,s.value AS student,p."studentName",p."studentNo",COALESCE(syi.name,ys.name) AS "verifiedName",COALESCE(syi."studentNo",ys."studentNo") AS "verifiedNumber"
 FROM "YksStudentGrant" g JOIN "StudentPortal" p ON p.id=g."portalId" AND p.version=g."portalVersion" AND p."schoolId"=g."schoolId"
 JOIN "YksStudent" ys ON ys.id=g."studentId" AND ys."schoolId"=g."schoolId"
 JOIN "YksBatch" b ON b.id=g."batchId" AND b."schoolId"=g."schoolId"
 JOIN "YksEvaluation" e ON e.id=g."evaluationId" AND e."batchId"=b.id
 JOIN "YksKeyRevision" k ON k.id=e."keyRevisionId"
 JOIN "PublishedAnswerKey" pub ON pub.id=b."publicationId" JOIN "Publisher" publisher ON publisher.id=pub."publisherId"
 LEFT JOIN "YksFormatRevision" fr ON fr.id=e."formatRevisionId" LEFT JOIN "YksFormat" f ON f.id=fr."formatId"
 LEFT JOIN "YksScoreProfileRevision" sr ON sr.id=e."scoringProfileRevisionId" LEFT JOIN "YksScoreProfile" sp ON sp.id=sr."profileId"
 CROSS JOIN LATERAL jsonb_array_elements(e.snapshot->'students') s(value)
 LEFT JOIN "ResultStudentLink" rsl ON rsl.kind='YKS' AND rsl."sourceId"=b.id AND rsl."rowKey"=s.value->>'line' AND rsl."schoolId"=b."schoolId"
 LEFT JOIN "StudentYearIdentity" syi ON syi.id=rsl."profileId" AND syi."schoolId"=g."schoolId" AND syi."academicYear"=p."academicYear" AND syi."archivedAt" IS NULL
 WHERE p."academicYear"=COALESCE(b."academicYear",result_identity_year(b."createdAt" + interval '3 hours')) AND g."portalId" IN (${Prisma.join(portals.map(p=>p.id))}) AND g."revokedAt" IS NULL AND g."expiresAt">NOW() AND b."deletedAt" IS NULL
 AND ((rsl.id IS NULL AND e.snapshot->>'linkAuthorityVersion' IS NULL AND s.value->>'studentId'=g."studentId") OR (rsl.status='LINKED' AND syi."studentId"=g."studentId")) AND COALESCE((s.value->>'held')::boolean,false)=false AND s.value->'issues'='[]'::jsonb
 AND NOT EXISTS(SELECT 1 FROM "YksEvaluation" newer WHERE newer."batchId"=b.id AND newer.revision>e.revision)
 AND pub.published=true AND pub."publishedAt"<=NOW() AND publisher.active=true
 AND k.questions=pub."highSchoolQuestions" AND k.metadata=jsonb_build_object('publisherName',publisher.name,'examName',pub."examName",'examType',pub."examType",'gradeLevels',to_jsonb(pub."gradeLevels"),'examDate',to_char(pub."examDate",'YYYY-MM-DD'),'language',pub.language)
 AND CASE WHEN e.snapshot->'format'->>'id'=${yks129.id} THEN e."formatVersion"=${yks129.version} AND e.snapshot->>'engineVersion'=${YKS_ENGINE_VERSION} AND (e.snapshot->'profile'->>'version')::integer=1 ELSE e.snapshot->>'engineVersion'='yks-academic-v1' AND (e.snapshot->'profile'->>'academicVersion')::integer=1 AND (e.snapshot->'format'->>'id'<>'yks:palme-8051:v1' OR e."formatVersion"='8051-217-v1') END
 AND (fr.id IS NULL OR f."currentRevision"=fr.revision)
 AND (sr.id IS NULL OR sp."currentRevision"=sr.revision AND e.snapshot->'scoring'->>'engineVersion'='yks-linear-decimal-v1')
 AND (e."linkedTytEvaluationId" IS NULL OR EXISTS(SELECT 1 FROM "YksEvaluation" lt JOIN "YksBatch" lb ON lb.id=lt."batchId" JOIN "YksKeyRevision" lk ON lk.id=lt."keyRevisionId" JOIN "PublishedAnswerKey" lp ON lp.id=lb."publicationId" JOIN "Publisher" lpub ON lpub.id=lp."publisherId" LEFT JOIN "YksFormatRevision" lfr ON lfr.id=lt."formatRevisionId" LEFT JOIN "YksFormat" lf ON lf.id=lfr."formatId" WHERE lt.id=e."linkedTytEvaluationId" AND lb."schoolId"=b."schoolId" AND lb."deletedAt" IS NULL AND lp.published=true AND lp."publishedAt"<=NOW() AND lpub.active=true AND lk.questions=lp."highSchoolQuestions" AND lk.metadata=jsonb_build_object('publisherName',lpub.name,'examName',lp."examName",'examType',lp."examType",'gradeLevels',to_jsonb(lp."gradeLevels"),'examDate',to_char(lp."examDate",'YYYY-MM-DD'),'language',lp.language) AND (lfr.id IS NULL OR lf."currentRevision"=lfr.revision) AND CASE WHEN lt.snapshot->'format'->>'id'=${yks129.id} THEN lt."formatVersion"=${yks129.version} AND lt.snapshot->>'engineVersion'=${YKS_ENGINE_VERSION} ELSE lt.snapshot->>'engineVersion'='yks-academic-v1' AND (lt.snapshot->'profile'->>'academicVersion')::integer=1 END AND NOT EXISTS(SELECT 1 FROM "YksEvaluation" ln WHERE ln."batchId"=lb.id AND ln.revision>lt.revision)))
 ${input.examType?Prisma.sql`AND k.metadata->>'examType'=${input.examType}`:Prisma.empty}
 ${bounds.from?Prisma.sql`AND b."createdAt">=${bounds.from}`:Prisma.empty}${bounds.to?Prisma.sql`AND b."createdAt"<${bounds.to}`:Prisma.empty}
 ORDER BY b."createdAt" DESC,g.id LIMIT 201`);
 const links=rows.length?await prisma.resultStudentLink.findMany({where:{kind:'YKS',sourceId:{in:[...new Set(rows.map(row=>row.batchId))]}},include:{profile:true}}):[];
 for(const row of rows)row.student=overlayResultRows({kind:'YKS',sourceId:row.batchId,schoolId:row.schoolId,academicYear:batchYear(row)},[{...row.student,...(row.linkRequired?{linkRequired:true}:{})}],links)[0];
 const items=rows.filter(row=>(!row.student.linkAuthority||row.student.linkAuthority.status==='LINKED')&&row.student.studentId===row.studentId).filter(row=>sameStudentIdentity(row.student,{studentNo:row.studentNo,name:row.studentName})&&sameStudentIdentity(row.student,{studentNo:row.verifiedNumber,name:row.verifiedName})).slice(0,200).map(row=>({id:row.id,evaluationId:row.evaluationId,name:row.metadata.examName,examType:row.metadata.examType,language:row.metadata.language,date:row.createdAt.toISOString(),examDate:row.metadata.examDate,student:row.student}));return {items,input,truncated:rows.length>200};
}
yksStudentRouter.use('/api/student-yks',new RequestLimiter(90,60_000).middleware());
yksStudentRouter.get('/api/student-yks/results',wrap(async(q,r)=>{const data=await records(q);r.json({items:data.items,truncated:data.truncated,note:'Yalnız size açıkça yayımlanmış, güncel erişim yetkili kayıtlar. Tarih filtresi sonuç kaydı tarihidir.'});}));
yksStudentRouter.get('/api/student-yks/development',wrap(async(q,r)=>{
 const data=await records(q),development=academicDevelopment(data.items,data.input.limit),release=acquireCpuLease();try{
 const comparisons:any[]=[],outcomes=new Map<string,{label:string;errors:number;exams:number;correct:number;questions:number}>();
 for(const exam of development.exams){const ctx=await reportContext(q,exam.id,true,'student'),model=yksStudentReport(ctx,exam.student.line);if(ctx.evaluationId!==data.items.find(v=>v.id===exam.id)?.evaluationId||model.student.studentId!==exam.student.studentId||!sameStudentIdentity(model.student,exam.student))throw new SecurityError(409,'Geçmiş sonuç sürümü değişti.');comparisons.push({id:exam.id,lessons:model.lessons});for(const outcome of model.outcomes){const old=outcomes.get(outcome.label)??{label:outcome.label,errors:0,exams:0,correct:0,questions:0};old.errors+=outcome.wrong+outcome.blank;old.exams+=outcome.wrong+outcome.blank>0?1:0;old.correct+=outcome.correct;old.questions+=outcome.questions;outcomes.set(outcome.label,old);}}
 await studentYksPortals(q,true);const fresh=await records(q);for(const exam of development.exams){if(!fresh.items.some(v=>v.id===exam.id&&v.student.studentId===exam.student.studentId&&sameStudentIdentity(v.student,exam.student)&&v.evaluationId===data.items.find(old=>old.id===exam.id)?.evaluationId))throw new SecurityError(409,'Geçmiş sonucun erişimi veya güncelliği değişti.');}r.json({...development,comparisons,truncated:data.truncated,outcomes:[...outcomes.values()],repeatedOutcomes:[...outcomes.values()].filter(v=>v.exams>=2)});
 }finally{release();}
}));
yksStudentRouter.get('/api/student-yks/results/:id',wrap(async(q,r)=>{const ctx=await reportContext(q,String(q.params.id),true,'student'),own=await authorizedYksStudentGrant(q,String(q.params.id));const model=yksStudentReport(ctx,own.student.line);r.json({id:q.params.id,examName:ctx.examName,examType:ctx.examType,examDate:ctx.examDate,student:model.student,answers:model.answers,outcomes:model.outcomes,lessons:model.lessons,scope:'Ortalama ve katılım bu sınav kaynağındaki karşılaştırılabilir kayıtlarla sınırlıdır.'});}));
yksStudentRouter.get('/api/student-yks/results/:id/pdf',wrap(async(q,r)=>{const id=String(q.params.id),ctx=await reportContext(q,id,true,'student'),own=await authorizedYksStudentGrant(q,id),release=acquireCpuLease(own.batch.schoolId);try{const visible=await records(q),history=visible.items.filter(v=>v.student.studentId===own.student.studentId&&sameStudentIdentity(v.student,own.student)&&v.examType===ctx.examType&&(v.language??null)===(ctx.language??null)&&v.date<=own.batch.createdAt.toISOString()&&academicSignature(v.student)===academicSignature(own.student));ctx.history=academicDevelopment(history,5).exams;const bytes=await yksReportPdf(ctx,{kind:'cards',line:own.student.line});await authorizedYksStudentGrant(q,id,true);await reportContext(q,id,false,'student');const current=await records(q);for(const item of ctx.history??[]){if(!current.items.some(v=>v.id===item.id&&v.evaluationId===visible.items.find(old=>old.id===item.id)?.evaluationId&&v.student.studentId===own.student.studentId))throw new SecurityError(409,'Karne geçmişinin erişimi veya güncelliği değişti.');}r.attachment('ogrenci-karnesi.pdf').type('application/pdf').send(bytes);await prisma.auditLog.create({data:{actorUserId:q.user?.id??null,actorName:q.user?.id??'portal',action:'YKS_STUDENT_PDF',targetType:'YksStudentGrant',targetId:id}});}finally{release();}}));
