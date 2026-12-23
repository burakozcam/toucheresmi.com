import {identityFingerprint,linkRowKey} from './result-student-links';
import {sameStudentIdentity,exactStudentNumber,studentNameKey} from '../lib/student-identity';
import {SecurityError} from './security-errors';
export async function resultLinkPlan(db:any,sources:any[]){
 if(sources.reduce((sum,s)=>sum+s.rows.length,0)>500)throw new SecurityError(422,'Tek toplu önizlemede en çok 500 kaynak satırı seçin.');
 const plans:any[]=[];
 for(const source of sources){const links=await db.resultStudentLink.findMany({where:{kind:source.scope.kind,sourceId:source.scope.sourceId},include:{profile:true}}),profiles=await db.studentYearIdentity.findMany({where:{schoolId:source.scope.schoolId,academicYear:source.scope.academicYear}});
 for(const row of source.rows){const rowKey=linkRowKey(source.scope.kind,row),old=links.find((l:any)=>l.rowKey===rowKey),identity={studentNo:row.studentNo??row.id,name:row.name},number=exactStudentNumber(identity.studentNo),name=studentNameKey(identity.name),candidates=profiles.filter((p:any)=>p.studentNo===number||p.nameKey===name),exact=candidates.filter((p:any)=>!p.archivedAt&&sameStudentIdentity(identity,p));
 const status=row.held||row.issues?.length?'ACADEMIC_ERROR':old&&(old.status!=='REVIEW'||old.mode==='MANUAL')?'KEEP':!/^\d+$/.test(number)||!name?'REVIEW':exact.length===1?'MATCH':candidates.length?'REVIEW':'NEED_PROFILE';
 plans.push({kind:source.scope.kind,sourceId:source.record.id,scopeSourceId:source.scope.sourceId,schoolId:source.scope.schoolId,academicYear:source.scope.academicYear,sourceVersion:source.sourceVersion,rowKey,sourceFingerprint:identityFingerprint(row),linkVersion:old?.version??0,status,profileId:status==='MATCH'?exact[0].id:null,profileVersion:status==='MATCH'?exact[0].version:null,name:identity.name,studentNo:number});
 }}
 return {rows:plans,counts:Object.fromEntries(['KEEP','MATCH','NEED_PROFILE','REVIEW','ACADEMIC_ERROR'].map(status=>[status,plans.filter(p=>p.status===status).length]))};
}
