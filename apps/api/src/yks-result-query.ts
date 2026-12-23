import {batchYear,overlayResultRows} from './result-student-links';
import {academicGradeKey,academicBranchKey} from '../lib/academic-grade';
import {Prisma} from '@prisma/client';
import {z} from 'zod';
import type {AuthenticatedRequest} from './auth';
import {schoolScope} from './dealer-policy';
import {YKS_ENGINE_VERSION} from '../lib/yks-core';
import {tyt129Profile,yks129} from '../lib/yks-format';

export const yksResultQuery=z.object({batchId:z.string().min(1).max(100).optional(),expectedEvaluationId:z.string().min(1).max(100).optional(),examType:z.enum(['TYT','AYT','YDT','LISE_GENEL']).optional(),schoolId:z.string().max(100).optional(),publicationId:z.string().max(100).optional(),search:z.string().trim().max(100).default(''),grade:z.string().max(20).default(''),branch:z.string().max(20).default(''),stale:z.enum(['all','true','false']).default('all'),sort:z.enum(['name','net','score']).default('name'),direction:z.enum(['asc','desc']).default('asc'),page:z.coerce.number().int().min(1).max(1000000).default(1),pageSize:z.coerce.number().pipe(z.union([z.literal(25),z.literal(50),z.literal(100)])).default(25)}).strict();
export type YksResultQuery=z.output<typeof yksResultQuery>;
export async function queryYksRows(db:any,q:AuthenticatedRequest,filter:YksResultQuery,all=false){
 const schools=await db.school.findMany({where:{...schoolScope(q.user!),...(filter.schoolId?{id:filter.schoolId}:{})},select:{id:true}}),ids=schools.map((s:any)=>s.id);
 if(!ids.length)return {items:[],total:0,page:filter.page,pageSize:filter.pageSize};
 const escape=(s:string)=>s.replace(/[\\%_]/g,'\\$&'),search='%'+escape(filter.search)+'%';
 const base=Prisma.sql`WITH expanded AS (
 SELECT b.id AS "batchId",b."academicYear",b."createdAt",e.snapshot->>'linkAuthorityVersion' AS "linkRequired",b."schoolId",b."publicationId",e.id AS "evaluationId",e.revision,e."scoringProfileRevisionId",e."formatRevisionId",e."linkedTytEvaluationId",k.metadata->>'examType' AS "examType",school.name AS "schoolName",pub."examName",s.value AS student,(s.value->>'line')::integer AS line,
 COALESCE(k.questions IS DISTINCT FROM pub."highSchoolQuestions" OR k.metadata IS DISTINCT FROM jsonb_build_object('publisherName',publisher.name,'examName',pub."examName",'examType',pub."examType",'gradeLevels',to_jsonb(pub."gradeLevels"),'examDate',to_char(pub."examDate",'YYYY-MM-DD'),'language',pub.language)
 OR CASE WHEN e.snapshot->'format'->>'id'=${yks129.id} THEN e."formatVersion"<>${yks129.version} OR e.snapshot->>'engineVersion'<>${YKS_ENGINE_VERSION} OR (e.snapshot->'profile'->>'version')::integer<>1 ELSE e.snapshot->>'engineVersion'<>'yks-academic-v1' OR (e.snapshot->'profile'->>'academicVersion')::integer<>1 OR (e.snapshot->'format'->>'id'='yks:palme-8051:v1' AND e."formatVersion"<>'8051-217-v1') END
 OR (fr.id IS NOT NULL AND f."currentRevision"<>fr.revision)
 OR (lt.id IS NOT NULL AND (lb."deletedAt" IS NOT NULL OR EXISTS(SELECT 1 FROM "YksEvaluation" newer WHERE newer."batchId"=lb.id AND newer.revision>lt.revision) OR lk.questions IS DISTINCT FROM lp."highSchoolQuestions" OR lk.metadata IS DISTINCT FROM jsonb_build_object('publisherName',lpub.name,'examName',lp."examName",'examType',lp."examType",'gradeLevels',to_jsonb(lp."gradeLevels"),'examDate',to_char(lp."examDate",'YYYY-MM-DD'),'language',lp.language) OR (lfr.id IS NOT NULL AND lf."currentRevision"<>lfr.revision) OR CASE WHEN lt.snapshot->'format'->>'id'=${yks129.id} THEN lt."formatVersion"<>${yks129.version} OR lt.snapshot->>'engineVersion'<>${YKS_ENGINE_VERSION} ELSE lt.snapshot->>'engineVersion'<>'yks-academic-v1' OR (lt.snapshot->'profile'->>'academicVersion')::integer<>1 END))
 OR (sr.id IS NOT NULL AND (sp."currentRevision"<>sr.revision OR e.snapshot->'scoring'->>'engineVersion'<>'yks-linear-decimal-v1')),false) AS stale
 FROM "YksBatch" b JOIN "School" school ON school.id=b."schoolId" JOIN "YksEvaluation" e ON e."batchId"=b.id
 JOIN "YksKeyRevision" k ON k.id=e."keyRevisionId" JOIN "PublishedAnswerKey" pub ON pub.id=b."publicationId" JOIN "Publisher" publisher ON publisher.id=pub."publisherId"
 LEFT JOIN "YksScoreProfileRevision" sr ON sr.id=e."scoringProfileRevisionId" LEFT JOIN "YksScoreProfile" sp ON sp.id=sr."profileId"
 LEFT JOIN "YksFormatRevision" fr ON fr.id=e."formatRevisionId" LEFT JOIN "YksFormat" f ON f.id=fr."formatId"
 LEFT JOIN "YksEvaluation" lt ON lt.id=e."linkedTytEvaluationId" LEFT JOIN "YksBatch" lb ON lb.id=lt."batchId" LEFT JOIN "YksKeyRevision" lk ON lk.id=lt."keyRevisionId" LEFT JOIN "PublishedAnswerKey" lp ON lp.id=lb."publicationId" LEFT JOIN "Publisher" lpub ON lpub.id=lp."publisherId"
 LEFT JOIN "YksFormatRevision" lfr ON lfr.id=lt."formatRevisionId" LEFT JOIN "YksFormat" lf ON lf.id=lfr."formatId"
 CROSS JOIN LATERAL jsonb_array_elements(e.snapshot->'students') s(value)
 WHERE b."schoolId" IN (${Prisma.join(ids)}) AND b."deletedAt" IS NULL
 AND NOT EXISTS (SELECT 1 FROM "YksEvaluation" newer WHERE newer."batchId"=b.id AND newer.revision>e.revision)
 ${filter.examType?Prisma.sql`AND k.metadata->>'examType'=${filter.examType}`:Prisma.empty}
 ${filter.publicationId?Prisma.sql`AND b."publicationId"=${filter.publicationId}`:Prisma.empty}
 ${filter.batchId?Prisma.sql`AND b.id=${filter.batchId}`:Prisma.empty}
 ${filter.expectedEvaluationId?Prisma.sql`AND e.id=${filter.expectedEvaluationId}`:Prisma.empty}
 ), filtered AS (SELECT * FROM expanded WHERE true
 ${filter.search?Prisma.sql`AND (student->>'name' ILIKE ${search} OR student->>'studentNo' ILIKE ${search})`:Prisma.empty}
 ${filter.grade?Prisma.sql`AND CASE WHEN student->>'grade' ~ '^[0-9]{1,2}$' THEN (student->>'grade')::integer::text WHEN upper(student->>'grade')='MEZUN' THEN '13' ELSE upper(btrim(student->>'grade')) END=${academicGradeKey(filter.grade)}`:Prisma.empty}
 ${filter.branch?Prisma.sql`AND upper(translate(normalize(btrim(student->>'branch'),NFKC),'iı','İI'))=${academicBranchKey(filter.branch)}`:Prisma.empty}
 ${filter.stale!=='all'?Prisma.sql`AND stale=${filter.stale==='true'}`:Prisma.empty})`;
 const order=filter.sort==='score'?Prisma.sql`(student->'scoring'->>'score')::numeric`:filter.sort==='net'?Prisma.sql`(student->'total'->>'net')::numeric`:Prisma.sql`student->>'name'`;
 const direction=filter.direction==='asc'?Prisma.sql`ASC`:Prisma.sql`DESC`;
 // One statement: count and page observe the same database snapshot, including empty pages.
 const [result]=await db.$queryRaw(Prisma.sql`${base} SELECT (SELECT count(*)::integer FROM filtered) AS total,
 COALESCE((SELECT jsonb_agg(to_jsonb(page)) FROM (SELECT * FROM filtered ORDER BY ${order} ${direction} NULLS LAST,"schoolId","batchId",line,"evaluationId" ${all?Prisma.sql`LIMIT 100001`:Prisma.sql`LIMIT ${filter.pageSize} OFFSET ${(filter.page-1)*filter.pageSize}`}) page),'[]'::jsonb) AS items`);
 const links=result.items.length?await db.resultStudentLink.findMany({where:{kind:'YKS',sourceId:{in:[...new Set(result.items.map((r:any)=>r.batchId))]}},include:{profile:true}}):[];for(const row of result.items)row.student=overlayResultRows({kind:'YKS',sourceId:row.batchId,schoolId:row.schoolId,academicYear:batchYear({...row,createdAt:new Date(row.createdAt)})},[{...row.student,...(row.linkRequired?{linkRequired:true}:{})}],links)[0];
 return {...result,page:filter.page,pageSize:filter.pageSize};
}
