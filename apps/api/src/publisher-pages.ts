import {highSchoolSummary} from '../lib/high-school-key';
import {keyMetadata,coverPresence,publicKeySummary} from './optical-metadata';
import express from 'express';
import {z} from 'zod';
import {prisma} from './db';
import {publisherDisplayName} from '../lib/publisher-display';
import {hasPublisherLogoFile} from './publisher-logos';
import {questionSummary} from './answer-key-summary';

export const publisherPagesRouter=express.Router();
const wrap=(fn:(req:express.Request,res:express.Response)=>Promise<void>):express.RequestHandler=>async(req,res,next)=>{try{res.setHeader('Cache-Control','no-store');await fn(req,res);}catch(e){if(e instanceof z.ZodError){res.status(400).json({error:'Geçerli yayınevi ve sayfa seçin.'});return;}next(e);}};
const fields={id:true,name:true,publicSlug:true,description:true,updatedAt:true,logo:{select:{updatedAt:true,storedName:true}}} as const;
function publicPublisher(row:{id:string;name:string;publicSlug:string;description:string|null;updatedAt:Date;logo:{updatedAt:Date}|null}){
 return {id:row.id,name:publisherDisplayName(row.name),publicSlug:row.publicSlug,description:row.description,updatedAt:row.updatedAt,logoUpdatedAt:row.logo?.updatedAt??null};
}
publisherPagesRouter.get('/api/publisher-pages',wrap(async(req,res)=>{
 const withLogo=z.enum(['true','false']).optional().parse(req.query.withLogo)==='true';
 const rows=await prisma.publisher.findMany({where:{active:true,...(withLogo?{logo:{isNot:null}}:{})},select:fields});
 const available=withLogo?await Promise.all(rows.map(row=>row.logo?hasPublisherLogoFile(row.logo.storedName):false)):rows.map(()=>true);
 res.json(rows.filter((_,i)=>available[i]).map(publicPublisher).sort((a,b)=>a.name.localeCompare(b.name,'tr-TR')||a.id.localeCompare(b.id)));
}));
publisherPagesRouter.get('/api/publisher-pages/:slug',wrap(async(req,res)=>{
 const slug=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(500).parse(req.params.slug);
 const row=await prisma.publisher.findFirst({where:{publicSlug:slug,active:true},select:fields});
 if(!row){res.status(404).json({error:'Yayınevi bulunamadı.'});return;}res.json(publicPublisher(row));
}));
publisherPagesRouter.get('/api/publisher-pages/:slug/answer-keys',wrap(async(req,res)=>{
 const slug=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(500).parse(req.params.slug);
 const page=z.coerce.number().int().min(1).max(100000).default(1).parse(req.query.page),limit=12;
 const grade=z.coerce.number().int().min(1).max(13).optional().parse(req.query.grade);
 const examType=z.enum(['LISE_GENEL','TYT','AYT','YDT']).optional().parse(req.query.examType);
 const publisher=await prisma.publisher.findFirst({where:{publicSlug:slug,active:true},select:{id:true,name:true,logo:{select:{updatedAt:true}}}});
 if(!publisher){res.status(404).json({error:'Yayınevi bulunamadı.'});return;}
 const where={publisherId:publisher.id,published:true,publishedAt:{lte:new Date()},...(examType?{educationLevel:'HIGH',examType}:{}),...(grade?{AND:[{OR:[{educationLevel:'MIDDLE',grade},{educationLevel:'HIGH',gradeLevels:{has:grade}}]}]}:{}),OR:[{educationLevel:'HIGH'},{opticalKey:{isNot:null}},{files:{some:{category:'ANSWER_KEY' as const}}}]};
 const [rows,total]=await Promise.all([
  prisma.publishedAnswerKey.findMany({where,orderBy:[{publishedAt:'desc'},{id:'desc'}],skip:(page-1)*limit,take:limit,
   select:{id:true,examName:true,grade:true,educationLevel:true,examType:true,gradeLevels:true,highSchoolQuestions:true,publishedAt:true,updatedAt:true,opticalKey:{select:{id:true}}}}),
  prisma.publishedAnswerKey.count({where})
 ]);
 const [metadata,covers]=await Promise.all([keyMetadata(prisma,rows.map(r=>r.opticalKey?.id!).filter(Boolean)),coverPresence(prisma,rows.map(r=>r.id))]);
 res.json({items:rows.map(({opticalKey,highSchoolQuestions,...row})=>({...row,publisher:{id:publisher.id,name:publisherDisplayName(publisher.name),logo:publisher.logo},coverImage:covers.has(row.id)?`/api/answer-keys/${row.id}/thumbnail`:null,...(row.educationLevel==='HIGH'?highSchoolSummary(highSchoolQuestions as any):publicKeySummary(metadata.get(opticalKey?.id!))??questionSummary((opticalKey as any)?.questions))})),page,total,totalPages:Math.max(1,Math.ceil(total/limit))});
}));
