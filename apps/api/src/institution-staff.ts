import crypto from 'node:crypto';
import express from 'express';
import {z} from 'zod';
import {Prisma} from '@prisma/client';
import {prisma} from './db';
import {requireAuth,recheckAuthorization,type AuthenticatedRequest} from './auth';
import {assertFreshAdmin} from './auth-sessions';
import {SecurityError} from './security-errors';
import {dealerPermission,schoolScope} from './dealer-policy';
import {institutionAllowed} from '../lib/institution-capabilities';
import {RequestLimiter} from './rate-limit';
import {batchYear,resolvedYksSnapshot,resolvedOpticalSnapshot} from './result-student-links';
import {readResultSnapshot} from './result-snapshot-validation';
import {canonicalJson} from './canonical-json';
import {acquireCpuLease} from './resource-admission';
import {staffClassPdf} from './staff-class-pdf';

export const institutionStaffRouter=express.Router();
const manager=express.Router(),teaching=express.Router();
const id=z.string().min(1).max(100),year=z.string().regex(/^20\d{2}-20\d{2}$/).refine(v=>Number(v.slice(5))===Number(v.slice(0,4))+1),permissions=z.object({students:z.boolean().default(false),viewResults:z.boolean().default(false),report:z.boolean().default(false)}).strict();
const wrap=(fn:(q:AuthenticatedRequest,r:express.Response)=>Promise<unknown>):express.RequestHandler=>async(q,r,n)=>{try{r.setHeader('Cache-Control','private, no-store');await fn(q as AuthenticatedRequest,r);}catch(e){if(e instanceof z.ZodError){r.status(400).json({error:e.issues[0]?.message??'Alanları kontrol edin.'});return;}if((e as any)?.code==='P2002'){r.status(409).json({error:'Kurum üyeliği veya davet başka bir işlemde değişti.'});return;}n(e);}};
const hash=(token:string)=>crypto.createHash('sha256').update(token).digest('hex');
async function managed(db:any,q:AuthenticatedRequest,schoolId:string,write=false){
 if(!['SUPER_ADMIN','DEALER','SCHOOL_ADMIN'].includes(q.user!.role))throw new SecurityError(403,'Kurum yetkilisi gerekir.');
 await dealerPermission(q.user!,q.user!.role==='SCHOOL_ADMIN'?'canExport':write?'canEditSchool':'canExport',db,write);
 const school=await db.school.findFirst({where:{AND:[{id:schoolId,active:true},schoolScope(q.user!)]}});if(!school)throw new SecurityError(404,'Kurum bulunamadı.');
 if(q.user!.role==='SCHOOL_ADMIN'&&!institutionAllowed(school.capabilityOverrides,['manageStaff']))throw new SecurityError(403,'Personel yönetim izni kapalı.');
 if(write)await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'school-staff:'+schoolId}))`;
 return school;
}
async function audit(db:any,q:AuthenticatedRequest,schoolId:string,action:string,detail:any){await db.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action,targetType:'School',targetId:schoolId,summary:JSON.stringify(detail)}});}
manager.use(requireAuth);
manager.get('/',wrap(async(q,r)=>{const v=z.object({schoolId:id,page:z.coerce.number().int().positive().default(1)}).parse(q.query);await managed(prisma,q,v.schoolId);const where={schoolId:v.schoolId};const [scopes,total,invitations,administrators]=await Promise.all([prisma.schoolStaffScope.findMany({where,orderBy:{createdAt:'desc'},skip:(v.page-1)*25,take:25}),prisma.schoolStaffScope.count({where}),prisma.schoolInvitation.findMany({where,select:{id:true,email:true,role:true,academicYear:true,grade:true,branch:true,permissions:true,expiresAt:true,acceptedAt:true,revokedAt:true},orderBy:{createdAt:'desc'},take:25}),prisma.user.findMany({where:{schoolId:v.schoolId,role:'SCHOOL_ADMIN'},select:{id:true,email:true,firstName:true,lastName:true,active:true}})]);const users=await prisma.user.findMany({where:{id:{in:scopes.map(s=>s.userId)}},select:{id:true,email:true,firstName:true,lastName:true,active:true}});r.json({items:scopes.map(scope=>({...scope,user:users.find(user=>user.id===scope.userId)})),total,page:v.page,invitations,administrators});}));
manager.post('/invitations',new RequestLimiter(20,600_000).middleware(),wrap(async(q,r)=>{
 const v=z.object({schoolId:id,email:z.string().trim().email().max(254).transform(v=>v.toLowerCase()),role:z.enum(['TEACHER','SCHOOL_ADMIN']),academicYear:year.optional(),grade:z.number().int().min(1).max(12).optional(),branch:z.string().trim().min(1).max(30).optional(),permissions:permissions.default({students:false,viewResults:false,report:false}),confirm:z.literal(true)}).strict().parse(q.body);
 if(v.role==='SCHOOL_ADMIN')await assertFreshAdmin(q.user);else if(!v.academicYear||!v.grade||!v.branch)throw new SecurityError(400,'Öğretmen için yıl, sınıf ve şube birlikte gerekli.');
 const invitationCode=crypto.randomBytes(32).toString('hex').replace(/[0-9a-f]/g,c=>String.fromCharCode(97+parseInt(c,16))),expiresAt=new Date(Date.now()+24*3600000);
 const result=await prisma.$transaction(async db=>{await managed(db,q,v.schoolId,true);if(v.role==='SCHOOL_ADMIN'){await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'institution-accounts-management'}))`;if(await db.user.count({where:{schoolId:v.schoolId,role:'SCHOOL_ADMIN'}}))throw new SecurityError(409,'Kurumun mevcut yönetici hesabını hesap yönetiminden düzenleyin.');}
 const invitation=await db.schoolInvitation.create({data:{schoolId:v.schoolId,email:v.email,role:v.role,academicYear:v.role==='TEACHER'?v.academicYear:null,grade:v.role==='TEACHER'?v.grade:null,branch:v.role==='TEACHER'?v.branch:null,permissions:v.permissions,tokenHash:hash(invitationCode),expiresAt,createdById:q.user!.id}});await audit(db,q,v.schoolId,'SCHOOL_INVITATION_CREATED',{invitationId:invitation.id,role:v.role});return {id:invitation.id,expiresAt};});r.status(201).json({...result,invitationCode});
}));
manager.post('/invitations/:id/revoke',wrap(async(q,r)=>{z.object({confirm:z.literal(true)}).strict().parse(q.body);await prisma.$transaction(async db=>{const invitation=await db.schoolInvitation.findUnique({where:{id:String(q.params.id)}});if(!invitation)throw new SecurityError(404,'Davet bulunamadı.');await managed(db,q,invitation.schoolId,true);if(invitation.acceptedAt)throw new SecurityError(409,'Kabul edilmiş davet için etkin yetkiyi iptal edin.');await db.schoolInvitation.update({where:{id:invitation.id},data:{revokedAt:new Date()}});await audit(db,q,invitation.schoolId,'SCHOOL_INVITATION_REVOKED',{invitationId:invitation.id});});r.json({revoked:true});}));
manager.patch('/scopes/:id',wrap(async(q,r)=>{const v=z.object({expectedVersion:z.number().int().positive(),permissions:permissions.optional(),revoked:z.boolean().optional(),confirm:z.literal(true)}).strict().parse(q.body);r.json(await prisma.$transaction(async db=>{const scope=await db.schoolStaffScope.findUnique({where:{id:String(q.params.id)}});if(!scope)throw new SecurityError(404,'Yetki bulunamadı.');await managed(db,q,scope.schoolId,true);if(scope.version!==v.expectedVersion)throw new SecurityError(409,'Yetki değişti; listeyi yenileyin.');const changed=await db.schoolStaffScope.update({where:{id:scope.id},data:{...(v.permissions?{permissions:v.permissions}:{}),...(v.revoked!==undefined?{revokedAt:v.revoked?new Date():null}:{}),version:{increment:1}}});await audit(db,q,scope.schoolId,'SCHOOL_STAFF_SCOPE_CHANGED',{scopeId:scope.id,version:changed.version,revoked:!!changed.revokedAt});return {id:changed.id,version:changed.version};}));}));
manager.get('/history',wrap(async(q,r)=>{const v=z.object({schoolId:id,page:z.coerce.number().int().positive().default(1)}).parse(q.query);await managed(prisma,q,v.schoolId);r.json({items:await prisma.auditLog.findMany({where:{targetType:'School',targetId:v.schoolId,action:{startsWith:'SCHOOL_'}},select:{id:true,action:true,summary:true,createdAt:true},orderBy:{createdAt:'desc'},skip:(v.page-1)*25,take:25})});}));

