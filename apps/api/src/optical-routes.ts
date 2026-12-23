import {isYksOnlyLayout} from '../lib/yks-boundary';
import {validateScoringScope} from '../lib/scoring-selection';
import {scoreDetails} from "./score-details";
import {reviewOpticalUpload,restoreUploadSources} from "./optical-upload-validation";
import {resolveInstitutionStudents} from "./optical-student-matching";
import {keyMetadata} from './optical-metadata';
import {resultListMetadata} from './result-snapshot-storage';
import {resultGroupRemovalRouter} from "./result-group-removal";
import {evaluationKeyWhere} from "./optical-catalog";
import {evaluationCatalogRouter} from './catalog-routes';
import {attachResultPortalsSafely as attachResultPortals} from "./automatic-portals";
import {fmtScope,fmtAvailable,presentFmt,sourceInput,inspectAuthoringSource,authoredInput,authoredMetadata} from "./fmt-authoring";
import {evaluationChanges} from './evaluation-changes';
import {batchReevaluationRouter} from './batch-reevaluation';
import {examStructure,builtinExamTemplates} from './exam-template-core';
import {recordKeyRevision,requireKeyConfirmation,revisionFingerprint} from './key-revision';
import {announceFmt} from './announcements';
import {fmtDisplayLibrary} from './fmt-display-library';
import {examReportLogoRouter} from "./exam-report-logo";
import {cpuInfer,cpuReader,cpuMatch,cpuParse,cpuJob} from "./cpu-jobs";
import {writeResultSnapshot,withResultSnapshots} from "./result-snapshot-storage";
import {inspectTxt} from "./txt-limits";
import {heavyWorkGuard} from "./heavy-work";
import {indexResultCodes} from "./public-result-codes";
import { dealerPermission, schoolScope, authorizeEvaluation, activity, regionAllowed, regionError } from "./dealer-policy";
import { carryReaderGrants } from "./reader-grants";
import { SecurityError } from "./security-errors";
import {resultEditRouter} from "./result-edit";
import builtinScoreProfile from "../lib/ozdebir-profile.json";
import {lessonIdentity} from "../lib/evaluation-compatibility";
import {configuredNewExamProfile} from "./scoring-profile";
import {evaluationReader} from "./evaluation-reader";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { canonicalJson } from "./canonical-json";
import { env } from "./config";
import {currentAcademicYear} from "../lib/academic-year";
import { checksum, keyFingerprint, reviewSnapshot, reEvaluate, scoreChanges, type Snapshot } from "./optical-review";
import { examQuality } from "./exam-quality";
import multer from "multer";
import { Prisma, Role } from "@prisma/client";
import { z } from "zod";
import { prisma } from "./db";
import { requireAuth, requireRole, type AuthenticatedRequest } from "./auth";
import { decodeOptical, opticalLayoutSchema, opticalQuestionsSchema, parseOptical, opticalSummary } from "./optical-core";
import { RequestLimiter } from "./rate-limit";
import { evaluationPublicationWhere, evaluationQuestions, evaluationExamChoice } from "./optical-catalog";
import { hasFmt } from "./fmt-share";
import { fmtBytes } from "./fmt-download";
import { findLibraryFmt, libraryFmtBytes } from "./fmt-library";
import { fmtProof,checkFmtProof,verificationSchema,inspectFmtCoordinates } from "./fmt-verification";
import { createAnswerKeyPdf } from "./answer-key-pdf";
import { detectFmtSource } from "./fmt-source";
import { analyzeFmt } from "./fmt-analyze";
import { bulkTemplatesInput,templateInput,fmtContentIdentity } from "./fmt-bulk";
import { previewFmt } from "./fmt-preview";
import {txtArchiveRouter} from "./txt-archive-routes";
import {readArchivedTxts,archiveScope,evaluatedContext} from "./txt-archive";
import {studentNumberKey} from "./result-identity";
import { resultRouter } from "./result-routes";
import { identityHash,encryptIdentity } from "./result-identity";
import { isDeleted,safeSnapshot,mergeStudentData,compatibleStudent,aggregateResults } from "./result-data";
import { inferFmt } from "./fmt-inference";
import { convertTxt } from "./txt-converter";
import { matchExamAnswers } from "./optical-exam-matching";

import { systemEvaluationTemplates, systemEvaluationTemplate, systemStorageId, sameExecutableLayout, evaluationTemplateChoices } from "./evaluation-templates";
import {readerFamily} from './optical-readers';
import {redactOpticalText} from '../lib/optical-privacy';

export const opticalRouter = express.Router();
opticalRouter.use((_req,res,next)=>{res.setHeader("Cache-Control","private, no-store");next();});
opticalRouter.use(requireAuth, (req: AuthenticatedRequest,res,next)=>{
  if (req.user?.role !== Role.SUPER_ADMIN && req.user?.role !== Role.DEALER && req.user?.role !== Role.SCHOOL_ADMIN) {res.status(403).json({error:"Bu bölüm yalnızca yönetici ve bayilere açıktır."});return;} next();
});
opticalRouter.use('/evaluation-catalog',evaluationCatalogRouter);
opticalRouter.use(heavyWorkGuard());
opticalRouter.use(async(req:AuthenticatedRequest,res,next)=>{try{
 const path=req.path,method=req.method;let permission:import("./dealer-policy").DealerPermission|undefined;
 if(/\/export$/.test(path))permission="canExport";
 else if(/\/(?:delete|restore)$/.test(path)&&method==="POST")permission="canDeleteResult";
 else if(path.includes("/re-evaluate"))permission="canReevaluate";
 else if(/\/edit(?:-preview)?$/.test(path))permission="canEditResult";
 else if(["/evaluate","/preview"].includes(path))permission="canEvaluate";
 if(permission)await dealerPermission(req.user!,permission);next();
 }catch(e){next(e);}});
opticalRouter.use((req:AuthenticatedRequest,res,next)=>{res.on("finish",()=>{if(res.statusCode>=400&&["/evaluate","/preview"].includes(req.path)&&req.user)void activity(prisma,req.user,"EVALUATION_FAILED",{...((req as any).evaluationContext??{}),success:false}).catch(()=>{});});next();});
opticalRouter.use(resultGroupRemovalRouter,batchReevaluationRouter,examReportLogoRouter,resultEditRouter,resultRouter,txtArchiveRouter);
type Handler = (req: AuthenticatedRequest,res: express.Response)=>Promise<void>;
const wrap = (handler: Handler): express.RequestHandler => async(req,res,next)=>{
  try {res.locals??={};await handler(req as AuthenticatedRequest,res);} catch(error) {
    if(error instanceof SecurityError){next(error);return;}
    if(error instanceof z.ZodError){res.status(400).json({error:error.issues[0]?.message ?? "Geçersiz veri."});return;}
    if(error instanceof Prisma.PrismaClientKnownRequestError){
      if(error.code==="P2034"){res.status(409).json({error:"Sonuç eşzamanlı olarak değişti. Listeyi ve önizlemeyi yenileyin."});return;}
      if(error.code==="P2002"){res.status(409).json({error:"Bu kayıt zaten var veya sonuç sürümü değişti. Listeyi yenileyip mevcut kaydı açın."});return;}
      if(["P2021","P2022"].includes(error.code)){res.status(503).json({error:"Optik değerlendirme veritabanı güncellemesi henüz uygulanmamış."});return;}
    }
    next(error);
  }
};
const admin = requireRole(Role.SUPER_ADMIN);
const scope = (req: AuthenticatedRequest): Prisma.SchoolWhereInput => schoolScope(req.user!);
const idParam = (req: AuthenticatedRequest)=>String(req.params.id ?? "");

