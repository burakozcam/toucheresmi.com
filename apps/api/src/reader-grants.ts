import {matchesPortalStudent,portalStudentKey} from "./automatic-portals";
import { compatibleStudent } from "./result-data";
import { SecurityError } from "./security-errors";
import {sameStudentIdentity} from '../lib/student-identity';
/** Transfer by verified identity, never by an id whose meaning may change after merging. */
export async function carryReaderGrants(db:any, previous:any, resultId:string, data:any){
 const grants=await db.studentResultAccess.findMany({where:{resultId:previous.id}});
 const mapped=grants.map((grant:any)=>{
  const old=previous.snapshot.data.students.find((s:any)=>s.id===grant.studentNo);
  if(!old)throw new SecurityError(409,"Öğrenci hesap bağlantısı kaynak kayıtla eşleşmiyor. Yönetici kontrolü gerekir.");
  const matches=data.students.filter((s:any)=>compatibleStudent(old,s));
  if(matches.length!==1)throw new SecurityError(409,"Öğrenci hesap bağlantısı belirsiz. Sonuç kaydedilmedi.");
  return{userId:grant.userId,resultId,studentNo:matches[0].id,studentName:matches[0].name};
 });
 if(mapped.length)await db.studentResultAccess.createMany({data:mapped,skipDuplicates:true});
 const portals=await db.studentPortalGrant.findMany({where:{resultId:previous.id},include:{portal:true}});
 for(const grant of portals){
  const old=previous.snapshot.data.students.find((s:any)=>s.id===grant.studentId),portal=grant.portal;
  if(!old||portal.schoolId!==previous.schoolId||previous.academicYear&&portal.academicYear!==previous.academicYear||portal.studentName&&!sameStudentIdentity({studentNo:old.studentNo??old.id,name:old.name},{studentNo:portal.studentNo,name:portal.studentName}))throw new SecurityError(409,"Portal bağlantısı kaynak kimlikle eşleşmiyor. Sonuç kaydedilmedi.");
  const matches=data.students.filter((s:any)=>compatibleStudent(old,s));
  if(matches.length!==1)throw new SecurityError(409,"Portal kimlik bağlantısı belirsiz. Sonuç kaydedilmedi.");
  const student=matches[0],identityKey=portalStudentKey(student);
  await db.studentPortalGrant.upsert({where:{portalId_resultId:{portalId:portal.id,resultId}},create:{portalId:portal.id,resultId,studentId:student.id,identityKey},update:{studentId:student.id,identityKey}});
 }
}
