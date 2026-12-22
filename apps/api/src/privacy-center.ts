import express from 'express';
import {Prisma} from '@prisma/client';
import {appendSupportReply,supportReplyLimit} from './support';
import {z} from 'zod';
import {prisma} from './db';
import {requireAuth,type AuthenticatedRequest} from './auth';
import {schoolScope,dealerPermission} from './dealer-policy';
import {SecurityError} from './security-errors';
import {RequestLimiter} from './rate-limit';
import {PRIVACY_CATEGORY,privacyRequestKinds,privacyDeadlineState,retentionDraft} from '../lib/privacy-requests';
export const privacyRouter=express.Router();
privacyRouter.use('/api/privacy',requireAuth,(_q,r,next)=>{r.setHeader('Cache-Control','private, no-store');r.setHeader('X-Robots-Tag','noindex, nofollow');next();});
const wrap=(fn:(q:AuthenticatedRequest,r:express.Response)=>Promise<void>):express.RequestHandler=>async(q,r,next)=>{try{await fn(q as AuthenticatedRequest,r);}catch(e){if(e instanceof z.ZodError){r.status(400).json({error:e.issues[0]?.message??'Alanları kontrol edin.'});return;}next(e);}};
async function institution(q:AuthenticatedRequest,id:string){
 if(!['SUPER_ADMIN','DEALER','SCHOOL_ADMIN'].includes(q.user!.role))throw new SecurityError(403,'Kurum gizlilik yönetimi yetkisi gerekli.');
 const row=await prisma.school.findFirst({where:{AND:[{id,active:true},schoolScope(q.user!)]},select:{id:true,name:true}});
 if(!row)throw new SecurityError(404,'Yetkili kurum bulunamadı.');return row;
}
const studentsInput=z.object({schoolId:z.string().min(1).max(100),source:z.enum(['roster','yks','portal']).default('roster'),search:z.string().trim().max(80).default(''),page:z.coerce.number().int().min(1).max(100000).default(1)});
async function students(q:AuthenticatedRequest){
 const v=studentsInput.parse(q.query);await institution(q,v.schoolId);
 const paging={take:25,skip:(v.page-1)*25,orderBy:{id:'asc' as const}},number=/^\d+$/.test(v.search);
 if(v.source==='roster'){
  const where={schoolId:v.schoolId,...(v.search?number?{studentNo:v.search}:{user:{OR:[{firstName:{startsWith:v.search,mode:'insensitive' as const}},{lastName:{startsWith:v.search,mode:'insensitive' as const}}]}}:{})};
  const [rows,total]=await Promise.all([prisma.studentEnrollment.findMany({where,...paging,select:{id:true,studentNo:true,grade:true,branch:true,academicYear:true,user:{select:{firstName:true,lastName:true}}}}),prisma.studentEnrollment.count({where})]);
  return {...v,total,items:rows.map(row=>({id:row.id,name:row.user.firstName+' '+row.user.lastName,studentNo:row.studentNo,grade:String(row.grade),branch:row.branch,academicYear:row.academicYear}))};
 }
 if(v.source==='yks'){
  const where={schoolId:v.schoolId,...(v.search?number?{studentNo:v.search}:{name:{startsWith:v.search,mode:'insensitive' as const}}:{})};
  const [items,total]=await Promise.all([prisma.yksStudent.findMany({where,...paging,select:{id:true,name:true,studentNo:true,grade:true,branch:true}}),prisma.yksStudent.count({where})]);return {...v,total,items};
 }
 const where={schoolId:v.schoolId,...(v.search?number?{studentNo:v.search}:{studentName:{startsWith:v.search,mode:'insensitive' as const}}:{})};
 const [rows,total]=await Promise.all([prisma.studentPortal.findMany({where,...paging,select:{id:true,studentNo:true,studentName:true,academicYear:true,disabledAt:true}}),prisma.studentPortal.count({where})]);
 return {...v,total,items:rows.map(row=>({id:row.id,name:row.studentName??'Ad kaydı eksik — manuel kontrol gerekli',studentNo:row.studentNo,academicYear:row.academicYear,disabled:!!row.disabledAt}))};
}
privacyRouter.get('/api/privacy/students',wrap(async(q,r)=>{r.json(await students(q));}));
privacyRouter.get('/api/privacy/students/export',new RequestLimiter(10,3600_000).middleware(),wrap(async(q,r)=>{
 await dealerPermission(q.user!,'canExport');const data=await students(q);
 const cell=(v:unknown)=>{const s=String(v??''),safe=/^[=+@\-\t\r]/.test(s)?"'"+s:s;return '"'+safe.replace(/"/g,'""')+'"';};
 const csv=[['Öğrenci no','Ad soyad','Sınıf','Şube','Akademik yıl'],...data.items.map((s:any)=>[s.studentNo,s.name,s.grade,s.branch,s.academicYear])].map(row=>row.map(cell).join(';')).join('\r\n');
 await prisma.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'PRIVACY_STUDENT_EXPORT',targetType:'School',targetId:data.schoolId,summary:JSON.stringify({source:data.source,page:data.page,count:data.items.length})}});
 r.attachment('ogrenci-verileri-sayfa-'+data.page+'.csv').type('text/csv; charset=utf-8').send('\ufeff'+csv);
}));
privacyRouter.get('/api/privacy/requests',wrap(async(q,r)=>{
 const page=z.coerce.number().int().min(1).max(100000).default(1).parse(q.query.page),all=q.query.inbox==='true';
 if(all&&q.user!.role!=='SUPER_ADMIN')throw new SecurityError(403,'Sistem yöneticisi yetkisi gerekli.');
 const where={category:PRIVACY_CATEGORY,...(all?{}:{userId:q.user!.id})};
 const [rows,total]=await Promise.all([prisma.supportTicket.findMany({where,orderBy:{createdAt:'asc'},take:25,skip:(page-1)*25,select:{id:true,number:true,subject:true,status:true,createdAt:true,updatedAt:true,technical:true}}),prisma.supportTicket.count({where})]);
 r.json({items:rows.map(row=>({...row,technical:undefined,...privacyDeadlineState(row.createdAt,row.status),assigneeId:(row.technical as any)?.privacy?.assigneeId??null})),total,page});
}));
privacyRouter.post('/api/privacy/requests',new RequestLimiter(8,3600_000).middleware(q=>(q as AuthenticatedRequest).user!.id),wrap(async(q,r)=>{
 if(q.user!.temporary)throw new SecurityError(403,'Geçici temsil oturumundan kişisel başvuru oluşturulamaz.');
 const input=z.object({kind:z.enum(privacyRequestKinds),message:z.string().trim().min(10).max(4000),schoolId:z.string().min(1).max(100).optional()}).strict().parse(q.body);
 if(input.schoolId)await institution(q,input.schoolId);
 const ticket=await prisma.supportTicket.create({data:{userId:q.user!.id,category:PRIVACY_CATEGORY,subject:input.kind,description:input.message,technical:{privacy:{version:1,kind:input.kind,scope:input.schoolId?'institution':'account',schoolId:input.schoolId??null,identityVerification:'authenticated-account; requested data and representation still require proportionate human verification',assigneeId:null}},updates:{create:{authorId:q.user!.id,version:1,body:'Gizlilik başvurusu alındı. Silme veya aktarım işlemi otomatik yapılmaz.',status:'SENT'}}},select:{id:true,number:true,status:true,createdAt:true}});
 await prisma.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'PRIVACY_REQUEST_CREATED',targetType:'SupportTicket',targetId:ticket.id,summary:JSON.stringify({kind:input.kind,scope:input.schoolId?'institution':'account'})}});
 r.status(201).json({...ticket,...privacyDeadlineState(ticket.createdAt,ticket.status)});
}));
privacyRouter.get('/api/privacy/requests/:id',wrap(async(q,r)=>{
 const row=await prisma.supportTicket.findFirst({where:{id:String(q.params.id),category:PRIVACY_CATEGORY,...(q.user!.role==='SUPER_ADMIN'?{}:{userId:q.user!.id})},select:{id:true,number:true,subject:true,description:true,status:true,createdAt:true,updatedAt:true,updates:{select:{id:true,body:true,status:true,createdAt:true},orderBy:{version:'asc'},take:100}}});
 if(!row)throw new SecurityError(404,'Başvuru bulunamadı.');r.json({...row,...privacyDeadlineState(row.createdAt,row.status)});
}));
privacyRouter.post('/api/privacy/requests/:id/claim',wrap(async(q,r)=>{
 if(q.user!.role!=='SUPER_ADMIN')throw new SecurityError(403,'Sistem yöneticisi yetkisi gerekli.');
 const row=await prisma.supportTicket.findFirst({where:{id:String(q.params.id),category:PRIVACY_CATEGORY},select:{id:true,technical:true}});if(!row)throw new SecurityError(404,'Başvuru bulunamadı.');
 const technical=row.technical as any;await prisma.supportTicket.update({where:{id:row.id},data:{technical:{...technical,privacy:{...technical?.privacy,assigneeId:q.user!.id}},status:'IN_PROGRESS'}});
 await prisma.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'PRIVACY_REQUEST_ASSIGNED',targetType:'SupportTicket',targetId:row.id,summary:JSON.stringify({assigneeId:q.user!.id})}});
 r.json({id:row.id,assigned:true});
}));
privacyRouter.get('/api/privacy/retention',wrap(async(q,r)=>{if(!['SUPER_ADMIN','SCHOOL_ADMIN'].includes(q.user!.role))throw new SecurityError(403,'Yönetici yetkisi gerekli.');r.json(retentionDraft());}));
privacyRouter.post('/api/privacy/retention/dry-run',new RequestLimiter(10,3600_000).middleware(),wrap(async(q,r)=>{
 const {schoolId}=z.object({schoolId:z.string().min(1).max(100)}).strict().parse(q.body);await institution(q,schoolId);
 const [results,yksSources,enrollments,portals,uploads]=await Promise.all([prisma.opticalResult.count({where:{schoolId}}),prisma.yksBatch.count({where:{schoolId}}),prisma.studentEnrollment.count({where:{schoolId}}),prisma.studentPortal.count({where:{schoolId}}),prisma.uploadBatch.count({where:{schoolId}})]);
 const impact={results,yksSources,enrollments,portals,uploads};await prisma.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'PRIVACY_RETENTION_PREVIEW',targetType:'School',targetId:schoolId,summary:JSON.stringify({counts:impact,writes:0})}});
 r.json({schoolId,dryRun:true,deleted:0,impact,eligibleForDestruction:null,approvalRequired:true,note:'Bunlar kapsam sayımlarıdır; silinebilir kayıt sayısı değildir. Hukuki saklama süresi, ilişkiler, paylaşımlar, dosyalar ve yedekler ayrıca incelenmeden imha uygulanmaz. Kaynak/yedek dosyaları okunmadı.'});
}));