opticalRouter.get('/exam-templates',admin,wrap(async(req,res)=>{
 const saved=await prisma.opticalExamTemplate.findMany({where:{createdById:req.user!.id},orderBy:{createdAt:'desc'},take:100});res.json([...builtinExamTemplates,...saved]);
}));
opticalRouter.post('/exam-templates',admin,wrap(async(req,res)=>{
 const input=z.object({name:z.string().trim().min(2).max(120),structure:examStructure}).parse(req.body);
 const record=await prisma.$transaction(async tx=>{const record=await tx.opticalExamTemplate.create({data:{name:input.name,structure:input.structure,createdById:req.user!.id}});await tx.auditLog.create({data:{actorUserId:req.user!.id,actorName:req.user!.id,action:'EXAM_TEMPLATE_CREATE',targetType:'OpticalExamTemplate',targetId:record.id,summary:'Değişmez sınav yapısı kaydedildi; FMT ve geçmiş sınavlar değişmedi.'}});return record;});res.status(201).json(record);
}));
opticalRouter.get("/templates", wrap(async(req,res)=>{
  res.json((await prisma.opticalTemplate.findMany({where:req.user!.role===Role.SUPER_ADMIN?{}:fmtAvailable(req.user!),include:{publisher:{select:{id:true,name:true}}},orderBy:{createdAt:"desc"}})).filter(t=>!isYksOnlyLayout(t.layout)));
}));
opticalRouter.get("/fmt-library",wrap(async(req,res)=>{
 const saved=await prisma.opticalTemplate.findMany({where:req.user!.role===Role.SUPER_ADMIN?{}:{AND:[fmtScope(req.user!)],OR:[{active:true},...(req.user!.role===Role.SCHOOL_ADMIN?[{ownerSchoolId:req.user!.schoolId!}]:[{ownerDealerId:req.user!.dealerId!}])]},include:{publisher:{select:{id:true,name:true}},_count:{select:{results:true}}},orderBy:{createdAt:"desc"}});
 res.json(fmtDisplayLibrary(saved.filter(t=>!isYksOnlyLayout(t.layout)).map(presentFmt)));
}));
opticalRouter.get('/fmt-inspect/:id',wrap(async(req,res)=>{
 const id=idParam(req);if(id.startsWith('example:')){const code=id.slice(8),entry=findLibraryFmt(code);if(!entry)throw new SecurityError(404,'FMT bulunamadı.');const bytes=libraryFmtBytes(code),report=inspectAuthoringSource({kind:entry.file.endsWith('.bldm')?'bldm':'fmt',bytes:bytes.toString('base64')});res.json({name:entry.name,originalFmt:report.originalFmt,layout:report.layout});return;}
 const item=await prisma.opticalTemplate.findFirst({where:{id,...fmtScope(req.user!)}});if(!item||isYksOnlyLayout(item.layout))throw new SecurityError(404,'FMT erişimi yok.');res.json({name:item.name,originalFmt:item.originalFmt,layout:item.layout});
}));
opticalRouter.get("/evaluation-templates", wrap(async(req,res)=>{
  const system=systemEvaluationTemplates();
  const saved=await prisma.opticalTemplate.findMany({where:{AND:[fmtScope(req.user!)],OR:[{active:true},...(req.user!.role===Role.SCHOOL_ADMIN?[{ownerSchoolId:req.user!.schoolId!,institutionEnabled:true}]:[]),{id:{in:system.flatMap(t=>[t.id,systemStorageId(t)])}}]},select:{id:true,name:true,layout:true,grade:true,active:true,ownerSchoolId:true,institutionEnabled:true,publisher:{select:{id:true,name:true}}},orderBy:{createdAt:"desc"}});
  res.json(evaluationTemplateChoices(saved.filter(t=>!isYksOnlyLayout(t.layout)).map(presentFmt)).map(({originalFmt,originalBase64,...metadata}:any)=>({...metadata,privacyLayouts:readerFamily(metadata.layout)?.records.map(r=>r.layout)??[metadata.layout]})));
}));
opticalRouter.get("/templates/examples/:code/download",wrap(async(req,res)=>{
 const code=String(req.params.code),entry=findLibraryFmt(code);if(!entry){res.status(404).json({error:"Sistem FMT dosyası bulunamadı."});return;}
 res.attachment(entry.downloadName).type("application/octet-stream").send(libraryFmtBytes(code));
}));
opticalRouter.get("/templates/:id/download",wrap(async(req,res)=>{
  const template=await prisma.opticalTemplate.findFirst({where:{id:idParam(req),...(req.user!.role===Role.SUPER_ADMIN?{}:fmtAvailable(req.user!))}});
  if(!template||isYksOnlyLayout(template.layout)){res.status(404).json({error:"Etkin FMT dosyası bulunamadı."});return;}
  if(!hasFmt(template)){res.status(404).json({error:"Bu şablonda özgün FMT dosyası yok. JSON yerleşimi FMT olarak indirilemez; özgün dosyayı yeniden içe aktarın."});return;}
  const extension=(template.validation as {kind?:string}|null)?.kind==="bldm"?".bldm":".fmt";
  const filename=template.name.replace(/[\\/:*?"<>|\x00-\x1f]/g,"-").replace(/\.fmt$/i,"").slice(0,140)+extension;
  res.setHeader("Cache-Control","private, no-store");res.attachment(filename).type("application/octet-stream").send(fmtBytes(template.originalFmt,template.originalBase64));
}));
opticalRouter.get("/templates/:id/layout",wrap(async(req,res)=>{
 const template=await prisma.opticalTemplate.findFirst({where:{id:idParam(req),...(req.user!.role===Role.SUPER_ADMIN?{}:fmtAvailable(req.user!))}});if(!template||isYksOnlyLayout(template.layout)){res.status(404).json({error:"Şablon bulunamadı."});return;}
 res.attachment(`${template.name.replace(/[\\/:*?"<>|]/g,"-")}.layout.json`).type("application/json").send(JSON.stringify({schemaVersion:1,name:template.name,layout:template.layout},null,2));
}));
opticalRouter.post("/fmt-authoring/inspect",wrap(async(req,res)=>{
  const source=sourceInput.parse(req.body);
  try{res.json(inspectAuthoringSource(source));}catch(e){res.status(400).json({error:(e as Error).message});}
}));
opticalRouter.post("/fmt-authoring",wrap(async(req,res)=>{
  const input=authoredInput.parse(req.body), user=req.user!;
  fmtScope(user);
  const owner=user.role===Role.DEALER?await prisma.dealer.findUniqueOrThrow({where:{id:user.dealerId!},select:{id:true,name:true}}):null;
  let validation;
  try{validation=authoredMetadata(input,user.id);}catch(e){res.status(400).json({error:(e as Error).message});return;}
  const schoolOwner=user.role===Role.SCHOOL_ADMIN?await prisma.school.findUniqueOrThrow({where:{id:user.schoolId!},select:{id:true,name:true}}):null;
  const record=await prisma.opticalTemplate.create({data:{
    ...(schoolOwner?{ownerSchoolId:schoolOwner.id,active:false,institutionEnabled:true}:{}),
    name:schoolOwner?`${input.name} (${schoolOwner.name})`:owner?`${input.name} (${owner.name})`:input.name,grade:input.grade,ownerDealerId:owner?.id,
    layout:input.layout,originalFmt:input.source?decodeOptical(Buffer.from(input.source.bytes,"base64")):"",
    originalBase64:input.source?.bytes,validation:validation as Prisma.InputJsonValue
  },select:{id:true,name:true}});
  res.status(201).json(record);
}));
opticalRouter.post("/templates/analyze",admin,wrap(async(req,res)=>{
 const {originalFmt}=z.object({originalFmt:z.string().min(1).max(64000)}).parse(req.body);try{res.json({...analyzeFmt(originalFmt),detectedSource:detectFmtSource(originalFmt)});}catch(e){res.status(400).json({error:(e as Error).message});}
}));
opticalRouter.post("/templates",admin,wrap(async(req,res)=>{
  const data=templateInput.parse(req.body);
  const verification=verificationSchema.safeParse(data.verification);
  if(!verification.success||!checkFmtProof(req.user!.id,data.originalFmt,data.layout,verification.data)){res.status(400).json({error:"Koordinat / TXT / kodlama testini ve okuyucu uyumluluk onayını tamamlayın."});return;}
  const {verification:_,...record}=data;
  const validation={readerName:verification.data.readerName,readerConfirmed:true,encoding:verification.data.encoding,coordinates:inspectFmtCoordinates(data.originalFmt,data.layout)};
  const validationIdentity=(value:unknown)=>canonicalJson(value&&typeof value==="object"&&!Array.isArray(value)?Object.fromEntries(Object.entries(value).filter(([key])=>key!=="verifiedAt")):null);
  const created=await prisma.$transaction(async tx=>{
   await tx.$executeRaw`SELECT pg_advisory_xact_lock(1387108)`;
   const existing=await tx.opticalTemplate.findMany({where:{publisherId:record.publisherId??null,grade:record.grade??null,sourceFormat:record.sourceFormat??null},select:{id:true,originalFmt:true,originalBase64:true,layout:true,validation:true}});
   const duplicate=existing.some(t=>{if(!t.originalFmt||!fmtBytes(t.originalFmt,t.originalBase64).equals(fmtBytes(record.originalFmt,record.originalBase64))||!sameExecutableLayout(t.layout,record.layout))return false;const system=systemEvaluationTemplate(t.id);return !!system&&sameExecutableLayout(t.layout,system.layout)||validationIdentity(t.validation)===validationIdentity(validation);});
   if(duplicate)throw new SecurityError(409,"Aynı dosya, yerleşim ve doğrulama bu yayınevi/sınıf için zaten kayıtlı. Mevcut FMT’yi kullanın.","FMT_DUPLICATE");
   const saved=await tx.opticalTemplate.create({data:{...record,validation:{...validation,verifiedAt:new Date().toISOString()} as unknown as Prisma.InputJsonValue,layout:data.layout as Prisma.InputJsonValue}});
   await announceFmt(tx,saved.id,req.user!.id);return saved;
  });
  res.status(201).json(created);
}));
opticalRouter.post("/templates/bulk",admin,wrap(async(req,res)=>{
  const {templates}=bulkTemplatesInput.parse(req.body);
  for(const t of templates){const v=verificationSchema.safeParse(t.verification);if(!v.success||!checkFmtProof(req.user!.id,t.originalFmt,t.layout,v.data)){res.status(400).json({error:`${t.name}: koordinat / TXT testi ve okuyucu onayı eksik veya değişti.`});return;}}
  const outcome=await prisma.$transaction(async tx=>{
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(1387108)`;
    const existing=await tx.opticalTemplate.findMany({where:{name:{in:templates.map(t=>t.name),mode:"insensitive"}},select:{name:true}});
    if(existing.length)return{error:`Kayıtlı şablon adı var: ${existing.map(t=>t.name).join(", ")}. İsimleri düzeltin; hiçbir kayıt eklenmedi.`};
    const saved=await tx.opticalTemplate.findMany({select:{name:true,originalFmt:true,layout:true}});
    const duplicate=templates.find(t=>saved.some(s=>s.originalFmt&&fmtContentIdentity(s)===fmtContentIdentity(t)));
    if(duplicate)return{error:`${duplicate.name}: aynı FMT içeriği ve TXT yerleşimi zaten kayıtlı; mevcut şablonu kullanın.`};
    const created=[];for(const t of templates){const {verification,...data}=t;created.push(await tx.opticalTemplate.create({data:{...data,validation:{readerName:verification!.readerName,readerConfirmed:true,encoding:verification!.encoding,verifiedAt:new Date().toISOString(),coordinates:inspectFmtCoordinates(t.originalFmt,t.layout)} as unknown as Prisma.InputJsonValue,layout:t.layout as Prisma.InputJsonValue}}));}for(const item of created)await announceFmt(tx,item.id,req.user!.id);return{created};
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
  if("error"in outcome){res.status(409).json({error:outcome.error});return;}res.status(201).json(outcome.created);
}));
// New row-wise endpoint; preserve the existing atomic bulk API for old callers.
opticalRouter.post("/templates/bulk-rows",admin,wrap(async(req,res)=>{
 const input=z.object({templates:z.array(z.unknown()).min(1).max(30)}).parse(req.body),results=[];
 for(const [index,value]of input.templates.entries()){
 const parsed=templateInput.safeParse(value);if(!parsed.success){results.push({index,status:"error",error:parsed.error.issues[0]?.message??"Satır geçersiz."});continue;}
 const t=parsed.data,source=t.sourceFormat==="auto"?detectFmtSource(t.originalFmt):t.sourceFormat;
 if(!t.grade||!t.publisherId||!source){results.push({index,status:"error",error:"Sınıf, yayınevi ve kaynak seçin. Kaynak algılanamıyorsa F, O veya MANUEL seçin."});continue;}
 const v=verificationSchema.safeParse(t.verification);if(!v.success||!checkFmtProof(req.user!.id,t.originalFmt,t.layout,v.data)){results.push({index,status:"error",error:"Koordinat / TXT testi ve onayı eksik veya değişti."});continue;}
 try{
 const result=await prisma.$transaction(async tx=>{
 await tx.$executeRaw`SELECT pg_advisory_xact_lock(1387108)`;
 if(!await tx.publisher.findUnique({where:{id:t.publisherId!},select:{id:true}}))return{error:"Yayınevi bulunamadı."};
 const saved=await tx.opticalTemplate.findMany({select:{name:true,originalFmt:true,layout:true}});
 if(saved.some(row=>row.name.toLocaleLowerCase("tr-TR")===t.name.toLocaleLowerCase("tr-TR")))return{error:"Bu isimde FMT zaten kayıtlı."};
 if(saved.some(row=>row.originalFmt&&fmtContentIdentity(row)===fmtContentIdentity(t)))return{error:"Aynı FMT içeriği ve yerleşimi zaten kayıtlı."};
 const {verification,...data}=t;
 const record=await tx.opticalTemplate.create({data:{...data,sourceFormat:source,layout:t.layout as Prisma.InputJsonValue,validation:{readerName:v.data.readerName,readerConfirmed:true,encoding:v.data.encoding,verifiedAt:new Date().toISOString(),coordinates:inspectFmtCoordinates(t.originalFmt,t.layout)} as unknown as Prisma.InputJsonValue}});await announceFmt(tx,record.id,req.user!.id);return{id:record.id,name:record.name};
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
 results.push("error"in result?{index,status:"error",error:result.error}:{index,status:"success",...result});
 }catch{results.push({index,status:"error",error:"Kayıt tamamlanamadı. Listeyi yenileyip tekrar kontrol edin; başarılı satırlar korunur."});}
 }
 res.json({results,successCount:results.filter(r=>r.status==="success").length});
}));
opticalRouter.patch("/templates/:id",wrap(async(req,res)=>{
  const data=z.object({active:z.boolean()}).parse(req.body);
  const writable=req.user!.role===Role.SUPER_ADMIN?{}:req.user!.role===Role.SCHOOL_ADMIN?{ownerSchoolId:req.user!.schoolId!}:{ownerDealerId:req.user!.dealerId!,ownerSchoolId:null};
  fmtScope(req.user!);
  if(!await prisma.opticalTemplate.findFirst({where:{id:idParam(req),...writable}})){res.status(404).json({error:"FMT bulunamadı."});return;}
  res.json(await prisma.opticalTemplate.update({where:{id:idParam(req)},data:req.user!.role===Role.SCHOOL_ADMIN?{institutionEnabled:data.active}:data}));
}));
opticalRouter.get("/publishers",wrap(async(_req,res)=>{res.json(await prisma.publisher.findMany({select:{id:true,name:true},orderBy:{name:"asc"}}));}));
opticalRouter.get("/evaluation-exams",wrap(async(_req,res)=>{
  const exams=await prisma.publishedAnswerKey.findMany({where:evaluationPublicationWhere,include:{publisher:{select:{id:true,name:true}},opticalKey:{select:{id:true,penalty:true}}},orderBy:[{publisher:{name:"asc"}},{examName:"asc"}]});
  const metadata=await keyMetadata(prisma,exams.map(e=>e.opticalKey?.id!).filter(Boolean),true);
  res.json(exams.map(e=>evaluationExamChoice(e,metadata.get(e.opticalKey?.id!))));
}));
opticalRouter.get("/keys",wrap(async(req,res)=>{
  const available=req.user!.role!==Role.SUPER_ADMIN||req.query.available==="true";
  const keys=await prisma.opticalKey.findMany({where:available?{schoolId:null,publication:evaluationPublicationWhere}:{schoolId:null},omit:{questions:true},include:{publication:{include:{publisher:{select:{id:true,name:true}}}}},orderBy:{createdAt:"desc"}});
  const metadata=await keyMetadata(prisma,keys.map(k=>k.id),true);
  res.json(keys.filter(k=>metadata.get(k.id)?.evaluationReady===true).map(key=>{const m=metadata.get(key.id)!;return{id:key.id,name:key.publication?.examName??key.name,penalty:key.penalty,active:available?true:key.active,publicationId:key.publicationId,publisher:key.publication?.publisher??null,grade:key.publication?.grade??null,createdAt:key.createdAt,questionCount:m.questionCount,lessonCounts:m.lessonCounts,booklets:m.booklets};}));
}));
opticalRouter.get("/keys/:id",admin,wrap(async(req,res)=>{
  const key=await prisma.opticalKey.findUnique({where:{id:idParam(req)},include:{publication:{select:{examName:true,grade:true,publisher:{select:{name:true}}}}}});
  if(!key){res.status(404).json({error:"Cevap anahtarı bulunamadı."});return;}
  const groups=await prisma.opticalResult.groupBy({by:['schoolId'],where:{keyId:key.id,nextRevision:null},_count:{_all:true}});
  res.json({...key,name:key.publication?.examName??key.name,fingerprint:revisionFingerprint(key.questions,key.penalty),impact:{resultCount:groups.reduce((n,g)=>n+g._count._all,0),schoolCount:groups.length}});
}));
opticalRouter.post("/keys",admin,wrap(async(req,res)=>{
  const data=z.object({name:z.string().trim().min(2).max(180),penalty:z.union([z.literal(0),z.literal(3),z.literal(4)]),confirmImport:z.literal(true),questions:opticalQuestionsSchema,publicationId:z.string().min(1).optional()}).parse(req.body);
  if(data.publicationId&&!await prisma.publishedAnswerKey.findUnique({where:{id:data.publicationId}})){res.status(400).json({error:"Arşivdeki sınav bulunamadı."});return;}
  if(data.publicationId){try{evaluationQuestions(data.questions);}catch(e){res.status(400).json({error:(e as Error).message});return;}}
  if(data.publicationId){const publication=await prisma.publishedAnswerKey.findUnique({where:{id:data.publicationId},include:{publisher:true}});if(publication)data.questions=await configuredNewExamProfile(data.questions,publication.publisher.name,publication.grade,publication.examName);}
  const {confirmImport,...keyData}=data;
  res.status(201).json(await prisma.opticalKey.create({data:{...keyData,questions:data.questions as Prisma.InputJsonValue}}));
}));
opticalRouter.patch("/keys/:id",admin,wrap(async(req,res)=>{
  const input=z.object({active:z.boolean().optional(),publicationId:z.string().min(1).optional(),questions:opticalQuestionsSchema.optional(),penalty:z.union([z.literal(0),z.literal(3),z.literal(4)]).optional(),confirmImport:z.boolean().optional(),expectedFingerprint:z.string().optional(),confirmation:z.string().max(20).optional(),reason:z.string().trim().max(1000).optional()}).refine(d=>d.active!==undefined||d.publicationId!==undefined||d.questions!==undefined||d.penalty!==undefined).parse(req.body);
  if(input.publicationId&&!await prisma.publishedAnswerKey.findUnique({where:{id:input.publicationId}})){res.status(400).json({error:"Arşivdeki sınav bulunamadı."});return;}
  const contentChange=input.questions!==undefined||input.penalty!==undefined;
  if(contentChange&&!input.confirmImport){res.status(400).json({error:"Tam önizlemeyi inceleyip anahtar değişikliğini onaylayın."});return;}
  let generatedPath:string|undefined;
  const save=async(tx:Prisma.TransactionClient)=>{
    const current=await tx.opticalKey.findUnique({where:{id:idParam(req)}});
    if(!current)return{status:404,error:"Cevap anahtarı bulunamadı."};
    if(input.publicationId&&current.publicationId&&input.publicationId!==current.publicationId)return{status:409,error:"Bu anahtar zaten bir sınava bağlı. Farklı sınav için yeni anahtar oluşturun."};
    if(contentChange&&input.expectedFingerprint!==revisionFingerprint(current.questions,current.penalty))return{status:409,error:"Anahtar başka bir işlemde değişti. Güncel kaydı yeniden açın."};
    if((current.publicationId||input.publicationId)&&input.questions){try{evaluationQuestions(input.questions);}catch(e){return {status:400,error:(e as Error).message};}}
    if(input.questions&&(current.publicationId||input.publicationId)){const publication=await tx.publishedAnswerKey.findUnique({where:{id:current.publicationId??input.publicationId!},select:{grade:true}});if(publication)validateScoringScope(input.questions,publication.grade);}
    if(contentChange){const count=await tx.opticalResult.count({where:{keyId:current.id}});requireKeyConfirmation(count>0,input.confirmation,input.reason);await recordKeyRevision(tx,current,{questions:input.questions??current.questions,penalty:input.penalty??current.penalty},req.user!.id,input.reason??'Yönetici anahtar düzenlemesi');}
    const {expectedFingerprint,confirmImport,confirmation,reason,...data}=input;
    const key=await tx.opticalKey.update({where:{id:idParam(req)},data:{...data,...(data.questions?{questions:data.questions as Prisma.InputJsonValue}:{})}});
    if(contentChange&&key.publicationId){
      const publication=await tx.publishedAnswerKey.findUnique({where:{id:key.publicationId},include:{publisher:true}});
      if(publication){
        const bytes=await createAnswerKeyPdf(evaluationQuestions(key.questions),{examName:publication.examName,grade:publication.grade,publisherName:publication.publisher.name});
        const storedFileName=`${crypto.randomUUID()}.generated-answer.pdf`;
        const directory=path.resolve(env.STORAGE_DIR,"answer-keys",publication.id);fs.mkdirSync(directory,{recursive:true});generatedPath=path.join(directory,storedFileName);fs.writeFileSync(generatedPath,bytes);
        await tx.answerKeyFile.create({data:{answerKeyId:publication.id,category:"ANSWER_KEY",generated:true,originalFileName:"Onaylı Cevap Anahtarı.pdf",storedFileName,mimeType:"application/pdf",size:bytes.length,storagePath:generatedPath}});
      }
    }
    return{key};
  };
  const result=await (contentChange?prisma.$transaction(save,{isolationLevel:Prisma.TransactionIsolationLevel.Serializable}):save(prisma)).catch(error=>{if(generatedPath)fs.rmSync(generatedPath,{force:true});throw error;});
  if("error"in result){res.status(result.status!).json({error:result.error});return;}
  res.json(result.key);
}));
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:2*1024*1024,files:10,fields:12,fieldSize:90000}});
const uploadLimit=new RequestLimiter(30,10*60_000).middleware();
const inferenceLimit=new RequestLimiter(90,10*60_000).middleware(req=>(req as AuthenticatedRequest).user!.id);
opticalRouter.post("/templates/preview",uploadLimit,upload.single("file"),wrap(async(req,res)=>{
  if(!req.file||!/\.txt$/i.test(req.file.originalname)){res.status(400).json({error:"En fazla 2 MB örnek TXT dosyası seçin."});return;}
  const input=z.object({originalFmt:z.string().max(64000).optional(),readerName:z.string().trim().max(120).optional(),layout:z.string().max(12000),encoding:z.enum(["auto","utf-8","windows-1254"]).default("auto")}).parse(req.body);
  let layout;try{layout=opticalLayoutSchema.parse(JSON.parse(input.layout));}catch{res.status(400).json({error:"FMT yerleşimi geçersiz. Alan çakışmalarını ve karakter konumlarını düzeltin."});return;}
  try{const report=previewFmt(decodeOptical(req.file.buffer,input.encoding),layout);const coordinates=input.originalFmt?inspectFmtCoordinates(input.originalFmt,layout):null;if(coordinates&&!coordinates.valid){report.canSave=false;report.errors.push(...coordinates.errors);report.errorCount+=coordinates.errors.length;}res.json({...report,coordinates,validationToken:report.canSave&&input.originalFmt!==undefined&&(input.readerName?.length??0)>=2?fmtProof(req.user!.id,input.originalFmt,layout,input.readerName!,input.encoding):undefined});}catch(e){res.status(400).json({error:(e as Error).message});}
}));
async function inferenceTemplates(req:AuthenticatedRequest){
 const saved=await prisma.opticalTemplate.findMany({where:{AND:[fmtScope(req.user!)],OR:[{active:true},...(req.user!.role===Role.SCHOOL_ADMIN?[{ownerSchoolId:req.user!.schoolId!,institutionEnabled:true}]:[]),{id:{in:systemEvaluationTemplates().flatMap(t=>[t.id,systemStorageId(t)])}}]},select:{id:true,name:true,layout:true,active:true,ownerSchoolId:true,institutionEnabled:true}});
 return evaluationTemplateChoices(saved.filter(t=>!isYksOnlyLayout(t.layout)).map(presentFmt));
}
opticalRouter.post("/infer-fmt",inferenceLimit,upload.single("file"),wrap(async(req,res)=>{
 const input=z.object({fileIds:z.array(z.string().min(1)).min(1).max(10).optional()}).parse(req.body);
 let files:Express.Multer.File[]=[];
 if(input.fileIds)files=(await readArchivedTxts(req.user!,input.fileIds)).map(item=>item.file);
 else if(req.file&&/\.txt$/i.test(req.file.originalname))files=[req.file];
 if(!files.length){res.status(400).json({error:"Bir TXT dosyası seçin."});return;}
 const templates=await inferenceTemplates(req);
 const reports=[];for(const file of files)reports.push(await cpuInfer(decodeOptical(file.buffer),templates));
 res.json(reports);
}));
opticalRouter.post("/suggest-exams",inferenceLimit,upload.single("file"),wrap(async(req,res)=>{
 const input=z.object({fileIds:z.array(z.string().min(1).max(100)).min(1).max(10).refine(ids=>new Set(ids).size===ids.length).optional(),templateId:z.string().min(1).max(100)}).parse(req.body);
 let archived:Array<{file:Express.Multer.File}>;
 try{archived=input.fileIds?await readArchivedTxts(req.user!,input.fileIds):req.file?[{file:req.file}]:[];if(!archived.length)throw Error("Bir TXT dosyası seçin.");}catch(error){res.status(400).json({error:(error as Error).message});return;}
 const template=await evaluationTemplate(input.templateId,req);
 if(!template){res.status(404).json({error:"Etkin bir FMT seçin."});return;}
 for(const item of archived){if(!/\.txt$/i.test(item.file.originalname))throw new SecurityError(400,"TXT dosyası seçin.");inspectTxt(decodeOptical(item.file.buffer));}
 const decoded=archived.map(item=>decodeOptical(item.file.buffer).replace(/[\r\n]+$/g,"")).join("\n");
 const publications=await prisma.publishedAnswerKey.findMany({where:evaluationPublicationWhere,include:{publisher:{select:{name:true}},opticalKey:true},orderBy:[{publisher:{name:"asc"}},{examName:"asc"}]});
 const items=[];let incompatibleCount=0,firstIncompatibleReason="";
 for(const publication of publications){
  // Let health checks and other connections run between catalog candidates.
  await new Promise<void>(resolve=>setImmediate(resolve));
  if(!publication.opticalKey)continue;
  try{
   const questions=evaluationQuestions(publication.opticalKey.questions);
   const match=await cpuMatch(decoded,opticalLayoutSchema.parse(template.layout),questions);
   if(match)items.push({id:publication.opticalKey.id,publicationId:publication.id,name:publication.examName,publisher:publication.publisher.name,grade:publication.grade,...match});
  }catch(error){if(error instanceof SecurityError)throw error;if(!(error instanceof Error))throw error;incompatibleCount++;firstIncompatibleReason||=error.message;}
 }
 items.sort((a,b)=>b.matchPercent-a.matchPercent||b.compared-a.compared||a.name.localeCompare(b.name,"tr"));
 res.json({items:items.slice(0,5),incompatibleCount,firstIncompatibleReason});
}));
for(const mode of ["preview","download"]){
  opticalRouter.post(`/convert/${mode}`,uploadLimit,upload.single("file"),wrap(async(req,res)=>{
    res.setHeader("Cache-Control","private, no-store");
    const input=z.object({sourceId:z.string().min(1).max(100),targetId:z.string().min(1).max(100),inputEncoding:z.enum(["auto","utf-8","windows-1254"]).default("auto"),outputEncoding:z.enum(["utf-8","windows-1254"]).default("windows-1254"),lineEnding:z.enum(["crlf","lf","preserve"]).default("preserve"),keyId:z.string().max(100).optional(),reviewOverflow:z.enum(["true","false"]).default("false"),nameParts:z.string().max(1000000).optional(),lessonMap:z.string().max(10000).optional(),allowLoss:z.enum(["true","false"]).default("false")}).parse(req.body);
    if(!req.file||!/\.txt$/i.test(req.file.originalname)){res.status(400).json({error:"En fazla 2 MB boyutunda TXT dosyası yükleyin."});return;}
    let lessonMap:Record<string,string>|undefined;let nameParts:Record<string,{name:string;surname:string}>|undefined;
    try{if(input.nameParts)nameParts=z.record(z.string().regex(/^[1-9]\d{0,3}$/),z.object({name:z.string().min(1).max(300),surname:z.string().min(1).max(300)})).parse(JSON.parse(input.nameParts));if(input.lessonMap)lessonMap=z.record(z.string().max(80),z.string().max(80)).parse(JSON.parse(input.lessonMap));}catch{res.status(400).json({error:"Ders eşleştirmeleri geçersiz."});return;}
    const[source,target]=await Promise.all([evaluationTemplate(input.sourceId,req),evaluationTemplate(input.targetId,req)]);
    if(!source||!target){res.status(404).json({error:"Etkin kaynak ve hedef FMT seçin."});return;}
    let questionCounts:Record<string,number>|undefined;
    if(input.keyId){const key=await prisma.opticalKey.findFirst({where:{id:input.keyId,schoolId:null,...(req.user!.role===Role.SUPER_ADMIN?{}:{publication:evaluationPublicationWhere})}});if(!key){res.status(404).json({error:"Yetkili sınav bulunamadı."});return;}questionCounts={};for(const q of evaluationQuestions(key.questions))questionCounts[q.lesson]=Math.max(questionCounts[q.lesson]??0,...Object.values(q.positions));}
    let result;try{result=convertTxt(decodeOptical(req.file.buffer,input.inputEncoding),opticalLayoutSchema.parse(source.layout),opticalLayoutSchema.parse(target.layout),{lessonMap,nameParts,questionCounts,reviewOverflow:input.reviewOverflow==="true",lineEnding:input.lineEnding==="preserve"?undefined:input.lineEnding,encoding:input.outputEncoding,allowLoss:input.allowLoss==="true"});}catch(e){res.status(400).json({error:e instanceof Error?e.message:"TXT dönüştürülemedi."});return;}
    if(mode==="preview"){res.json(result.report);return;}
    if(!result.report.canDownload){res.status(400).json({error:result.report.errorCount?"Sığmayan alanları ve hataları düzeltmeden çıktı indirilemez.":"Aktarılmayacak alanları kontrol edip veri kaybı onayını işaretleyin."});return;}
    const original=req.file.originalname.split(/[\\/]/).at(-1)!.replace(/\.txt$/i,"");
    const filename=`${original}-${target.name}`.replace(/[\\/:*?"<>|\x00-\x1f]/g,"-").slice(0,160)+".txt";
    res.attachment(filename).type("application/octet-stream").send(result.bytes);
  }));
}
async function evaluationTemplate(id:string,req:AuthenticatedRequest){
  const system=systemEvaluationTemplate(id);
  const saved=await prisma.opticalTemplate.findFirst({where:{id,...fmtScope(req.user!),...(system?{}:fmtAvailable(req.user!))}});
  if(!system)return saved?presentFmt(saved):null;
  if(id!==system.id){const base=await prisma.opticalTemplate.findFirst({where:{id:system.id}});if(base?.active===false)return null;}
  if(saved?.active===false)return null;
  // Retain the corrupt/old row and every historical foreign key. New evaluations
  // use a deterministic canonical row instead of mutating the old definition.
  const storageId=id!==system.id?id:saved&&!sameExecutableLayout(saved.layout,system.layout)?systemStorageId(system):system.id;
  if(storageId!==id){const stored=await prisma.opticalTemplate.findFirst({where:{id:storageId}});if(stored?.active===false)return null;if(stored&&!sameExecutableLayout(stored.layout,system.layout))throw new Error("Sistem FMT kaydı doğrulanmış yerleşimle çelişiyor. Yönetici kontrolü gerekli.");}
  return {...system,id:storageId};
}
for(const endpoint of ["preview","evaluate"]){
  opticalRouter.post(`/${endpoint}`,uploadLimit,upload.fields([{name:"file",maxCount:1},{name:"files",maxCount:10}]),wrap(async(req,res)=>{
    const input=z.object({fileIds:z.array(z.string().min(1).max(100)).min(1).max(10).refine(ids=>new Set(ids).size===ids.length,"Aynı TXT iki kez seçilemez.").optional(),missingBooklet:z.enum(["A","B","C","D"]).optional(),mergeSessions:z.enum(["true","false"]).default("true"),replaceConflicts:z.enum(["true","false"]).default("false"),confirmRejectedRecords:z.enum(["true","false"]).default("false"),schoolId:z.string().min(1).max(100),templateId:z.string().min(1).max(100),keyId:z.string().min(1).max(100),encoding:z.enum(["auto","utf-8","windows-1254"]).default("auto"),confirmWarnings:z.enum(["true","false"]).optional(),previewToken:z.string().max(3000).optional()}).parse(req.body);
    let archived:Awaited<ReturnType<typeof readArchivedTxts>>=[];
    if(input.fileIds){try{archived=await readArchivedTxts(req.user!,input.fileIds);}catch(error){if(error instanceof SecurityError)throw error;if(error instanceof Prisma.PrismaClientKnownRequestError&&["P2021","P2022"].includes(error.code)){res.status(503).json({error:"TXT arşivi migration’ı henüz uygulanmamış: 20261111010000_optical_txt_archive."});return;}res.status(400).json({error:(error as Error).message});return;}}
    const files=archived.length?archived.map(item=>item.file):req.file?[req.file]:Object.values(req.files??{}).flat() as Express.Multer.File[];
    if(!files.length||files.some(file=>!file.buffer.length||!/\.txt$/i.test(file.originalname))){res.status(400).json({error:"En fazla 2 MB boyutunda bir TXT dosyası seçin."});return;}
    const school=await prisma.school.findFirst({where:{id:input.schoolId,active:true,...scope(req)},select:{id:true,name:true,city:true,district:true,activeAcademicYear:true}});
    if(!school){res.status(403).json({error:"Bu kurum için yükleme yetkiniz yok veya kurum etkin değil."});return;}
    const academicYear=school.activeAcademicYear??currentAcademicYear();
    const [template,key]=await Promise.all([evaluationTemplate(input.templateId,req),prisma.opticalKey.findFirst({where:{id:input.keyId,...evaluationKeyWhere(school.id)},include:{publication:{select:{examName:true,grade:true,publisherId:true}}}})]);
    if(!template || !key){res.status(400).json({error:"Etkin bir FMT ve cevap anahtarı seçin."});return;}
    (req as any).evaluationContext={schoolId:school.id,keyId:key.id,publisherId:key.publication?.publisherId??null,city:school.city,district:school.district};
    let data,decoded="",uploadPlan:ReturnType<typeof reviewOpticalUpload>;
    try {
      const selected=opticalLayoutSchema.parse(template.layout),questions=evaluationQuestions(key.questions);
      const texts=files.map(file=>decodeOptical(file.buffer,input.encoding).replace(/[\r\n]+$/g,""));
      decoded=texts.join("\n");
      uploadPlan=reviewOpticalUpload(files.map((file,i)=>({name:file.originalname,text:texts[i]})),selected);
      if(!uploadPlan.review.acceptedRecords){res.status(422).json({status:"failed",error:"Seçilen FMT ile güvenilir kayıt okunamadı. "+uploadPlan.review.files.flatMap(f=>f.rejected.slice(0,5).map(r=>`${f.name} / satır ${r.line}: ${r.reasons.join(' ')}`)).join(' | '),uploadReview:uploadPlan.review});return;}
      data=restoreUploadSources(await cpuParse(uploadPlan.text,selected,questions,school.name,{institutionId:school.id,expectedGrade:key.publication?.grade??key.institutionGrade??undefined,missingBooklet:input.missingBooklet,allowMismatch:true,mergeSessions:input.mergeSessions==="true"}),uploadPlan);
      if(!data.students.length){res.status(422).json({error:"Değerlendirilemedi: güvenilir biçimde değerlendirilebilecek kayıt yok. "+data.warnings.slice(0,5).join(" "),status:"failed",diagnostics:data.diagnostics,warnings:data.warnings,uploadReview:uploadPlan.review});return;}
    }
    catch(error){
      if(error instanceof SecurityError)throw error;
      const inference=decoded?await cpuInfer(decoded,systemEvaluationTemplates()):null,best=inference?.candidates[0];
      const suggested=inference?.confidence==="strong"&&best&&!best.aliases.includes(template.id)&&canonicalJson(opticalLayoutSchema.parse(template.layout))!==canonicalJson(systemEvaluationTemplate(best.id)?.layout)?best:undefined;
      res.status(400).json({status:"failed",error:(error instanceof Error?error.message:"TXT okunamadı.")+(suggested?` İçerik ${suggested.name} ile uyumlu görünüyor. Seçili kayıtlı FMT'nin alan konumlarını kontrol edin veya önerilen sistem FMT'sini açıkça seçip yeniden önizleyin.`:""),...(suggested?{fmtSuggestion:{id:suggested.id,name:suggested.name}}:{})});return;
    }
    try{
    const portals=await prisma.studentPortal.findMany({where:{schoolId:school.id,academicYear,disabledAt:null},select:{id:true,studentNo:true,studentName:true,identityHash:true}});
    data=resolveInstitutionStudents(data,portals,school.id,academicYear);
    }catch{for(const student of data.students)student.matchingIssue=true;data.warnings.push('Öğrenci eşleştirmesi kullanılamıyor; hesaplama ve yetkili karne işlemleri devam eder.');}
    const inputStudentCount=data.students.length;
    const uploadChecksum=checksum(redactOpticalText(uploadPlan!.text,readerFamily(template.layout as any)?.records.map(r=>r.layout)??[template.layout as any])+"\nmerge:"+input.mergeSessions+"\nbook:"+(input.missingBooklet??""));
    const duplicateItem=await prisma.opticalResult.findFirst({where:{schoolId:school.id,academicYear,keyId:key.id,templateId:template.id,uploadChecksum},select:{id:true}});
    const [duplicate]=await withResultSnapshots(prisma,duplicateItem?[duplicateItem]:[]);
    const previousRows=await withResultSnapshots(prisma,await prisma.opticalResult.findMany({where:{schoolId:school.id,academicYear,keyId:key.id,nextRevision:null},omit:{snapshot:true},orderBy:{createdAt:"desc"}}));
    const replaceKeys=new Set<string>();
    for(const item of archived.filter(item=>evaluatedContext(item,school.id,key.id))){
      try{const original=await cpuParse(decodeOptical(item.file.buffer,input.encoding),opticalLayoutSchema.parse(template.layout),evaluationQuestions(key.questions),school.name,{institutionId:school.id,expectedGrade:key.publication?.grade??key.institutionGrade??undefined,missingBooklet:input.missingBooklet,allowMismatch:true,mergeSessions:true},false);for(const student of original.students){replaceKeys.add(`${student.branch.split("-")[0]}:${(student.studentNo??student.id).trim()}`);}}catch(error){res.status(400).json({error:(error as Error).message});return;}
    }
    const reprocessing=replaceKeys.size>0;
    if(archived.length>1&&input.mergeSessions==="false"){res.status(400).json({error:"Ayrı oturum modunda dosyalar sırayla değerlendirilmelidir."});return;}
    const activeRows=previousRows.filter(row=>!isDeleted(row.snapshot));
    const separateParent=input.mergeSessions==="false"&&reprocessing?activeRows.find(row=>archived.some(item=>{const context=evaluatedContext(item,school.id,key.id);return context?.id===row.id||context?.seriesId===row.seriesId;})):undefined;
    if(separateParent&&(separateParent.snapshot as any).mergeSessions!==false){res.status(400).json({error:"Bu dosya birleştirilmiş oturumda değerlendirildi. Birleştirme modunu kullanın veya önceki değerlendirmeyi kaldırın."});return;}
    for(const row of activeRows)for(const student of (row.snapshot as any).data.students)student.institutionId=school.id;
    const parent=input.mergeSessions==="true"?activeRows[0]:separateParent;
    const calculated=await cpuJob<{data:typeof data;summary:ReturnType<typeof opticalSummary>}>({kind:'summary',data,previous:parent&&input.mergeSessions==="true"?(parent.snapshot as any).data:undefined,replaceKeys:[...replaceKeys],preferIncoming:input.replaceConflicts==="true",penalty:key.penalty});data=calculated.data;
    const snapshot={linkAuthorityVersion:1,uploadReview:uploadPlan!.review,mergeSessions:input.mergeSessions==="true",expectedGrade:key.publication?.grade??key.institutionGrade??undefined,keyFingerprint:keyFingerprint(key.questions,key.penalty),data,summary:calculated.summary,penalty:key.penalty,schoolName:school.name,templateName:template.name,keyName:key.publication?.examName??key.institutionTitle??key.name};
    const changes=evaluationChanges(parent?(parent.snapshot as any).data:undefined,data);
    const checks=reviewSnapshot(snapshot);
    if(input.mergeSessions==="false"&&duplicate&&!isDeleted((duplicate as any).snapshot)&&!reprocessing)checks.blockers.push("Bu TXT aynı kurum ve sınav için zaten yüklendi. Sonuç Al ekranından mevcut kaydı açın.");
    const uploadFingerprint=checksum(canonicalJson({schoolId:school.id,academicYear,fileIds:input.fileIds,template:opticalLayoutSchema.parse(template.layout),key:snapshot.keyFingerprint,uploadChecksum,rawReviewDigest:checksum(decoded),review:uploadPlan!.review,parent:parent?.id,merged:checksum(canonicalJson(safeSnapshot(snapshot).data))}));
    if(endpoint==="preview"){
      const dealer=await dealerPermission(req.user!,"canEvaluate");
      // Preview enforces region for new students too, but never reserves quota.
      if(dealer&&!regionAllowed(dealer,key.publication?.publisherId??null,school.city,school.district)){
       const known=previousRows.flatMap(row=>(row.snapshot as any).data?.students??[]);
       if(data.students.some(person=>!known.some(old=>compatibleStudent(old,person))))throw regionError();
      }
      res.json({...safeSnapshot(snapshot),changes,resourceManagement:{enabled:true,scope:"shared-storage-and-process-memory",persistentQueue:false},checks,previewToken:seal("upload",req.user!.id,school.id,uploadFingerprint)});return;}
    if(!input.previewToken||!validSeal(input.previewToken,"upload",req.user!.id,school.id,uploadFingerprint)){res.status(409).json({error:"Önce TXT’yi kontrol edin. Anahtar veya dosya değiştiyse önizlemeyi yenileyin."});return;}
    if(uploadPlan!.review.rejectedRecords&&input.confirmRejectedRecords!=="true"){res.status(409).json({error:"Reddedilen dosya/satırları inceleyip yalnız sağlam kayıtları kaydetmeyi açıkça onaylayın.",uploadReview:uploadPlan!.review});return;}
    if(checks.blockers.length){res.status(409).json({error:checks.blockers.join(" ")});return;}
    if(checks.warnings.length && input.confirmWarnings!=="true"){res.status(400).json({error:"Kontrol özetindeki uyarıları önizlemede inceleyip onaylayın."});return;}
    res.locals.evaluationStep="authorize";
    const result=await prisma.$transaction(async tx=>{
      if(key.publicationId){
       await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"publisher-transfer:"+key.publicationId}))`;
       const publication=await tx.publishedAnswerKey.findUnique({where:{id:key.publicationId},select:{grade:true,publisherId:true}});
       if(!publication||publication.grade!==snapshot.expectedGrade||publication.publisherId!==key.publication?.publisherId)throw new SecurityError(409,"Sınavın sınıf veya yayınevi bilgisi değişti. Önizlemeyi yenileyin.");
      }
      const authorization=await authorizeEvaluation(tx,req.user!,school.id,key.id,data.students);
      // Recheck ownership immediately before writing, not just when rendering the selector.
      const allowed=await tx.school.findFirst({where:{id:school.id,active:true,...scope(req)},select:{id:true}});
      if(!allowed)return null;
      const stillAvailable=await tx.opticalKey.findFirst({where:{id:key.id,...evaluationKeyWhere(school.id)}});
      if(!stillAvailable)return null;
      if(keyFingerprint(stillAvailable.questions,stillAvailable.penalty)!==snapshot.keyFingerprint)throw new z.ZodError([{code:"custom",path:[],message:"Cevap anahtarı değişti. Önizlemeyi yenileyin."}]);
      const repeatedItem=await tx.opticalResult.findFirst({where:{schoolId:school.id,academicYear,keyId:key.id,templateId:template.id,uploadChecksum},select:{id:true}});
      const [repeated]=await withResultSnapshots(tx,repeatedItem?[repeatedItem]:[]);
      if(input.mergeSessions==="false"&&repeated&&!isDeleted(repeated.snapshot)&&!reprocessing)throw new z.ZodError([{code:"custom",path:[],message:"Bu TXT zaten kaydedildi. Sınav Sonuçları ekranından açın."}]);
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"portal-year:"+school.id+":"+academicYear}))`;
      const yearCheck=await tx.school.findUniqueOrThrow({where:{id:school.id},select:{activeAcademicYear:true,publicNumberLookup:true}});
      if((yearCheck.activeAcademicYear??null)!==(school.activeAcademicYear??null))throw new SecurityError(409,"Kurumun akademik yılı değişti. Önizlemeyi yenileyin.");
      const yearSettings=await tx.schoolResultYear.findUnique({where:{schoolId_academicYear:{schoolId:school.id,academicYear}}});
      const autoPublish=yearCheck.publicNumberLookup&&!yearSettings?.closedAt&&!checks.blockers.length;
      const publicationWarnings=yearSettings?.closedAt?[`${academicYear} yılı kapalı; sonuç özeti yayımlanmadı.`]:!yearCheck.publicNumberLookup?["Kurum erişim kodu modunda; numarayla sonuç özeti yayımlanmadı."]:[];
      res.locals.evaluationStep="template";
      const systemTemplate=systemEvaluationTemplate(input.templateId);
      const currentTemplate=systemTemplate
        ? await tx.opticalTemplate.upsert({where:{id:template.id},update:{},create:{...systemTemplate,id:template.id,layout:systemTemplate.layout as Prisma.InputJsonValue}})
        : await tx.opticalTemplate.findFirst({where:{id:template.id,active:true,...fmtScope(req.user!)}});
      if(!currentTemplate||currentTemplate.active===false||canonicalJson(opticalLayoutSchema.parse(currentTemplate.layout))!==canonicalJson(opticalLayoutSchema.parse(template.layout)))throw new z.ZodError([{code:"custom",path:[],message:"FMT değişti veya pasif yapıldı. Önizlemeyi yenileyin."}]);
      res.locals.evaluationStep="parent";
      if(parent){const currentItem=await tx.opticalResult.findFirst({where:{id:parent.id,nextRevision:null,school:scope(req)},select:{id:true}});const [current]=await withResultSnapshots(tx,currentItem?[currentItem]:[]);if(!current||isDeleted(current.snapshot))throw new SecurityError(409,"Oturum kaydı değişti. Dosyayı yeniden değerlendirin.");}
      // Replaying identical valid answers must not create a revision, revoke publication,
      // or change reader grants. Archive metadata still commits in the same transaction.
      if(parent&&!changes.added&&!changes.updated&&(parent.snapshot as any).keyFingerprint===snapshot.keyFingerprint){
       res.locals.evaluationStep="archive-reuse";
       if(input.fileIds){const updated=await tx.opticalTxtFile.updateMany({where:{id:{in:input.fileIds},deletedAt:null,...archiveScope(req.user!)},data:{evaluatedAt:new Date(),resultId:parent.id}});if(updated.count!==input.fileIds.length)throw new SecurityError(409,"TXT arşivi değişti. Dosya listesini yenileyin.");await tx.opticalTxtUse.createMany({data:input.fileIds.map(fileId=>({fileId,resultId:parent.id})),skipDuplicates:true});}
       const portalStatus=await attachResultPortals(tx,{...parent,schoolId:school.id,academicYear},snapshot);
       return {...parent,reused:true,portalStatus:{...portalStatus,warnings:[...portalStatus.warnings,...publicationWarnings]}};
      }
      res.locals.evaluationStep="create-result";
      const snapshotJson=JSON.stringify(snapshot),largeSnapshot=Buffer.byteLength(snapshotJson)>1024*1024;
      const created=await tx.opticalResult.create({data:{academicYear,schoolId:school.id,templateId:template.id,keyId:key.id,createdById:req.user!.id,filename:files.map(file=>file.originalname).join(" + ").slice(0,200),...(parent?{seriesId:parent.seriesId,revision:parent.revision+1,supersedesId:parent.id,studentPublished:false}:{}),studentPublished:autoPublish,reviewedAt:autoPublish?new Date():null,uploadChecksum,snapshot:largeSnapshot?{}:snapshot as unknown as Prisma.InputJsonValue},select:{id:true,createdAt:true,studentPublished:true,revision:true,seriesId:true}});
      if(largeSnapshot)await writeResultSnapshot(tx,created.id,snapshotJson);
      res.locals.evaluationStep="reader-grants";
      if(parent){await carryReaderGrants(tx,parent,created.id,snapshot.data);if(parent.studentPublished)await tx.opticalResult.update({where:{id:parent.id},data:{studentPublished:false}});}
      res.locals.evaluationStep="archive";
      if(input.fileIds){const updated=await tx.opticalTxtFile.updateMany({where:{id:{in:input.fileIds},deletedAt:null,...archiveScope(req.user!)},data:{evaluatedAt:new Date(),resultId:created.id}});if(updated.count!==input.fileIds.length)throw new Error("TXT arşivi değişti. Dosya listesini yenileyin.");await tx.opticalTxtUse.createMany({data:input.fileIds.map(fileId=>({fileId,resultId:created.id})),skipDuplicates:true});}
      res.locals.evaluationStep="activity";
      await activity(tx,req.user!,"EVALUATE",{schoolId:school.id,keyId:key.id,publisherId:authorization.publisherId,city:authorization.school.city,district:authorization.school.district,studentCount:inputStudentCount,resultId:created.id});
      const portalStatus=await attachResultPortals(tx,{...created,schoolId:school.id,academicYear},snapshot);
      return {...created,portalStatus:{...portalStatus,warnings:[...portalStatus.warnings,...publicationWarnings]}};
    },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:60000});
    if(!result){res.status(403).json({error:"Kurum erişimi değişti. Listeyi yenileyin."});return;}
    res.status("reused" in result?200:201).json({changes,reused:"reused" in result,id:result.id,createdAt:result.createdAt,studentPublished:result.studentPublished,revision:result.revision,seriesId:result.seriesId,checks,portalStatus:result.portalStatus,evaluationStatus:checks.warnings.length?"completed_with_warnings":"completed",schoolId:school.id,keyId:key.id,...safeSnapshot(snapshot)});
  }));
}
// Lazy deletion browser: aggregate JSON in PostgreSQL; never transfer student snapshots.
opticalRouter.get("/deletion-browser",wrap(async(req,res)=>{
 await dealerPermission(req.user!,"canDeleteResult");
 const input=z.object({level:z.enum(["publishers","exams","schools","records"]).default("publishers"),publisherId:z.string().max(100).optional(),keyId:z.string().max(100).optional(),schoolId:z.string().max(100).optional(),search:z.string().max(100).default(""),page:z.coerce.number().int().min(1).max(100000).default(1),deleted:z.enum(["true","false"]).default("false")}).parse(req.query);
 if(input.level!=="publishers"&&!input.publisherId||["schools","records"].includes(input.level)&&!input.keyId||input.level==="records"&&!input.schoolId){res.status(400).json({error:"Önce yayınevi, sınav ve kurum seçin."});return;}
 const schools=await prisma.school.findMany({where:scope(req),select:{id:true}});
 if(!schools.length){res.json({rows:[],total:0,page:input.page});return;}
 const conditions=[Prisma.sql`r."schoolId" IN (${Prisma.join(schools.map(s=>s.id))})`,Prisma.sql`NOT EXISTS(SELECT 1 FROM "OpticalResult" n WHERE n."supersedesId"=r.id)`];
 if(input.publisherId)conditions.push(input.publisherId==="_none"?Prisma.sql`p.id IS NULL`:Prisma.sql`p.id=${input.publisherId}`);
 if(input.keyId)conditions.push(Prisma.sql`k.id=${input.keyId}`);
 if(input.schoolId)conditions.push(Prisma.sql`r."schoolId"=${input.schoolId}`);
 if(input.search)conditions.push(Prisma.sql`(position(lower(${input.search}) in lower(COALESCE(p.name,'')))>0 OR position(lower(${input.search}) in lower(COALESCE(a."examName",k.name)))>0 OR position(lower(${input.search}) in lower(s.name))>0)`);
 conditions.push(input.deleted==="true"?Prisma.sql`NULLIF(doc->>'deletedAt','') IS NOT NULL`:Prisma.sql`NULLIF(doc->>'deletedAt','') IS NULL`);
 const base=Prisma.sql`FROM "OpticalResult" r JOIN "OpticalKey" k ON k.id=r."keyId" JOIN "School" s ON s.id=r."schoolId" LEFT JOIN "PublishedAnswerKey" a ON a.id=k."publicationId" LEFT JOIN "Publisher" p ON p.id=a."publisherId" CROSS JOIN LATERAL (SELECT CASE WHEN jsonb_typeof(r.snapshot)='string' AND pg_input_is_valid(r.snapshot #>> '{}','jsonb') THEN (r.snapshot #>> '{}')::jsonb WHEN jsonb_typeof(r.snapshot)='object' THEN r.snapshot ELSE NULL END AS doc) d WHERE ${Prisma.join(conditions,' AND ')}`;
 const level=input.level,group=level==="publishers"?Prisma.sql`COALESCE(p.id,'_none')`:level==="exams"?Prisma.sql`k.id`:level==="schools"?Prisma.sql`s.id`:Prisma.sql`r.id`;
 const name=level==="publishers"?Prisma.sql`COALESCE(p.name,'Yayınevi tanımsız')`:level==="exams"?Prisma.sql`COALESCE(a."examName",k.name)`:level==="schools"?Prisma.sql`s.name`:Prisma.sql`r.filename`;
 const rows=await prisma.$queryRaw<any[]>(Prisma.sql`SELECT ${group} AS id,${name} AS name,COUNT(*)::int AS "recordCount",COUNT(*) FILTER(WHERE doc IS NULL)::int AS "unreadableCount",SUM(CASE WHEN jsonb_typeof(doc->'data'->'students')='array' THEN jsonb_array_length(doc->'data'->'students') ELSE 0 END)::int AS "studentCount",COUNT(*) OVER()::int AS total ${base} GROUP BY ${group},${name} ORDER BY ${name},${group} LIMIT 25 OFFSET ${(input.page-1)*25}`);
 res.json({rows:rows.map(({total,...row})=>row),total:rows[0]?.total??0,page:input.page});
}));
opticalRouter.get("/results",wrap(async(req,res)=>{
  const schoolId=typeof req.query.schoolId==="string"?req.query.schoolId:undefined;
  const items=await prisma.opticalResult.findMany({where:{...(schoolId?{schoolId}:{}),...(typeof req.query.seriesId==="string"?{seriesId:req.query.seriesId}:{}),school:scope(req),...(req.query.history==="true"?{}:{nextRevision:null})},select:{schoolId:true,revision:true,seriesId:true,id:true,filename:true,createdAt:true,studentPublished:true,school:{select:{name:true}},key:{select:{name:true}},template:{select:{name:true}}},orderBy:{createdAt:"desc"}});
  const metadata=await resultListMetadata(prisma,items.map(i=>i.id));
  res.json(items.filter(item=>req.query.deleted==="true"?!!metadata.get(item.id)?.deletedAt:!metadata.get(item.id)?.deletedAt).map(item=>({...item,...metadata.get(item.id)})));
}));
opticalRouter.get("/results/:id",wrap(async(req,res)=>{
  const item=await prisma.opticalResult.findFirst({where:{id:idParam(req),school:scope(req)},select:{schoolId:true,id:true,revision:true,seriesId:true,createdAt:true,snapshot:true,key:{select:{publication:{select:{examName:true}}}},studentPublished:true,nextRevision:{select:{id:true}}}});
  if(!item||isDeleted(item.snapshot)){res.status(404).json({error:"Sonuç bulunamadı veya erişim yetkiniz yok."});return;}
  res.json({schoolId:item.schoolId,id:item.id,revision:item.revision,seriesId:item.seriesId,isLatest:!item.nextRevision,createdAt:item.createdAt,studentPublished:item.studentPublished,...safeSnapshot({...item.snapshot as any,...(item.key?.publication?.examName?{keyName:item.key.publication.examName}:{})}),checks:reviewSnapshot(item.snapshot as unknown as Snapshot)});
}));
// Tokens bind the reviewed snapshot/key to this user and expire after 15 minutes.
const seal=(kind:string,userId:string,resultId:string,fingerprint:string)=>{
  const payload=Buffer.from(JSON.stringify({kind,userId,resultId,fingerprint,expires:Date.now()+15*60_000})).toString("base64url");
  return payload+"."+crypto.createHmac("sha256",env.JWT_SECRET).update("optical-review:"+payload).digest("base64url");
};
function validSeal(token:string,kind:string,userId:string,resultId:string,fingerprint:string){
  try{const[payload,signature]=token.split("."),expected=crypto.createHmac("sha256",env.JWT_SECRET).update("optical-review:"+payload).digest("base64url");if(!signature||signature.length!==expected.length||!crypto.timingSafeEqual(Buffer.from(signature),Buffer.from(expected)))return false;const v=JSON.parse(Buffer.from(payload,"base64url").toString());return v.kind===kind&&v.userId===userId&&v.resultId===resultId&&v.fingerprint===fingerprint&&v.expires>Date.now();}catch{return false;}
}
async function currentResult(req:AuthenticatedRequest){return prisma.opticalResult.findFirst({where:{id:idParam(req),school:scope(req)},include:{key:true,nextRevision:{select:{id:true}}}});}
opticalRouter.get("/results/:id/analysis",wrap(async(req,res)=>{
  const item=await currentResult(req);if(!item||isDeleted(item.snapshot)){res.status(404).json({error:"Sonuç bulunamadı veya yetkiniz yok."});return;}
  res.json(examQuality(item.snapshot as unknown as Snapshot,typeof req.query.branch==="string"?req.query.branch:undefined));
}));
opticalRouter.get("/results/:id/checks",wrap(async(req,res)=>{
  const item=await currentResult(req);if(!item||isDeleted(item.snapshot)){res.status(404).json({error:"Sonuç bulunamadı veya yetkiniz yok."});return;}
  const snapshot=item.snapshot as unknown as Snapshot,checks=reviewSnapshot(snapshot);
  let fingerprint:string;try{fingerprint=keyFingerprint(item.key.questions,item.key.penalty);}catch{checks.blockers.push("Güncel cevap anahtarı eksik veya geçersiz. Cevap Anahtarları bölümünden tamamlayın.");res.json(checks);return;}
  if(item.nextRevision)checks.blockers.push("Bu kaydın daha yeni sürümü var. Son sürümü yayımlayın.");
  if(fingerprint!==(snapshot.keyFingerprint??keyFingerprint(snapshot.data.questions,snapshot.penalty)))checks.blockers.push("Cevap anahtarı değişti. Önce yeni anahtarla tekrar değerlendirin.");
  res.json({...checks,reviewToken:seal("publish",req.user!.id,item.id,fingerprint)});
}));
opticalRouter.patch("/results/:id/publication",wrap(async(req,res)=>{
  const data=z.object({published:z.boolean(),reviewToken:z.string().optional(),confirmWarnings:z.boolean().optional()}).parse(req.body);
  if(!data.published){const changed=await prisma.opticalResult.updateMany({where:{id:idParam(req),school:scope(req)},data:{studentPublished:false}});if(!changed.count){res.status(404).json({error:"Sonuç bulunamadı veya yayımlama yetkiniz yok."});return;}res.json({studentPublished:false});return;}
  const outcome=await prisma.$transaction(async tx=>{
    const item=await tx.opticalResult.findFirst({where:{id:idParam(req),school:scope(req)},include:{key:true,nextRevision:{select:{id:true}}}});
    if(!item)return "Sonuç bulunamadı veya yayımlama yetkiniz yok.";
    if(isDeleted(item.snapshot))return "Kaldırılmış sonuç yayımlanamaz. Önce yetkili geri alma işlemini tamamlayın.";
    const snapshot=item.snapshot as unknown as Snapshot,checks=reviewSnapshot(snapshot);
    let fingerprint:string;try{fingerprint=keyFingerprint(item.key.questions,item.key.penalty);}catch{return "Güncel cevap anahtarı eksik veya geçersiz. Cevap Anahtarları bölümünden tamamlayın.";}
    if(item.nextRevision)return "Daha yeni sürüm var. Son sürümü açın.";
    if(fingerprint!==(snapshot.keyFingerprint??keyFingerprint(snapshot.data.questions,snapshot.penalty)))return "Cevap anahtarı değişti. Tekrar değerlendirin.";
    if(!data.reviewToken||!validSeal(data.reviewToken,"publish",req.user!.id,item.id,fingerprint))return "Yayımlama öncesi kontrol özetini yeniden açıp onaylayın.";
    if(checks.blockers.length)return checks.blockers.join(" ");
    if(checks.warnings.length&&!data.confirmWarnings)return "Kontrol özetindeki uyarıları onaylayın.";
    await tx.opticalResult.updateMany({where:{seriesId:item.seriesId,school:scope(req)},data:{studentPublished:false}});
    await tx.opticalResult.update({where:{id:item.id},data:{studentPublished:true,reviewedAt:new Date()}});
    const published=await tx.opticalResult.findMany({where:{schoolId:item.schoolId,keyId:item.keyId,nextRevision:null,studentPublished:true},orderBy:{createdAt:"asc"}}),view=aggregateResults(published);
    if(view)await indexResultCodes(tx,item.schoolId,item.keyId,view.data.students);
    return null;
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
  if(outcome){res.status(409).json({error:outcome});return;}res.json({studentPublished:true});
}));
for(const mode of ["preview","save"]){opticalRouter.post(`/results/:id/re-evaluate${mode==="preview"?"/preview":""}`,wrap(async(req,res)=>{
  const item=await currentResult(req);if(!item||isDeleted(item.snapshot)){res.status(404).json({error:"Sonuç bulunamadı veya yetkiniz yok."});return;}
  if(item.nextRevision){res.status(409).json({error:"Daha yeni sürüm var. Son sürüm üzerinden devam edin."});return;}
  const key=await prisma.opticalKey.findFirst({where:{id:item.keyId,publication:evaluationPublicationWhere},include:{publication:{select:{grade:true,examName:true}}}});
  if(!key){res.status(400).json({error:"Sınavın değerlendirme anahtarı etkin değil veya eksik."});return;}
  let next:Snapshot;try{next=reEvaluate(item.snapshot as unknown as Snapshot,evaluationQuestions(key.questions),key.penalty);next.expectedGrade=key.publication?.grade??next.expectedGrade;next.keyName=key.publication?.examName??key.name;}catch(e){res.status(400).json({error:(e as Error).message});return;}
  const checks=reviewSnapshot(next),changes=scoreChanges(item.snapshot as unknown as Snapshot,next),fingerprint=keyFingerprint(key.questions,key.penalty);
  if(mode==="preview"){res.json({checks,changes,changedCount:changes.filter(c=>c.changed).length,previewToken:seal("reevaluate",req.user!.id,item.id,fingerprint)});return;}
  const input=z.object({previewToken:z.string(),confirm:z.literal(true),confirmation:z.literal("ONAYLA")}).parse(req.body);
  if(!validSeal(input.previewToken,"reevaluate",req.user!.id,item.id,fingerprint)){res.status(409).json({error:"Önizleme eskidi veya cevap anahtarı değişti. Yeniden önizleyin."});return;}
  if(checks.blockers.length){res.status(409).json({error:checks.blockers.join(" ")});return;}
  const saved=await prisma.$transaction(async tx=>{
    await dealerPermission(req.user!,"canReevaluate",tx,true);
    const current=await tx.opticalResult.findFirst({where:{id:item.id,school:scope(req),nextRevision:null}}),latestKey=await tx.opticalKey.findFirst({where:{id:key.id,...evaluationKeyWhere(item.schoolId)}});
    if(!current||isDeleted(current.snapshot)||!latestKey||keyFingerprint(latestKey.questions,latestKey.penalty)!==fingerprint)return null;
    const created=await tx.opticalResult.create({data:{academicYear:item.academicYear,schoolId:item.schoolId,keyId:item.keyId,templateId:item.templateId,createdById:req.user!.id,filename:item.filename,seriesId:item.seriesId,revision:item.revision+1,supersedesId:item.id,uploadChecksum:item.uploadChecksum,snapshot:next as unknown as Prisma.InputJsonValue}});
    await carryReaderGrants(tx,item,created.id,next.data);
    await attachResultPortals(tx,{...created,academicYear:item.academicYear},next);
    await tx.opticalResult.update({where:{id:item.id},data:{studentPublished:false}});
    await activity(tx,req.user!,"REEVALUATE",{schoolId:item.schoolId,keyId:item.keyId,resultId:created.id,studentCount:next.data.students.length});
    return created;
  },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
  if(!saved){res.status(409).json({error:"Sonuç veya anahtar değişti. Önizlemeyi yenileyin."});return;}
  res.status(201).json({id:saved.id,revision:saved.revision,seriesId:saved.seriesId,isLatest:true,createdAt:saved.createdAt,studentPublished:false,...next,checks});
}));}

opticalRouter.get('/results/:id/score-details/:studentId',admin,wrap(async(req,res)=>{
 const item=await currentResult(req);if(!item||isDeleted(item.snapshot)){res.status(404).json({error:'Sonuç bulunamadı veya yetkiniz yok.'});return;}
 res.json(scoreDetails(item.snapshot as unknown as Snapshot,String(req.params.studentId),item.revision));
}));

opticalRouter.get('/keys/:id/revisions',admin,wrap(async(req,res)=>{
 const key=await prisma.opticalKey.findUnique({where:{id:idParam(req)},select:{id:true}});if(!key){res.status(404).json({error:'Anahtar bulunamadı.'});return;}
 const rows=await prisma.auditLog.findMany({where:{action:'ANSWER_KEY_REVISION',targetType:'OpticalKey',targetId:key.id},orderBy:{createdAt:'desc'},take:50});
 res.json(rows.flatMap(row=>{try{const value=JSON.parse(row.summary??'{}');return [{id:row.id,at:row.createdAt,reason:value.reason,before:value.before,changes:value.changes}]}catch{return []}}));
}));

opticalRouter.get("/score-profiles",wrap(async(_req,res)=>{
 const saved=await prisma.scoreProfile.findMany({orderBy:{updatedAt:"desc"}});
 res.json([...saved,builtinScoreProfile]);
}));
opticalRouter.post("/score-profiles",admin,wrap(async(req,res)=>{
 const input=z.object({id:z.string().min(1).max(100).optional(),name:z.string().trim().min(2).max(120),publisher:z.string().trim().max(120).default("OZDEBIR"),grade:z.number().int().min(1).max(12).default(8),examType:z.enum(["","LGS","TYT","AYT","YDT","KPSS","MUFREDAT"]).default(""),multipleMark:z.enum(["wrong","blank"]).default("wrong"),base:z.number().finite().min(0).max(500),weights:z.record(z.string(),z.number().finite().positive().max(500))}).parse(req.body);
 const weights=Object.fromEntries(Object.entries(input.weights).map(([k,v])=>[lessonIdentity(k),v]));
 if(!Object.keys(weights).length){res.status(400).json({error:"En az bir ders katsayısı tanımlayın."});return;}
 const result=await prisma.$transaction(async tx=>{
  await tx.scoreProfile.updateMany({where:{publisher:input.publisher,grade:input.grade,examType:input.examType,active:true},data:{active:false}});
  const data={name:input.name,base:input.base,multipleMark:input.multipleMark,weights,publisher:input.publisher,grade:input.grade,examType:input.examType,active:true};
  return input.id&&input.id!==builtinScoreProfile.id?tx.scoreProfile.update({where:{id:input.id},data}):tx.scoreProfile.create({data});
 });res.status(201).json(result);
}));
