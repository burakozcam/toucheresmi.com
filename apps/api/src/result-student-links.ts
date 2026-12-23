import crypto from 'node:crypto';
import {currentAcademicYear} from '../lib/academic-year';
import {exactStudentNumber,studentNameKey,sameStudentIdentity} from '../lib/student-identity';
import {SecurityError} from './security-errors';
import {compatibleStudent} from './result-data';
export type LinkScope={kind:'YKS'|'LGS';sourceId:string;schoolId:string;academicYear:string};
export const batchYear=(batch:{academicYear?:string|null;createdAt:Date})=>batch.academicYear??currentAcademicYear(batch.createdAt);
export const linkRowKey=(kind:LinkScope['kind'],row:any)=>String(kind==='YKS'?row.line:row.id);
export function sourceIdentity(row:any){return row.sourceIdentity??{studentNo:row.studentNo??row.id??'',name:row.name??''};}
export function identityFingerprint(row:any){const raw=sourceIdentity(row);return crypto.createHash('sha256').update(JSON.stringify([exactStudentNumber(raw.studentNo),studentNameKey(raw.name)])).digest('hex');}
/** One current authority. A tombstone is terminal for every legacy-ID fallback.
 * Only identity metadata on a derived copy is overlaid; academic values stay intact. */
export function overlayResultRows(scope:LinkScope,rows:any[],links:any[]){
 const byKey=new Map(links.filter(l=>l.kind===scope.kind&&l.sourceId===scope.sourceId&&l.schoolId===scope.schoolId&&l.academicYear===scope.academicYear).map(l=>[l.rowKey,l]));
 return rows.map(original=>{const row=structuredClone(original),link=byKey.get(linkRowKey(scope.kind,row));if(!link){if(row.linkRequired){delete row.studentId;delete row.canonicalStudentId;row.linkAuthority={status:'REVIEW',version:0,profileId:null,academicYear:scope.academicYear};row.matching={status:'review',reason:'Kimlik bağlantısı hazırlanmadı; karne alınabilir.'};}return row;}
  const profile=link.profile,valid=link.status==='LINKED'&&profile&&!profile.archivedAt&&profile.schoolId===scope.schoolId&&profile.academicYear===scope.academicYear&&link.sourceFingerprint===identityFingerprint(original);
  row.sourceIdentity=sourceIdentity(original);row.linkAuthority={id:link.id,version:link.version,status:valid?'LINKED':link.status==='UNLINKED'?'UNLINKED':'REVIEW',profileId:valid?profile.id:null,academicYear:scope.academicYear};
  delete row.studentId;delete row.canonicalStudentId;
  if(valid){if(scope.kind==='YKS')row.studentId=profile.studentId;else row.canonicalStudentId=profile.studentId;row.name=profile.name;row.studentNo=profile.studentNo;row.matching={status:'matched'};}
  else row.matching={status:'review',reason:link.status==='UNLINKED'?'Öğrenci bağlantısı yetkili kullanıcı tarafından kaldırıldı.':'Öğrenci bağlantısı inceleme bekliyor.'};
  return row;
 });
}
export async function resolvedResultRows(db:any,scope:LinkScope,rows:any[]){
 const links=await db.resultStudentLink.findMany({where:{kind:scope.kind,sourceId:scope.sourceId,schoolId:scope.schoolId,academicYear:scope.academicYear},include:{profile:true}});
 return overlayResultRows(scope,rows,links);
}
export async function resolvedYksSnapshot(db:any,batch:any,snapshot:any){return {...snapshot,students:await resolvedResultRows(db,{kind:'YKS',sourceId:batch.id,schoolId:batch.schoolId,academicYear:batchYear(batch)},snapshot.students.map((row:any)=>snapshot.linkAuthorityVersion?{...row,linkRequired:true}:row))};}
export async function resolvedOpticalSnapshot(db:any,result:any,snapshot:any){return {...snapshot,data:{...snapshot.data,students:await resolvedResultRows(db,{kind:'LGS',sourceId:result.seriesId,schoolId:result.schoolId,academicYear:result.academicYear??'legacy'},snapshot.data.students.map((row:any)=>snapshot.linkAuthorityVersion?{...row,linkRequired:true}:row))}};}
/** Apply identity metadata after academic aggregation and ranking. Never feed a
 * manual correction back into session merging or numerical evaluation. */
