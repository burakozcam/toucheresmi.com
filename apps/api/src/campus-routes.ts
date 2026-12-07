import express from 'express';
import {Role} from '@prisma/client';
import {z} from 'zod';
import {prisma} from './db';
import {requireAuth,requireRole,type AuthenticatedRequest} from './auth';
export const campusRouter=express.Router();
// No shared store flag and no public cache: absence or failure always closes access.
campusRouter.get('/api/campus/status',async(_q,r)=>{
 r.setHeader('Cache-Control','no-store');
 try{r.json({open:(await prisma.campusSettings.findUnique({where:{id:'main'}}))?.open===true})}catch{r.status(503).json({open:false})}
});
const admin=express.Router();admin.use(requireAuth,requireRole(Role.SUPER_ADMIN));
admin.get('/settings',async(_q,r,n)=>{try{r.json(await prisma.campusSettings.findUnique({where:{id:'main'}})??{open:false,updatedAt:null})}catch(e){n(e)}});
admin.patch('/settings',async(q:AuthenticatedRequest,r,n)=>{
 const parsed=z.object({open:z.boolean()}).strict().safeParse(q.body);if(!parsed.success){r.status(400).json({error:'Yayın durumu geçersiz.'});return}
 try{const settings=await prisma.$transaction(async tx=>{const saved=await tx.campusSettings.upsert({where:{id:'main'},create:{open:parsed.data.open},update:{open:parsed.data.open}});await tx.auditLog.create({data:{actorUserId:q.user!.id,actorName:'Yönetici',action:'CAMPUS_VISIBILITY',targetType:'CampusSettings',targetId:'main',summary:JSON.stringify({open:saved.open})}});return saved});r.json(settings)}catch(e){n(e)}
});
// Uses the existing persisted session, including MFA/revocation/password guards.
admin.get('/preview',(_q,r)=>{r.setHeader('Cache-Control','no-store');r.json({allowed:true})});
campusRouter.use('/api/admin/campus',admin);
