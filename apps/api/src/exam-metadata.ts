import express from 'express';
import {Prisma,Role} from '@prisma/client';
import {z} from 'zod';
import {requireAuth,requireRole,type AuthenticatedRequest} from './auth';
import {prisma} from './db';
import {SecurityError} from './security-errors';
import {transferPublisher} from './publisher-transfer';
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v);
export const examMetadataInput=z.object({examName:z.string().trim().min(2).max(180),publisherId:z.string().min(1).max(100),grade:z.number().int().min(1).max(12),examDate:date.nullable(),expectedUpdatedAt:z.string().datetime(),confirm:z.literal(true)}).strict();
export async function assertExamGradeChange(tx:any,keyId:string|undefined,before:number,after:number){
 if(before===after||!keyId)return;
 // Historical/archived results count too. Unknown snapshot grades cannot be assumed compatible.
 const incompatible=await tx.$queryRaw(Prisma.sql`SELECT COUNT(*)::int AS count FROM "OpticalResult" WHERE "keyId"=${keyId} AND COALESCE(CASE WHEN jsonb_typeof(snapshot)='string' AND pg_input_is_valid(snapshot #>> '{}','jsonb') THEN (snapshot #>> '{}')::jsonb ELSE snapshot END->>'expectedGrade','') <> ${String(after)}`);
 if(incompatible[0]?.count)throw new SecurityError(409,'Sınıf değişikliği mevcut değerlendirmelerle uyumsuz veya eski sonuçların sınıfı belirsiz. Sonuçlar yeniden hesaplanmadı.');
}
export async function updateExamMetadata(tx:any,id:string,input:z.infer<typeof examMetadataInput>,actorId:string){
 await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"publisher-transfer:"+id}))`;
 const current=await tx.publishedAnswerKey.findUnique({where:{id},include:{opticalKey:{select:{id:true}},publisher:true}});
 if(!current)throw new SecurityError(404,'Sınav bulunamadı.');
 if(current.updatedAt.toISOString()!==input.expectedUpdatedAt)throw new SecurityError(409,'Sınav değişti. Güncel bilgileri yeniden açın.');
 await assertExamGradeChange(tx,current.opticalKey?.id,current.grade,input.grade);
 if(input.publisherId!==current.publisherId)await transferPublisher(tx,id,{publisherId:input.publisherId,expectedPublisherId:current.publisherId,expectedUpdatedAt:input.expectedUpdatedAt,confirm:true},actorId);
 await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${input.publisherId+":"+input.grade}))`;
 if(await tx.publishedAnswerKey.findFirst({where:{id:{not:id},publisherId:input.publisherId,grade:input.grade,examName:{equals:input.examName,mode:'insensitive'}}}))throw new SecurityError(409,'Bu yayınevi ve sınıfta aynı adlı sınav var.');
 const record=await tx.publishedAnswerKey.update({where:{id},data:{examName:input.examName,grade:input.grade,examDate:input.examDate?new Date(input.examDate+'T00:00:00Z'):null}});
 if(current.opticalKey)await tx.opticalKey.update({where:{id:current.opticalKey.id},data:{name:`${input.examName} · ${id}`}});
 await tx.auditLog.create({data:{actorUserId:actorId,actorName:'Yönetici',action:'EXAM_METADATA_UPDATE',targetType:'PublishedAnswerKey',targetId:id,summary:JSON.stringify({gradeBefore:current.grade,gradeAfter:input.grade,date:input.examDate})}});
 return record;
}
export const examMetadataRouter=express.Router();
examMetadataRouter.patch('/api/admin/answer-keys/:id/metadata',requireAuth,requireRole(Role.SUPER_ADMIN),async(req:AuthenticatedRequest,res,next)=>{try{const input=examMetadataInput.parse(req.body);res.json(await prisma.$transaction(tx=>updateExamMetadata(tx,String(req.params.id),input,req.user!.id),{isolationLevel:Prisma.TransactionIsolationLevel.Serializable}));}catch(e){if(e instanceof z.ZodError){res.status(400).json({error:'Sınav adı, yayınevi, sınıf ve tarihi kontrol edin.'});return;}next(e);}});
