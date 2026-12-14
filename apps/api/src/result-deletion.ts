import crypto from 'node:crypto';
import {Prisma} from '@prisma/client';
import {z} from 'zod';
import {env} from './config';
import {SecurityError} from './security-errors';
import {schoolScope,dealerPermission,activity} from './dealer-policy';
import {resultListMetadata,withResultSnapshots} from './result-snapshot-storage';
import type {AuthenticatedRequest} from './auth';
export const deletionInput=z.object({deleted:z.boolean(),selections:z.array(z.object({publisherId:z.string().min(1).max(100),keyId:z.string().max(100).optional(),schoolId:z.string().max(100).optional(),recordId:z.string().max(100).optional()}).strict()).min(1).max(200)}).strict();
type Input=z.infer<typeof deletionInput>;
export async function deletionPreview(tx:any,user:NonNullable<AuthenticatedRequest['user']>,input:Input){
 await dealerPermission(user,'canDeleteResult',tx,true);
 const rows=await tx.opticalResult.findMany({where:{school:schoolScope(user),nextRevision:null,OR:input.selections.map(s=>({...(s.recordId?{id:s.recordId}:{}),...(s.keyId?{keyId:s.keyId}:{}),...(s.schoolId?{schoolId:s.schoolId}:{}),key:{publication:s.publisherId==='_none'?null:{publisherId:s.publisherId}}}))},select:{id:true,seriesId:true,schoolId:true,keyId:true,key:{select:{publication:{select:{publisherId:true}}}}},take:1001,orderBy:{id:'asc'}});
 if(rows.length>1000)throw new SecurityError(422,'Bir işlemde en fazla 1.000 değerlendirme seçebilirsiniz. Kapsamı daraltın.');
 const meta=await resultListMetadata(tx,rows.map((r:any)=>r.id));
 const selected=rows.filter((r:any)=>!!meta.get(r.id)?.deletedAt===input.deleted);
 if(!selected.length)throw new SecurityError(404,'Seçilen kapsamda işlem yapılabilir değerlendirme yok.');
 const hashes=await tx.$queryRaw(Prisma.sql`SELECT id,md5(snapshot::text) AS hash FROM "OpticalResult" WHERE id IN (${Prisma.join(selected.map((r:any)=>r.id))}) ORDER BY id`);
 const fingerprint=crypto.createHash('sha256').update(JSON.stringify({user:user.id,deleted:input.deleted,selections:input.selections,hashes})).digest('hex');
 return {rows:selected,fingerprint,counts:{publishers:new Set(selected.map((r:any)=>r.key.publication?.publisherId??'_none')).size,exams:new Set(selected.map((r:any)=>r.keyId)).size,schools:new Set(selected.map((r:any)=>r.schoolId)).size,records:selected.length,students:selected.reduce((n:number,r:any)=>n+Number(meta.get(r.id)?.studentCount??0),0)}};
}
export function deletionToken(userId:string,fingerprint:string){const payload=Buffer.from(JSON.stringify({userId,fingerprint,expires:Date.now()+600_000})).toString('base64url');return payload+'.'+crypto.createHmac('sha256',env.JWT_SECRET).update('deletion:'+payload).digest('base64url');}
export function validDeletionToken(token:string,userId:string,fingerprint:string){try{const [payload,sig]=token.split('.');const expected=crypto.createHmac('sha256',env.JWT_SECRET).update('deletion:'+payload).digest('base64url');if(!sig||sig.length!==expected.length||!crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(expected)))return false;const data=JSON.parse(Buffer.from(payload,'base64url').toString());return data.userId===userId&&data.fingerprint===fingerprint&&data.expires>Date.now();}catch{return false;}}
/** Same series-wide reversible operation for individual and tree selections. TXT archive stays separate. */
export async function changeResultSeries(tx:any,user:NonNullable<AuthenticatedRequest['user']>,id:string,restore:boolean){
 const scope=schoolScope(user);
 const item=await tx.opticalResult.findFirst({where:{id,school:scope},include:{school:{select:{city:true,district:true}},key:{include:{publication:{select:{publisherId:true}}}}}});
 if(!item)throw new SecurityError(404,'Sonuç bulunamadı.');
 const rows=await withResultSnapshots(tx,await tx.opticalResult.findMany({where:{seriesId:item.seriesId,school:scope}}));const now=new Date().toISOString();
 for(const row of rows){const {deletedAt,deletedById,deletedDealerId,...old}=row.snapshot;await tx.opticalResult.update({where:{id:row.id},data:{studentPublished:false,snapshot:restore?{...old,restoredAt:now,restoredById:user.actorAdminId??user.id}:{...old,deletedAt:now,deletedById:user.actorAdminId??user.id,deletedDealerId:user.dealerId}}});}
 await activity(tx,user,restore?'RESULT_RESTORE':'RESULT_DELETE',{schoolId:item.schoolId,keyId:item.keyId,resultId:item.id,publisherId:item.key.publication?.publisherId,city:item.school.city,district:item.school.district,studentCount:rows.at(-1)?.snapshot.data?.students?.length??0});
}
