import {resolvedOpticalSnapshot} from './result-student-links';
import {assertCurrentResult} from './result-freshness';
import {latestGrantedResults,withResultSnapshots} from './result-snapshot-storage';
import {portalComparisons} from "./institution-benchmarks";
import {pdfToolIds} from '../lib/dealer-capabilities';
import {reportBenchmarks} from "./report-benchmarks";
import {studentNotices} from '../lib/student-notices';
import {numberEntryInput,resolveNumberEntry,issueNumberAccess,authorizedNumberAccess,numberReportId} from './student-number-access';
import {assertPortalScope} from './portal-scope';
import {currentAcademicYear} from "../lib/academic-year";
import {readResultSnapshot} from "./result-snapshot-validation";
import {portalCode,portalHash,portalStudentKey,matchesPortalStudent,attachResultPortals} from "./automatic-portals";
import {sameStudentIdentity} from '../lib/student-identity';
import {givenName} from '../lib/given-name';
import {acquireCpuLease} from './resource-admission';
import {issueMissingPortalCodes} from './portal-code-batch';
import {openPortalCode,sealPortalCode} from './portal-code-vault';
import {recheckAuthorization} from './auth';
import {institutionAllowed} from '../lib/institution-capabilities';
import {dealerPermission} from './dealer-policy';
import {digitalStudentInfo} from './digital-exams';
import {lookupStudentResults,publicResultSummary} from "./public-results";
import {studentNumberKey} from "./result-identity";
import {numberOnlyAccessEnabled,numberOnlyAccessMessage} from '../lib/privacy-policy';
import {studentInsights,studentExam} from './student-insights';
import {studentAnnouncements,studentWeatherLocation,respondToStudent} from './student-services';
import {withAssistantRequest} from './student-assistant-request';
import {schoolLogoSelect,sendSchoolLogo} from './school-logo-storage';
import {enrichReportView} from "./report-metadata";
import express from "express";
import {studentCodesPdf} from "./student-code-pdf";
import jwt from "jsonwebtoken";
import { Prisma,Role } from "@prisma/client";
import { z } from "zod";
import {requireAuth,type AuthenticatedRequest} from "./auth";
import {prisma} from "./db";
import {env} from "./config";
import {SecurityError} from "./security-errors";
import {RequestLimiter} from "./rate-limit";
import {resultStudent,privateResult} from "./reader-core";
import {isDeleted} from "./result-data";
import {reportPdf} from "./result-pdf";
import {turkeyProvinces,resolveLocation,locationKey} from "../lib/turkey-locations";
export const studentPortalRouter=express.Router();
export {portalCode,portalHash};
export const maskStudent=(name:string)=>name.trim().split(/\s+/).map((v,i)=>i===0?v:v[0]+"****").join(" ");
export const studentKey=portalStudentKey;
const year=z.string().regex(/^20\d{2}-20\d{2}$/).refine(v=>Number(v.slice(5))===Number(v.slice(0,4))+1,"Akademik yıl ardışık olmalıdır.");
const wrap=(fn:(q:AuthenticatedRequest,r:express.Response)=>Promise<unknown>):express.RequestHandler=>async(q,r,n)=>{try{r.setHeader("Cache-Control","private, no-store");await fn(q as AuthenticatedRequest,r);}catch(e){if(e instanceof z.ZodError){r.status(400).json({error:e.issues.map(i=>i.message).join("; ")});return;}n(e);}};
const scope=(q:AuthenticatedRequest)=>q.user!.role===Role.SUPER_ADMIN?{}:q.user!.role===Role.SCHOOL_ADMIN?{id:q.user!.schoolId??"__none__"}:{dealerId:q.user!.dealerId??"__none__"};
const manager=express.Router();manager.use(requireAuth,(q:AuthenticatedRequest,r,n)=>{if(!["SUPER_ADMIN","SCHOOL_ADMIN","DEALER"].includes(q.user!.role)){r.status(403).json({error:"Öğrenci kodu yönetme yetkiniz yok."});return;}n();});
async function managedSchool(q:AuthenticatedRequest,schoolId:string){
 const school=await prisma.school.findFirst({where:{AND:[{id:schoolId,active:true},scope(q)]}});
 if(!school)throw new SecurityError(404,"Kurum erişimi yok.");
 return school;
}
manager.get("/settings",wrap(async(q,r)=>{
 const schoolId=z.string().parse(q.query.schoolId),academicYear=year.parse(q.query.academicYear);
 const school=await managedSchool(q,schoolId);
 const settings=await prisma.schoolResultYear.findUnique({where:{schoolId_academicYear:{schoolId,academicYear}}});
 const issues=await prisma.portalMatchIssue.findMany({where:{schoolId,academicYear}});
 r.json({configured:true,closed:!!settings?.closedAt,activeAcademicYear:school.activeAcademicYear??currentAcademicYear(),method:"code",numberAccessEnabled:false,issues});
}));
manager.patch("/settings",wrap(async(q,r)=>{
 const input=z.object({schoolId:z.string(),academicYear:year,method:z.literal("code")}).parse(q.body);
 await managedSchool(q,input.schoolId);
 await prisma.$transaction(async tx=>{
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"portal-year:"+input.schoolId+":"+input.academicYear}))`;
  await tx.schoolResultYear.upsert({where:{schoolId_academicYear:{schoolId:input.schoolId,academicYear:input.academicYear}},create:{schoolId:input.schoolId,academicYear:input.academicYear},update:{}});
  await tx.school.update({where:{id:input.schoolId},data:{activeAcademicYear:input.academicYear,publicNumberLookup:false}});
 });
 r.json({saved:true});
}));
manager.post("/years/close",wrap(async(q,r)=>{
 const data=z.object({schoolId:z.string(),academicYear:year,confirm:z.literal(true)}).parse(q.body);
 await managedSchool(q,data.schoolId);
 await prisma.$transaction(async tx=>{
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"portal-year:"+data.schoolId+":"+data.academicYear}))`;
  await tx.schoolResultYear.upsert({where:{schoolId_academicYear:{schoolId:data.schoolId,academicYear:data.academicYear}},create:{schoolId:data.schoolId,academicYear:data.academicYear,closedAt:new Date()},update:{closedAt:new Date()}});
  await tx.studentPortal.updateMany({where:{schoolId:data.schoolId,academicYear:data.academicYear},data:{version:{increment:1}}});
 });
 r.json({closed:true});
}));
manager.post("/codes",new RequestLimiter(30,600_000).middleware(),wrap(async(q,r)=>{
 const data=z.object({schoolId:z.string(),academicYear:year,portalIds:z.array(z.string().min(1).max(100)).min(1).max(1000).optional(),limit:z.number().int().min(1).max(250).default(250)}).strict().parse(q.body);
 const school=await managedSchool(q,data.schoolId);
 if(!['SUPER_ADMIN','SCHOOL_ADMIN'].includes(q.user!.role))throw new SecurityError(403,'Kişisel kodları yalnız yetkili yönetici ve ilgili kurum görüntüleyebilir.');
 if(school.publicNumberLookup)throw new SecurityError(409,"Önce erişim kodu yöntemini seçin.");
 const result=await issueMissingPortalCodes(q,data);await recheckAuthorization(q);await managedSchool(q,data.schoolId);r.json(result);
}));
manager.get('/students/:id/code',wrap(async(q,r)=>{
 if(!['SUPER_ADMIN','SCHOOL_ADMIN'].includes(q.user!.role))throw new SecurityError(403,'Kod görüntüleme yetkiniz yok.');
 const portal=await prisma.studentPortal.findUnique({where:{id:String(q.params.id)}});if(!portal)throw new SecurityError(404,'Öğrenci erişimi bulunamadı.');
 await managedSchool(q,portal.schoolId);const code=openPortalCode(portal);
 await prisma.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'STUDENT_PORTAL_CODE_VIEW',targetType:'StudentPortal',targetId:portal.id,summary:'Yetkili kod görüntüleme; kod kaydedilmedi.'}});
 await recheckAuthorization(q);await managedSchool(q,portal.schoolId);r.json({code,recoverable:!!code,legacy:!!portal.codeHash&&!portal.codeCiphertext});
}));
manager.post('/code-documents',new RequestLimiter(20,600_000).middleware(),wrap(async(q,r)=>{
 const input=z.object({schoolId:z.string().min(1),academicYear:year,portalIds:z.array(z.string().min(1).max(100)).min(1).max(1000).optional(),search:z.string().max(100).default(''),grade:z.string().max(2).default(''),branch:z.string().max(30).default(''),format:z.enum(['xlsx','pdf'])}).strict().parse(q.body);
 if(!['SUPER_ADMIN','SCHOOL_ADMIN'].includes(q.user!.role))throw new SecurityError(403,'Kod indirme yetkiniz yok.');
 const school=await managedSchool(q,input.schoolId);await dealerPermission(q.user!,'canExport');
 if(q.user!.role==='SCHOOL_ADMIN'&&!institutionAllowed(school.capabilityOverrides,[input.format==='pdf'?'pdf':'excel']))throw new SecurityError(403,'Belge indirme yetkiniz kapalı.');
 const release=acquireCpuLease(input.schoolId);try{
 const rows=await prisma.studentPortal.findMany({where:{schoolId:input.schoolId,academicYear:input.academicYear,disabledAt:null,codeHash:{not:null},OR:[{yearProfileId:null},{yearProfile:{archivedAt:null}}],...(input.portalIds?{id:{in:input.portalIds}}:{}),...(input.search?{AND:[{OR:[{studentNo:{contains:input.search,mode:'insensitive'}},{studentName:{contains:input.search,mode:'insensitive'}}]}]}:{}),...(input.grade||input.branch?{yearProfile:{archivedAt:null,...(input.grade?{grade:input.grade}:{}),...(input.branch?{branch:input.branch}:{})}}:{})},orderBy:{studentNo:'asc'},include:{yearProfile:{select:{grade:true,branch:true}}},take:1001});
 if(rows.length>1000)throw new SecurityError(422,'Belge başına en çok 1.000 öğrenci seçin.');
 const output=rows.map(p=>({portal:p,code:openPortalCode(p)})),available=output.filter((row):row is typeof row&{code:string}=>!!row.code);
 if(!available.length)throw new SecurityError(409,'İndirilebilir kod yok. Eski hash kayıtları korunur; kod yenileme ayrı açık işlemdir.');
 const cells=available.map(({portal:p,code})=>[p.studentNo,p.studentName??'',p.yearProfile?.grade??'',p.yearProfile?.branch??'',p.academicYear,code]);
 const bytes=input.format==='pdf'?await studentCodesPdf(cells.map(c=>[c[0],c[4],c[5]]),school.name):(()=>{const x=require('xlsx'),book=x.utils.book_new();x.utils.book_append_sheet(book,x.utils.aoa_to_sheet([['Öğrenci No','Ad soyad','Sınıf','Şube','Akademik yıl','Kişisel Erişim Kodu'],...cells]),'Öğrenci Kodları');return x.write(book,{type:'buffer',bookType:'xlsx'});})();
 await recheckAuthorization(q);await managedSchool(q,input.schoolId);
 const current=await prisma.studentPortal.findMany({where:{id:{in:available.map(row=>row.portal.id)},schoolId:input.schoolId,academicYear:input.academicYear,disabledAt:null,OR:[{yearProfileId:null},{yearProfile:{archivedAt:null}}]},select:{id:true,version:true,codeHash:true}});
 if(available.some(row=>!current.some(p=>p.id===row.portal.id&&p.version===row.portal.version&&p.codeHash===row.portal.codeHash)))throw new SecurityError(409,'Belge hazırlanırken erişim değişti. Yeniden indirin.');
 await prisma.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'STUDENT_PORTAL_CODE_EXPORT',targetType:'School',targetId:input.schoolId,summary:JSON.stringify({academicYear:input.academicYear,count:available.length,hashOnly:rows.length-available.length,format:input.format})}});
 r.setHeader('X-Code-Legacy-Omitted',String(rows.length-available.length));r.attachment('ogrenci-erisim-kodlari.'+input.format).type(input.format==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').send(bytes);
 }finally{release()}
}));
manager.post("/students/:id/rotate",wrap(async(q,r)=>{
 if(!['SUPER_ADMIN','SCHOOL_ADMIN'].includes(q.user!.role))throw new SecurityError(403,'Kod yenileme yetkiniz yok.');
 const data=z.object({confirm:z.literal(true)}).parse(q.body);
 const portal=await prisma.studentPortal.findFirst({where:{id:String(q.params.id),school:{active:true,...scope(q)}}});
 if(!portal)throw new SecurityError(404,"Öğrenci bulunamadı.");
 if(portal.disabledAt)throw new SecurityError(409,'Erişim kapalı. Önce ayrı yeniden açma işlemini kullanın.');
 const code=portalCode();
 await prisma.$transaction(async tx=>{
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"portal-year:"+portal.schoolId+":"+portal.academicYear}))`;
  const config=await tx.schoolResultYear.findUnique({where:{schoolId_academicYear:{schoolId:portal.schoolId,academicYear:portal.academicYear}}});
  if(config?.closedAt)throw new SecurityError(409,"Bu yılın erişimi kapalı.");
  const current=await tx.studentPortal.findUniqueOrThrow({where:{id:portal.id}});if(current.disabledAt)throw new SecurityError(409,'Öğrenci erişimi kapalı.');
  const updated=await tx.studentPortal.update({where:{id:portal.id},data:{codeHash:portalHash(code),codeCiphertext:sealPortalCode(code,portal),version:{increment:1}}});
  await tx.yksStudentGrant.updateMany({where:{portalId:portal.id,portalVersion:current.version,revokedAt:null},data:{portalVersion:updated.version}});
 });
 await recheckAuthorization(q);await managedSchool(q,portal.schoolId);r.json({code,renewed:data.confirm});
}));
manager.post('/students/:id/enable',wrap(async(q,r)=>{
 z.object({confirm:z.literal(true)}).strict().parse(q.body);
 await prisma.$transaction(async tx=>{
  const portal=await tx.studentPortal.findUnique({where:{id:String(q.params.id)}});if(!portal)throw new SecurityError(404,'Öğrenci bulunamadı.');await managedSchool(q,portal.schoolId);
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'portal-year:'+portal.schoolId+':'+portal.academicYear}))`;
  const current=await tx.studentPortal.findUniqueOrThrow({where:{id:portal.id}});if(!current.disabledAt)return;
  const updated=await tx.studentPortal.update({where:{id:portal.id},data:{disabledAt:null,version:{increment:1}}});
  await tx.yksStudentGrant.updateMany({where:{portalId:portal.id,portalVersion:current.version,revokedAt:null},data:{portalVersion:updated.version}});
  await tx.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'STUDENT_PORTAL_ENABLE',targetId:portal.id,summary:'Açık onayla yeniden açıldı; eski oturumlar canlandırılmadı.'}});
 });r.json({enabled:true});
}));
manager.post("/backfill",wrap(async(q,r)=>{
 const data=z.object({schoolId:z.string(),academicYear:year,resultIds:z.array(z.string()).min(1).max(1000).optional(),confirm:z.boolean().default(false)}).refine(d=>!d.confirm||!!d.resultIds,"Önce toplu önizlemeyi açıp dönen sonuç listesini onaylayın.").parse(q.body);
 await managedSchool(q,data.schoolId);
 const rows=await withResultSnapshots(prisma,await prisma.opticalResult.findMany({where:{...(data.resultIds?{id:{in:data.resultIds}}:{OR:[{academicYear:null},{academicYear:data.academicYear}]}),schoolId:data.schoolId,nextRevision:null},omit:{snapshot:true}}));
 if(data.resultIds&&rows.length!==data.resultIds.length||rows.some(row=>isDeleted(row.snapshot)||row.academicYear&&row.academicYear!==data.academicYear))throw new SecurityError(409,"Seçili sonuçların kurumu, yılı veya güncel durumu uyuşmuyor.");
 if(!data.confirm){r.json({resultIds:rows.map(row=>row.id),resultCount:rows.length,studentCount:rows.reduce((n,row)=>n+row.snapshot.data.students.length,0)});return;}
 const outcomes=await prisma.$transaction(async tx=>{
  const output=[];
  for(const row of rows){
   const current=await tx.opticalResult.findFirst({where:{id:row.id,nextRevision:null,schoolId:data.schoolId}});
   if(!current||isDeleted(current.snapshot)||current.academicYear&&current.academicYear!==data.academicYear)throw new SecurityError(409,"Sonuç değişti. Yeniden önizleyin.");
   output.push(await attachResultPortals(tx,current,readResultSnapshot(current.snapshot),data.academicYear));
  }
  return output;
 },{timeout:60000});
 r.json({attached:outcomes.reduce((n,v)=>n+v.attached,0),warnings:outcomes.flatMap(v=>v.warnings)});
}));
manager.get("/schools",wrap(async(q,r)=>r.json((await prisma.school.findMany({where:{active:true,...scope(q)},select:{id:true,name:true,activeAcademicYear:true,publicNumberLookup:true},orderBy:{name:"asc"}})).map(s=>({...s,activeAcademicYear:s.activeAcademicYear??currentAcademicYear()})))));
manager.patch("/schools/:id/sharing",wrap(async(q,r)=>{
 const {publicNumberLookup}=z.object({publicNumberLookup:z.boolean()}).parse(q.body);
 await prisma.$transaction(async tx=>{
 const school=await tx.school.findFirst({where:{AND:[{id:String(q.params.id),active:true},scope(q)]}});
 if(!school)throw new SecurityError(404,"Kurum bulunamadı veya yetkiniz yok.");
 await tx.school.update({where:{id:school.id},data:{publicNumberLookup}});
 await tx.auditLog.create({data:{actorUserId:q.user!.id,actorName:"Kurum yöneticisi",action:"SCHOOL_RESULT_SHARING",targetId:school.id,summary:publicNumberLookup?"Yayımlanmış öğrenci sonuçları ve kişisel panel öğrenci numarasıyla erişime açıldı.":"Öğrenci numarasıyla sonuç sorgulama kapatıldı."}});
 });r.json({schoolId:String(q.params.id),publicNumberLookup});
}));
manager.get("/results",wrap(async(q,r)=>{const schoolId=z.string().min(1).parse(q.query.schoolId);const rows=await prisma.opticalResult.findMany({where:{schoolId,nextRevision:null,school:{active:true,...scope(q)}},select:{id:true,snapshot:true,createdAt:true,academicYear:true,key:{select:{publication:{select:{examName:true}}}}}});r.json(rows.map(v=>({...v,snapshot:readResultSnapshot(v.snapshot)})).filter(v=>!isDeleted(v.snapshot)).map(v=>({id:v.id,academicYear:v.academicYear,name:v.key?.publication?.examName??(v.snapshot as any).keyName,createdAt:v.createdAt,students:(v.snapshot as any).data.students.map((s:any)=>({id:s.id,name:s.name,studentNo:s.studentNo??s.id,branch:s.branch}))})));}));
manager.get("/students",wrap(async(q,r)=>{
 const schoolId=z.string().parse(q.query.schoolId),academicYear=year.parse(q.query.academicYear);await managedSchool(q,schoolId);
 const rows=await prisma.studentPortal.findMany({where:{schoolId,academicYear},select:{id:true,studentNo:true,studentName:true,codeHash:true,disabledAt:true,grants:{select:{resultId:true,studentId:true,result:{select:{seriesId:true}}}}},orderBy:{studentNo:"asc"}});
 r.json(rows.map(({codeHash,grants,...row})=>({...row,hasCode:!!codeHash,resultCount:new Set(grants.map(g=>g.result.seriesId)).size})));
}));
manager.post("/students",wrap(async(q,r)=>{
 const data=z.object({schoolId:z.string(),academicYear:year,studentNo:z.string(),grants:z.array(z.object({resultId:z.string(),studentId:z.string()})).min(1).max(100),confirm:z.literal(true)}).parse(q.body);
 await managedSchool(q,data.schoolId);
 const outcomes=await prisma.$transaction(async tx=>{
  const output=[];
  for(const grant of data.grants){
   const result=await tx.opticalResult.findFirst({where:{id:grant.resultId,schoolId:data.schoolId,nextRevision:null}});
   if(!result||isDeleted(result.snapshot)||result.academicYear&&result.academicYear!==data.academicYear)throw new SecurityError(409,"Sonuç kurumu, yılı veya durumu uyuşmuyor.");
   const student:any=resultStudent(readResultSnapshot(result.snapshot),grant.studentId);
   if(studentNumberKey(student.studentNo??student.id)!==studentNumberKey(data.studentNo))throw new SecurityError(409,"Öğrenci numarası uyuşmuyor.");
   output.push(await attachResultPortals(tx,result,{data:{students:[student]}},data.academicYear));
  }
  return output;
 });
 r.json({attached:outcomes.reduce((n,v)=>n+v.attached,0),warnings:outcomes.flatMap(v=>v.warnings)});
}));
manager.post("/export",new RequestLimiter(10,10*60_000).middleware(),wrap(async(q,r)=>{
 if(!['SUPER_ADMIN','SCHOOL_ADMIN'].includes(q.user!.role))throw new SecurityError(403,'Kod indirme yetkiniz yok.');
 const data=z.object({schoolId:z.string().min(1).max(100),academicYear:year,confirmRotate:z.literal(true),format:z.enum(["xlsx","pdf"]).default("xlsx")}).parse(q.body);
 const rows=await prisma.$transaction(async tx=>{if(!await tx.school.findFirst({where:{AND:[{id:data.schoolId,active:true},scope(q)]}}))throw new SecurityError(404,"Kurum erişimi yok.");const portals=await tx.studentPortal.findMany({where:{schoolId:data.schoolId,academicYear:data.academicYear},orderBy:{studentNo:"asc"},take:5001});if(!portals.length||portals.length>5000)throw new SecurityError(400,"1–5.000 öğrenci kodu dışa aktarılabilir.");const output=[];for(const p of portals){const code=portalCode();await tx.studentPortal.update({where:{id:p.id},data:{codeHash:portalHash(code),codeCiphertext:sealPortalCode(code,p),version:{increment:1}}});output.push([p.studentNo,p.academicYear,code]);}await tx.auditLog.create({data:{actorUserId:q.user!.id,actorName:"Kurum yöneticisi",action:"STUDENT_PORTAL_ROTATE_EXPORT",targetId:data.schoolId,summary:`${data.academicYear}: ${output.length} kod yenilendi.`}});return output;},{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:60000});
 if(data.format==="pdf"){const school=await prisma.school.findUnique({where:{id:data.schoolId},select:{name:true}});r.attachment("ogrenci-erisim-kodlari.pdf").type("application/pdf").send(await studentCodesPdf(rows,school?.name??"Kurum"));return;}
 const x=require("xlsx"),book=x.utils.book_new();x.utils.book_append_sheet(book,x.utils.aoa_to_sheet([["Öğrenci No","Akademik Yıl","Kişisel Erişim Kodu"],...rows]),"Ogrenci Kodlari");r.attachment("ogrenci-erisim-kodlari.xlsx").send(x.write(book,{type:"buffer",bookType:"xlsx"}));
}));
manager.delete("/students/:id",wrap(async(q,r)=>{const {confirm}=z.object({confirm:z.literal(true)}).parse(q.body);await prisma.$transaction(async tx=>{const portal=await tx.studentPortal.findFirst({where:{id:String(q.params.id),school:{active:true,...scope(q)}}});if(!portal)throw new SecurityError(404,"Öğrenci erişimi bulunamadı.");await tx.studentPortal.update({where:{id:portal.id},data:{disabledAt:new Date(),version:{increment:1}}});await tx.auditLog.create({data:{actorUserId:q.user!.id,actorName:"Kurum yöneticisi",action:"STUDENT_PORTAL_REVOKE",targetId:portal.id,summary:"Kişisel kod ve bağlantıları iptal edildi; sınav kayıtları korundu."}});},{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});r.json({revoked:confirm});}));
studentPortalRouter.use("/api/student-portal-admin",manager);
const publicPortal=express.Router();publicPortal.use(['/login-number','/lookup-number'],(_q,r,next)=>{if(!numberOnlyAccessEnabled){r.status(403).json({error:numberOnlyAccessMessage});return;}next();});publicPortal.use(new RequestLimiter(240,10*60_000,10000,"portal-ip").middleware());
publicPortal.get("/locations",wrap(async(_q,r)=>r.json(turkeyProvinces)));
publicPortal.get("/schools",wrap(async(q,r)=>{const data=z.object({city:z.string().max(100),district:z.string().max(100)}).parse(q.query),geo=resolveLocation(data.city,data.district);if(!geo)throw new SecurityError(400,"Geçerli il/ilçe seçin.");const schools=await prisma.school.findMany({where:{active:true},select:{id:true,name:true,city:true,district:true,publicNumberLookup:true}});r.json(schools.filter(s=>locationKey(s.city??"")===locationKey(geo.city)&&locationKey(s.district??"")===locationKey(geo.district)).map(s=>({id:s.id,name:s.name,publicNumberLookup:s.publicNumberLookup})));}));
const attempts=new RequestLimiter(8,15*60_000,10000,"portal-student");
// The capability itself identifies the student/year/school. Older scoped clients remain valid.
publicPortal.post("/login",wrap(async(q,r)=>{
 const data=z.object({code:z.string().trim().regex(/^[A-Za-z0-9_-]{24}$/, "Geçerli kişisel öğrenci kodunuzu girin."),schoolId:z.string().min(1).max(100).optional(),academicYear:year.optional(),studentNo:z.string().trim().min(1).max(100).optional()}).refine(v=>!!v.schoolId===!!v.studentNo,"Kurum ve öğrenci numarasını birlikte gönderin.").parse(q.body);
 const hash=portalHash(data.code),limit=await attempts.checkShared(hash);
 if(!limit.allowed){r.setHeader("Retry-After",limit.retryAfter);throw new SecurityError(429,"Çok sık deneme yapıldı. Daha sonra tekrar deneyin.");}
 const matches=await prisma.studentPortal.findMany({where:{codeHash:hash,school:{active:true},},take:2});
 if(matches.length!==1)throw new SecurityError(404,"Kişisel kod geçersiz, yenilenmiş veya iptal edilmiş. Kurumunuzdan güncel kodunuzu isteyin.");
 const portal=matches[0];
 if(data.schoolId&&data.studentNo)assertPortalScope(portal,{schoolId:data.schoolId,studentNo:data.studentNo,academicYear:data.academicYear});
 await checkPortalAccess(portal);
 const token=jwt.sign({purpose:"STUDENT_PORTAL",version:portal.version},env.JWT_SECRET,{subject:portal.id,expiresIn:"20m",algorithm:"HS256"});r.json({token});
}));
publicPortal.post('/login-number',wrap(async(q,r)=>{
 const data=numberEntryInput.parse(q.body),limit=await attempts.checkShared(portalHash(`number-login:${data.schoolId}:${studentNumberKey(data.studentNo)}`));
 if(!limit.allowed){r.setHeader('Retry-After',limit.retryAfter);throw new SecurityError(429,'Çok sık deneme yapıldı. Daha sonra tekrar deneyin.');}
 const {found,school}=await resolveNumberEntry(data);
 r.json({token:issueNumberAccess(found,data.schoolId,data.studentNo,school.activeAcademicYear)});
}));
// Public summaries require explicit school consent; this never issues a personal session.
publicPortal.post("/lookup-number",wrap(async(q,r)=>{
 const data=z.object({city:z.string().max(100),district:z.string().max(100),schoolId:z.string().min(1).max(100),studentNo:z.string().trim().min(1).max(100)}).parse(q.body),geo=resolveLocation(data.city,data.district);
 const school=geo?await prisma.school.findFirst({where:{id:data.schoolId,active:true},select:{city:true,district:true,publicNumberLookup:true}}):null;
 if(!geo||!school||locationKey(school.city??"")!==locationKey(geo.city)||locationKey(school.district??"")!==locationKey(geo.district))throw new SecurityError(400,"İl, ilçe ve kurum seçimini kontrol edin.");
 if(!school.publicNumberLookup)throw new SecurityError(403,"Bu kurum öğrenci numarasıyla sonuç paylaşımını açmamış. Kişisel kodunuz veya hesabınızla giriş yapın.");
 const limit=await attempts.checkShared(portalHash(`number:${data.schoolId}:${studentNumberKey(data.studentNo)}`));
 if(!limit.allowed){r.setHeader("Retry-After",limit.retryAfter);throw new SecurityError(429,"Çok sık deneme yapıldı. Daha sonra tekrar deneyin.");}
 const found=await lookupStudentResults({schoolId:data.schoolId,identifier:data.studentNo},undefined,true);
 if(!found.length)throw new SecurityError(404,"Bu kurumda öğrenci numaranızla eşleşen yayımlanmış sonuç bulunamadı.");
 const dates=await prisma.publishedAnswerKey.findMany({where:{opticalKey:{id:{in:found.map(value=>value.view.keyId)}}},select:{examName:true,examDate:true,publisher:{select:{id:true,name:true,logo:{select:{updatedAt:true}}}},opticalKey:{select:{id:true}}}});
 r.json({announcements:studentNotices(await studentAnnouncements(data.schoolId),[]),results:found.sort((a,b)=>+new Date(b.createdAt)-+new Date(a.createdAt)).map(value=>{const summary=publicResultSummary(value);return {academicYear:summary.academicYear,keyId:summary.keyId,examName:summary.examName,schoolName:summary.schoolName,expectedGrade:value.view.expectedGrade??null,date:value.createdAt??null,examDate:dates.find(d=>d.opticalKey?.id===value.view.keyId)?.examDate??null,student:summary.student,summary:{net:summary.summary?.net,score:summary.summary?.score}};})});
}));
async function checkPortalAccess(portal:{schoolId:string;academicYear:string;disabledAt:Date|null;yearProfileId?:string|null;studentNo?:string;studentName?:string|null}){
 const [school,settings]=await Promise.all([
  prisma.school.findUnique({where:{id:portal.schoolId},select:{active:true,publicNumberLookup:true}}),
  prisma.schoolResultYear.findUnique({where:{schoolId_academicYear:{schoolId:portal.schoolId,academicYear:portal.academicYear}}})
 ]);
 if(portal.disabledAt||settings?.closedAt||!school||school.active===false)throw new SecurityError(401,"Öğrenci erişimi kapalı.");
 if(portal.yearProfileId){const profile=await prisma.studentYearIdentity.findFirst({where:{id:portal.yearProfileId,schoolId:portal.schoolId,academicYear:portal.academicYear,archivedAt:null}});if(!profile||!sameStudentIdentity(profile,{studentNo:portal.studentNo,name:portal.studentName}))throw new SecurityError(401,"Öğrenci profili kapalı veya kimlik bağı değişmiş.");}
}
export async function authorizedPortal(q:AuthenticatedRequest,withResults=true){let claims:any;try{claims=jwt.verify(q.header("authorization")?.replace(/^Bearer /,"")??"",env.JWT_SECRET,{algorithms:["HS256"]});}catch{throw new SecurityError(401,"Öğrenci oturumu sona erdi.");}if(claims.purpose==="STUDENT_NUMBER")return authorizedNumberAccess(claims,withResults);if(claims.purpose!=="STUDENT_PORTAL"||typeof claims.sub!=="string")throw new SecurityError(401,"Öğrenci oturumu geçersiz.");const portal=await prisma.studentPortal.findFirst({where:{id:claims.sub,version:claims.version,disabledAt:null,school:{active:true}},include:{grants:withResults?{include:{result:{omit:{snapshot:true}}}}:false}});if(!portal)throw new SecurityError(401,"Kod yenilendi veya erişim kapatıldı.");await checkPortalAccess(portal);return portal;}
export async function portalResults(portal:any,comparisons=true):Promise<any[]>{
 if(portal.numberAccess){
  const dates=await prisma.publishedAnswerKey.findMany({where:{opticalKey:{id:{in:portal.found.map((row:any)=>row.view.keyId)}}},select:{examName:true,examDate:true,publisher:{select:{id:true,name:true,logo:{select:{updatedAt:true}}}},opticalKey:{select:{id:true}}}});
  return portal.found.map((row:any)=>{
   const {view:snapshot,student}=row,grantId=numberReportId(snapshot.keyId,row.academicYear??null,portal.numberClaims.identityKey),own=privateResult(snapshot,student.id);
   own.data.students[0].name=maskStudent(student.name);
   return {resultId:snapshot.sourceResultIds?.at(-1)??snapshot.keyId,keyId:snapshot.keyId,grantId,academicYear:row.academicYear,examName:snapshot.keyName,createdAt:row.createdAt,examDate:dates.find(d=>d.opticalKey?.id===snapshot.keyId)?.examDate??null,publisher:dates.find(d=>d.opticalKey?.id===snapshot.keyId)?.publisher,report:{...own,outcomes:studentExam(snapshot,student.id,grantId,row.createdAt).outcomes},snapshot,student,reportSchoolId:portal.schoolId,reportKeyId:snapshot.keyId};
  });
 }
 const output:any[]=[];const grants=[...portal.grants];
 if(portal.enrollmentId){const e=await prisma.studentEnrollment.findFirst({where:{id:portal.enrollmentId,schoolId:portal.schoolId,user:{active:true,role:'STUDENT',schoolId:portal.schoolId}},include:{attempts:{where:{result:{studentPublished:true,nextRevision:null}},include:{result:true}}}});if(e)for(const a of e.attempts){if(!a.result||grants.some(g=>g.resultId===a.resultId))continue;const own=readResultSnapshot(a.result.snapshot).data.students;if((!a.result.academicYear||a.result.academicYear===portal.academicYear)&&own.length===1)grants.push({id:'digital:'+a.id,result:a.result,identityKey:studentKey(own[0])});}}
 const latest=await latestGrantedResults(prisma,grants.map(g=>g.resultId??g.result.id));
 const permitted=[...new Map([...latest.values()].filter(result=>result.schoolId===portal.schoolId&&(!result.academicYear||result.academicYear===portal.academicYear)&&result.studentPublished).map(result=>[result.id,result])).values()];
 const loaded=new Map((await withResultSnapshots(prisma,permitted)).map(result=>[result.id,result]));
 const legacySources=portal.studentName?new Map<string,any>():new Map((await withResultSnapshots(prisma,[...new Map(grants.filter(g=>g.result?.schoolId===portal.schoolId).map(g=>[g.result.id,g.result])).values()])).map((row:any)=>[row.id,row]));
 for(const grant of grants){
 // Follow the explicit result's revision chain; never search other exams by school number.
 const revision=latest.get(grant.resultId??grant.result.id);let result=revision?loaded.get(revision.id):undefined;if(!result)continue;
 if(result.schoolId!==portal.schoolId||result.academicYear&&result.academicYear!==portal.academicYear||!result.studentPublished||isDeleted(result.snapshot)||output.some(row=>row.resultId===result.id))continue;const snapshot=await resolvedOpticalSnapshot(prisma,result,result.snapshot);const sourcePerson=portal.studentName?{studentNo:portal.studentNo,name:portal.studentName}:legacySources.get(grant.resultId??grant.result.id)?.snapshot.data.students.find((s:any)=>s.id===grant.studentId);const students=sourcePerson?snapshot.data.students.filter((s:any)=>(!s.linkAuthority||s.linkAuthority.status==='LINKED')&&sameStudentIdentity({studentNo:s.studentNo??s.id,name:s.name},{studentNo:sourcePerson.studentNo??sourcePerson.id,name:sourcePerson.name})):[];if(students.length!==1)continue;
 const student=students[0],own=privateResult(snapshot,student.id);own.data.students[0].name=maskStudent(student.name);own.summary=own.summary.map((s:any)=>({id:s.id,score:s.score,net:s.net,lessons:s.lessons}));output.push({resultId:result.id,keyId:result.keyId,grantId:grant.id,academicYear:portal.academicYear,examName:snapshot.keyName,createdAt:result.createdAt,report:{...own,outcomes:studentExam(snapshot,student.id,grant.id,result.createdAt).outcomes},snapshot,student,reportSchoolId:result.schoolId,reportKeyId:result.keyId});
 }const dates=await prisma.publishedAnswerKey.findMany({where:{opticalKey:{id:{in:output.map(row=>row.reportKeyId)}}},select:{examName:true,examDate:true,publisher:{select:{id:true,name:true,logo:{select:{updatedAt:true}}}},opticalKey:{select:{id:true}}}});const prepared=output.map(row=>{const name=dates.find(d=>d.opticalKey?.id===row.reportKeyId)?.examName??row.examName;return {...row,examName:name,snapshot:{...row.snapshot,keyName:name},report:{...row.report,keyName:name},examDate:dates.find(d=>d.opticalKey?.id===row.reportKeyId)?.examDate??null,publisher:dates.find(d=>d.opticalKey?.id===row.reportKeyId)?.publisher};});return comparisons?portalComparisons(prepared,portal.schoolId,portal.academicYear):prepared;}
