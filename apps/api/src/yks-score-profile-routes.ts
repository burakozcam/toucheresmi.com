import express from 'express';
import {z} from 'zod';
import {prisma} from './db';
import type {AuthenticatedRequest} from './auth';
import {SecurityError} from './security-errors';
import {scoreSpecSchema,scoreDecimal} from '../lib/yks-scoring-schema';
import {scoreYksStudent} from '../lib/yks-scoring';
import {listYksScores} from './yks-scoring-store';

export const yksScoreProfiles=express.Router();
const wrap=(f:(q:AuthenticatedRequest,r:express.Response)=>Promise<void>):express.RequestHandler=>async(q,r,n)=>{try{await f(q as AuthenticatedRequest,r)}catch(e){if(e instanceof z.ZodError){r.status(400).json({error:e.issues[0].message});return;}n(e)}};
const admin=(q:AuthenticatedRequest)=>{if(q.user!.role!=='SUPER_ADMIN')throw new SecurityError(403,'YKS katsayı yönetimi yalnız sistem yöneticisine açıktır.');};
async function scope(spec:z.output<typeof scoreSpecSchema>,db:any){
 if(spec.publisherId&&!await db.publisher.findUnique({where:{id:spec.publisherId}}))throw new SecurityError(400,'Yayınevi bulunamadı.');
 if(spec.publicationId){const e=await db.publishedAnswerKey.findFirst({where:{id:spec.publicationId,educationLevel:'HIGH',examType:spec.scoreType==='TYT'?'TYT':'AYT'}});if(!e||spec.publisherId&&e.publisherId!==spec.publisherId)throw new SecurityError(400,'Sınav bağlantısı HIGH TYT ve seçili yayınevi kapsamında olmalı.');}
}
yksScoreProfiles.get('/',wrap(async(q,r)=>{
 const publicationId=z.string().max(100).optional().parse(q.query.publicationId);
 const exam=publicationId?await prisma.publishedAnswerKey.findFirst({where:{id:publicationId,educationLevel:'HIGH',examType:{in:['TYT','AYT','YDT']},...(q.user!.role==='SUPER_ADMIN'?{}:{published:true,publishedAt:{lte:new Date()},publisher:{active:true}})},select:{id:true,publisherId:true,examType:true}}):undefined;
 if(publicationId&&!exam)throw new SecurityError(404,'TYT sınavı bulunamadı.');r.json(await listYksScores(exam??undefined,q.user!.role==='SUPER_ADMIN'));
}));
yksScoreProfiles.get('/:id',wrap(async(q,r)=>{admin(q);const p=await prisma.yksScoreProfile.findUnique({where:{id:String(q.params.id)},include:{revisions:{orderBy:{revision:'desc'}}}});if(!p)throw new SecurityError(404,'Profil bulunamadı.');r.json(p)}));
const bodySchema=z.object({spec:scoreSpecSchema,expectedRevision:z.number().int().positive().optional()}).strict();
yksScoreProfiles.post('/',wrap(async(q,r)=>{admin(q);const {spec}=bodySchema.parse(q.body);const p=await prisma.$transaction(async tx=>{await scope(spec,tx);const profile=await tx.yksScoreProfile.create({data:{currentRevision:1,createdById:q.user!.id}});const v=await tx.yksScoreProfileRevision.create({data:{profileId:profile.id,revision:1,spec:spec as any,createdById:q.user!.id}});await tx.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'YKS_SCORE_PROFILE_CREATE',targetType:'YksScoreProfile',targetId:profile.id,summary:JSON.stringify({revision:1})}});return v});r.status(201).json(p)}));
yksScoreProfiles.put('/:id',wrap(async(q,r)=>{admin(q);const {spec,expectedRevision}=bodySchema.parse(q.body);if(!expectedRevision)throw new SecurityError(400,'Güncel profil sürümü gerekir.');
 const v=await prisma.$transaction(async tx=>{const updated=await tx.yksScoreProfile.updateMany({where:{id:String(q.params.id),currentRevision:expectedRevision},data:{currentRevision:{increment:1}}});if(updated.count!==1)throw new SecurityError(409,'Profil başka bir işlemde değişti; yeniden açın.');await scope(spec,tx);const revision=await tx.yksScoreProfileRevision.create({data:{profileId:String(q.params.id),revision:expectedRevision+1,spec:spec as any,createdById:q.user!.id}});await tx.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'YKS_SCORE_PROFILE_UPDATE',targetType:'YksScoreProfile',targetId:String(q.params.id),summary:JSON.stringify({revision:expectedRevision+1})}});return revision});r.json(v);
}));
yksScoreProfiles.post('/preview',wrap(async(q,r)=>{admin(q);const {spec,nets,termNets}=z.object({spec:scoreSpecSchema,nets:z.array(scoreDecimal).length(4),termNets:z.array(scoreDecimal).max(40).optional()}).strict().parse(q.body);
 // Preview uses the same decimal and rounding engine, with an explicit aggregate sample key.
 if(spec.scoreType!=='TYT'){r.status(400).json({error:'Birleşik puan önizlemesini gerçek ve açıkça bağlanmış TYT/AYT net sonuçları üzerinden yapın.'});return;}
 const tests=['Türkçe','Sosyal Bilimler','Temel Matematik','Fen Bilimleri'],metric=(net:number)=>({capacity:0,correct:0,wrong:0,blank:0,cancelled:0,net}),student:any={held:false,issues:[],booklet:'A',religion:'religion',tests:Object.fromEntries(tests.map((t,i)=>[t,metric(Number(nets[i]))])),lessons:{},subLessons:{}};
 if(nets.some((v,i)=>Number(v)<-[10,5,10,5][i]||Number(v)>[40,20,40,20][i]))throw new SecurityError(400,'Örnek test neti TYT kapasitesi dışında.');
 const detailed=spec.terms.some(t=>t.lesson||t.subLesson);if(detailed&&termNets?.length!==spec.terms.length)throw new SecurityError(400,'Her katsayı satırı için örnek net girin.');
 const questions:any=detailed?spec.terms.map((t,i)=>{const net=Number(termNets![i]);if(net< -10||net>40)throw new SecurityError(400,'Örnek ders neti kapasite dışında.');if(t.lesson)student.lessons[t.lesson]=metric(net);if(t.subLesson)student.subLessons[t.test+' / '+t.subLesson]=metric(net);return {booklet:'A',test:t.test,lesson:t.lesson||'Örnek '+i,subLesson:t.subLesson,alternative:false}}):tests.map((test,i)=>({booklet:'A',test,lesson:'Örnek '+i,subLesson:'',alternative:false}));
 r.json(scoreYksStudent(student,{id:'preview',profileId:'preview',revision:1,spec:{...spec,status:'ACTIVE'}},questions));
}));