export async function resolvedOpticalView<T extends {data:{students:any[]}}>(db:any,sources:any[],view:T):Promise<T>{
 const links=await db.resultStudentLink.findMany({where:{kind:'LGS',sourceId:{in:sources.map(s=>s.seriesId)}},include:{profile:true}});
 const rows=sources.flatMap(source=>{const scope:LinkScope={kind:'LGS',sourceId:source.seriesId,schoolId:source.schoolId,academicYear:source.academicYear??'legacy'},originals=source.snapshot.data.students;return originals.map((original:any)=>({original:{...original,institutionId:source.schoolId},resolved:overlayResultRows(scope,[source.snapshot.linkAuthorityVersion?{...original,linkRequired:true}:original],links)[0]}));});
 return {...view,data:{...view.data,students:view.data.students.map(student=>{
  const matching=rows.filter(row=>compatibleStudent(row.original,student)),authoritative=matching.filter(row=>row.resolved.linkAuthority);if(!authoritative.length)return student;
  const valid=authoritative.length===matching.length&&authoritative.every(row=>row.resolved.linkAuthority.status==='LINKED'&&row.resolved.canonicalStudentId===authoritative[0].resolved.canonicalStudentId),first=authoritative[0].resolved;
  return {...student,sourceIdentity:sourceIdentity(student),linkAuthority:valid?first.linkAuthority:{status:'REVIEW',version:Math.max(...authoritative.map(row=>row.resolved.linkAuthority.version)),profileId:null},...(valid?{name:first.name,studentNo:first.studentNo,canonicalStudentId:first.canonicalStudentId}:{canonicalStudentId:undefined})};
 })}};
}
export function linkedRowVisible(row:any,person:{studentNo?:string|null;name?:string|null}){return (!row.linkAuthority||row.linkAuthority.status==='LINKED')&&sameStudentIdentity(row,person);}
export async function identityProfile(db:any,scope:LinkScope,row:any,legacyStudentId?:string){
 const number=exactStudentNumber(row.studentNo??(scope.kind==='LGS'?row.id:undefined)),name=String(row.name??'').trim(),key=studentNameKey(name);
 if(!/^\d+$/.test(number)||!key)throw new SecurityError(409,'Tam öğrenci numarası ve ad soyad birlikte gerekli.');
 const candidates=await db.studentYearIdentity.findMany({where:{schoolId:scope.schoolId,academicYear:scope.academicYear,OR:[{studentNo:number},{nameKey:key}]}});
 const exact=candidates.filter((p:any)=>p.studentNo===number&&p.nameKey===key&&!p.archivedAt);
 if(exact.length===1)return exact[0];
 if(candidates.length)throw new SecurityError(409,'Bu yılın öğrenci kimliği çelişiyor; açık profil seçimi veya kimlik düzeltmesi gerekli.');
 // A prior year's number/name is never reused automatically. Legacy IDs may be
 // adopted only when they have no other year membership and fully match.
 let person=legacyStudentId?await db.yksStudent.findFirst({where:{id:legacyStudentId,schoolId:scope.schoolId}}):null;
 if(person&&(!sameStudentIdentity(row,person)||await db.studentYearIdentity.count({where:{studentId:person.id,academicYear:{not:scope.academicYear}}})))person=null;
 if(!person)person=await db.yksStudent.create({data:{schoolId:scope.schoolId,studentNo:number,name,...profileClass(scope,row),matchToken:null,identityHash:null}});
 return db.studentYearIdentity.create({data:{schoolId:scope.schoolId,academicYear:scope.academicYear,studentId:person.id,studentNo:number,name,nameKey:key,...profileClass(scope,row)}});
}
export const linkState=(link:any)=>link?{status:link.status,profileId:link.profileId,sourceFingerprint:link.sourceFingerprint,version:link.version}:null;
/** Caller holds source/school lock and has rechecked manager authorization. */
export async function changeResultLink(db:any,scope:LinkScope,row:any,input:{expectedVersion:number;requestId:string;status:'LINKED'|'REVIEW'|'UNLINKED';profileId?:string|null;reason:string;actorId:string;mode?:'AUTO'|'MANUAL'}){
 const rowKey=linkRowKey(scope.kind,row),old=await db.resultStudentLink.findUnique({where:{kind_sourceId_rowKey:{kind:scope.kind,sourceId:scope.sourceId,rowKey}}});
 const replay=await db.resultStudentLinkEvent.findUnique({where:{schoolId_requestId:{schoolId:scope.schoolId,requestId:input.requestId}}});
 const fingerprint=identityFingerprint(row),profileId=input.status==='LINKED'?input.profileId??null:null;
 if(replay){if(replay.linkId!==old?.id||replay.actorId!==input.actorId||replay.after.status!==input.status||replay.after.profileId!==profileId||replay.after.sourceFingerprint!==fingerprint)throw new SecurityError(409,'İşlem kimliği başka bir istek için kullanılmış.');return {link:old,reused:true};}
 if((old?.version??0)!==input.expectedVersion)throw new SecurityError(409,'Öğrenci bağlantısı değişti; önizlemeyi yenileyin.');
 if(profileId){const profile=await db.studentYearIdentity.findFirst({where:{id:profileId,schoolId:scope.schoolId,academicYear:scope.academicYear,archivedAt:null}});if(!profile)throw new SecurityError(404,'Öğrenci bu kurum ve yılda bulunamadı.');}
 if(input.status==='LINKED'&&!profileId)throw new SecurityError(400,'Bağlanacak öğrenci seçin.');
 const data={status:input.status,profileId,sourceFingerprint:fingerprint,mode:input.mode??'MANUAL'};
 const link=old?await db.resultStudentLink.update({where:{id:old.id},data:{...data,version:{increment:1}}}):await db.resultStudentLink.create({data:{...scope,rowKey,...data}});
 await db.resultStudentLinkEvent.create({data:{linkId:link.id,schoolId:scope.schoolId,requestId:input.requestId,actorId:input.actorId,before:linkState(old)??{},after:linkState(link),reason:input.reason}});
 return {link,reused:false};
}
export function profileClass(scope:LinkScope,row:any){const raw=String(row.branch??''),parts=raw.split('-');return {grade:String(row.grade??(scope.kind==='LGS'&&/^\d{1,2}$/.test(parts[0])?parts[0]:'')),branch:scope.kind==='LGS'&&parts.length>1?parts.slice(1).join('-'):raw};}
/** Optional admission-time matching, under the existing school/year lock. Read
 * candidates once and write bounded batches; explicit links always win. */
