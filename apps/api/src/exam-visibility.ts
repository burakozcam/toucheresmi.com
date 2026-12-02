import express from 'express';
import {randomUUID} from 'node:crypto';
import {Prisma,Role} from '@prisma/client';
import {z} from 'zod';
import {requireAuth,requireRole} from './auth';
import {prisma} from './db';
import {SecurityError} from './security-errors';
import {prepareEvaluation} from './optical-catalog';
import {announceAnswerKey} from './announcements';

export const examVisibilityRouter=express.Router();
// Change only the requested flags, using current database values under the same
// record lock as file edits and publisher transfers. Never replay a stale form.
examVisibilityRouter.patch('/api/admin/answer-keys/:id/visibility',requireAuth,requireRole(Role.SUPER_ADMIN),async(q,r,n)=>{
 try{
  const input=z.object({published:z.boolean().optional(),showInEvaluation:z.boolean().optional(),confirm:z.literal(true)}).strict().refine(v=>v.published!==undefined||v.showInEvaluation!==undefined).parse(q.body);
  const result=await prisma.$transaction(async tx=>{
   const id=String(q.params.id);
   await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"publisher-transfer:"+id}))`;
   const current=await tx.publishedAnswerKey.findUnique({where:{id},include:{files:true,opticalKey:true}});
   if(!current)throw new SecurityError(404,'Sınav bulunamadı veya yetkiniz yok.');
   let opticalKey:Prisma.PublishedAnswerKeyUpdateInput['opticalKey'];
   if(input.showInEvaluation===true){
    let questions;
    try{questions=prepareEvaluation(current.files,true,current.opticalKey?.questions,false);}catch{throw new SecurityError(422,'Ölçme değerlendirme için geçerli cevap anahtarı dosyası ve soru eşleştirmeleri gerekli. Sınavın anahtarını kontrol edin.');}
    if(!questions)throw new SecurityError(422,'Değerlendirilebilir soru bulunamadı.');
    opticalKey=current.opticalKey?(!current.opticalKey.active?{update:{active:true}}:undefined):{create:{name:`${current.examName} · ${id}`,questions:questions as unknown as Prisma.InputJsonValue,penalty:3,active:true}};
   }
   const changed=(input.published!==undefined&&input.published!==current.published)||(input.showInEvaluation!==undefined&&input.showInEvaluation!==current.showInEvaluation)||!!opticalKey;
   if(!changed)return{status:'unchanged',id,visibility:{published:current.published,showInEvaluation:current.showInEvaluation,opticalKey:current.opticalKey?{id:current.opticalKey.id,active:current.opticalKey.active,penalty:current.opticalKey.penalty}:null}};
   const visibility=await tx.publishedAnswerKey.update({where:{id},select:{published:true,showInEvaluation:true,opticalKey:{select:{id:true,active:true,penalty:true}}},data:{...(input.published!==undefined?{published:input.published}:{}),...(input.showInEvaluation!==undefined?{showInEvaluation:input.showInEvaluation}:{}),...(opticalKey?{opticalKey}:{} )}});
   if(input.published===true&&!current.published)await announceAnswerKey(tx,id);
   return{status:'updated',id,visibility};
  });
  r.json(result);
 }catch(e){
  if(e instanceof SecurityError||e instanceof z.ZodError){n(e);return;}
  const requestId=randomUUID();
  console.error('Exam visibility failure',{requestId,category:'VISIBILITY_SAVE',...(e instanceof Prisma.PrismaClientKnownRequestError?{prismaCode:e.code}:{})});
  r.status(500).json({error:'Sınavın görünürlük ayarı kaydedilemedi. Kayıt durumunu kontrol edip yeniden deneyin.',requestId});
 }
});
