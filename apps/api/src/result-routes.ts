import {acquireCpuLease} from './resource-admission';
import {reportPackage} from '../lib/report-packages';
import {resolvedOpticalView} from './result-student-links';
import {examWorkspace,workspaceQuery,workspaceSourceState,opticalYearFilter} from './exam-workspace';
import {scoreDetails} from "./score-details";
import {deletionInput,deletionPreview,deletionToken,validDeletionToken,changeResultSeries} from './result-deletion';
import {keyFingerprint} from "./optical-review";
import {createReadStream} from 'node:fs';
import {reportFrame,writeReportFrame} from './report-frames';
import fs from 'node:fs/promises';
import path from 'node:path';
import {env} from './config';
import {studentZip} from './report-zip';
import {resultListMetadata,withResultSnapshots} from "./result-snapshot-storage";
import { resultRankings } from "./result-rankings";
import {indexResultCodes} from "./public-result-codes";
import { dealerPermission, schoolScope, activity } from "./dealer-policy";
import { SecurityError } from "./security-errors";
import {studentReportAccessCode} from "./result-identity";
import {reportBenchmarks} from "./report-benchmarks";
import {enrichReportView} from "./report-metadata";
import { reportTemplates,reportTemplate } from "../lib/report-templates";
import express from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import type { AuthenticatedRequest } from "./auth";
import { aggregateResults,isDeleted,safeSnapshot,snapshotFingerprint } from "./result-data";
import { reportPdf,reportExcelRows,selectedStudents,type ReportOptions } from "./result-pdf";
export const resultRouter=express.Router();
const scope=(req:AuthenticatedRequest)=>schoolScope(req.user!);
const wrap=(fn:(req:AuthenticatedRequest,res:express.Response)=>Promise<void>):express.RequestHandler=>async(req,res,next)=>{try{await fn(req as AuthenticatedRequest,res);}catch(e){if(e instanceof SecurityError){next(e);return;}if(e instanceof z.ZodError){res.status(400).json({error:e.issues[0]?.message});return;}if(e instanceof Error&&!((e as any).code)){res.status(400).json({error:e.message});return;}next(e);}};
export async function examView(schoolId:string,keyId:string,publishedOnly=false,onStage?:(stage:string,ms:number)=>void,allowedResultIds?:Set<string>,comparisonScope?:Prisma.SchoolWhereInput,academicYear?:string){
 let measuredAt=performance.now();const mark=(stage:string)=>{const now=performance.now();onStage?.(stage,now-measuredAt);measuredAt=now;};
 // Read metadata first: unrelated academic years must not transfer large JSON snapshots.
 const candidates=await prisma.opticalResult.findMany({where:{keyId,...opticalYearFilter(academicYear),nextRevision:null,school:comparisonScope??{id:schoolId}},omit:{snapshot:true},orderBy:{createdAt:"asc"}});
 const ownRows=await withResultSnapshots(prisma,candidates.filter(r=>(!allowedResultIds||allowedResultIds.has(r.id))&&r.schoolId===schoolId&&(!publishedOnly||r.studentPublished)));
 mark("resultsAndSnapshots");
 const own=ownRows.filter(r=>!isDeleted(r.snapshot));
 if(new Set(own.map(row=>row.academicYear??'legacy')).size>1)throw new SecurityError(409,'Aynı sınavın birden çok akademik yıl kaydı var. Önce yılı açıkça seçin.');
 const view=aggregateResults(own);if(!view)return null;
 mark("studentPreparation");
 const cohortYears=new Set(own.map(row=>row.academicYear??'legacy'));
 const snapshots=new Map(ownRows.map(row=>[row.id,row]));
 const remaining=await withResultSnapshots(prisma,candidates.filter(row=>cohortYears.has(row.academicYear??'legacy')&&!snapshots.has(row.id)));
 for(const row of remaining)snapshots.set(row.id,row);
 const all=candidates.flatMap(row=>{const loaded=snapshots.get(row.id);return loaded&&cohortYears.has(row.academicYear??'legacy')?[loaded]:[];});
 mark("cohortSnapshots");
 const grouped=new Map<string,typeof all>();
 for(const row of all){if(!cohortYears.has(row.academicYear??'legacy')||isDeleted(row.snapshot)||snapshotFingerprint(row.snapshot as any)!==view.keyFingerprint)continue;const rows=grouped.get(row.schoolId)??[];rows.push(row);grouped.set(row.schoolId,rows);}
 const cohorts=[...grouped.values()].map(rows=>rows.length===own.length&&rows.every((row,i)=>row.id===own[i].id)?view:aggregateResults(rows)).filter(Boolean) as NonNullable<ReturnType<typeof aggregateResults>>[];
 const locations=await prisma.school.findMany({where:{id:{in:cohorts.map(c=>c.schoolId)}},select:{id:true,city:true,district:true}});
 mark("cohortsAndLocations");
 const {rankings,generalCount}=resultRankings(view,cohorts,locations);
 mark("rankings");
 const benchmarks=reportBenchmarks(cohorts);
 mark("benchmarks");
 // Exact ranks/participation are allowed; suppress small cross-institution means that can expose a peer's score.
 const safeMean=(value:any)=>value.count>=5&&cohorts.length>=2?value:{...value,score:null,lessons:{},percentages:{}};
 const currentKey=await prisma.opticalKey.findUnique({where:{id:keyId},select:{questions:true,penalty:true,publication:{select:{examName:true}}}});let stale=true;try{stale=!currentKey||keyFingerprint(currentKey.questions,currentKey.penalty)!==view.keyFingerprint;}catch{}
 if(publishedOnly&&stale)return null;
 return {...await resolvedOpticalView(prisma,own,view),...(currentKey?.publication?.examName?{keyName:currentKey.publication.examName}:{}),keyId,answerKeyStatus:{stale,resultFingerprint:view.keyFingerprint},rankings,generalCount,benchmarks:{all:safeMean(benchmarks.all),grades:Object.fromEntries(Object.entries(benchmarks.grades).map(([g,v])=>[g,safeMean(v)]))}};
}
resultRouter.get("/report-templates",(_req,res)=>{res.json(reportTemplates);});
async function allowed(req:AuthenticatedRequest,schoolId:string){return prisma.school.findFirst({where:{id:schoolId,...scope(req)},select:{id:true}});}
// A compact, scoped exam/institution index. Do not transfer student snapshots for selection.
resultRouter.get("/result-catalog",wrap(async(req,res)=>{
 const schools=await prisma.school.findMany({where:{active:true,...scope(req)},select:{id:true,name:true,city:true,district:true},orderBy:{name:'asc'},take:1001});
 if(schools.length>1000)throw new SecurityError(422,'Rapor kataloğu 1.000 kurum sınırını aşıyor. Kurum kapsamını yöneticiyle daraltın.');
 if(!schools.length){res.json({schools:[],exams:[]});return;}
 const rows=await prisma.$queryRaw<Array<{id:string;schoolId:string;name:string;publisher:string;grade:number|null;uploadCount:bigint;createdAt:Date;academicYears:string[]}>>(Prisma.sql`
  SELECT k.id,r."schoolId",COALESCE(p."examName",k."institutionTitle",k.name) AS name,COALESCE(pub.name,'') AS publisher,p.grade,
         COUNT(*) AS "uploadCount",MAX(r."createdAt") AS "createdAt",jsonb_agg(DISTINCT COALESCE(r."academicYear",'legacy')) AS "academicYears"
  FROM "OpticalResult" r JOIN "OpticalKey" k ON k.id=r."keyId"
  LEFT JOIN "PublishedAnswerKey" p ON p.id=k."publicationId" LEFT JOIN "Publisher" pub ON pub.id=p."publisherId"
  WHERE r."schoolId" IN (${Prisma.join(schools.map(s=>s.id))}) AND (r.snapshot->>'deletedAt') IS NULL
    AND NOT EXISTS(SELECT 1 FROM "OpticalResult" n WHERE n."supersedesId"=r.id)
  GROUP BY k.id,r."schoolId",p."examName",pub.name,p.grade ORDER BY MAX(r."createdAt") DESC LIMIT 5001`);
 if(rows.length>5000)throw new SecurityError(422,'Rapor kataloğu 5.000 sınav/kurum ilişkisini aşıyor. Kurum kapsamını yöneticiyle daraltın.');
 const exams=new Map<string,any>();for(const row of rows){const existing=exams.get(row.id);if(existing){existing.schoolIds.push(row.schoolId);existing.academicYears=[...new Set([...existing.academicYears,...row.academicYears])];existing.schoolYears[row.schoolId]=row.academicYears;existing.uploadCount+=Number(row.uploadCount);}else{const {schoolId,...exam}=row;exams.set(row.id,{...exam,uploadCount:Number(row.uploadCount),schoolIds:[schoolId],schoolYears:{[schoolId]:row.academicYears}});}}
 res.json({schools,exams:[...exams.values()]});
}));
resultRouter.get("/result-exams",wrap(async(req,res)=>{const schoolId=z.string().min(1).parse(req.query.schoolId);if(!await allowed(req,schoolId)){res.status(403).json({error:"Kurum erişimi yok."});return;}
 const rows=await prisma.opticalResult.findMany({where:{schoolId,nextRevision:null},select:{id:true,keyId:true,createdAt:true,key:{select:{name:true,publication:{select:{examName:true,publisher:{select:{name:true}}}}}}},orderBy:{createdAt:"desc"}});
 const metadata=await resultListMetadata(prisma,rows.map(row=>row.id),true);
 const grouped=new Map<string,any>();for(const row of rows.filter(r=>!metadata.get(r.id)?.deletedAt)){const current=grouped.get(row.keyId);if(current){current.uploadCount++;continue;}grouped.set(row.keyId,{id:row.keyId,name:row.key.publication?.examName??metadata.get(row.id)?.keyName??row.key.name,publisher:row.key.publication?.publisher?.name??"",createdAt:row.createdAt,uploadCount:1});}res.json([...grouped.values()]);
}));
resultRouter.get('/result-exams/:id/workspace',wrap(async(req,res)=>{const input=workspaceQuery.parse(req.query);res.setHeader('Cache-Control','private, no-store');res.json(await examWorkspace(req,String(req.params.id),input,()=>examView(input.schoolId,String(req.params.id),false,undefined,undefined,scope(req),input.academicYear)));}));
resultRouter.get("/result-exams/:id",wrap(async(req,res)=>{const schoolId=z.string().min(1).parse(req.query.schoolId);if(!await allowed(req,schoolId)){res.status(403).json({error:"Kurum erişimi yok."});return;}const view=await examView(schoolId,String(req.params.id),false,undefined,undefined,scope(req),workspaceQuery.shape.academicYear.parse(req.query.academicYear));if(!view){res.status(404).json({error:"Kayıtlı sınav sonucu yok."});return;}res.json(safeSnapshot(view));}));
resultRouter.get('/result-exams/:id/score-details/:studentId',wrap(async(req,res)=>{
 if(req.user!.role!=='SUPER_ADMIN'){res.status(403).json({error:'Puan ayrıntıları yalnız yetkili yöneticiye açıktır.'});return;}
 const schoolId=z.string().min(1).parse(req.query.schoolId);if(!await allowed(req,schoolId)){res.status(403).json({error:'Kurum erişimi yok.'});return;}
 const view=await examView(schoolId,String(req.params.id),false,undefined,undefined,scope(req),workspaceQuery.shape.academicYear.parse(req.query.academicYear));if(!view){res.status(404).json({error:'Sonuç bulunamadı.'});return;}
 const sourceRevisions=await prisma.opticalResult.findMany({where:{id:{in:view.sourceResultIds},schoolId,keyId:String(req.params.id)},select:{id:true,seriesId:true,revision:true}});
 res.json({...scoreDetails(view,String(req.params.studentId),null),sourceResultIds:view.sourceResultIds,sourceRevisions});
}));
resultRouter.get("/result-exams/:id/access-codes",wrap(async(req,res)=>{
 const schoolId=z.string().min(1).parse(req.query.schoolId);if(!await allowed(req,schoolId)){res.status(403).json({error:"Kurum erişimi yok."});return;}
 const keyId=String(req.params.id),view=await examView(schoolId,keyId,false,undefined,undefined,scope(req));if(!view){res.status(404).json({error:"Sonuç bulunamadı."});return;}
 await indexResultCodes(prisma,schoolId,keyId,view.data.students);
 res.setHeader("Cache-Control","private, no-store");res.json(view.data.students.map(s=>({studentId:s.id,name:s.name,studentNo:s.studentNo,branch:s.branch,accessCode:studentReportAccessCode(schoolId,keyId,s)})));
}));
const optionsSchema=z.object({academicYear:z.string().regex(/^(20\d{2}-20\d{2}|legacy)$/).optional(),expectedWorkspaceDigest:z.string().regex(/^[a-f0-9]{64}$/).optional(),studentIds:z.string().min(1).max(3000).transform(value=>value.split(',')).pipe(z.array(z.string().regex(/^r[1-9]\d{0,4}$/)).min(1).max(250).refine(ids=>new Set(ids).size===ids.length)).optional(),profileId:z.string().min(1).max(100).optional(),package:z.coerce.number().int().min(1).max(20).optional(),schoolId:z.string().min(1),kind:z.enum(["cards","school","classes"]).default("cards"),order:z.enum(["score","name"]).default("score"),showSiteAddress:z.enum(["true","false"]).default("true"),showSchoolParticipation:z.enum(["true","false"]).default("true"),showGeneralParticipation:z.enum(["true","false"]).default("true"),hideIdentity:z.enum(["true","false"]).default("true"),grade:z.string().regex(/^\d{1,2}$/).optional(),templateId:z.string().optional(),branch:z.string().optional(),studentId:z.string().optional(),progress:z.enum(["frames"]).optional(),format:z.enum(["pdf","xlsx","zip"]).default("pdf")});
resultRouter.get("/result-exams/:id/export",wrap(async(req,res)=>{const input=optionsSchema.parse(req.query);if(!await allowed(req,input.schoolId)){res.status(403).json({error:"Kurum erişimi yok."});return;}const release=acquireCpuLease(input.schoolId);try{const state=await workspaceSourceState(req,input.schoolId,String(req.params.id),input.academicYear);if(input.expectedWorkspaceDigest&&input.expectedWorkspaceDigest!==state.digest)throw new SecurityError(409,'Sonuç listesi değişti; seçimi yenileyin.');const currentScope=async()=>{const fresh=await workspaceSourceState(req,input.schoolId,String(req.params.id),input.academicYear);if(fresh.digest!==state.digest)throw new SecurityError(409,'Rapor hazırlanırken kaynak veya öğrenci bağlantısı değişti.');};const view=await examView(input.schoolId,String(req.params.id),false,undefined,undefined,scope(req),input.academicYear);if(!view){res.status(404).json({error:"Sonuç bulunamadı."});return;}if(view.answerKeyStatus.stale)throw new SecurityError(409,'Bu sınavın cevap anahtarı veya puanlama ayarları değiştirilmiştir. Güncel karne oluşturmak için sonuçları yeniden değerlendirin.');await dealerPermission(req.user!,"canExport");reportTemplate(input.kind,input.templateId);const options:ReportOptions={...input,showSiteAddress:input.showSiteAddress==="true",showSchoolParticipation:input.showSchoolParticipation==="true",showGeneralParticipation:input.showGeneralParticipation==="true",hideIdentity:req.user!.role==="SCHOOL_ADMIN"||input.hideIdentity==="true"};if(input.studentIds&&(input.studentId||input.profileId))throw new SecurityError(400,'Tekil veya çoklu öğrenci seçimi kullanın.');if(input.studentIds&&input.studentIds.some(id=>!view.data.students.some(student=>student.id===id)))throw new SecurityError(409,'Seçili öğrenci sonuç kapsamında değil.');if(input.profileId){const matches=view.data.students.filter((student:any)=>student.linkAuthority?.status==='LINKED'&&student.linkAuthority.profileId===input.profileId);if(matches.length!==1)throw new SecurityError(409,'Öğrencinin güncel sınav bağlantısı tekil değil. Eşleştirme merkezinden inceleyin.');options.studentId=matches[0].id;}if(!selectedStudents(view,options).length){res.status(400).json({error:"Seçilen öğrenci veya sınıf için sonuç yok."});return;}res.setHeader("Cache-Control","private, no-store");
 if(input.format==="zip"){
  if(input.kind!=="cards"){res.status(400).json({error:"ZIP yalnız öğrenci karneleri için kullanılabilir."});return;}
  const candidates=selectedStudents(view,options),packet=reportPackage(candidates,input.package??1);if(!packet)throw new SecurityError(404,'Karne paketi bulunamadı.');if(candidates.length>250&&input.package===undefined)throw new SecurityError(400,'250 sınırından fazla karne için paketi açıkça seçin.');
  const controller=new AbortController();const abort=()=>controller.abort();res.once("close",abort);
  let directory:string|undefined;const framed=input.progress==='frames';
  if(framed){res.type('application/vnd.kurumsalsinav.report-frames');res.setHeader('X-Accel-Buffering','no');res.flushHeaders();}
  try{if(framed)await writeReportFrame(res,'P',{stage:'data'});const metadataAt=performance.now(),enriched=await enrichReportView(view),metadataMs=performance.now()-metadataAt;
   const output=await studentZip(enriched,options,path.join(env.STORAGE_DIR,"report-temp"),controller.signal,framed?(done,total)=>writeReportFrame(res,'P',{stage:'pdf',done,total}):undefined,{studentIds:packet.rows.map(s=>s.id),schoolId:input.schoolId,leaseHeld:true});directory=output.directory;
   await dealerPermission(req.user!,"canExport");await currentScope();await activity(prisma,req.user!,"REPORT_PDF",{schoolId:input.schoolId,keyId:String(req.params.id),studentCount:output.metrics.count});
   if(!framed)res.setHeader("Server-Timing",`metadata;dur=${metadataMs.toFixed(1)}, pdf;dur=${output.metrics.pdfMs.reduce((a,b)=>a+b,0).toFixed(1)}, zip;dur=${output.metrics.zipMs.toFixed(1)}`);
   if(framed){await writeReportFrame(res,'P',{stage:'zip'});for await(const chunk of createReadStream(output.file,{highWaterMark:64*1024})){controller.signal.throwIfAborted();await writeReportFrame(res,'Z',chunk as Buffer);}await writeReportFrame(res,'D',{size:output.metrics.size,count:output.metrics.count});res.end();return;}
   res.setHeader("X-Report-Count",String(output.metrics.count));
   await new Promise<void>((resolve,reject)=>{res.download(output.file,"ogrenci-karneleri.zip",error=>error?reject(error):resolve());});
  }catch(error){if(framed){if(!res.destroyed){res.write(reportFrame('E',{error:'Öğrenci karneleri hazırlanamadı. Bağlantınızı ve erişim yetkinizi kontrol edip yeniden deneyin.'}));res.end();}return;}throw error;}finally{res.removeListener("close",abort);if(directory)await fs.rm(directory,{recursive:true,force:true});}return;
 }
 if(input.format==="pdf"){const bytes=await reportPdf(await enrichReportView(view),options,{leaseHeld:true});await dealerPermission(req.user!,"canExport");await currentScope();await activity(prisma,req.user!,"REPORT_PDF",{schoolId:input.schoolId,keyId:String(req.params.id),studentCount:selectedStudents(view,options).length});res.attachment("sinav-sonuclari.pdf").type("application/pdf").send(bytes);return;}const xlsx=require("xlsx"),book=xlsx.utils.book_new();const branches=input.kind==="classes"?[...new Set(selectedStudents(view,options).map(s=>s.branch))]:[input.branch];for(const [i,branch]of branches.entries())xlsx.utils.book_append_sheet(book,xlsx.utils.aoa_to_sheet(reportExcelRows(view,{...options,branch})),input.kind==="classes"?`${i+1}-${branch}`.replace(/[\\/?:*\[\]]/g,"-").slice(0,31):"Sonuçlar");
 if(input.kind==="cards"){const outcomes=[["Öğrenci No","Ders","Soru","Öğrenci Cevabı","Doğru Cevap","Kazanım Kodu","Kazanım"]];for(const s of selectedStudents(view,options))view.data.questions.forEach((q,i)=>outcomes.push([options.hideIdentity&&/^\d{11}$/.test(s.studentNo??s.id)?"***********":s.studentNo??s.id,q.lesson,String(q.number),s.answers[i],q.answer,q.outcomeCode??"",q.outcomeName??""]));xlsx.utils.book_append_sheet(book,xlsx.utils.aoa_to_sheet(outcomes),"Kazanımlar");}
 await dealerPermission(req.user!,"canExport");await currentScope();await activity(prisma,req.user!,"REPORT_EXCEL",{schoolId:input.schoolId,keyId:String(req.params.id),studentCount:selectedStudents(view,options).length});
 res.attachment("sinav-sonuclari.xlsx").type("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet").send(xlsx.write(book,{type:"buffer",bookType:"xlsx"}));
}finally{release();}
}));
for(const restore of [false,true])resultRouter.post(`/results/:id/${restore?"restore":"delete"}`,wrap(async(req,res)=>{
 z.object({confirm:z.literal(true).optional()}).parse(req.body);if(!restore&&req.body.confirm!==true){res.status(400).json({error:"Silme işlemini onaylayın."});return;}
 await prisma.$transaction(async tx=>{
  await dealerPermission(req.user!,"canDeleteResult",tx,true);
  await changeResultSeries(tx,req.user!,String(req.params.id),restore);
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});res.json({message:restore?"Değerlendirme geri yüklendi. Öğrenci yayını kapalıdır.":"Değerlendirme geri alınabilir biçimde kaldırıldı."});
}));