// Acceptance is authenticated and email-bound. Role and institution come only
// from the stored, single-use invitation; no privilege fields are accepted.
institutionStaffRouter.post('/api/institution-staff/accept',requireAuth,new RequestLimiter(10,600_000).middleware(),wrap(async(q,r)=>{const {invitationCode}=z.object({invitationCode:z.string().regex(/^[a-p]{64}$/)}).strict().parse(q.body);const role=await prisma.$transaction(async db=>{
 await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'school-invite:'+hash(invitationCode)}))`;let invitation=await db.schoolInvitation.findUnique({where:{tokenHash:hash(invitationCode)}});if(!invitation||invitation.acceptedAt||invitation.revokedAt||+invitation.expiresAt<=Date.now())throw new SecurityError(404,'Davet geçersiz veya süresi dolmuş.');
 const initialCreator=await db.user.findUnique({where:{id:invitation.createdById}});if(initialCreator?.role==='DEALER')await dealerPermission(initialCreator as any,'canEditSchool',db,true);
 await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'school-staff:'+invitation.schoolId}))`;invitation=await db.schoolInvitation.findUniqueOrThrow({where:{id:invitation.id}});if(invitation.acceptedAt||invitation.revokedAt||+invitation.expiresAt<=Date.now())throw new SecurityError(404,'Davet geçersiz veya süresi dolmuş.');const [user,school,creator]=await Promise.all([db.user.findUnique({where:{id:q.user!.id}}),db.school.findUnique({where:{id:invitation.schoolId}}),db.user.findUnique({where:{id:invitation.createdById}})]);
 if(!user?.active||!user.emailVerifiedAt||user.email.toLowerCase()!==invitation.email||!school?.active||!creator?.active||!['MEMBER','TEACHER'].includes(user.role)||user.schoolId&&user.schoolId!==school.id)throw new SecurityError(403,'Davet bu doğrulanmış hesap ve kurum için geçerli değil.');
 if(invitation.role==='SCHOOL_ADMIN'){if(creator.role!=='SUPER_ADMIN'||user.role!=='MEMBER')throw new SecurityError(403,'Yönetici daveti merkezi yönetici yetkisi gerektirir.');await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'institution-accounts-management'}))`;if(await db.user.count({where:{schoolId:school.id,role:'SCHOOL_ADMIN'}}))throw new SecurityError(409,'Kurumun yönetici hesabı değişti.');}
 else{if(creator.role==='DEALER'&&(initialCreator?.role!=='DEALER'||initialCreator.dealerId!==creator.dealerId))throw new SecurityError(409,'Davet eden hesabın bayi kapsamı değişti.');if(!institutionAllowed(school.capabilityOverrides,['manageStaff'])||creator.role==='SCHOOL_ADMIN'&&creator.schoolId!==school.id||creator.role==='DEALER'&&creator.dealerId!==school.dealerId||!['SUPER_ADMIN','DEALER','SCHOOL_ADMIN'].includes(creator.role))throw new SecurityError(403,'Davet eden hesabın kurum yetkisi değişti.');}
 await db.user.update({where:{id:user.id},data:{role:invitation.role as 'TEACHER'|'SCHOOL_ADMIN',schoolId:school.id}});
 if(invitation.role==='TEACHER'){const data={schoolId:school.id,userId:user.id,academicYear:invitation.academicYear!,grade:invitation.grade!,branch:invitation.branch!};await db.schoolStaffScope.upsert({where:{schoolId_userId_academicYear_grade_branch:data},create:{...data,permissions:invitation.permissions as any,createdById:invitation.createdById},update:{permissions:invitation.permissions as any,revokedAt:null,version:{increment:1}}});}
 await db.schoolInvitation.update({where:{id:invitation.id},data:{acceptedAt:new Date(),acceptedById:user.id}});await db.authSession.updateMany({where:{userId:user.id,revokedAt:null},data:{revokedAt:new Date(),revokedReason:'ROLE_CHANGED'}});await audit(db,q,school.id,'SCHOOL_INVITATION_ACCEPTED',{invitationId:invitation.id,role:invitation.role});return invitation.role;
 });r.json({accepted:true,role,signInAgain:true});}));
institutionStaffRouter.use('/api/institution-staff',manager);


async function teacherScopes(q:AuthenticatedRequest,permission:keyof z.infer<typeof permissions>|null,academicYear?:string){if(q.user!.role!=='TEACHER'||!q.user!.schoolId)throw new SecurityError(403,'Öğretmen hesabı gerekir.');const school=await prisma.school.findFirst({where:{id:q.user!.schoolId,active:true}});if(!school)throw new SecurityError(401,'Kurum erişimi kapalı.');const scopes=await prisma.schoolStaffScope.findMany({where:{userId:q.user!.id,schoolId:school.id,revokedAt:null,...(academicYear?{academicYear}:{})}});return {school,scopes:scopes.filter(scope=>permission===null||(scope.permissions as any)?.[permission]===true)};}
const inClass=(student:any,scope:any)=>Number(student.grade??String(student.branch).split('-')[0])===scope.grade&&String(student.grade?student.branch:String(student.branch).split('-').slice(1).join('-'))===scope.branch;
const sourceInput=z.object({kind:z.enum(['YKS','LGS']),sourceId:id,page:z.coerce.number().int().positive().default(1)}).strict();
async function teacherResult(q:AuthenticatedRequest,v:z.infer<typeof sourceInput>,permission:'viewResults'|'report'){
 const {school,scopes}=await teacherScopes(q,permission);let snapshot:any,record:any,students:any[],academicYear:string,sourceVersion:string;
 if(v.kind==='YKS'){record=await prisma.yksBatch.findFirst({where:{id:v.sourceId,schoolId:school.id,deletedAt:null},include:{evaluations:{orderBy:{revision:'desc'},take:1}}});if(!record?.evaluations[0])throw new SecurityError(404,'Sonuç bulunamadı.');academicYear=batchYear(record);sourceVersion=record.evaluations[0].id;snapshot=await resolvedYksSnapshot(prisma,record,record.evaluations[0].snapshot);students=snapshot.students;}
 else{record=await prisma.opticalResult.findFirst({where:{id:v.sourceId,schoolId:school.id,nextRevision:null},include:{key:{select:{name:true}}}});if(!record)throw new SecurityError(404,'Sonuç bulunamadı.');academicYear=record.academicYear??'legacy';sourceVersion=record.id;snapshot=await resolvedOpticalSnapshot(prisma,record,readResultSnapshot(record.snapshot));if(snapshot.deletedAt)throw new SecurityError(404,'Sonuç kaldırılmış.');students=snapshot.data.students;}
 const permitted=scopes.filter(scope=>scope.academicYear===academicYear),own=students.filter(row=>permitted.some(scope=>inClass(row,scope)));if(!own.length)throw new SecurityError(404,'Atanmış sınıf/şube kapsamında sonuç bulunamadı.');
 const items=own.map(row=>({id:String(row.line??row.id),name:row.name,studentNo:row.studentNo??row.id,grade:row.grade??String(row.branch).split('-')[0],branch:row.grade?row.branch:String(row.branch).split('-').slice(1).join('-'),total:row.total??snapshot.summary.find((s:any)=>s.id===row.id),linkVersion:row.linkAuthority?.version??0,held:row.held??false}));
 const publication=v.kind==='YKS'?await prisma.publishedAnswerKey.findUnique({where:{id:record.publicationId},select:{examName:true}}):null;
 return {schoolName:school.name,examName:publication?.examName??snapshot.keyName??record.key?.name,academicYear,sourceVersion,items,total:items.length,scopeVersion:canonicalJson(permitted.map(scope=>({id:scope.id,version:scope.version})))};
}
teaching.use(requireAuth);
teaching.get('/sources',wrap(async(q,r)=>{
 const v=z.object({kind:z.enum(['YKS','LGS']),academicYear:year,page:z.coerce.number().int().positive().default(1)}).strict().parse(q.query),{school,scopes}=await teacherScopes(q,'viewResults',v.academicYear);if(!scopes.length){r.json({items:[],total:0,page:v.page});return;}
 const classPredicate=Prisma.join(scopes.map(scope=>Prisma.sql`(ltrim(COALESCE(s->>'grade',split_part(s->>'branch','-',1)),'0')=${String(scope.grade)} AND CASE WHEN s ? 'grade' THEN s->>'branch' ELSE substring(s->>'branch' FROM position('-' IN s->>'branch')+1) END=${scope.branch})`),' OR ');
 const rows=v.kind==='YKS'?await prisma.$queryRaw<any[]>(Prisma.sql`
 SELECT b.id,p."examName" AS name,COUNT(*) OVER()::int AS total FROM "YksBatch" b JOIN "PublishedAnswerKey" p ON p.id=b."publicationId"
 JOIN LATERAL(SELECT e.snapshot FROM "YksEvaluation" e WHERE e."batchId"=b.id ORDER BY e.revision DESC LIMIT 1) e ON true
 WHERE b."schoolId"=${school.id} AND b."deletedAt" IS NULL AND COALESCE(b."academicYear",result_identity_year(b."createdAt"+interval '3 hours'))=${v.academicYear}
 AND EXISTS(SELECT 1 FROM jsonb_array_elements(e.snapshot->'students') s WHERE ${classPredicate}) ORDER BY b."createdAt" DESC,b.id LIMIT 25 OFFSET ${(v.page-1)*25}`)
 :await prisma.$queryRaw<any[]>(Prisma.sql`
 SELECT r.id,COALESCE(p."examName",k."institutionTitle",k.name) AS name,COUNT(*) OVER()::int AS total FROM "OpticalResult" r JOIN "OpticalKey" k ON k.id=r."keyId" LEFT JOIN "PublishedAnswerKey" p ON p.id=k."publicationId"
 CROSS JOIN LATERAL(SELECT CASE WHEN jsonb_typeof(r.snapshot)='string' THEN (r.snapshot #>> '{}')::jsonb ELSE r.snapshot END doc) d
 WHERE r."schoolId"=${school.id} AND r."academicYear"=${v.academicYear} AND d.doc->>'deletedAt' IS NULL AND NOT EXISTS(SELECT 1 FROM "OpticalResult" n WHERE n."supersedesId"=r.id)
 AND EXISTS(SELECT 1 FROM jsonb_array_elements(d.doc->'data'->'students') s WHERE ${classPredicate}) ORDER BY r."createdAt" DESC,r.id LIMIT 25 OFFSET ${(v.page-1)*25}`);
 r.json({items:rows.map(({total,...row})=>row),total:rows[0]?.total??0,page:v.page});
}));
teaching.get('/scopes',wrap(async(q,r)=>{const {school,scopes}=await teacherScopes(q,null);r.json({school:{id:school.id,name:school.name},items:scopes.map(scope=>({id:scope.id,academicYear:scope.academicYear,grade:scope.grade,branch:scope.branch,permissions:scope.permissions}))});}));
teaching.get('/students',wrap(async(q,r)=>{const v=z.object({academicYear:year,page:z.coerce.number().int().positive().default(1)}).parse(q.query),{school,scopes}=await teacherScopes(q,'students',v.academicYear);const where={schoolId:school.id,academicYear:v.academicYear,archivedAt:null,OR:scopes.map(scope=>({grade:{in:[String(scope.grade),String(scope.grade).padStart(2,'0')]},branch:scope.branch}))};if(!scopes.length){r.json({items:[],total:0});return;}const [items,total]=await Promise.all([prisma.studentYearIdentity.findMany({where,select:{id:true,name:true,studentNo:true,grade:true,branch:true},orderBy:{name:'asc'},skip:(v.page-1)*25,take:25}),prisma.studentYearIdentity.count({where})]);r.json({items,total,page:v.page});}));
teaching.get('/results',wrap(async(q,r)=>{const v=sourceInput.parse(q.query),result=await teacherResult(q,v,'viewResults');r.json({...result,scopeVersion:undefined,items:result.items.slice((v.page-1)*25,v.page*25),page:v.page});}));
teaching.get('/results/pdf',wrap(async(q,r)=>{const v=sourceInput.parse(q.query),result=await teacherResult(q,v,'report'),release=acquireCpuLease(q.user!.schoolId!);try{const bytes=await staffClassPdf(result);await recheckAuthorization(q);const fresh=await teacherResult(q,v,'report');if(canonicalJson(fresh)!==canonicalJson(result))throw new SecurityError(409,'Karne hazırlanırken sınıf yetkisi veya sonuç değişti.');r.attachment('ogretmen-sinif-sonuclari.pdf').type('application/pdf').send(bytes);}finally{release();}}));
institutionStaffRouter.use('/api/teaching',teaching);
