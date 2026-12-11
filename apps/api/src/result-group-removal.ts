import crypto from 'node:crypto';
import express from 'express';
import {z} from 'zod';
import {prisma} from './db';
import type {AuthenticatedRequest} from './auth';
import {dealerPermission,schoolScope,activity} from './dealer-policy';
import {withResultSnapshots} from './result-snapshot-storage';
import {isDeleted} from './result-data';
import {SecurityError} from './security-errors';
export const resultGroupRemovalRouter=express.Router();
resultGroupRemovalRouter.post('/result-groups/remove',async(q:AuthenticatedRequest,r,n)=>{try{
 const input=z.object({resultIds:z.array(z.string().min(1).max(100)).min(1).max(50).refine(v=>new Set(v).size===v.length),confirm:z.boolean().default(false),expectedDigest:z.string().regex(/^[a-f0-9]{64}$/).optional()}).strict().parse(q.body);
 const result=await prisma.$transaction(async tx=>{
  await dealerPermission(q.user!,'canDeleteResult',tx,true);
  const sources=await tx.opticalResult.findMany({where:{id:{in:input.resultIds},school:schoolScope(q.user!)},select:{id:true,seriesId:true,schoolId:true,keyId:true}});
  if(sources.length!==input.resultIds.length)throw new SecurityError(404,'Bir veya daha fazla sonuç grubu bulunamadı veya erişiminiz yok.');
  const records=await withResultSnapshots(tx,await tx.opticalResult.findMany({where:{seriesId:{in:sources.map(s=>s.seriesId)},school:schoolScope(q.user!)},omit:{snapshot:true},include:{school:{select:{name:true}},key:{select:{name:true,institutionTitle:true,publication:{select:{examName:true}}}}},orderBy:{id:'asc'}}));
  const digest=crypto.createHash('sha256').update(JSON.stringify(records.map(row=>[row.id,row.studentPublished,row.snapshot]))).digest('hex');
  const groups=sources.map(source=>{const revisions=records.filter(v=>v.seriesId===source.seriesId),latest=revisions.reduce((a,b)=>a.revision>b.revision?a:b);return {id:source.id,school:latest.school.name,exam:latest.key.publication?.examName??latest.key.institutionTitle??latest.key.name,students:isDeleted(latest.snapshot)?0:latest.snapshot.data.students.length,revisions:revisions.length};});
  if(!input.confirm)return {groups,digest,removed:false};
  if(input.expectedDigest!==digest)throw new SecurityError(409,'Sonuçlar önizlemeden sonra değişti. Yeniden kontrol edin.');
  const now=new Date().toISOString();
  for(const row of records){if(isDeleted(row.snapshot))continue;await tx.opticalResult.update({where:{id:row.id},data:{studentPublished:false,snapshot:{...row.snapshot,deletedAt:now,deletedById:q.user!.actorAdminId??q.user!.id,deletedDealerId:q.user!.dealerId} as any}});}
  for(const source of sources)await activity(tx,q.user!,'RESULT_DELETE',{schoolId:source.schoolId,keyId:source.keyId,resultId:source.id});
  return {groups,digest,removed:true};
 },{isolationLevel:'Serializable',timeout:30000});r.json(result);
}catch(e){n(e);}});
