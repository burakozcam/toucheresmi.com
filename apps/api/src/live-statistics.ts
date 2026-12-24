import {prisma} from './db';
type Counts={exams:number;keys:number;users:number;results:number;measuredAt:string};
let snapshot:Counts|null=null,expires=0,pending:Promise<Counts>|null=null;
/** Public aggregates only. A single shared in-process refresh per five minutes; no visit-level counting. */
export async function liveStatistics():Promise<Counts>{
 if(snapshot&&Date.now()<expires)return snapshot;if(pending)return pending;
 pending=(async()=>{
  const [institutions,students,optical]=await Promise.all([
   prisma.school.count({where:{active:true}}),
   prisma.$queryRaw<{count:number}[]>`SELECT COUNT(DISTINCT "studentId")::int AS count FROM "StudentYearIdentity" p JOIN "School" s ON s.id=p."schoolId" WHERE p."archivedAt" IS NULL AND s.active=true`,
   prisma.$queryRaw<{exams:number;papers:number}[]>`WITH current AS (SELECT r."keyId",r."academicYear",CASE WHEN jsonb_typeof(r.snapshot)='string' AND pg_input_is_valid(r.snapshot #>> '{}','jsonb') THEN (r.snapshot #>> '{}')::jsonb ELSE r.snapshot END AS doc FROM "OpticalResult" r JOIN "School" s ON s.id=r."schoolId" WHERE s.active=true AND NOT EXISTS(SELECT 1 FROM "OpticalResult" newer WHERE newer."supersedesId"=r.id)) SELECT COUNT(DISTINCT ("keyId","academicYear")) FILTER (WHERE doc->>'deletedAt' IS NULL)::int AS exams,COALESCE(SUM(CASE WHEN jsonb_typeof(doc->'data'->'students')='array' THEN jsonb_array_length(doc->'data'->'students') ELSE 0 END) FILTER (WHERE doc->>'deletedAt' IS NULL),0)::int AS papers FROM current`
  ]);
  const next={exams:optical[0].exams,keys:institutions,users:students[0].count,results:optical[0].papers,measuredAt:new Date().toISOString()};
  if(Object.entries(next).some(([key,value])=>key!=='measuredAt'&&(!Number.isSafeInteger(value)||Number(value)<0)))throw Error('Invalid aggregate');snapshot=next;expires=Date.now()+300000;return next;
 })().finally(()=>{pending=null});return pending;
}