// Tool access validates the existing scoped portal capability; it creates no account session.
publicPortal.get('/tools/authorize',wrap(async(q,r)=>{
 await authorizedPortal(q,false);
 const tool=String(q.query.tool??'');
 if(tool&&!pdfToolIds.includes(tool as any))throw new SecurityError(400,'Geçersiz araç.');
 r.json({allowed:pdfToolIds});
}));
publicPortal.get("/session",wrap(async(q,r)=>{
 const portal=await authorizedPortal(q,false);
 const [school,settings]=await Promise.all([prisma.school.findUniqueOrThrow({where:{id:portal.schoolId},select:{name:true,logo:{select:schoolLogoSelect}}}),prisma.schoolResultYear.findUnique({where:{schoolId_academicYear:{schoolId:portal.schoolId,academicYear:portal.academicYear}}})]);
 r.json({workspaceId:portal.id,accessType:'numberAccess' in portal?'number':'personal',studentFirstName:givenName('studentName' in portal?portal.studentName:undefined),schoolId:portal.schoolId,schoolName:school.name,schoolBranding:{id:portal.schoolId,name:school.name,logo:school.logo},academicYear:portal.academicYear,games:settings?.games??["bird","snake","blocks"]});
}));
publicPortal.get('/school-logo',wrap(async(q,r)=>{const portal=await authorizedPortal(q,false);const logo=await prisma.schoolLogo.findUnique({where:{schoolId:portal.schoolId}});await sendSchoolLogo(r,logo,q.query.v);}));
publicPortal.get('/games/availability',wrap(async(q,r)=>{
 const data=z.object({schoolId:z.string().min(1).max(100),academicYear:year.optional(),game:z.string().max(30).optional()}).parse(q.query);
 const school=await prisma.school.findFirst({where:{id:data.schoolId,active:true},select:{activeAcademicYear:true}});if(!school)throw new SecurityError(404,'Etkin kurum bulunamadı.');
 const academicYear=data.academicYear??school.activeAcademicYear??currentAcademicYear();
 const settings=await prisma.schoolResultYear.findUnique({where:{schoolId_academicYear:{schoolId:data.schoolId,academicYear}}});
 if(settings?.closedAt||!settings&&academicYear!==(school.activeAcademicYear??currentAcademicYear()))throw new SecurityError(403,'Bu akademik yılın oyun erişimi kapalı.');
 const games=settings?.games??['bird','snake','blocks'];if(data.game&&!games.includes(data.game))throw new SecurityError(403,'Bu oyun kurum tarafından kapatılmış.');
 r.json({games});
}));
publicPortal.get("/games",wrap(async(q,r)=>{
 const portal=await authorizedPortal(q,false);
 const settings=await prisma.schoolResultYear.findUnique({where:{schoolId_academicYear:{schoolId:portal.schoolId,academicYear:portal.academicYear}}});
 const games=settings?.games??["bird","snake","blocks"];
 if(q.query.game&&!games.includes(String(q.query.game)))throw new SecurityError(403,"Bu oyun erişime kapalı.");
 r.json({games});
}));
publicPortal.get("/reports",wrap(async(q,r)=>{const rows=await portalResults(await authorizedPortal(q));r.json(rows.map(({snapshot,student,reportSchoolId,reportKeyId,...row})=>({...row,publisher:row.publisher?{id:row.publisher.id,name:row.publisher.name}:null,logoUpdatedAt:row.publisher?.logo?.updatedAt??null,expectedGrade:snapshot.expectedGrade??null})));}));
publicPortal.post("/pdf",new RequestLimiter(10,10*60_000).middleware(),wrap(async(q,r)=>{const {grantId,templateId,showSiteAddress}=z.object({grantId:z.string().min(1).max(100),templateId:z.enum(["classic-card","analysis-card","table-card","summary-card","two-page-card","detailed-card"]).optional(),showSiteAddress:z.boolean().default(true)}).parse(q.body),rows=await portalResults(await authorizedPortal(q)),own=rows.find(v=>v.grantId===grantId);if(!own)throw new SecurityError(404,"Karne erişimi yok.");const currentKey=await prisma.opticalKey.findUnique({where:{id:own.reportKeyId},select:{questions:true,penalty:true}});assertCurrentResult(own.snapshot,currentKey);const schoolBenchmarks=own.snapshot.reportResources?.schoolBenchmarks??reportBenchmarks([{data:own.snapshot.data,summary:own.snapshot.summary}]);const snapshot={...structuredClone(own.snapshot),reportResources:{schoolBenchmarks},schoolId:own.reportSchoolId,keyId:own.reportKeyId};snapshot.data.students=[{...own.student,name:maskStudent(own.student.name),identityEncrypted:undefined,identityHash:undefined}];snapshot.summary=snapshot.summary.filter((s:any)=>s.id===own.student.id);snapshot.rankings={[own.student.id]:{}};const pdf=await reportPdf(await enrichReportView(snapshot),{kind:"cards",studentId:own.student.id,order:"name",hideIdentity:true,templateId,showSiteAddress,showGeneralParticipation:false,showSchoolParticipation:false,showSchoolComparison:true});const fresh=(await portalResults(await authorizedPortal(q),false)).find(v=>v.grantId===grantId);if(!fresh||fresh.student.linkAuthority?.version!==own.student.linkAuthority?.version)throw new SecurityError(404,"Karne hazırlanırken öğrenci bağlantısı değişti.");r.attachment("ogrenci-karnesi.pdf").type("application/pdf").send(pdf);}));
async function portalInsights(portal:any,limit:3|5|10=5,onlyComparable=false){const rows=(await portalResults(portal,false)).sort((a,b)=>+b.createdAt-+a.createdAt),seen=new Set<string>();return studentInsights(rows.filter(row=>{if(seen.has(row.reportKeyId))return false;seen.add(row.reportKeyId);return true;}).slice(0,100).map(row=>studentExam(row.snapshot,row.student.id,row.grantId,row.createdAt)),limit,onlyComparable);}
publicPortal.get('/mistakes',new RequestLimiter(20,60000).middleware(),wrap(async(q,r)=>{const {page}=z.object({page:z.coerce.number().int().min(1).max(1000).default(1)}).strict().parse(q.query),portal=await authorizedPortal(q),release=acquireCpuLease('wrong:'+portal.id);try{const seen=new Set<string>(),rows=(await portalResults(portal,false)).sort((a,b)=>+b.createdAt-+a.createdAt).filter(row=>{const key=row.reportKeyId+':'+row.academicYear;if(seen.has(key))return false;seen.add(key);return true}),exams=rows.slice((page-1)*10,page*10).map(row=>({...studentExam(row.snapshot,row.student.id,row.grantId,row.createdAt),publisher:row.publisher?.name??'',examDate:row.examDate?new Date(row.examDate).toISOString():null}));await authorizedPortal(q,false);r.json({...studentInsights(exams,10),page,totalExams:rows.length,hasMore:rows.length>page*10});}finally{release()}}));
publicPortal.get('/insights',wrap(async(q,r)=>{const limit=z.coerce.number().pipe(z.union([z.literal(3),z.literal(5),z.literal(10)])).default(5).parse(q.query.limit);r.json(await portalInsights(await authorizedPortal(q),limit,q.query.comparable==='true'));}));
publicPortal.get('/welcome',wrap(async(q,r)=>{const portal=await authorizedPortal(q),rows=await portalResults(portal,false),insights=studentInsights(rows.slice().sort((a,b)=>+new Date(b.createdAt)-+new Date(a.createdAt)).filter((row,i,all)=>all.findIndex(other=>other.reportKeyId===row.reportKeyId)===i).slice(0,5).map(row=>studentExam(row.snapshot,row.student.id,row.grantId,row.createdAt))),announcements=await studentAnnouncements(portal.schoolId);r.json({examCount:insights.exams.length,message:insights.exams.length?'Son yayımlanmış sonuçların hazır.':'Henüz yayımlanmış sonuç yok.',latest:insights.exams[0]?{id:insights.exams[0].id,date:insights.exams[0].date}:null,highlights:insights.highlights,announcements:studentNotices(announcements,rows)});}));
publicPortal.post('/assistant',new RequestLimiter(30,60_000).middleware(),wrap(async(q,r)=>{const portal=await authorizedPortal(q),location=await studentWeatherLocation(portal.schoolId);const revalidate=async()=>{const fresh=await authorizedPortal(q,false);if(fresh.id!==portal.id||fresh.schoolId!==portal.schoolId)throw new SecurityError(403,'Asistan erişim kapsamı değişti.');};const answer=await withAssistantRequest(q,r,revalidate,async()=>respondToStudent(q.body,await portalInsights(portal),await studentAnnouncements(portal.schoolId),{...(portal.enrollmentId?await digitalStudentInfo((await prisma.studentEnrollment.findUniqueOrThrow({where:{id:portal.enrollmentId}})).userId):{}),location}));if(!r.destroyed)r.json(answer);}));
studentPortalRouter.use("/api/student-portal",publicPortal);
