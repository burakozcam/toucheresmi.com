import {keyMetadata} from './optical-metadata';
import {schoolLogoSelect} from './school-logo-storage';
import {opticalQuestionsSchema} from "./optical-core";
import {privateExamChoice} from "./optical-catalog";
import {assertFreshAdmin} from "./auth-sessions";
import crypto from "node:crypto";
import express from 'express';
import {z} from 'zod';
import {prisma} from './db';
import type {Prisma} from '@prisma/client';
import {requireAuth,requireRole,type AuthenticatedRequest} from './auth';
import {hashPassword,rolePasswordProblem} from './passwords';
import {invalidateCredentials,lockPasswordUser} from './password-recovery';
import {institutionCapabilities} from '../lib/institution-capabilities';
import {SecurityError} from './security-errors';
import {institutionPrivacy} from './institution-privacy';
import {INSTITUTION_PASSWORD_NOT_SET,institutionLoginAddress,institutionLoginCandidates,unusedInstitutionLogin} from '../lib/institution-login';
export const institutionRouter=express.Router();
type Handler=(q:AuthenticatedRequest,r:express.Response)=>Promise<void>;
const wrap=(fn:Handler):express.RequestHandler=>async(q,r,n)=>{try{await fn(q as AuthenticatedRequest,r);}catch(e){if((e as any)?.code==='P2002'){r.status(409).json({error:'Bu giriş adresi başka bir hesapta kullanılıyor. Adresin ilk kısmını değiştirin veya yeni öneri alın.'});return;}n(e);}};
const capabilitySchema=z.object(Object.fromEntries(Object.keys(institutionCapabilities).map(k=>[k,z.boolean()])) as Record<keyof typeof institutionCapabilities,z.ZodBoolean>).partial().strict();
const accountSelect={id:true,email:true,active:true,mustChangePassword:true,setupExpiresAt:true,createdAt:true} as const;
institutionRouter.get('/api/admin/institution-accounts',requireAuth,requireRole('SUPER_ADMIN'),wrap(async(q,r)=>{
 const page=z.coerce.number().int().min(1).max(100000).default(1).parse(q.query.page);
 const targetId=q.query.id===undefined?undefined:z.string().min(1).max(100).parse(q.query.id);
 const state=z.enum(['all','active','inactive','empty','passwordless']).default('all').parse(q.query.accountState);
 const city=q.query.city===undefined?'':z.string().max(80).parse(q.query.city),district=q.query.district===undefined?'':z.string().max(80).parse(q.query.district);
 const accountWhere:Prisma.UserWhereInput={role:'SCHOOL_ADMIN',...(state==='active'?{active:true}:state==='inactive'?{active:false}:state==='passwordless'?{setupExpiresAt:{not:null}}:{})};
 const where:Prisma.SchoolWhereInput={...(city?{city}:{}),...(district?{district}:{}),...(state==='empty'?{users:{none:{role:'SCHOOL_ADMIN'}}}:state!=='all'?{users:{some:accountWhere}}:{}),...(targetId?{id:targetId}:{}),...(typeof q.query.search==='string'&&q.query.search?{name:{contains:q.query.search.slice(0,100),mode:'insensitive' as const}}:{})};
 const [items,total]=await Promise.all([prisma.school.findMany({where,select:{id:true,name:true,active:true,city:true,district:true,contactEmail:true,capabilityOverrides:true,logo:{select:schoolLogoSelect},users:{where:{role:'SCHOOL_ADMIN'},select:accountSelect}},orderBy:{id:'asc'},skip:(page-1)*25,take:25}),prisma.school.count({where})]);
 r.setHeader('Cache-Control','private, no-store');
 r.json({items:items.map(s=>({...s,status:s.users.length>1?'CONFLICT':!s.users.length?'NO_ACCOUNT':s.users[0].setupExpiresAt?'PASSWORD_PENDING':s.users[0].mustChangePassword?'FIRST_PASSWORD_REQUIRED':s.users[0].active?'READY':'INACTIVE'})),total,page,pageSize:25,capabilities:institutionCapabilities});
}));
// Suggestions are read-only and requested on selection, never per keystroke or page row.
institutionRouter.get('/api/admin/institution-accounts/:id/login-suggestion',requireAuth,requireRole('SUPER_ADMIN'),wrap(async(q,r)=>{
 const school=await prisma.school.findUnique({where:{id:String(q.params.id)},select:{id:true,name:true}});
 if(!school)throw new SecurityError(404,'Kurum bulunamadı.');
 const candidates=institutionLoginCandidates(school.name,school.id),taken=await prisma.user.findMany({where:{email:{in:candidates,mode:'insensitive'}},select:{email:true}});
 const email=unusedInstitutionLogin(candidates,new Set(taken.map(u=>u.email.toLowerCase())));
 if(!email)throw new SecurityError(409,'Otomatik adres önerileri dolu. Adresin ilk kısmını elle belirleyin.');
 r.setHeader('Cache-Control','private, no-store');r.json({email,localPart:email.split('@')[0]});
}));
// Explicit, bounded preparation only. Existing accounts and contact addresses never change.
institutionRouter.post('/api/admin/institution-accounts/prepare',requireAuth,requireRole('SUPER_ADMIN'),wrap(async(q,r)=>{
 await assertFreshAdmin(q.user);
 const {schoolIds}=z.object({schoolIds:z.array(z.string().min(1).max(100)).min(1).max(25).refine(ids=>new Set(ids).size===ids.length)}).strict().parse(q.body);
 const result=await prisma.$transaction(async tx=>{
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'institution-accounts-management'}))`;
  const schools=await tx.school.findMany({where:{id:{in:schoolIds}},select:{id:true,name:true,users:{where:{role:'SCHOOL_ADMIN'},select:{id:true,email:true}}},orderBy:{id:'asc'}});
  if(schools.length!==schoolIds.length)throw new SecurityError(404,'Bir veya daha fazla kurum bulunamadı. Hiçbir hesap hazırlanmadı.');
  const missing=schools.filter(s=>!s.users.length),choices=new Map(missing.map(s=>[s.id,institutionLoginCandidates(s.name,s.id)]));
  const taken=missing.length?await tx.user.findMany({where:{email:{in:[...choices.values()].flat(),mode:'insensitive'}},select:{email:true}}):[];
  const occupied=new Set(taken.map(u=>u.email.toLowerCase())),items=[];
  for(const school of schools){
   if(school.users.length){items.push({schoolId:school.id,status:'UNCHANGED'});continue;}
   const email=unusedInstitutionLogin(choices.get(school.id)!,occupied);
   if(!email)throw new SecurityError(409,'Adres önerileri dolu. Kurumu tekil olarak hazırlayıp adres seçin.');
   await tx.user.create({data:{schoolId:school.id,email,active:false,firstName:school.name.slice(0,80),lastName:'Kurum',role:'SCHOOL_ADMIN',passwordHash:INSTITUTION_PASSWORD_NOT_SET,mustChangePassword:true,setupExpiresAt:new Date(0)}});
   occupied.add(email);items.push({schoolId:school.id,status:'PREPARED',email});
  }
  const prepared=items.filter(i=>i.status==='PREPARED').length;
  if(prepared)await tx.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'INSTITUTION_ACCOUNTS_PREPARED',targetType:'School',summary:`${prepared} kurum için şifresiz ve pasif giriş hesabı hazırlandı.`}});
  return {items,prepared,unchanged:items.length-prepared};
 });r.json(result);
}));
const accountFields=z.object({
 email:z.string().trim().email().max(254).transform(s=>s.toLowerCase()).optional(),
 loginLocalPart:z.string().trim().min(1).max(64).refine(v=>!!institutionLoginAddress(v),'Giriş adresinin ilk kısmını kontrol edin.').optional(),
 contactEmail:z.union([z.string().trim().email().max(254).transform(s=>s.toLowerCase()),z.literal(''),z.null()]).optional(),
 password:z.string().min(1).max(128).optional(),active:z.boolean(),capabilityOverrides:capabilitySchema,
}).strict();
const oneAddress=(v:{email?:string;loginLocalPart?:string})=>!(v.email&&v.loginLocalPart);
const accountInput=accountFields.refine(oneAddress,'Tek bir giriş adresi belirtin.');
const accountPatch=accountFields.partial().refine(oneAddress,'Tek bir giriş adresi belirtin.').refine(v=>Object.keys(v).length>0,'Kaydedilecek bir değişiklik belirtin.');
institutionRouter.route('/api/admin/institution-accounts/:id').put(requireAuth,requireRole('SUPER_ADMIN'),wrap(updateAccount)).patch(requireAuth,requireRole('SUPER_ADMIN'),wrap(updateAccount));
async function updateAccount(q:AuthenticatedRequest,r:express.Response){
 await assertFreshAdmin(q.user);
 const partial=q.method==='PATCH',input=partial?accountPatch.parse(q.body):accountInput.parse(q.body);
 if(input.password){const issue=rolePasswordProblem(input.password,'SCHOOL_ADMIN');if(issue)throw new SecurityError(400,issue);}
 const passwordHash=input.password?await hashPassword(input.password):undefined;
 const result=await prisma.$transaction(async tx=>{
  // Shared across Passenger processes, including bounded preparation batches.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'institution-accounts-management'}))`;
  const school=await tx.school.findUnique({where:{id:String(q.params.id)},select:{id:true,name:true,capabilityOverrides:true,users:{where:{role:'SCHOOL_ADMIN'},select:{id:true,email:true,passwordHash:true,active:true}}}});
  if(!school)throw new SecurityError(404,'Kurum bulunamadı.');
  if(school.users.length>1)throw new SecurityError(409,'Bu kuruma bağlı birden fazla hesap var. Hesapları yönetici incelemelidir.');
  const existing=school.users[0];
  let email:string|undefined=input.loginLocalPart?institutionLoginAddress(input.loginLocalPart)!:input.email??existing?.email;
  // Legacy active logins remain byte-for-byte unchanged unless the admin explicitly edits them.
  if(existing&&email?.toLowerCase()===existing.email.toLowerCase())email=existing.email;
  if(!email){
   const candidates=institutionLoginCandidates(school.name,school.id),taken=await tx.user.findMany({where:{email:{in:candidates,mode:'insensitive'}},select:{email:true}});
   email=unusedInstitutionLogin(candidates,new Set(taken.map(u=>u.email.toLowerCase())));
   if(!email)throw new SecurityError(409,'Otomatik öneriler dolu. Bir giriş adresi belirleyin.');
  }
  if(email!==existing?.email&&institutionLoginAddress(email.split('@')[0])!==email)throw new SecurityError(400,'Yeni kurum giriş adresi @kurumsalsinav.com uzantılı olmalıdır.');
  if(email!==existing?.email){const duplicate=await tx.user.findFirst({where:{email:{equals:email,mode:'insensitive'}},select:{id:true}});if(duplicate)throw new SecurityError(409,'Bu giriş adresi başka bir hesaba bağlı. Adresin ilk kısmını değiştirin.');}
  if(existing)await lockPasswordUser(tx,existing.id);
  const hasPassword=!!(passwordHash||existing&&existing.passwordHash!==INSTITUTION_PASSWORD_NOT_SET);
  if(partial&&input.active===true&&!hasPassword)throw new SecurityError(400,'Hesabı etkinleştirmeden önce geçici şifre oluşturun.');
  const active=(input.active??existing?.active??false)&&hasPassword;
  const changesAccount=!partial||input.email!==undefined||input.loginLocalPart!==undefined||passwordHash!==undefined||input.active!==undefined;
  const user=!changesAccount?(existing?{id:existing.id,email:existing.email,active:existing.active}:null):existing?await tx.user.update({where:{id:existing.id},data:{email,active,...(passwordHash?{passwordHash,mustChangePassword:true,setupExpiresAt:null,setupTokenHash:null}:{})},select:accountSelect}):await tx.user.create({data:{schoolId:school.id,email,active,firstName:school.name.slice(0,80),lastName:'Kurum',role:'SCHOOL_ADMIN',passwordHash:passwordHash??INSTITUTION_PASSWORD_NOT_SET,mustChangePassword:true,setupExpiresAt:passwordHash?null:new Date(0)},select:accountSelect});
  if(changesAccount&&existing&&(passwordHash||!active||existing.email!==email))await invalidateCredentials(tx,existing.id);
  await tx.school.update({where:{id:school.id},data:{...(input.capabilityOverrides!==undefined?{capabilityOverrides:partial?{...(school.capabilityOverrides as Record<string,boolean>??{}),...input.capabilityOverrides}:input.capabilityOverrides}:{}),...(input.contactEmail!==undefined?{contactEmail:input.contactEmail||null}:{})}});
  await tx.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'INSTITUTION_ACCOUNT_UPDATED',targetType:'School',targetId:school.id,summary:'Kurum giriş hesabı, iletişim adresi ve işlem izinleri yönetici tarafından güncellendi.'}});
  return user;
 });r.json(result);
}
institutionRouter.get('/api/institution',requireAuth,requireRole('SCHOOL_ADMIN'),wrap(async(q,r)=>{
 const school=await prisma.school.findUniqueOrThrow({where:{id:q.user!.schoolId!},select:{id:true,name:true,city:true,district:true,contactEmail:true,capabilityOverrides:true,logo:{select:schoolLogoSelect}}});r.json({school,capabilities:institutionCapabilities});
}));
institutionRouter.get('/api/institution/students',requireAuth,requireRole('SCHOOL_ADMIN'),wrap(async(q,r)=>{
 const page=z.coerce.number().int().min(1).max(100000).default(1).parse(q.query.page);
 const where={schoolId:q.user!.schoolId!,disabledAt:null};
 const [items,total]=await Promise.all([prisma.studentPortal.findMany({where,select:{id:true,studentNo:true,studentName:true,enrollment:{select:{grade:true,branch:true}},academicYear:true},orderBy:{id:'asc'},skip:(page-1)*25,take:25}),prisma.studentPortal.count({where})]);r.json(institutionPrivacy({items,total,page}));
}));
// Private optical definitions are institution scoped; global publications are never written.
institutionRouter.get('/api/institution/exams',requireAuth,requireRole('SCHOOL_ADMIN'),wrap(async(q,r)=>{const keys=await prisma.opticalKey.findMany({where:{schoolId:q.user!.schoolId!,active:true},omit:{questions:true},orderBy:{createdAt:'desc'},take:100});const metadata=await keyMetadata(prisma,keys.map(k=>k.id),true);r.json(keys.map(k=>privateExamChoice(k,metadata.get(k.id))));}));
institutionRouter.post('/api/institution/exams',requireAuth,requireRole('SCHOOL_ADMIN'),wrap(async(q,r)=>{
 const data=z.object({name:z.string().trim().min(2).max(150),grade:z.number().int().min(1).max(12),penalty:z.union([z.literal(0),z.literal(3),z.literal(4)]),questions:opticalQuestionsSchema}).strict().parse(q.body);
 const key=await prisma.$transaction(async tx=>{
  await tx.$queryRaw`SELECT "id" FROM "School" WHERE "id"=${q.user!.schoolId} FOR SHARE`;
  const school=await tx.school.findUniqueOrThrow({where:{id:q.user!.schoolId!},select:{capabilityOverrides:true,active:true}});
  if(!school.active||(school.capabilityOverrides as any)?.addExam===false)throw new SecurityError(403,'Kurum sınav ekleme yetkisi kapalı.');
  const count=await tx.opticalKey.count({where:{schoolId:q.user!.schoolId,active:true}});if(count>=100)throw new SecurityError(422,'Kurum başına 100 özel sınav sınırına ulaşıldı.');
  // Name uniqueness uses a stable institution suffix, without changing public IDs or URLs.
  return tx.opticalKey.create({data:{name:'kurum-'+crypto.randomUUID(),institutionTitle:data.name,schoolId:q.user!.schoolId!,institutionGrade:data.grade,questions:data.questions as any,penalty:data.penalty}});
 });r.status(201).json(privateExamChoice(key));
}));
