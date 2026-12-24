import express from 'express';
import jwt from 'jsonwebtoken';
import {z} from 'zod';
import {prisma} from './db';
import {authorizedPortal} from './student-portal';
import {requireAuth,type AuthenticatedRequest} from './auth';
import {SecurityError} from './security-errors';
import {RequestLimiter} from './rate-limit';
export const noteFields={id:true,title:true,body:true,updatedAt:true,color:true,subject:true,tags:true,tasks:true,pinned:true,archivedAt:true,deletedAt:true,version:true,sourceKey:true} as const;
export const noteContent={title:z.string().trim().min(1).max(160),body:z.string().max(20000),color:z.string().regex(/^#[a-fA-F0-9]{6}$/).optional(),subject:z.string().max(80).optional(),tags:z.array(z.string().trim().min(1).max(40)).max(20).optional(),tasks:z.array(z.object({id:z.string().min(1).max(100),text:z.string().max(500),done:z.boolean()}).strict()).max(100).optional(),pinned:z.boolean().optional(),archived:z.boolean().optional(),deleted:z.boolean().optional()};
export const noteData=(v:any)=>{const {expectedVersion,archived,deleted,...content}=v;return {...content,...(archived===undefined?{}:{archivedAt:archived?new Date():null}),...(deleted===undefined?{}:{deletedAt:deleted?new Date():null})}};
export const studyNotesRouter=express.Router();
studyNotesRouter.use((_q,r,n)=>{r.setHeader('Cache-Control','private, no-store');n()});
studyNotesRouter.use(async(q:AuthenticatedRequest,r,n)=>{try{
 const decoded=jwt.decode(q.header('authorization')?.replace(/^Bearer /,'')??'');
 if(decoded&&typeof decoded!=='string'&&decoded.purpose==='STUDENT_PORTAL'){const portal=await authorizedPortal(q,false);r.locals.noteOwner={portalOwnerId:portal.id};n();return}
 await requireAuth(q,r,()=>{if(q.user?.role!=='STUDENT')throw new SecurityError(403,'Öğrenci çalışma alanı yetkisi gerekli.');r.locals.noteOwner={ownerId:q.user.id};n()});
 }catch(e){n(e)}});
const wrap=(fn:(q:AuthenticatedRequest,r:express.Response)=>Promise<unknown>):express.RequestHandler=>async(q,r,n)=>{try{await fn(q as AuthenticatedRequest,r)}catch(e){n(e)}};
studyNotesRouter.get('/notes',wrap(async(q,r)=>{const v=z.object({state:z.enum(['active','archived','deleted']).default('active'),kind:z.enum(['notes','mistakes']).default('notes')}).strict().parse(q.query);r.json(await prisma.adminNote.findMany({where:{...r.locals.noteOwner,sourceKey:v.kind==='mistakes'?{not:null}:null,...(v.state==='deleted'?{deletedAt:{not:null}}:{deletedAt:null,archivedAt:v.state==='archived'?{not:null}:null})},select:noteFields,orderBy:[{pinned:'desc'},{updatedAt:'desc'}],take:v.kind==='mistakes'?1000:200}))}));
studyNotesRouter.post('/notes',new RequestLimiter(40,60000).middleware(),wrap(async(q,r)=>{const v=z.object({...noteContent,sourceKey:z.string().regex(/^(?:mistake|manual):/).max(200).optional()}).strict().parse(q.body),owner=r.locals.noteOwner;if(await prisma.adminNote.count({where:{...owner,sourceKey:v.sourceKey?{not:null}:null}})>=(v.sourceKey?1000:200))throw new SecurityError(422,'Çalışma alanı en çok 200 not saklayabilir.');r.status(201).json(await prisma.adminNote.create({data:{...noteData(v),...owner},select:noteFields}))}));
studyNotesRouter.patch('/notes/:id',new RequestLimiter(120,60000).middleware(),wrap(async(q,r)=>{const v=z.object({...noteContent,expectedVersion:z.number().int().positive()}).strict().parse(q.body),where={id:String(q.params.id),...r.locals.noteOwner};if(!await prisma.adminNote.findFirst({where,select:{id:true}}))throw new SecurityError(404,'Not bulunamadı.');const result=await prisma.adminNote.updateMany({where:{...where,version:v.expectedVersion},data:{...noteData(v),version:{increment:1}}});if(!result.count)throw new SecurityError(409,'Not başka bir sekmede değişti. Düzenlemenizi kopyalayıp listeyi yenileyin.');r.json(await prisma.adminNote.findFirstOrThrow({where,select:noteFields}))}));
