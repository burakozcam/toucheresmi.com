import {prisma} from './db';
import {withResultSnapshots} from './result-snapshot-storage';
import {aggregateResults,isDeleted,snapshotFingerprint} from './result-data';
import {reportBenchmarks} from './report-benchmarks';
import {resultGrade} from '../lib/result-grade';
/** One scoped batch for an entire response, including separate uploads of the same exam.
 * Only aggregates are attached to the public report. Other students never cross the boundary. */
export async function portalComparisons(rows:any[],schoolId:string,academicYear:string){
 if(!rows.length)return rows;
 const known=new Map(rows.map(row=>[row.resultId,row.snapshot]));
 const metadata=await prisma.opticalResult.findMany({where:{schoolId,keyId:{in:[...new Set(rows.map(row=>row.reportKeyId))]},nextRevision:null,studentPublished:true,OR:[{academicYear},{academicYear:null}]},omit:{snapshot:true},orderBy:{createdAt:'asc'}});
 const candidates=await withResultSnapshots(prisma,metadata.map(row=>known.has(row.id)?{...row,snapshot:known.get(row.id)}:row));
 const groups=new Map<string,typeof candidates>();
 const identity=(keyId:string,snapshot:any)=>JSON.stringify([keyId,snapshotFingerprint(snapshot)]);
 for(const row of candidates){if(isDeleted(row.snapshot))continue;const key=identity(row.keyId,row.snapshot),group=groups.get(key)??[];group.push(row);groups.set(key,group);}
 const benchmarks=new Map<string,ReturnType<typeof reportBenchmarks>>();
 for(const [key,records]of groups){const view=aggregateResults(records);if(view)benchmarks.set(key,reportBenchmarks([view]));}
 return rows.map(row=>{const values=benchmarks.get(identity(row.reportKeyId,row.snapshot));if(!values)return {...row,report:{...row.report,comparison:{...row.report.comparison,lessonMeans:{},lessonPercentages:{}}}};
  const means=values.grades[resultGrade(row.student.branch)]??values.all;
  return {...row,snapshot:{...row.snapshot,reportResources:{schoolBenchmarks:values}},report:{...row.report,comparison:{...row.report.comparison,lessonMeans:means.lessons,lessonPercentages:means.percentages}}};
 });
}
