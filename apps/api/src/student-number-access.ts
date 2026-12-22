import {z} from 'zod';
import jwt from 'jsonwebtoken';
import {randomUUID} from 'node:crypto';
import {env} from './config';
import {prisma} from './db';
import {portalHash,portalStudentKey} from './automatic-portals';
import {studentNumberKey} from './result-identity';
import {lookupStudentResults} from './public-results';
import {SecurityError} from './security-errors';
import {resolveLocation,locationKey} from '../lib/turkey-locations';
import {currentAcademicYear} from '../lib/academic-year';
import {numberOnlyAccessEnabled,numberOnlyAccessMessage} from '../lib/privacy-policy';

export const numberEntryInput=z.object({city:z.string().max(100),district:z.string().max(100),schoolId:z.string().min(1).max(100),studentNo:z.string().trim().min(1).max(100)}).strict();
const numberClaims=z.object({purpose:z.literal('STUDENT_NUMBER'),schoolId:z.string().min(1).max(100),studentNo:z.string().min(1).max(100),identityKey:z.string().length(64),evidence:z.string().length(64).optional(),academicYear:z.string().regex(/^20\d{2}-20\d{2}$/),years:z.array(z.string().nullable()).min(1).max(100)});
export async function resolveNumberEntry(data:z.infer<typeof numberEntryInput>){
 if(!numberOnlyAccessEnabled)throw new SecurityError(403,numberOnlyAccessMessage);
 const geo=resolveLocation(data.city,data.district),school=geo?await prisma.school.findFirst({where:{id:data.schoolId,active:true},select:{city:true,district:true,publicNumberLookup:true,activeAcademicYear:true}}):null;
 if(!geo||!school||locationKey(school.city??'')!==locationKey(geo.city)||locationKey(school.district??'')!==locationKey(geo.district))throw new SecurityError(400,'İl, ilçe ve kurum seçimini kontrol edin.');
 if(!school.publicNumberLookup)throw new SecurityError(403,'Bu kurum öğrenci numarasıyla erişimi açmamış. Giriş ekranında kişisel kodunuzu veya mevcut hesabınızı kullanın.');
 const found=await lookupStudentResults({schoolId:data.schoolId,identifier:data.studentNo},undefined,true);
 if(!found.length)throw new SecurityError(404,'Bu kurumda öğrenci numaranızla eşleşen yayımlanmış sonuç bulunamadı.');
 return{found,school};
}
/** A number is a matching identifier, not proof of the human's identity. The
 * institution's enabled number-sharing policy is the authority for this mode.
 * Bind the capability to the one server-resolved identity; accept no student,
 * school, result or year override from later report/assistant requests. */
export function numberIdentity(found:any[]){
 const keys=new Set(found.map(row=>portalStudentKey(row.student)));
 if(keys.size!==1)throw new SecurityError(409,'Öğrenci kaydı tek bir kişiyle eşleşmiyor. Kurumunuzdan kayıtları kontrol etmesini isteyin.');
 return{identityKey:[...keys][0],evidence:undefined as string|undefined};
}
export function issueNumberAccess(found:any[],schoolId:string,studentNo:string,activeAcademicYear?:string|null){
 if(!numberOnlyAccessEnabled)throw new SecurityError(403,numberOnlyAccessMessage);
 const identity=numberIdentity(found),ordered=[...found].sort((a,b)=>+new Date(b.createdAt)-+new Date(a.createdAt)),years=[...new Set(found.map(row=>row.academicYear??null))];
 const academicYear=years.includes(activeAcademicYear??'')?activeAcademicYear!:ordered[0].academicYear??activeAcademicYear??currentAcademicYear();
 const claims=numberClaims.parse({purpose:'STUDENT_NUMBER',schoolId,studentNo:studentNumberKey(studentNo),...identity,academicYear,years});
 return jwt.sign(claims,env.JWT_SECRET,{subject:randomUUID(),expiresIn:'20m',algorithm:'HS256'});
}
export async function authorizedNumberAccess(raw:unknown,withResults:boolean){
 if(!numberOnlyAccessEnabled)throw new SecurityError(401,numberOnlyAccessMessage);
 const parsed=numberClaims.safeParse(raw);if(!parsed.success)throw new SecurityError(401,'Öğrenci oturumu geçersiz. Giriş ekranından yeniden sorgulayın.');
 const claims=parsed.data;
 const school=await prisma.school.findFirst({where:{id:claims.schoolId,active:true,publicNumberLookup:true},select:{id:true,name:true}});
 const settings=await prisma.schoolResultYear.findUnique({where:{schoolId_academicYear:{schoolId:claims.schoolId,academicYear:claims.academicYear}}});
 if(!school||settings?.closedAt)throw new SecurityError(401,'Kurumun numarayla erişimi veya bu akademik yılın erişimi kapalı.');
 let found:any[]=[];
 if(withResults){
  found=(await lookupStudentResults({schoolId:claims.schoolId,identifier:claims.studentNo},undefined,true)).filter(row=>claims.years.includes(row.academicYear??null));
  if(found.length){const identity=numberIdentity(found);if(identity.identityKey!==claims.identityKey||claims.evidence&&identity.evidence!==claims.evidence)throw new SecurityError(401,'Öğrenci eşleşmesi değişti. Giriş ekranından yeniden sorgulayın.');}
 }
 return{id:'number-session',schoolId:claims.schoolId,academicYear:claims.academicYear,numberAccess:true,found,numberClaims:claims,grants:[],enrollmentId:null,disabledAt:null};
}
export function numberReportId(keyId:string,academicYear:string|null,identityKey:string){return 'number:'+portalHash(JSON.stringify([keyId,academicYear,identityKey])).slice(0,40);}
