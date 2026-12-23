import jwt from 'jsonwebtoken';
import {batchYear,resolvedYksSnapshot} from './result-student-links';
import type {StudentPortal} from '@prisma/client';
import type {AuthenticatedRequest} from './auth';
import {requireAuth,recheckAuthorization} from './auth';
import {authorizedPortal} from './student-portal';
import {prisma} from './db';
import {SecurityError} from './security-errors';
import {sameStudentIdentity} from '../lib/student-identity';
/** Uses existing signed portal sessions or existing account sessions, never identity fields as credentials. */
export async function studentYksPortals(q:AuthenticatedRequest,refresh=false):Promise<StudentPortal[]>{
 const decoded=jwt.decode(q.header('authorization')?.replace(/^Bearer /,'')??'') as any;
 if(decoded?.purpose==='STUDENT_PORTAL'){const portal=await authorizedPortal(q,false);if(!('version' in portal)||!('studentNo' in portal)||!('studentName' in portal))throw new SecurityError(401,'Kişisel kod oturumu gerekir.');return [portal as StudentPortal];}
 if(refresh)await recheckAuthorization(q);else await new Promise<void>((resolve,reject)=>{const r:any={locals:{},status(n:number){this.code=n;return this},json(){reject(new SecurityError(this.code??401,'Öğrenci oturumu doğrulanamadı.'));}};requireAuth(q,r,(e:any)=>e?reject(e):resolve());});
 if(q.user?.role!=='STUDENT')throw new SecurityError(403,'Öğrenci hesabı gerekir.');
 // Historical enrollment links have no composite school FK. Revalidate their
 // institution before trusting them as an account-to-portal authorization link.
 const linked=await prisma.studentPortal.findMany({where:{disabledAt:null,school:{active:true},OR:[{enrollment:{userId:q.user.id,user:{active:true}}},{yearProfile:{userId:q.user.id,archivedAt:null}}]},include:{yearProfile:true,enrollment:{select:{schoolId:true,academicYear:true,studentNo:true,user:{select:{firstName:true,lastName:true}}}}},take:50});
 const account=linked.some(p=>p.yearProfile?.userId===q.user!.id)?await prisma.user.findUnique({where:{id:q.user.id},include:{enrollment:true}}):null;
 const portals=linked.filter(p=>{const identity={studentNo:p.studentNo,name:p.studentName},profile=p.yearProfile;if(profile&&(profile.archivedAt||profile.schoolId!==p.schoolId||profile.academicYear!==p.academicYear||!sameStudentIdentity(identity,profile)))return false;if(profile?.userId&&profile.userId!==q.user!.id)return false;return !!(profile&&account?.active&&account.role==='STUDENT'&&account.schoolId===p.schoolId&&profile.userId===account.id&&profile.schoolId===p.schoolId&&profile.academicYear===p.academicYear&&!profile.archivedAt&&sameStudentIdentity(identity,profile)&&sameStudentIdentity(profile,{studentNo:account.enrollment?.studentNo??account.readerStudentNo,name:account.firstName+' '+account.lastName})||p.enrollment?.schoolId===p.schoolId&&p.enrollment.academicYear===p.academicYear&&sameStudentIdentity(identity,{studentNo:p.enrollment.studentNo,name:p.enrollment.user.firstName+' '+p.enrollment.user.lastName}));}).map(({enrollment,yearProfile,...p})=>p);
 const closed=await prisma.schoolResultYear.findMany({where:{closedAt:{not:null},OR:portals.map(p=>({schoolId:p.schoolId,academicYear:p.academicYear}))},select:{schoolId:true,academicYear:true}});
 return portals.filter(p=>!closed.some(y=>y.schoolId===p.schoolId&&y.academicYear===p.academicYear));
}
export async function authorizedYksStudentGrant(q:AuthenticatedRequest,id:string,refresh=false){
 const portals=await studentYksPortals(q,refresh),grant=await prisma.yksStudentGrant.findFirst({where:{id,portalId:{in:portals.map(p=>p.id)},revokedAt:null,expiresAt:{gt:new Date()}},include:{student:true,batch:{include:{school:true,evaluations:{orderBy:{revision:'desc'},take:1,include:{keyRevision:true}}}}}});
 if(!grant)throw new SecurityError(404,'Karne erişimi bulunamadı veya süresi doldu.');
 const portal=portals.find(p=>p.id===grant.portalId)!;
 if(grant.portalVersion!==portal.version||grant.schoolId!==portal.schoolId||grant.batch.schoolId!==portal.schoolId||grant.student.schoolId!==portal.schoolId)throw new SecurityError(404,'Öğrenci bağlantısı artık geçerli değil.');
 const latest=grant.batch.evaluations[0];if(grant.batch.deletedAt||latest?.id!==grant.evaluationId)throw new SecurityError(409,'Kaynak sonuç sürümü değişti; kurumunuzun erişimi yenilemesi gerekiyor.');
 if(portal.academicYear!==batchYear(grant.batch))throw new SecurityError(404,'Sonuç akademik yılı uyuşmuyor.');
 const snapshot=await resolvedYksSnapshot(prisma,grant.batch,latest.snapshot);const rows=snapshot.students.filter((s:any)=>s.studentId===grant.studentId&&!s.held&&!s.issues.length&&sameStudentIdentity(s,{studentNo:portal.studentNo,name:portal.studentName}));if(rows.length!==1)throw new SecurityError(409,'Öğrenci satırı tekil ve güncel değil.');
 return {grant,portal,batch:grant.batch,student:rows[0]};
}