export async function initializeResultLinks(db:any,scope:LinkScope,rows:any[],actorId:string,freshCanonicalIds:string[]=[]){
 const existing=await db.resultStudentLink.findMany({where:{kind:scope.kind,sourceId:scope.sourceId,schoolId:scope.schoolId,academicYear:scope.academicYear}}),knownRows=new Set(existing.map((link:any)=>link.rowKey)),usedProfiles=new Set(existing.filter((link:any)=>link.status==='LINKED').map((link:any)=>link.profileId)),pending=rows.filter(row=>!row.held&&!row.issues?.length&&!knownRows.has(linkRowKey(scope.kind,row)));
 if(!pending.length)return {fresh:0};
 const legacyIds=[...new Set<string>(pending.map(row=>row.studentId).filter(Boolean))],profiles:any[]=await db.studentYearIdentity.findMany({where:{schoolId:scope.schoolId,academicYear:scope.academicYear}}),legacy=legacyIds.length?await db.yksStudent.findMany({where:{id:{in:legacyIds},schoolId:scope.schoolId}}):[],otherYears=legacyIds.length?await db.studentYearIdentity.findMany({where:{schoolId:scope.schoolId,studentId:{in:legacyIds},academicYear:{not:scope.academicYear}},select:{studentId:true}}):[];
 const legacyById=new Map<string,any>(legacy.map((person:any)=>[person.id,person])),reusedYears=new Set(otherYears.map((profile:any)=>profile.studentId)),newCanonical=new Set(freshCanonicalIds),numbers=new Map<string,any[]>(),names=new Map<string,any[]>();
 const index=(profile:any)=>{for(const [map,key]of [[numbers,profile.studentNo],[names,profile.nameKey]] as const){const values=map.get(key)??[];values.push(profile);map.set(key,values);}};profiles.forEach(index);
 const people:any[]=[],members:any[]=[],links:any[]=[],events:any[]=[],fresh=new Set<string>();
 for(const row of pending){const rowKey=linkRowKey(scope.kind,row),number=exactStudentNumber(row.studentNo??(scope.kind==='LGS'?row.id:undefined)),name=String(row.name??'').trim(),nameKey=studentNameKey(name),valid=/^\d+$/.test(number)&&!!nameKey,related=[...new Map([...(numbers.get(number)??[]),...(names.get(nameKey)??[])].map(profile=>[profile.id,profile])).values()],exact=related.filter(profile=>profile.studentNo===number&&profile.nameKey===nameKey&&!profile.archivedAt);let profile:any=null,created=false;
  if(valid&&exact.length===1)profile=exact[0];
  else if(valid&&!related.length){let canonical=legacyById.get(row.studentId);if(canonical&&(!sameStudentIdentity(row,canonical)||reusedYears.has(canonical.id)))canonical=null;const meta=profileClass(scope,row);if(!canonical){canonical={id:crypto.randomUUID(),schoolId:scope.schoolId,studentNo:number,name,...meta,identityHash:null,matchToken:null};people.push(canonical);newCanonical.add(canonical.id);}profile={id:crypto.randomUUID(),...scope,studentId:canonical.id,studentNo:number,name,nameKey,...meta,archivedAt:null,version:1};delete profile.kind;delete profile.sourceId;members.push(profile);index(profile);created=true;}
  const duplicate=profile&&usedProfiles.has(profile.id);if(!profile||created&&newCanonical.has(profile.studentId))fresh.add(valid?JSON.stringify([number,nameKey]):'row:'+rowKey);
  if(duplicate)profile=null;if(profile)usedProfiles.add(profile.id);
  const link={id:crypto.randomUUID(),...scope,rowKey,status:profile?'LINKED':'REVIEW',mode:'AUTO',profileId:profile?.id??null,sourceFingerprint:identityFingerprint(row),version:1};links.push(link);events.push({id:crypto.randomUUID(),linkId:link.id,schoolId:scope.schoolId,requestId:'auto:'+crypto.randomUUID(),actorId,before:{},after:{...linkState(link),profileCreated:created&&!!profile},reason:profile?'Kurum ve yıl kapsamında kesin kimlik':'Eksik, çelişkili veya mükerrer kimlik'});
 }
 for(const [delegate,records]of [[db.yksStudent,people],[db.studentYearIdentity,members],[db.resultStudentLink,links],[db.resultStudentLinkEvent,events]] as const)for(let start=0;start<records.length;start+=250)await delegate.createMany({data:records.slice(start,start+250)});
 return {fresh:fresh.size};
}
/** Existing account grants remain capabilities, but a current identity link can
 * narrow them. A stale grant alone cannot follow a corrected row to a new child. */
