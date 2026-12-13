import express from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import {Prisma} from '@prisma/client';
import {z} from 'zod';
import {prisma} from './db';
import {requireAuth,requireRole,type AuthenticatedRequest} from './auth';
import {assertFreshAdmin} from './auth-sessions';
import {schoolScope} from './dealer-policy';
import {SecurityError} from './security-errors';
import {RequestLimiter} from './rate-limit';
import {validateSupportedUpload} from './upload-security';
import {optimizePublisherLogo,LogoProcessingUnavailable} from './publisher-logos';
import {writeSchoolLogo,removeSchoolLogo,sendSchoolLogo,schoolLogoSelect} from './school-logo-storage';
export const schoolLogoRouter=express.Router();
const wrap=(fn:(q:AuthenticatedRequest,r:express.Response)=>Promise<void>):express.RequestHandler=>async(q,r,n)=>{r.setHeader('Cache-Control','private, no-store');try{await fn(q as AuthenticatedRequest,r);}catch(error){if(error instanceof Prisma.PrismaClientKnownRequestError&&['P2002','P2034'].includes(error.code)){r.status(409).json({error:'Kurum logosu başka bir işlemde değişti. Güncel durumu yükleyin.'});return;}n(error);}};
const id=(q:AuthenticatedRequest)=>z.string().min(1).max(100).parse(q.params.id);
const admin=express.Router();admin.use('/:id/logo',requireAuth,requireRole('SUPER_ADMIN'),(q,r,n)=>{void assertFreshAdmin((q as AuthenticatedRequest).user).then(()=>n(),n)},new RequestLimiter(30,10*60_000,10000,'school-logo-write').middleware(q=>(q as AuthenticatedRequest).user!.id));
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024,files:1,fields:1,fieldSize:100}});
async function mutate(q:AuthenticatedRequest,schoolId:string,expected:string,data?:{storedName:string;checksum:string;size:number;width:number;height:number}){
 return prisma.$transaction(async tx=>{
  await tx.$queryRaw`SELECT "id" FROM "AuthSession" WHERE "id"=${q.user!.sessionId} FOR SHARE`;
  await assertFreshAdmin(q.user,tx);
  await tx.$queryRaw`SELECT "id" FROM "School" WHERE "id"=${schoolId} FOR UPDATE`;
  if(!await tx.school.findUnique({where:{id:schoolId},select:{id:true}}))throw new SecurityError(404,'Kurum bulunamadı.');
  const old=await tx.schoolLogo.findUnique({where:{schoolId}});
  if((old?.revision??'')!==expected)throw new SecurityError(409,'Kurum logosu değişti. Güncel durumu yükleyip yeniden onaylayın.');
  // Short groups also survive the institution response's national-ID masking boundary.
  const revision=crypto.randomUUID().replace(/(.{6})/g,'$1-');
  const saved=data?await tx.schoolLogo.upsert({where:{schoolId},create:{schoolId,...data,revision,updatedById:q.user!.id},update:{...data,revision,updatedById:q.user!.id},select:schoolLogoSelect}):old?(await tx.schoolLogo.delete({where:{schoolId}}),null):null;
  if(data||old)await tx.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:data?'SCHOOL_LOGO_SAVE':'SCHOOL_LOGO_REMOVE',targetType:'School',targetId:schoolId,summary:data?'Kurum logosu bağımsız olarak kaydedildi.':'Kurum logosu kaldırıldı; varsayılan marka kullanılacak.'}});
  return{old,saved};
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
}
admin.put('/:id/logo',upload.single('logo'),wrap(async(q,r)=>{
 const schoolId=id(q),{expectedRevision}=z.object({expectedRevision:z.string().max(100)}).strict().parse(q.body);
 if(!q.file||!(/\.(png|jpe?g|webp)$/i.test(q.file.originalname))||!['image/png','image/jpeg','image/webp'].includes(q.file.mimetype))throw new SecurityError(400,'PNG, JPEG veya WebP logo seçin. SVG kabul edilmez.');
 let output;
 try{await validateSupportedUpload(q.file.buffer,q.file.originalname);output=await optimizePublisherLogo(q.file.buffer);if(output.bytes.length>512*1024)throw Error('Output too large');}catch(error){if(error instanceof LogoProcessingUnavailable)throw new SecurityError(503,'Logo işleme aracı kullanılamıyor.');throw new SecurityError(400,'Görsel okunamadı. En fazla 5 MB, 20 milyon piksel içeren hareketsiz PNG, JPEG veya WebP kullanın.');}
 let storedName:string|undefined,committed=false;
 try{storedName=await writeSchoolLogo(output.bytes);const result=await mutate(q,schoolId,expectedRevision,{storedName,checksum:crypto.createHash('sha256').update(output.bytes).digest('hex'),size:output.bytes.length,width:output.width,height:output.height});committed=true;if(result.old)await removeSchoolLogo(result.old.storedName);r.json({logo:result.saved});}finally{if(storedName&&!committed)await removeSchoolLogo(storedName);}
}));
admin.delete('/:id/logo',wrap(async(q,r)=>{const expected=z.string().max(100).parse(q.get('If-Match')??'');const result=await mutate(q,id(q),expected);if(result.old)await removeSchoolLogo(result.old.storedName);r.status(204).end();}));
schoolLogoRouter.use('/api/admin/institution-accounts',admin);
schoolLogoRouter.get('/api/schools/:id/logo',requireAuth,wrap(async(q,r)=>{
 const schoolId=id(q),user=q.user!;
 const scope=['STUDENT','PARENT'].includes(user.role)?{id:user.schoolId??'__none__'}:schoolScope(user as any);
 const school=await prisma.school.findFirst({where:{AND:[{id:schoolId},scope,...(user.role==='SUPER_ADMIN'?[]:[{active:true}])]},select:{logo:true}});
 await sendSchoolLogo(r,school?.logo,q.query.v);
}));
