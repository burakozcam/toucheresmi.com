import express from 'express';
import {z} from 'zod';
import {prisma} from './db';
import {requireAuth,type AuthenticatedRequest} from './auth';
import {schoolScope} from './dealer-policy';
import {SecurityError} from './security-errors';
import {currentAcademicYear} from '../lib/academic-year';
import {RequestLimiter} from './rate-limit';
export const workspaceSearchRouter=express.Router();
workspaceSearchRouter.use(requireAuth,new RequestLimiter(60,60000).middleware());
workspaceSearchRouter.post('/',async(q:AuthenticatedRequest,r,n)=>{r.setHeader('Cache-Control','private, no-store');try{
 if(!q.user||!['SUPER_ADMIN','DEALER','SCHOOL_ADMIN'].includes(q.user.role))throw new SecurityError(403,'Bu arama kapsamına yetkiniz yok.');
 const {query}=z.object({query:z.string().trim().min(2).max(80)}).strict().parse(q.body);if(/^[A-Za-z0-9_-]{24,}$/.test(query)){r.json({items:[]});return}
 const schoolWhere={AND:[{active:true},schoolScope(q.user)]};
 const [schools,profiles,results]=await Promise.all([
  prisma.school.findMany({where:{AND:[schoolWhere,{name:{contains:query,mode:'insensitive'}}]},select:{id:true,name:true},take:5}),
  prisma.studentYearIdentity.findMany({where:{school:schoolWhere,academicYear:currentAcademicYear(),archivedAt:null,OR:[{studentNo:{contains:query}},{name:{contains:query,mode:'insensitive'}}]},select:{id:true,name:true,studentNo:true,schoolId:true},take:5}),
  prisma.opticalResult.findMany({where:{school:schoolWhere,nextRevision:null,key:{publication:{examName:{contains:query,mode:'insensitive'}}}},select:{keyId:true,schoolId:true,key:{select:{publication:{select:{examName:true}}}}},distinct:['keyId','schoolId'],take:5})]);
 r.json({items:[...schools.map(s=>({id:'school:'+s.id,label:s.name,group:'Kurumlar',section:q.user!.role==='SUPER_ADMIN'?'institution-accounts':'results',viewId:s.id})),...profiles.map(p=>({id:'student:'+p.id,label:p.studentNo+' · '+p.name,group:'Yetkili öğrenciler',section:'student-codes',viewId:p.schoolId,search:p.studentNo})),...results.map(row=>({id:'result:'+row.keyId+':'+row.schoolId,label:row.key?.publication?.examName??'Sınav sonucu',group:'Sınavlar ve sonuçlar',section:'results',selection:{schoolId:row.schoolId,keyId:row.keyId}}))]});
 }catch(e){n(e)}});
