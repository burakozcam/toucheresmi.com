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
 const publisher=await prisma.publisher.findFirst({where:{publicSlug:slug,active:true},select:{id:true,name:true}});
 if(!publisher){res.status(404).json({error:'Yayınevi bulunamadı.'});return;}
 const where={publisherId:publisher.id,published:true,OR:[{opticalKey:{isNot:null}},{files:{some:{category:'ANSWER_KEY' as const}}}]};
 const [rows,total]=await Promise.all([
  prisma.publishedAnswerKey.findMany({where,orderBy:[{publishedAt:'desc'},{id:'desc'}],skip:(page-1)*limit,take:limit,
   select:{id:true,examName:true,grade:true,coverImage:true,publishedAt:true,updatedAt:true,opticalKey:{select:{questions:true}}}}),
  prisma.publishedAnswerKey.count({where})
 ]);
 res.json({items:rows.map(({opticalKey,coverImage,...row})=>({...row,publisher:{id:publisher.id,name:publisherDisplayName(publisher.name)},coverImage:coverImage?`/api/answer-keys/${row.id}/thumbnail`:null,...questionSummary(opticalKey?.questions)})),page,total,totalPages:Math.max(1,Math.ceil(total/limit))});
}));
