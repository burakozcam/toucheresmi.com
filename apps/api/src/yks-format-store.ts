import type {AuthenticatedRequest} from './auth';
import {schoolScope} from './dealer-policy';
import {SecurityError} from './security-errors';
import {systemYksFormats,yksFormatSpecSchema,type YksPhysicalFormat} from '../lib/yks-formats';
export async function listYksFormats(db:any,q:AuthenticatedRequest,schoolId?:string){
 const custom=await db.yksFormat.findMany({where:q.user!.role==='SUPER_ADMIN'&&!schoolId?{}:{OR:[{schoolId:null},{school:{is:{...schoolScope(q.user!),...(schoolId?{id:schoolId}:{})}}}]},include:{revisions:{orderBy:{revision:'desc'},take:1}}});
 return [...systemYksFormats,...custom.map((p:any)=>({id:p.id,version:`custom-${p.currentRevision}`,revision:p.currentRevision,revisionId:p.revisions[0].id,schoolId:p.schoolId,spec:yksFormatSpecSchema.parse(p.revisions[0].spec),system:false,verified:{}}))] as YksPhysicalFormat[];
}
export async function resolveYksFormat(db:any,q:AuthenticatedRequest,id:string,schoolId:string,revision?:number,lock=false){
 if(lock&&!id.startsWith('yks:'))await db.$queryRaw`SELECT id FROM "YksFormat" WHERE id=${id} FOR SHARE`;
 const f=(await listYksFormats(db,q,schoolId)).find(f=>f.id===id);if(!f)throw new SecurityError(404,'YKS FMT bu kurum kapsamında bulunamadı.');if(revision!==undefined&&revision!==f.revision)throw new SecurityError(409,'FMT sürümü değişti; açıkça güncel sürümü seçip önizleyin.');return f;
}