resultRouter.post('/deletion-preview',wrap(async(req,res)=>{
 const input=deletionInput.parse(req.body);const preview=await prisma.$transaction(tx=>deletionPreview(tx,req.user!,input),{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
 res.setHeader('Cache-Control','private, no-store');res.json({counts:preview.counts,reviewToken:deletionToken(req.user!.id,preview.fingerprint)});
}));
resultRouter.post('/deletion-apply',wrap(async(req,res)=>{
 const {reviewToken,confirmation,...body}=z.object({reviewToken:z.string().max(2000),confirmation:z.literal('ONAYLA')}).passthrough().parse(req.body);const input=deletionInput.parse(body);
 const counts=await prisma.$transaction(async tx=>{const preview=await deletionPreview(tx,req.user!,input);if(!validDeletionToken(reviewToken,req.user!.id,preview.fingerprint))throw new SecurityError(409,'Seçilen veriler veya yetki kapsamı değişti. Kapsamı yeniden inceleyin.');for(const row of preview.rows)await changeResultSeries(tx,req.user!,row.id,input.deleted);return preview.counts;},{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:60000});
 res.json({counts,message:input.deleted?'Değerlendirmeler geri alındı. Öğrenci yayını kapalıdır.':'Değerlendirmeler geri alınabilir biçimde kaldırıldı. Özgün TXT arşivde korunur.'});
}));
