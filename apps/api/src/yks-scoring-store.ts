import {prisma} from './db';
import {SecurityError} from './security-errors';
import {scoreSpecSchema,profilePriority,type ScoreSelection} from '../lib/yks-scoring-schema';
import type {ScoreProfileVersion} from '../lib/yks-scoring';

export async function resolveYksScore(db:any,selection:ScoreSelection,exam:{id:string;publisherId:string;examType?:string|null},lock=false):Promise<ScoreProfileVersion|null>{
 if(!selection)return null;
 if(lock)await db.$queryRaw`SELECT "id" FROM "YksScoreProfile" WHERE "id"=${selection.profileId} FOR SHARE`;
 const p=await db.yksScoreProfile.findUnique({where:{id:selection.profileId},include:{revisions:{where:{revision:selection.revision}}}}),v=p?.revisions[0];
 if(!v||p.currentRevision!==selection.revision)throw new SecurityError(409,'Katsayı profili değişti; sürümü açıkça seçip önizlemeyi yenileyin.');
 const spec=scoreSpecSchema.parse(v.spec);
 if(spec.status!=='ACTIVE'||!((exam.examType??'TYT')==='TYT'?['TYT']:['SAY','EA','SÖZ']).includes(spec.scoreType)||spec.scope==='EXAM'&&spec.publicationId!==exam.id||spec.scope==='PUBLISHER'&&spec.publisherId!==exam.publisherId)throw new SecurityError(409,'Seçilen puanlama profili bu sınav için etkin/geçerli değil.');
 return {...v,spec};
}
export async function listYksScores(exam?:{id:string;publisherId:string;examType?:string|null},admin=false){
 const profiles=await prisma.yksScoreProfile.findMany({include:{revisions:{orderBy:{revision:'desc'},take:1}},orderBy:{id:'asc'}});
 return profiles.map(p=>({...p.revisions[0],spec:scoreSpecSchema.parse(p.revisions[0].spec)})).filter(v=>admin&&!exam||v.spec.status==='ACTIVE'&&((exam?.examType??'TYT')==='TYT'?['TYT']:exam?.examType==='AYT'?['SAY','EA','SÖZ']:[]).includes(v.spec.scoreType)&&(v.spec.scope==='GENERAL'||exam&&(v.spec.scope==='EXAM'?v.spec.publicationId===exam.id:v.spec.publisherId===exam.publisherId))).sort((a,b)=>profilePriority(a.spec)-profilePriority(b.spec)||a.spec.name.localeCompare(b.spec.name,'tr')||a.profileId.localeCompare(b.profileId));
}