export async function opticalAccountSnapshot(db:any,result:any,snapshot:any,rowKey:string,userId:string){
 const resolved=await resolvedOpticalSnapshot(db,result,snapshot),row=resolved.data.students.find((s:any)=>s.id===rowKey);if(!row)return null;
 if(!row.linkAuthority)return resolved;
 if(row.linkAuthority.status!=='LINKED')return null;
 const grant=await db.studentResultAccess.findFirst({where:{userId,resultId:result.id,studentNo:rowKey}});if(!grant||studentNameKey(grant.studentName)!==studentNameKey(row.name))return null;
 const user=await db.user.findUnique({where:{id:userId},include:{enrollment:true}});if(!user?.active)return null;
 if(user.role==='STUDENT'){
  const e=user.enrollment;
  const yearAccount=await db.studentYearIdentity.findFirst({where:{id:row.linkAuthority.profileId,userId,schoolId:result.schoolId,academicYear:result.academicYear??'legacy',archivedAt:null}});if(yearAccount&&sameStudentIdentity(yearAccount,row)&&sameStudentIdentity(row,{studentNo:e?.studentNo??user.readerStudentNo,name:user.firstName+' '+user.lastName}))return resolved;
  if(e){if(e.schoolId!==result.schoolId||e.academicYear!==(result.academicYear??'legacy')||!sameStudentIdentity(row,{studentNo:e.studentNo,name:user.firstName+' '+user.lastName}))return null;}
  else if(user.schoolId!==result.schoolId||!sameStudentIdentity(row,{studentNo:user.readerStudentNo,name:user.firstName+' '+user.lastName}))return null;
 }else if(!sameStudentIdentity(row,sourceIdentity(row)))return null;
 return resolved;
}