privacyRouter.get('/api/privacy/audit',wrap(async(q,r)=>{
 const v=z.object({schoolId:z.string().min(1).max(100),page:z.coerce.number().int().min(1).max(100000).default(1)}).parse(q.query);await institution(q,v.schoolId);
 const rows=await prisma.$queryRaw<any[]>(Prisma.sql`SELECT a.id,a.action,a."targetType",a."targetId",a."createdAt",count(*) OVER()::integer AS total FROM "AuditLog" a WHERE a.action IN ('PRIVACY_STUDENT_EXPORT','PRIVACY_RETENTION_PREVIEW','PRIVACY_REQUEST_CREATED','PRIVACY_REQUEST_ASSIGNED','PRIVACY_REQUEST_REPLY','YKS_PORTAL_PREPARED','YKS_STUDENT_GRANT','YKS_STUDENT_GRANT_REVOKED','PRIVACY_PORTAL_REVOKED') AND ((a."targetType"='School' AND a."targetId"=${v.schoolId}) OR (a."targetType"='YksStudentGrant' AND EXISTS(SELECT 1 FROM "YksStudentGrant" g WHERE g.id=a."targetId" AND g."schoolId"=${v.schoolId})) OR (a."targetType"='StudentPortal' AND EXISTS(SELECT 1 FROM "StudentPortal" p WHERE p.id=a."targetId" AND p."schoolId"=${v.schoolId})) OR (a."targetType"='SupportTicket' AND EXISTS(SELECT 1 FROM "SupportTicket" t WHERE t.id=a."targetId" AND t.technical->'privacy'->>'schoolId'=${v.schoolId}))) ORDER BY a."createdAt" DESC,a.id LIMIT 25 OFFSET ${(v.page-1)*25}`);
 r.json({schoolId:v.schoolId,items:rows.map(({total,...row})=>row),total:rows[0]?.total??0,page:v.page,note:'Yalnız bu kuruma ait izin verilen gizlilik/paylaşım işlemleri; mesaj, kişi adı ve genel sistem audit içeriği gösterilmez.'});
}));
privacyRouter.get('/api/privacy/student-portals',wrap(async(q,r)=>{const v=z.object({schoolId:z.string().min(1).max(100),search:z.string().max(80).default(''),page:z.coerce.number().int().min(1).max(100000).default(1)}).parse(q.query);await institution(q,v.schoolId);const where={schoolId:v.schoolId,...(v.search?{OR:[{studentNo:v.search},{studentName:{startsWith:v.search,mode:'insensitive' as const}}]}:{})};const [items,total]=await Promise.all([prisma.studentPortal.findMany({where,select:{id:true,studentNo:true,studentName:true,academicYear:true,disabledAt:true},orderBy:{id:'asc'},take:25,skip:(v.page-1)*25}),prisma.studentPortal.count({where})]);r.json({schoolId:v.schoolId,items,total,page:v.page});}));
privacyRouter.post('/api/privacy/student-portals/:id/revoke',wrap(async(q,r)=>{const v=z.object({schoolId:z.string().min(1).max(100),confirm:z.literal(true)}).strict().parse(q.body);await institution(q,v.schoolId);const row=await prisma.studentPortal.findFirst({where:{id:String(q.params.id),schoolId:v.schoolId}});if(!row)throw new SecurityError(404,'Kurum kapsamında portal bulunamadı.');await prisma.$transaction(async tx=>{await tx.studentPortal.update({where:{id:row.id},data:{disabledAt:new Date(),version:{increment:1}}});await tx.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'PRIVACY_PORTAL_REVOKED',targetType:'StudentPortal',targetId:row.id}});});r.json({revoked:true});}));
privacyRouter.post('/api/privacy/requests/:id/reply',supportReplyLimit,wrap(async(q,r)=>{const input=z.object({body:z.string().trim().max(4000).default(''),status:z.enum(['RECEIVED','IN_PROGRESS','RESOLVED']).optional()}).strict().parse(q.body);const row=await prisma.supportTicket.findFirst({where:{id:String(q.params.id),category:PRIVACY_CATEGORY,...(q.user!.role==='SUPER_ADMIN'?{}:{userId:q.user!.id})},select:{id:true}});if(!row)throw new SecurityError(404,'Başvuru bulunamadı.');await appendSupportReply(q,row.id,input);await prisma.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'PRIVACY_REQUEST_REPLY',targetType:'SupportTicket',targetId:row.id,summary:JSON.stringify({status:input.status??null})}});r.json({saved:true});}));
