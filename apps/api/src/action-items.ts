import express from 'express';
import {z} from 'zod';
import {prisma} from './db';
import {requireAuth,requireRole} from './auth';
export const actionItemsRouter=express.Router();
actionItemsRouter.get('/api/admin/action-items',requireAuth,requireRole('SUPER_ADMIN'),async(q,r,n)=>{try{
 const category=z.enum(['institutions','profiles','keys']).default('institutions').parse(q.query.category),page=z.coerce.number().int().min(1).max(100000).default(1).parse(q.query.page),skip=(page-1)*25;
 let items:any[],total:number;
 if(category==='institutions'){
  const where={OR:[{users:{none:{role:'SCHOOL_ADMIN' as const}}},{users:{some:{role:'SCHOOL_ADMIN' as const,OR:[{setupExpiresAt:{not:null}},{mustChangePassword:true}]}}}]};
  [items,total]=await Promise.all([prisma.school.findMany({where,select:{id:true,name:true,users:{where:{role:'SCHOOL_ADMIN'},select:{email:true,mustChangePassword:true,setupExpiresAt:true}}},orderBy:{id:'asc'},skip,take:25}),prisma.school.count({where})]);
  items=items.map(s=>({id:s.id,title:s.name,status:!s.users.length?'Giriş hesabı / e-posta eksik':s.users.some((u:any)=>u.setupExpiresAt)?'Şifre oluşturulmamış':'İlk şifre değişikliği bekliyor',section:'institution-accounts'}));
 }else if(category==='profiles'){
  const where={role:{in:['DEALER' as const,'MEMBER' as const]},OR:[{phone:null},{phone:''},{firstName:''},{lastName:''}]};
  [items,total]=await Promise.all([prisma.user.findMany({where,select:{id:true,firstName:true,lastName:true,email:true,role:true},orderBy:{id:'asc'},skip,take:25}),prisma.user.count({where})]);items=items.map(u=>({id:u.id,title:`${u.firstName} ${u.lastName}`,status:'Mevcut kayıt formundaki ad / soyad / telefon eksik',section:'system-users'}));
 }else{
  const where={OR:[{published:false},{showInEvaluation:false},{opticalKey:null}]};
  [items,total]=await Promise.all([prisma.publishedAnswerKey.findMany({where,select:{id:true,examName:true,grade:true,published:true,showInEvaluation:true,opticalKey:{select:{id:true}},publisher:{select:{name:true}}},orderBy:{id:'asc'},skip,take:25}),prisma.publishedAnswerKey.count({where})]);
  items=items.map(k=>({id:k.id,title:`${k.publisher.name} · ${k.grade}. Sınıf · ${k.examName}`,status:[!k.published?'Katalogda yayımlanmamış':'',!k.showInEvaluation?'Değerlendirme kapalı':'',!k.opticalKey?'Anahtar eksik':''].filter(Boolean).join(' · '),section:'answer-keys'}));
 }r.setHeader('Cache-Control','private, no-store');r.json({items,total,page,pageSize:25});
}catch(e){n(e);}});
