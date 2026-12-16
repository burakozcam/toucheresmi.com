import express from 'express';
import {z} from 'zod';
import {Role} from '@prisma/client';
import {prisma} from './db';
import {requireAuth,requireRole,type AuthenticatedRequest} from './auth';
export const publisherBulkRouter=express.Router();
publisherBulkRouter.post('/api/admin/publishers/delete-preview',requireAuth,requireRole(Role.SUPER_ADMIN),async(request:AuthenticatedRequest,response,next)=>{
 try{const {ids}=z.object({ids:z.array(z.string().min(1).max(100)).min(1).max(100).refine(v=>new Set(v).size===v.length)}).strict().parse(request.body);
 const rows=await prisma.publisher.findMany({where:{id:{in:ids}},select:{id:true,name:true,_count:{select:{exams:true,answerKeys:true,publisherRequests:true,scheduleEntries:true}}}});
 response.setHeader('Cache-Control','private, no-store');response.json({rows:ids.map(id=>{const row=rows.find(r=>r.id===id);if(!row)return {id,name:id,allowed:false,reason:'Kayıt bulunamadı.'};const links=Object.values(row._count).reduce((a,b)=>a+b,0);return {id,name:row.name,allowed:links===0,reason:links?`${row._count.exams} sınav, ${row._count.answerKeys} cevap anahtarı, ${row._count.publisherRequests} talep, ${row._count.scheduleEntries} takvim kaydı bağlı; silinemez.`:''}})});
 }catch(e){next(e)}
});
