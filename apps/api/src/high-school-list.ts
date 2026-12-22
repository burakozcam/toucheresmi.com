import {SecurityError} from './security-errors';
import {Prisma} from '@prisma/client';
import {z} from 'zod';
/** At most one page of metadata crosses the DB boundary; questions are opened separately. */
export async function highSchoolList(db:any,input:unknown){
 const v=z.object({page:z.coerce.number().int().min(1).max(100000).default(1),pageSize:z.coerce.number().pipe(z.union([z.literal(25),z.literal(50),z.literal(100)])).default(25),search:z.string().trim().max(100).default(''),state:z.enum(['all','draft','published']).default('all')}).parse(input);
 const where={educationLevel:'HIGH',...(v.state!=='all'?{published:v.state==='published'}:{}),...(v.search?{OR:[{examName:{contains:v.search,mode:'insensitive'}},{publisher:{name:{contains:v.search,mode:'insensitive'}}}]}:{})};
 const [rows,total]=await Promise.all([db.publishedAnswerKey.findMany({where,select:{id:true,publisherId:true,published:true,updatedAt:true,examName:true,examType:true,gradeLevels:true,examDate:true,language:true,publisher:{select:{name:true}}},orderBy:[{updatedAt:'desc'},{id:'asc'}],take:v.pageSize,skip:(v.page-1)*v.pageSize}),db.publishedAnswerKey.count({where})]);
 const counts=rows.length?await db.$queryRaw(Prisma.sql`SELECT p.id,(SELECT count(*)::integer FROM jsonb_array_elements(p."highSchoolQuestions") q WHERE q->>'booklet'=b.first AND COALESCE((q->>'alternative')::boolean,false)=false) AS "questionCount",(SELECT jsonb_agg(DISTINCT q->>'booklet') FROM jsonb_array_elements(p."highSchoolQuestions") q) AS booklets FROM "PublishedAnswerKey" p CROSS JOIN LATERAL (SELECT min(q->>'booklet') AS first FROM jsonb_array_elements(p."highSchoolQuestions") q) b WHERE p.id IN (${Prisma.join(rows.map((r:any)=>r.id))})`):[];
 const byId=new Map(counts.map((row:any)=>[row.id,{...row,booklets:Array.isArray(row.booklets)?[...row.booklets].sort():[]}]));if(rows.some((row:any)=>!byId.has(row.id)))throw new SecurityError(409,'Liste değişti; kayıtları yenileyin.');
 return {items:rows.map((row:any)=>({id:row.id,publisherId:row.publisherId,published:row.published,updatedAt:row.updatedAt,metadata:{publisherName:row.publisher.name,examName:row.examName,examType:row.examType,gradeLevels:row.gradeLevels,examDate:row.examDate?.toISOString().slice(0,10)??null,language:row.language},...((byId.get(row.id) as any)??{questionCount:0,booklets:[]})})),total,page:v.page,pageSize:v.pageSize};
}
