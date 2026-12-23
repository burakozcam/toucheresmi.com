import {resolvedYksSnapshot} from './result-student-links';
import crypto from 'node:crypto';import {canonicalJson} from './canonical-json';import {schoolScope} from './dealer-policy';import {SecurityError} from './security-errors';import {runtimeStale} from '../lib/yks-academic';import type {AuthenticatedRequest} from './auth';import type {LinkedTyt} from '../lib/yks-scoring';
export async function resolveLinkedTyt(db:any,q:AuthenticatedRequest,id:string|null,schoolId:string,lock=false,currentLinks=false):Promise<LinkedTyt|null>{return resolveInScope(db,id,schoolId,schoolScope(q.user!),lock,currentLinks);}
// Internal report reads only: schoolId must come from a freshly authorized student grant.
export async function resolveGrantedLinkedTyt(db:any,id:string|null,schoolId:string){return resolveInScope(db,id,schoolId,{id:schoolId,active:true},false,true);}
async function resolveInScope(db:any,id:string|null,schoolId:string,scope:object,lock:boolean,currentLinks=false):Promise<LinkedTyt|null>{
 if(!id)return null;const e=await db.yksEvaluation.findFirst({where:{id,batch:{schoolId,deletedAt:null,school:scope}},include:{batch:{include:{evaluations:{orderBy:{revision:'desc'},take:1}}},keyRevision:true,formatRevision:{include:{format:true}}}});
 if(!e||e.keyRevision.metadata.examType!=='TYT')throw new SecurityError(404,'Bağlanacak TYT sonucu kurum kapsamında bulunamadı.');
 if(lock&&e.formatRevisionId){await db.$queryRaw`SELECT id FROM "YksFormat" WHERE id=${e.formatRevision.formatId} FOR SHARE`;const fresh=await db.yksFormat.findUnique({where:{id:e.formatRevision.formatId}});if(fresh?.currentRevision!==e.formatRevision.revision)throw new SecurityError(409,'TYT kaynak FMT sürümü değişti.');}
 if(lock)await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'high-school-id:'+e.batch.publicationId}))`;
 const pub=await db.publishedAnswerKey.findUnique({where:{id:e.batch.publicationId},include:{publisher:{select:{name:true}}}}),snapshot=e.snapshot as any;
 const current=pub?crypto.createHash('sha256').update(canonicalJson({metadata:{publisherName:pub.publisher.name,examName:pub.examName,examType:pub.examType,gradeLevels:pub.gradeLevels,examDate:pub.examDate?.toISOString().slice(0,10)??null,language:pub.language},questions:pub.highSchoolQuestions})).digest('hex'):'';
 if(e.batch.evaluations[0]?.id!==e.id||e.keyRevision.fingerprint!==current||runtimeStale(snapshot,e.formatVersion)||e.formatRevision&&e.formatRevision.revision!==e.formatRevision.format.currentRevision)throw new SecurityError(409,'Seçilen TYT net sonucu güncel değil; kaynak bağlantısını açıkça yenileyin.');
 return {id:e.id,snapshot:currentLinks?await resolvedYksSnapshot(db,e.batch,snapshot):snapshot,questions:e.keyRevision.questions};
}
