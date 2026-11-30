import {publicCodeHash} from "./public-result-codes";
import {humanVerificationConfig} from "./captcha-config";
import {enrichReportView} from "./report-metadata";
import {env} from "./config";
import {verifyHuman} from "./human-verification";
import { resultGrade } from "../lib/result-grade";
import express from "express";
import { z } from "zod";
import {Prisma} from '@prisma/client';
import { prisma } from "./db";
import { RequestLimiter } from "./rate-limit";
import { examView } from "./result-routes";
import { identityHash,studentNumberKey,matchesReportAccessCode } from "./result-identity";
import { isDeleted } from "./result-data";
import { reportPdf } from "./result-pdf";
export const publicResultsRouter=express.Router();
publicResultsRouter.use((_req,res,next)=>{res.setHeader("Cache-Control","private, no-store");next();});
publicResultsRouter.use(new RequestLimiter(30,10*60_000).middleware());
const wrap=(fn:(req:express.Request,res:express.Response)=>Promise<void>):express.RequestHandler=>async(req,res,next)=>{try{await fn(req,res);}catch(e){if(e instanceof z.ZodError){res.status(400).json({error:e.issues[0]?.message??"Kurum, sınıf, öğrenci bilgisini kontrol edin."});return;}if(e instanceof Error&&!((e as any).code)&&/eşleştirme|çelişen|cevap anahtarları/.test(e.message)){res.status(400).json({error:"Sonuç kayıtlarının eşleştirmesi belirsiz. Kurumunuzdan kayıtları kontrol etmesini isteyin."});return;}next(e);}};
// No public institution/class directory: a personal capability resolves only its own institution.
for(const path of ["/schools","/classes","/grades"])publicResultsRouter.get(path,(_req,res)=>{res.status(403).json({error:"Kurumunuzu kişisel sınav erişim kodunuzla bulun."});});
const lookup=z.object({schoolId:z.string().min(1).max(100),branch:z.string().min(1).max(100).optional(),grade:z.string().regex(/^\d{1,2}$/).optional(),identifier:z.string().trim().min(1).max(30),keyId:z.string().optional(),studentId:z.string().optional()});
export async function lookupStudentResults(input:z.infer<typeof lookup>,accessCode?:string,numberOnly=false){
 if(!numberOnly&&!input.grade&&!input.branch)return[];
 if(numberOnly&&!await prisma.school.findFirst({where:{id:input.schoolId,active:true,publicNumberLookup:true},select:{id:true}}))return[];
 const school=await prisma.school.findFirst({where:{id:input.schoolId,active:true},select:{id:true}});if(!school)return[];
 // Match in PostgreSQL before transferring/hydrating large snapshot JSON. Still
 // load the complete matched exam so identity ambiguity and ranking rules hold.
 const rows=numberOnly?await prisma.$queryRaw<Array<{keyId:string;id:string;academicYear:string|null}>>(Prisma.sql`
  SELECT DISTINCT r."keyId",r.id,r."academicYear",r."createdAt" FROM "OpticalResult" r
  WHERE r."schoolId"=${input.schoolId} AND r."studentPublished"=true
    AND r.snapshot->>'deletedAt' IS NULL
    AND ((r."academicYear" IS NOT NULL AND NOT EXISTS(SELECT 1 FROM "SchoolResultYear" y WHERE y."schoolId"=r."schoolId" AND y."academicYear"=r."academicYear" AND y."closedAt" IS NOT NULL))
      OR (r."academicYear" IS NULL AND NOT EXISTS(SELECT 1 FROM "SchoolResultYear" y WHERE y."schoolId"=r."schoolId")))
    AND NOT EXISTS(SELECT 1 FROM "PortalMatchIssue" i WHERE i."resultId"=r.id AND i."studentNo"=${studentNumberKey(input.identifier)})
    AND NOT EXISTS(SELECT 1 FROM "StudentPortal" p WHERE p."schoolId"=r."schoolId" AND p."academicYear"=r."academicYear" AND regexp_replace(p."studentNo", '^0+(?=[0-9])', '')=${studentNumberKey(input.identifier)} AND p."disabledAt" IS NOT NULL)
    AND NOT EXISTS(SELECT 1 FROM "OpticalResult" n WHERE n."supersedesId"=r.id)
    AND EXISTS(SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(r.snapshot->'data'->'students')='array' THEN r.snapshot->'data'->'students' ELSE '[]'::jsonb END) s
      WHERE regexp_replace(btrim(COALESCE(s->>'studentNo',s->>'id')), '^0+(?=[0-9])', '')=${studentNumberKey(input.identifier)})
 `):await prisma.opticalResult.findMany({where:{schoolId:input.schoolId,nextRevision:null,studentPublished:true},select:{keyId:true,snapshot:true}});
 const results:any[]=[];
 const years=numberOnly?[...new Set((rows as Array<{academicYear:string|null}>).map(row=>row.academicYear))]:[undefined];
 for(const academicYear of years){
  const yearRows=numberOnly?(rows as Array<{keyId:string;id:string;academicYear:string|null}>).filter(row=>row.academicYear===academicYear):rows;
  const keys=[...new Set(yearRows.filter(row=>!('snapshot' in row)||!isDeleted(row.snapshot)).map(row=>row.keyId))].filter(id=>!input.keyId||input.keyId===id);
  const ownResults:any[]=[];
  for(const key of keys){
   const allowedIds=numberOnly?new Set((yearRows as Array<{id:string}>).filter(row=>(row as any).keyId===key).map(row=>row.id)):undefined;
   const view=await examView(input.schoolId,key,true,undefined,allowedIds);if(!view)continue;
   const students=view.data.students.filter(s=>(numberOnly||(input.grade?resultGrade(s.branch)===input.grade:s.branch===input.branch))&&(studentNumberKey(s.studentNo??s.id)===studentNumberKey(input.identifier)||(!numberOnly&&s.identityHash===identityHash(input.identifier)))&&(!accessCode||matchesReportAccessCode(accessCode,input.schoolId,key,s)));
   const person=(s:any)=>s.identityHash??`${studentNumberKey(s.studentNo??s.id)}:${s.name.trim().toLocaleUpperCase('tr-TR')}`;
   if(new Set(students.map(person)).size>1)throw new z.ZodError([{code:"custom",path:["identifier"],message:"Öğrenci numarası birden fazla kayıtla eşleşiyor. Kurumunuzdan eşleştirmeyi kontrol etmesini isteyin."}]);
   for(const student of students.filter(s=>!input.studentId||s.id===input.studentId))ownResults.push({view,student,academicYear,createdAt:numberOnly?yearRows.filter(row=>row.keyId===key).map(row=>(row as any).createdAt).sort((a,b)=>+new Date(b)-+new Date(a))[0]??null:null});
  }
  const matchedPeople=new Set(ownResults.map(({student})=>student.identityHash??`${studentNumberKey(student.studentNo??student.id)}:${student.name.trim().toLocaleUpperCase('tr-TR')}`));
  if(matchedPeople.size>1)throw new z.ZodError([{code:"custom",path:["identifier"],message:"Öğrenci numarası birden fazla kayıtla eşleşiyor. Kurumunuzdan eşleştirmeyi kontrol etmesini isteyin."}]);
  results.push(...ownResults);
 }

 return results;
}
// Only the public result summary leaves these handlers; never return a snapshot or identity fields.
export function publicResultSummary({view,student,academicYear}:any){return ({academicYear,keyId:view.keyId,examName:view.keyName,schoolName:view.schoolName,student:{id:student.id,name:student.name,studentNo:student.studentNo,branch:student.branch},summary:view.summary.find((r:any)=>r.id===student.id),ranking:view.rankings[student.id]});}
export async function resolveExamCode(accessCode:string){
 const index=await prisma.publicResultCode.findUnique({where:{codeHash:publicCodeHash(accessCode)}});
 const school=index?await prisma.school.findFirst({where:{id:index.schoolId,active:true},select:{id:true,name:true}}):null;
 const view=index&&school?await examView(index.schoolId,index.keyId,true):null;
 const students=view?.data.students.filter(s=>matchesReportAccessCode(accessCode,index!.schoolId,index!.keyId,s))??[];
 return school&&view&&students.length===1?{school,view,student:students[0]}:null;
}
publicResultsRouter.use(["/lookup","/pdf","/resolve"],async(req,res,next)=>{
 if(req.method!=="POST"){next();return;}
 const config=humanVerificationConfig();
 if(!await verifyHuman(req.body?.humanToken,"results",config)){res.status(403).json({error:"Güvenlik doğrulaması tamamlanamadı. Google hizmetine erişimi kontrol edip yeniden deneyin."});return;}next();
});
publicResultsRouter.post("/resolve",wrap(async(req,res)=>{
 const input=z.object({accessCode:z.string().trim().regex(/^[A-Za-z0-9_-]{16}$/)}).parse(req.body);
 const found=await resolveExamCode(input.accessCode);
 if(!found){res.status(404).json({error:"Bu kodla erişilebilir sonuç bulunamadı. Kod geçersiz, iptal edilmiş veya sonuç yayımdan kaldırılmış olabilir."});return;}
 res.json({school:found.school,grade:resultGrade(found.student.branch),results:[publicResultSummary(found)]});
}));
publicResultsRouter.post("/lookup",wrap(async(req,res)=>{const input=lookup.extend({accessCode:z.string().regex(/^[A-Za-z0-9_-]{16}$/,"Kurumunuzdan aldığınız erişim kodunu girin veya öğrenci hesabınızla giriş yapın.")}).parse(req.body),found=await lookupStudentResults(input,input.accessCode);if(!found.length){res.status(404).json({error:"Bu bilgilerle erişilebilir sonuç bulunamadı. Kurum, sınıf, öğrenci bilgisi ve erişim kodunu kontrol edin."});return;}
 res.json(found.map(publicResultSummary));
}));
publicResultsRouter.post("/pdf",wrap(async(req,res)=>{const input=lookup.extend({accessCode:z.string().regex(/^[A-Za-z0-9_-]{16}$/),keyId:z.string().min(1),showSiteAddress:z.boolean().default(true),showSchoolParticipation:z.boolean().default(true),showGeneralParticipation:z.boolean().default(true),templateId:z.enum(["classic-card","analysis-card","table-card","summary-card","two-page-card","detailed-card"]).optional()}).parse(req.body),found=await lookupStudentResults(input,input.accessCode);if(!found.length){res.status(404).json({error:"Sonuç bulunamadı veya bilgiler geçersiz."});return;}const {view,student}=found[0];res.attachment("ogrenci-karnesi.pdf").type("application/pdf").send(await reportPdf(await enrichReportView(view),{kind:"cards",order:"name",hideIdentity:true,studentId:student.id,templateId:input.templateId,showGeneralParticipation:input.showGeneralParticipation,showSchoolParticipation:input.showSchoolParticipation,showSiteAddress:input.showSiteAddress}));}));
