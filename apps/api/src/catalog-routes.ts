import {keyMetadata} from './optical-metadata';
import {displayExamName} from '../lib/exam-display';
import express from 'express';
import {prisma} from './db';
import {requireAuth,type AuthenticatedRequest} from './auth';
import {evaluationPublicationWhere,evaluationExamChoice} from './optical-catalog';
import {privateStoragePath} from './upload-security';
import {env} from './config';
import {safeFilename} from './file-names';
import path from 'node:path';
import type {Prisma} from '@prisma/client';
function catalog(mode:'evaluation'|'archive'){
 const router=express.Router(),where=():Prisma.PublishedAnswerKeyWhereInput=>mode==='evaluation'?evaluationPublicationWhere:{published:true,publishedAt:{lte:new Date()},publisher:{active:true},files:{some:{}}};
 const wrap=(handler:(q:AuthenticatedRequest,r:express.Response)=>Promise<void>):express.RequestHandler=>async(q,r,n)=>{try{r.setHeader('Cache-Control','private, no-store');await handler(q as AuthenticatedRequest,r);}catch(e){n(e);}};
 router.get('/publishers',wrap(async(_q,r)=>{r.json(await prisma.publisher.findMany({where:{answerKeys:{some:where()}},select:{id:true,name:true},orderBy:{name:'asc'}}));}));
 router.get('/exams',wrap(async(q,r)=>{
  if(typeof q.query.publisherId!=='string'||!q.query.publisherId){r.status(400).json({error:'Önce yayınevi seçin.'});return;}
  const rows=await prisma.publishedAnswerKey.findMany({where:{AND:[where(),{publisherId:q.query.publisherId}]},select:{id:true,examName:true,grade:true,examDate:true,publisherId:true,opticalKey:{select:{id:true}},_count:{select:{files:true}}},orderBy:[{examName:'asc'},{id:'asc'}],take:1001});
  if(rows.length>1000){r.status(422).json({error:'Bu yayınevi 1.000 sınırını aşıyor. Kataloğu kurum yöneticisiyle daraltın.'});return;}
  r.json(rows.map(row=>({id:row.id,keyId:row.opticalKey?.id??null,name:row.examName,grade:row.grade,examDate:row.examDate,documentCount:row._count.files})));
 }));
 router.get('/details/:id',wrap(async(q,r)=>{
  const id=String(q.params.id).replace(/^publication:/,''),row=await prisma.publishedAnswerKey.findFirst({where:{AND:[where(),{OR:[{id},{opticalKey:{id}}]}]},include:{publisher:{select:{id:true,name:true}},opticalKey:{select:{id:true,penalty:true}},files:{select:{id:true,category:true,originalFileName:true,mimeType:true,size:true}}}});
  if(!row){r.status(404).json({error:'Sınav veya belgeleri artık erişilebilir değil.'});return;}
  const metadata=await keyMetadata(prisma,row.opticalKey?[row.opticalKey.id]:[],true);
  r.json({...evaluationExamChoice(row,metadata.get(row.opticalKey?.id!)),examDate:row.examDate,documents:row.files});
 }));
 router.get('/files/:id/download',wrap(async(q,r)=>{
  const file=await prisma.answerKeyFile.findFirst({where:{id:String(q.params.id),publishedAnswerKey:where()},include:{publishedAnswerKey:{select:{examName:true,grade:true,publisher:{select:{name:true}}}}}});
  if(!file){r.status(404).json({error:'Belgeye erişim yok.'});return;}
  r.setHeader('Referrer-Policy','no-referrer');r.download(privateStoragePath(path.resolve(env.STORAGE_DIR),file.storagePath),safeFilename(file.generated?`${file.publishedAnswerKey.publisher.name} - ${file.publishedAnswerKey.grade}. Sınıf - ${displayExamName(file.publishedAnswerKey.examName,{publisherName:file.publishedAnswerKey.publisher.name,grade:file.publishedAnswerKey.grade})}${path.extname(file.originalFileName)}`:file.originalFileName),{headers:{'Content-Type':file.mimeType}});
 }));
 return router;
}
export const evaluationCatalogRouter=catalog('evaluation');
export const documentCatalogRouter=express.Router();
// Archive access remains read-only and limited to publicly released documents.
 documentCatalogRouter.use('/api/document-catalog',requireAuth,(q:AuthenticatedRequest,r,n)=>{if(!['SUPER_ADMIN','DEALER','SCHOOL_ADMIN'].includes(q.user!.role)){r.status(403).json({error:'Belge arşivi yetkiniz yok.'});return;}n();},catalog('archive'));
