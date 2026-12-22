import express from 'express';
import {academicSignature,academicDevelopment} from '../lib/academic-development';
import {institutionReport,institutionWorkbook,institutionPdf} from './yks-institution-report';
import {portalCode,portalHash} from './automatic-portals';
import {authorizedYksStudentGrant} from './yks-student-access';
import {resolveGrantedYksFormat} from './yks-format-store';
import {sameStudentIdentity} from '../lib/student-identity';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {z} from 'zod';
import {Prisma} from '@prisma/client';
import {prisma} from './db';
import {env} from './config';
import {requireAuth,recheckAuthorization,type AuthenticatedRequest} from './auth';
import {schoolScope,dealerPermission,regionAllowed,regionError} from './dealer-policy';
import {institutionAllowed} from '../lib/institution-capabilities';
import {SecurityError} from './security-errors';
import {canonicalJson} from './canonical-json';
import {sealTxt,openTxt} from './txt-archive';
import {privateStoragePath} from './upload-security';
import {highSchoolKeySchema,type HighSchoolKey} from '../lib/high-school-key';
import {yks129,tyt129Profile,yks129Fmt,yksRulesSchema,type YksRules} from '../lib/yks-format';
import {decodeYks,evaluateYks,YKS_ENGINE_VERSION} from '../lib/yks-core';
import {matchYksStudent,type ExistingYksStudent} from './yks-students';
import {RequestLimiter} from './rate-limit';
import * as XLSX from 'xlsx';
import {scoreSelectionSchema,scoreVerificationLabels} from '../lib/yks-scoring-schema';
import {applyYksScoring} from '../lib/yks-scoring';
import {resolveYksScore} from './yks-scoring-store';
import {yksScoreProfiles} from './yks-score-profile-routes';
import {yksEncodings} from '../lib/yks-text';
import {academicRulesSchema,bindingId,systemYksFormats} from '../lib/yks-formats';
import {decodeAcademic,evaluateAcademic,runtimeStale} from '../lib/yks-academic';
import {listYksFormats,resolveYksFormat} from './yks-format-store';
import {yksFormats} from './yks-format-routes';
import {resolveGrantedLinkedTyt,resolveLinkedTyt} from './yks-linked-tyt';
import {queryYksRows,yksResultQuery} from './yks-result-query';
import {yksReportPdf,type YksReportContext} from './yks-report';
import {yksReportZip} from './yks-report-zip';
import {acquireCpuLease} from './resource-admission';
import {writeReportFrame} from './report-frames';
import {createReadStream} from 'node:fs';
import {redactOpticalBytes} from '../lib/optical-privacy';

export const yksRouter=express.Router();
yksRouter.use(requireAuth,(q:AuthenticatedRequest,r,n)=>{r.setHeader('Cache-Control','private, no-store');if(!['SUPER_ADMIN','DEALER','SCHOOL_ADMIN'].includes(q.user!.role)){r.status(403).json({error:'YKS yönetim yetkisi gerekiyor.'});return;}n()});
yksRouter.use('/score-profiles',yksScoreProfiles);
yksRouter.use('/formats',yksFormats);
const wrap=(fn:(q:AuthenticatedRequest,r:express.Response)=>Promise<void>):express.RequestHandler=>async(q,r,n)=>{try{await fn(q as AuthenticatedRequest,r)}catch(e){if(e instanceof z.ZodError){r.status(400).json({error:e.issues[0]?.message??'Alanları kontrol edin.'});return;}if(e instanceof SecurityError){n(e);return;}if((e as any)?.code==='P2002'||(e as any)?.code==='P2034'){r.status(409).json({error:'Eşzamanlı kayıt çakışması; listeyi ve önizlemeyi yenileyin.'});return;}n(e)}};
const fail=(message:string,status=400)=>new SecurityError(status,message);
const hash=(v:unknown)=>crypto.createHash('sha256').update(typeof v==='string'?v:canonicalJson(v)).digest('hex');
const bytesHash=(b:Buffer)=>crypto.createHash('sha256').update(b).digest('hex');
const storageRoot=()=>path.resolve(env.STORAGE_DIR,'yks-optical');
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024,files:1,fields:1,fieldSize:2*1024*1024}});
const limit=new RequestLimiter(30,60_000).middleware();
const inputSchema=z.object({schoolId:z.string().min(1).max(100),publicationId:z.string().min(1).max(100),examType:z.enum(['TYT','AYT','YDT','LISE_GENEL']),formatId:z.string().min(1).max(100),formatRevision:z.number().int().positive().default(1),profileId:z.string().min(1).max(150),encoding:z.enum(yksEncodings).default('auto'),rules:academicRulesSchema,scoring:scoreSelectionSchema,linkedTytEvaluationId:z.string().max(100).nullable().default(null)}).strict();
type Input=z.output<typeof inputSchema>;
async function school(q:AuthenticatedRequest,id:string,permission:'canEvaluate'|'canReevaluate'|'canEditResult'|'canDeleteResult'|null,db:any=prisma,lock=false){
 const dealer=permission?await dealerPermission(q.user!,permission,db,lock):null;
 const row=await db.school.findFirst({where:{id,active:true,...schoolScope(q.user!)}});if(!row)throw fail('Kurum bulunamadı.',404);return {row,dealer};
}
async function publication(q:AuthenticatedRequest,id:string,db:any=prisma){
 const row=await db.publishedAnswerKey.findFirst({where:{id,educationLevel:'HIGH',examType:{in:['TYT','AYT','YDT','LISE_GENEL']},...(q.user?.role==='SUPER_ADMIN'?{}:{published:true,publishedAt:{lte:new Date()},publisher:{active:true}})},include:{publisher:{select:{id:true,name:true}}}});
 if(!row)throw fail('Erişilebilir TYT cevap anahtarı bulunamadı.',404);
 const key=highSchoolKeySchema.parse({metadata:{publisherName:row.publisher.name,examName:row.examName,examType:row.examType,gradeLevels:row.gradeLevels,examDate:row.examDate?.toISOString().slice(0,10)??null,language:row.language},questions:row.highSchoolQuestions});
 return {row,key,fingerprint:hash(key)};
}
function reviewToken(q:AuthenticatedRequest,input:Input,checksum:string,fingerprint:string,expires:number){return crypto.createHmac('sha256',env.JWT_SECRET).update(canonicalJson({kind:'yks-review-v1',user:q.user!.id,input,checksum,fingerprint,formatVersion:systemYksFormats.find(f=>f.id===input.formatId)?.version??'custom-'+input.formatRevision,engineVersion:input.formatId===yks129.id?YKS_ENGINE_VERSION:'yks-academic-v1',profileVersion:1,expires})).digest('hex').replace(/[0-9a-f]/g,c=>String.fromCharCode(97+parseInt(c,16)));}
async function prepare(q:AuthenticatedRequest,input:Input,bytes:Buffer,db:any=prisma,provenance?:any){
 if(input.examType==='LISE_GENEL'&&(input.scoring||input.linkedTytEvaluationId))throw fail('Genel lise yalnız açık net kuralıyla değerlendirilir; YKS puanı veya TYT bağı kullanılamaz.');
 const {row:institution,dealer}=await school(q,input.schoolId,'canEvaluate',db);
 const exam=await publication(q,input.publicationId,db);if(dealer&&!regionAllowed(dealer,exam.row.publisherId,institution.city,institution.district))throw regionError();
 const format=await resolveYksFormat(db,q,input.formatId,input.schoolId,input.formatRevision);if(format.spec.status!=='ACTIVE'||exam.row.examType!==input.examType||bindingId(format,input.examType)!==input.profileId||!format.spec.profiles.some(p=>p.examType===input.examType))throw fail('Sınav türü, FMT ve akademik profil açıkça eşleşmeli.');
 try{bytes=Buffer.from(redactOpticalBytes(bytes,[format.spec],input.encoding==='auto'?format.spec.encoding:input.encoding).bytes);}catch{throw fail('Kaynak dosyanın gizlilik alanları seçili FMT ile doğrulanamadı. Dosya kaydedilmedi.');}
 let source;try{source=decodeAcademic(bytes,format,input.encoding==='auto'?format.spec.encoding:input.encoding)}catch(e){throw fail((e as Error).message)}
 const profile=await resolveYksScore(db,input.scoring,exam.row),netResult=evaluateAcademic(source,format,exam.key,input.rules),linkedTyt=await resolveLinkedTyt(db,q,input.linkedTytEvaluationId,input.schoolId),result=applyYksScoring(netResult,profile,exam.key.questions,linkedTyt),candidates:ExistingYksStudent[]=await db.yksStudent.findMany({where:{schoolId:input.schoolId}});
 for(const s of result.students){if(s.held)continue;if(!s.studentId&&provenance){const old=provenance.students?.find((v:any)=>v.line===s.line);if(old?.studentId&&['name','studentNo','grade','branch'].every(k=>(old as any)[k]===(s as any)[k]))s.studentId=old.studentId;}const match=matchYksStudent(s,source.rows[s.line-1],candidates,input.schoolId);if(match.issue)s.issues.push(match.issue);else if(match.student)s.studentId=match.student.id;}
 const rescored=applyYksScoring(result,profile,exam.key.questions,linkedTyt);result.students=rescored.students;
 result.counts.ready=result.students.filter(s=>!s.held&&!s.issues.length).length;result.counts.pending=result.students.filter(s=>!s.held&&s.issues.length).length;
 const checksum=bytesHash(bytes),canonicalHash=hash(source.rows.map(r=>r.raw)),contextHash=hash({fingerprint:exam.fingerprint,format:format.version,engineVersion:result.engineVersion,profile:result.profile,input});
 return {input,source,result,exam,profile,format,linkedTyt,checksum,canonicalHash,contextHash,privateSourceBytes:bytes};
}
function requireSavable(p:Awaited<ReturnType<typeof prepare>>){if(p.result.counts.pending)throw fail('Bekleyen satırları düzeltin veya neden yazarak açıkça bekletin.');if(!p.result.counts.ready)throw fail('Kaydedilebilir öğrenci yok.');if(p.result.counts.warnings&&!p.input.rules.ackWarnings)throw fail('Kaynak/kimlik/kapsam dışı işaret uyarılarını açıkça onaylayın.');}
async function scopedBatch(q:AuthenticatedRequest,id:string,db:any=prisma){const b=await db.yksBatch.findFirst({where:{id,school:schoolScope(q.user!)},include:{evaluations:{orderBy:{revision:'desc'},take:1,include:{keyRevision:true}}}});if(!b)throw fail('YKS sonucu bulunamadı.',404);return b;}
function sourceBytes(b:any){const bytes=openTxt(fs.readFileSync(privateStoragePath(storageRoot(),b.sourcePath)));if(bytes.length!==b.sourceSize||bytesHash(bytes)!==b.sourceChecksum)throw fail('Şifreli kaynak bütünlüğü doğrulanamadı.',409);return bytes;}
async function persist(q:AuthenticatedRequest,p:Awaited<ReturnType<typeof prepare>>,bytes:Buffer,previous?:any){
 requireSavable(p);bytes=p.privateSourceBytes;let createdPath='';
 try{return await prisma.$transaction(async tx=>{
  const {row:institution,dealer}=await school(q,p.input.schoolId,previous?'canReevaluate':'canEvaluate',tx,true);
  if(q.user!.role==='SCHOOL_ADMIN'&&!institutionAllowed(institution.capabilityOverrides,['saveResults']))throw fail('Sonuç kaydetme yetkiniz yok.',403);
  if(dealer&&!regionAllowed(dealer,p.exam.row.publisherId,institution.city,institution.district))throw regionError();
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'yks-school:'+p.input.schoolId}))`;
  // Same publication lock as the phase-1 editor, then re-read the current key.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'high-school-id:'+p.input.publicationId}))`;
  const current=await publication(q,p.input.publicationId,tx);if(current.fingerprint!==p.exam.fingerprint)throw fail('Cevap anahtarı değişti; önizlemeyi yenileyin.',409);
  await resolveYksScore(tx,p.input.scoring,current.row,true);
  await resolveYksFormat(tx,q,p.input.formatId,p.input.schoolId,p.input.formatRevision,true);await resolveLinkedTyt(tx,q,p.input.linkedTytEvaluationId,p.input.schoolId,true);
  let batch=await tx.yksBatch.findUnique({where:{schoolId_publicationId_sourceCanonicalHash:{schoolId:p.input.schoolId,publicationId:p.input.publicationId,sourceCanonicalHash:p.canonicalHash}},include:{evaluations:{orderBy:{revision:'desc'},take:1}}});
  if(batch&&!previous){if(batch.deletedAt)throw fail('Aynı kaynak bekletilmiş/silinmiş kayıtta mevcut. Veri Silme bölümünden inceleyin.',409);return {reused:true,id:batch.id,revision:batch.evaluations[0].revision};}
  if(previous){if(!batch||batch.id!==previous.id||batch.deletedAt||batch.evaluations[0]?.id!==previous.evaluations[0]?.id)throw fail('Sonuç sürümü değişti; yeniden açın.',409);}
  const candidates:ExistingYksStudent[]=await tx.yksStudent.findMany({where:{schoolId:p.input.schoolId}}),snapshot=structuredClone(p.result),freshTokens=new Set<string>();
  for(const s of snapshot.students){
   if(s.held)continue;
   if(previous&&!s.studentId){const old=(previous.evaluations[0].snapshot as any)?.students?.find((v:any)=>v.line===s.line);if(old?.studentId&&['name','studentNo','grade','branch'].every(k=>(old as any)[k]===(s as any)[k]))s.studentId=old.studentId;}
   const match=matchYksStudent(s,p.source.rows[s.line-1],candidates,p.input.schoolId);if(match.issue)throw fail(`Satır ${s.line}: ${match.issue}`,409);
   let student=match.student;
   if(!student){student=await tx.yksStudent.create({data:{schoolId:p.input.schoolId,...match.tokens,name:s.name,studentNo:s.studentNo,grade:s.grade,branch:s.branch}});candidates.push(student!);freshTokens.add(match.tokens.matchToken??hash(['row',p.canonicalHash,s.line]));}
   s.studentId=student!.id;
  }
  if(dealer){
   const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date());const usage=await tx.dealerDailyUsage.upsert({where:{dealerId_day:{dealerId:dealer.id,day}},create:{dealerId:dealer.id,day},update:{}});
   if(dealer.dailyStudentLimit!==null&&usage.students+freshTokens.size>dealer.dailyStudentLimit)throw fail('Günlük öğrenci kotası yetersiz.',403);
   await tx.dealerDailyUsage.update({where:{id:usage.id},data:{students:{increment:freshTokens.size},evaluations:{increment:1}}});
  }
  const keyRevision=await tx.yksKeyRevision.findUnique({where:{publicationId_fingerprint:{publicationId:p.input.publicationId,fingerprint:p.exam.fingerprint}}})??await tx.yksKeyRevision.create({data:{publicationId:p.input.publicationId,fingerprint:p.exam.fingerprint,metadata:p.exam.key.metadata as any,questions:p.exam.key.questions as any}});
  if(!batch){const dir=path.join(storageRoot(),hash(p.input.schoolId));fs.mkdirSync(dir,{recursive:true,mode:0o700});createdPath=path.join(dir,crypto.randomUUID()+'.dat.enc');fs.writeFileSync(createdPath,sealTxt(bytes),{mode:0o600,flag:'wx'});
   batch=await tx.yksBatch.create({data:{schoolId:p.input.schoolId,publicationId:p.input.publicationId,sourceChecksum:p.checksum,sourceCanonicalHash:p.canonicalHash,sourcePath:createdPath,sourceSize:bytes.length,createdById:q.user!.id},include:{evaluations:{orderBy:{revision:'desc'},take:1}}});}
  const revision=previous?previous.evaluations[0].revision+1:1;
  const evaluation=await tx.yksEvaluation.create({data:{batchId:batch.id,keyRevisionId:keyRevision.id,revision,contextHash:p.contextHash,formatVersion:p.format.version,formatRevisionId:p.format.revisionId,linkedTytEvaluationId:p.input.linkedTytEvaluationId,rules:{...p.input.rules,encoding:p.input.encoding} as any,snapshot:snapshot as any,scoringProfileRevisionId:p.profile?.id??null,createdById:q.user!.id}});
  await tx.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:previous?'YKS_REEVALUATE':'YKS_EVALUATE',targetType:'YksEvaluation',targetId:evaluation.id,summary:JSON.stringify({batchId:batch.id,revision,sourceRows:p.result.sourceRows,ready:p.result.counts.ready,held:p.result.counts.held})}});
  return {reused:false,id:batch.id,revision};
 },{maxWait:10000,timeout:30000})}catch(e){if(createdPath)try{fs.unlinkSync(createdPath)}catch{}throw e}
}
yksRouter.get('/exams',wrap(async(q,r)=>{const items=await prisma.publishedAnswerKey.findMany({where:{educationLevel:'HIGH',examType:q.query.examType?z.enum(['TYT','AYT','YDT','LISE_GENEL']).parse(q.query.examType):{in:['TYT','AYT','YDT','LISE_GENEL']},...(q.user?.role==='SUPER_ADMIN'?{}:{published:true,publishedAt:{lte:new Date()},publisher:{active:true}})},select:{id:true,examType:true,examName:true,publisherId:true,gradeLevels:true,examDate:true,publisher:{select:{id:true,name:true}}},orderBy:[{publisher:{name:'asc'}},{examName:'asc'}]});r.json(items)}));
yksRouter.get('/students',wrap(async(q,r)=>{const id=z.string().min(1).max(100).parse(q.query.schoolId);await school(q,id,null);const search=z.string().max(100).default('').parse(q.query.search);r.json(await prisma.yksStudent.findMany({where:{schoolId:id,...(search?{OR:[{name:{contains:search,mode:'insensitive'}},{studentNo:{equals:search}}]}:{})},select:{id:true,name:true,studentNo:true,grade:true,branch:true},take:200,orderBy:{name:'asc'}}))}));
yksRouter.post('/suggestions',limit,upload.single('file'),wrap(async(q,r)=>{
 if(!q.file)throw fail('DAT/TXT seçin.');let input;try{input=z.object({schoolId:z.string().min(1).max(100)}).strict().parse(JSON.parse(q.body.input))}catch{throw fail('Kurum seçin.')}
 await school(q,input.schoolId,'canEvaluate');const formats=(await listYksFormats(prisma,q,input.schoolId)).filter(f=>f.spec.status==='ACTIVE');let sourceRows=0;
 const candidates=formats.filter(f=>{try{const source=decodeAcademic(q.file!.buffer,f);sourceRows=source.rows.length;return source.rows.every(row=>!row.issues.some(i=>!i.startsWith('Sınıf alanı')))&&f.spec.profiles.some(p=>!p.sessionValues.length||source.rows.every(row=>p.sessionValues.includes(row.session)))}catch{return false}}).map(f=>({id:f.id,name:f.spec.name,revision:f.revision,profiles:f.spec.profiles.map(p=>p.examType),verified:f.verified}));
 r.json({formatCandidates:candidates,sourceRows,examCandidates:[],message:candidates.length===1?'Tek uyumlu fiziksel FMT adayı var. Sınav türü ve akademik profili açıkça kontrol edin.':candidates.length?'Birden fazla FMT uyuyor; kesin seçim yapılmadı.':'Uyumlu FMT bulunamadı; YKS FMT Merkezi’nde özel format tanımlayın.'});
}));
for(const save of [false,true])yksRouter.post(save?'/evaluate':'/preview',limit,upload.single('file'),wrap(async(q,r)=>{
 if(!q.file||!/^.*\.(dat|txt)$/i.test(q.file.originalname))throw fail('DAT veya TXT dosyası seçin.');let raw;try{raw=JSON.parse(q.body.input)}catch{throw fail('İstek alanları okunamadı.')}
 const request=z.object({input:inputSchema,confirm:z.boolean().optional(),review:z.object({expires:z.number().int(),token:z.string().regex(/^[a-p]{64}$/)}).optional()}).strict().parse(raw);
 const p=await prepare(q,request.input,q.file.buffer);
 if(!save){const expires=Date.now()+15*60_000;r.json({...p.result,sourceChecksum:p.checksum,keyFingerprint:p.exam.fingerprint,review:{expires,token:reviewToken(q,p.input,p.checksum,p.exam.fingerprint,expires)}});return;}
 if(!request.confirm||!request.review||request.review.expires<Date.now()||request.review.expires>Date.now()+16*60_000||request.review.token!==reviewToken(q,p.input,p.checksum,p.exam.fingerprint,request.review.expires))throw fail('Önizleme değişti veya onaylanmadı; yeniden kontrol edin.',409);
 const result=await persist(q,p,q.file.buffer);r.status(result.reused?200:201).json(result);
}));
yksRouter.get('/results/rows',wrap(async(q,r)=>{const filter=yksResultQuery.parse(q.query);r.json(await queryYksRows(prisma,q,filter))}));
yksRouter.get('/results/rows/export',wrap(async(q,r)=>{
 const filter=yksResultQuery.parse(q.query);
 const buffer=await prisma.$transaction(async tx=>{
  await dealerPermission(q.user!,'canExport',tx,true);
  const schools=await tx.school.findMany({where:{...schoolScope(q.user!),...(filter.schoolId?{id:filter.schoolId}:{})},select:{id:true},orderBy:{id:'asc'}});
  for(const s of schools)await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'yks-school:'+s.id}))`;
  const first=await queryYksRows(tx,q,filter,true);if(first.total>100000)throw fail('Excel için en çok 100.000 öğrenci seçin; kurum/sınav filtresini daraltın.');
  const pubIds=[...new Set<string>(first.items.map((s:any)=>s.publicationId))].sort(),revisionIds=[...new Set<string>(first.items.map((s:any)=>s.scoringProfileRevisionId).filter(Boolean))];
  const linkedFmtIds:string[]=[];const linkedIds=[...new Set<string>(first.items.map((s:any)=>s.linkedTytEvaluationId).filter(Boolean))];if(linkedIds.length){const links=await tx.yksEvaluation.findMany({where:{id:{in:linkedIds}},select:{batch:{select:{publicationId:true}},formatRevisionId:true}});for(const l of links){if(!pubIds.includes(l.batch.publicationId))pubIds.push(l.batch.publicationId);if(l.formatRevisionId)linkedFmtIds.push(l.formatRevisionId)}pubIds.sort()}
  for(const id of pubIds)await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'high-school-id:'+id}))`;
  if(revisionIds.length)await tx.$queryRaw(Prisma.sql`SELECT p.id FROM "YksScoreProfile" p JOIN "YksScoreProfileRevision" v ON v."profileId"=p.id WHERE v.id IN (${Prisma.join(revisionIds)}) ORDER BY p.id FOR SHARE OF p`);
  const fmtIds=[...new Set<string>([...first.items.map((s:any)=>s.formatRevisionId).filter(Boolean),...linkedFmtIds])];if(fmtIds.length)await tx.$queryRaw(Prisma.sql`SELECT f.id FROM "YksFormat" f JOIN "YksFormatRevision" v ON v."formatId"=f.id WHERE v.id IN (${Prisma.join(fmtIds)}) ORDER BY f.id FOR SHARE OF f`);
  const data=await queryYksRows(tx,q,filter,true);if(data.items.some((s:any)=>s.stale))throw fail('Seçimde güncel olmayan sonuç var; açık onayla yeniden değerlendirin/puanlayın veya güncel sonuçları filtreleyin.',409);
  const rows=data.items.map((s:any)=>{const v=s.student,profile=v.scoring;return {Kurum:s.schoolName,Sınav:s.examName,'Sınav Türü':s.examType,'Öğrenci Adı':v.name,'Öğrenci No':v.studentNo,Sınıf:v.grade,Şube:v.branch,Kitapçık:v.booklet,'Türkçe Net':v.tests?.Türkçe?.net??null,'Sosyal Net':v.tests?.['Sosyal Bilimler']?.net??null,'Matematik Net':v.tests?.['Temel Matematik']?.net??v.tests?.Matematik?.net??null,'Fen Net':v.tests?.['Fen Bilimleri']?.net??null,'Toplam Net':v.total?.net??null,'Deneme Puanı':profile?.score??null,'Puan Durumu':profile?.reason??(profile?.score!==null&&profile?.score!==undefined?'Hesaplandı':'Hesaplanmadı'),'Sonuç Sürümü':s.revision,'Kaynak Satır':s.line}});
  rows.forEach((v:any,i:number)=>{const student=data.items[i].student;for(const [kind,metrics]of Object.entries(student.tests??{}))for(const [key,label]of [['correct','Doğru'],['wrong','Yanlış'],['blank','Boş'],['cancelled','İptal'],['net','Net']])v[kind+' '+label]=(metrics as any)[key];for(const [name,metric]of Object.entries(student.lessons??{}))v['Ders '+name+' Net']=(metric as any).net});
  const ids=[...new Set<string>(data.items.map((s:any)=>s.evaluationId))],evaluations=await tx.yksEvaluation.findMany({where:{id:{in:ids}},select:{id:true,snapshot:true}}),details=new Map(evaluations.map(e=>[e.id,(e.snapshot as any).scoring]));
  rows.forEach((v:any,i:number)=>{const p=details.get(data.items[i].evaluationId) as any;v['Puanlama Profili']=p?.spec.name??'';v['Profil Sürümü']=p?.revision??'';v['Puanlama Yöntemi']=p?.label??'Puan hesaplanmadı';v['Doğrulama Durumu']=p?scoreVerificationLabels[p.spec.verification as keyof typeof scoreVerificationLabels]:'';v['Yuvarlama']=p?`${p.spec.precision} / ${p.spec.rounding}`:''});
  const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.json_to_sheet(rows),'YKS Sonuçları');return XLSX.write(book,{bookType:'xlsx',type:'buffer'});
 },{maxWait:10000,timeout:30000});
 r.attachment('yks-tyt-sonuclar.xlsx').type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').send(buffer);
}));
async function batchSearch(q:AuthenticatedRequest){const v=z.object({search:z.string().trim().max(100).default(''),from:z.string().date().optional(),to:z.string().date().optional()}).parse(q.query);if(v.from&&v.to&&v.from>v.to)throw fail('Başlangıç tarihi bitişten sonra olamaz.');const matches=v.search?await prisma.publishedAnswerKey.findMany({where:{educationLevel:'HIGH',examName:{contains:v.search,mode:'insensitive'}},select:{id:true},take:10001}):[];if(matches.length>10000)throw fail('Sınav adını daraltın.');return {...(v.search?{publicationId:{in:matches.map(p=>p.id)}}:{}),...(v.from||v.to?{createdAt:{...(v.from?{gte:new Date(v.from+'T00:00:00+03:00')}:{}),...(v.to?{lt:new Date(+new Date(v.to+'T00:00:00+03:00')+86400_000)}:{})}}:{})};}
yksRouter.get('/results',wrap(async(q,r)=>{const searchFilter=await batchSearch(q);const schoolId=typeof q.query.schoolId==='string'?q.query.schoolId:undefined;if(schoolId)await school(q,schoolId,null);
 const rows=await prisma.yksBatch.findMany({where:{...searchFilter,school:schoolScope(q.user!),...(schoolId?{schoolId}:{}),...(q.query.examType?{evaluations:{some:{keyRevision:{metadata:{path:['examType'],equals:z.enum(['TYT','AYT','YDT','LISE_GENEL']).parse(q.query.examType)}}}}}:{}),...(q.query.deleted==='true'?{deletedAt:{not:null}}:{deletedAt:null})},select:{id:true,schoolId:true,createdAt:true,deletedAt:true,school:{select:{name:true}},evaluations:{orderBy:{revision:'desc'},take:1,select:{id:true,revision:true,createdAt:true,keyRevision:{select:{metadata:true,fingerprint:true}}}}},orderBy:[{createdAt:'desc'},{id:'asc'}],take:q.query.pageSize?Number(z.enum(['25','50','100']).parse(q.query.pageSize)):200,...(q.query.pageSize?{skip:(z.coerce.number().int().min(1).max(1000000).default(1).parse(q.query.page)-1)*Number(q.query.pageSize)}:{})});if(q.query.pageSize){const total=await prisma.yksBatch.count({where:{...searchFilter,school:schoolScope(q.user!),...(schoolId?{schoolId}:{}),...(q.query.examType?{evaluations:{some:{keyRevision:{metadata:{path:['examType'],equals:z.enum(['TYT','AYT','YDT','LISE_GENEL']).parse(q.query.examType)}}}}}:{}),...(q.query.deleted==='true'?{deletedAt:{not:null}}:{deletedAt:null})}});r.json({items:rows,total,page:Number(q.query.page??1),pageSize:Number(q.query.pageSize)})}else r.json(rows)}));
yksRouter.get('/results/:id',wrap(async(q,r)=>{const b=await scopedBatch(q,String(q.params.id));const current=await prisma.publishedAnswerKey.findFirst({where:{id:b.publicationId,educationLevel:'HIGH'},include:{publisher:{select:{name:true}}}});let currentHash='';if(current)currentHash=hash({metadata:{publisherName:current.publisher.name,examName:current.examName,examType:current.examType,gradeLevels:current.gradeLevels,examDate:current.examDate?.toISOString().slice(0,10)??null,language:current.language},questions:current.highSchoolQuestions});
 const history=await prisma.yksEvaluation.findMany({where:{batchId:b.id},select:{id:true,revision:true,createdAt:true,keyRevisionId:true},orderBy:{revision:'desc'}});const requested=typeof q.query.revision==='string'?Number(q.query.revision):undefined;
 const e=requested?await prisma.yksEvaluation.findFirst({where:{batchId:b.id,revision:requested},include:{keyRevision:true}}):b.evaluations[0];if(!e)throw fail('Sonuç sürümü bulunamadı.',404);
 const fmt=e.formatRevisionId?await prisma.yksFormatRevision.findUnique({where:{id:e.formatRevisionId},include:{format:true}}):null;const formatStale=!!fmt&&fmt.revision!==fmt.format.currentRevision;let linkStale=false;if(e.linkedTytEvaluationId)try{await resolveLinkedTyt(prisma,q,e.linkedTytEvaluationId,b.schoolId)}catch{linkStale=true;}
 const scoringProfile=e.scoringProfileRevisionId?await prisma.yksScoreProfileRevision.findUnique({where:{id:e.scoringProfileRevisionId},include:{profile:true}}):null;const scoreStale=!!scoringProfile&&(scoringProfile.revision!==scoringProfile.profile.currentRevision||(e.snapshot as any).scoring?.engineVersion!=='yks-linear-decimal-v1');
 r.json({id:b.id,schoolId:b.schoolId,publicationId:b.publicationId,deletedAt:b.deletedAt,revision:e.revision,evaluationId:e.id,isLatest:e.id===b.evaluations[0]?.id,scoreStale,stale:scoreStale||e.keyRevision.fingerprint!==currentHash||runtimeStale(e.snapshot,e.formatVersion)||formatStale||linkStale,history,metadata:e.keyRevision.metadata,sourceChecksum:b.sourceChecksum,sourceSize:b.sourceSize,snapshot:e.snapshot});
}));
export async function reportContext(q:AuthenticatedRequest,id:string,includeSource=true,mode:'manager'|'student'='manager'):Promise<YksReportContext>{
 const access=mode==='student'?await authorizedYksStudentGrant(q,id):null;const b=access?.batch??await scopedBatch(q,id);if(b.deletedAt||!b.evaluations[0])throw fail('Sonuç bulunamadı.',404);
 const e=b.evaluations[0],snapshot=e.snapshot as any,exam=await publication(q,b.publicationId);
 if(e.keyRevision.fingerprint!==exam.fingerprint||runtimeStale(snapshot,e.formatVersion))throw fail('Sonuç güncel değil; önce yeniden değerlendirin.',409);
 const format=access?await resolveGrantedYksFormat(prisma,snapshot.format.id,b.schoolId,snapshot.format.revision??1):await resolveYksFormat(prisma,q,snapshot.format.id,b.schoolId,snapshot.format.revision??1);
 if(format.revisionId!==e.formatRevisionId)throw fail('Kaynak FMT sürümü güncel değil.',409);
 if(e.scoringProfileRevisionId){const profile=await prisma.yksScoreProfileRevision.findUnique({where:{id:e.scoringProfileRevisionId},include:{profile:true}});if(!profile||profile.revision!==profile.profile.currentRevision||snapshot.scoring?.engineVersion!=='yks-linear-decimal-v1')throw fail('Puanlama sürümü güncel değil.',409);}
 const linkedTyt=access?await resolveGrantedLinkedTyt(prisma,e.linkedTytEvaluationId,b.schoolId):await resolveLinkedTyt(prisma,q,e.linkedTytEvaluationId,b.schoolId),institution=access?{row:access.batch.school}:await school(q,b.schoolId,null);
 return {schoolId:b.schoolId,schoolName:institution.row.name,examName:exam.key.metadata.examName,examType:exam.row.examType,language:exam.key.metadata.language,recordedAt:b.createdAt.toISOString(),historyDateLabel:'Sonuç kaydı tarihi',examDate:exam.key.metadata.examDate,revision:e.revision,evaluationId:e.id,snapshot,questions:exam.key.questions,sourceRows:includeSource?decodeAcademic(sourceBytes(b),format,snapshot.encoding??'auto').rows:[],linkedTyt};
}
yksRouter.get('/results/:id/student-portals',wrap(async(q,r)=>{const b=await scopedBatch(q,String(q.params.id));const student=await prisma.yksStudent.findFirst({where:{id:z.string().max(100).parse(q.query.studentId),schoolId:b.schoolId}});if(!student)throw fail('Öğrenci bu kurumda yok.',404);const [portals,enrollments]=await Promise.all([prisma.studentPortal.findMany({where:{schoolId:b.schoolId,studentNo:student.studentNo,disabledAt:null},select:{id:true,academicYear:true,studentNo:true,studentName:true,enrollmentId:true},take:30}),prisma.studentEnrollment.findMany({where:{schoolId:b.schoolId,studentNo:student.studentNo,user:{active:true,role:'STUDENT'}},include:{user:{select:{firstName:true,lastName:true}}},take:30})]);r.json({portals:portals.filter(p=>sameStudentIdentity(student,{studentNo:p.studentNo,name:p.studentName})),enrollments:enrollments.filter(e=>sameStudentIdentity(student,{studentNo:e.studentNo,name:e.user.firstName+' '+e.user.lastName})).map(e=>({id:e.id,academicYear:e.academicYear}))});}));
yksRouter.post('/results/:id/student-portals',wrap(async(q,r)=>{
 const v=z.object({studentId:z.string().min(1).max(100),academicYear:z.string().regex(/^20\d{2}-20\d{2}$/).refine(v=>Number(v.slice(5))===Number(v.slice(0,4))+1),enrollmentId:z.string().max(100).nullable().default(null),confirm:z.literal(true)}).strict().parse(q.body);const b=await scopedBatch(q,String(q.params.id));await school(q,b.schoolId,q.user!.role==='SCHOOL_ADMIN'?null:'canEditResult');const person=await prisma.yksStudent.findFirst({where:{id:v.studentId,schoolId:b.schoolId}});if(!person)throw fail('Öğrenci bulunamadı.',404);
 if(v.enrollmentId){const enrollment=await prisma.studentEnrollment.findFirst({where:{id:v.enrollmentId,schoolId:b.schoolId,academicYear:v.academicYear,user:{active:true,role:'STUDENT'}},include:{user:true}});if(!enrollment||!sameStudentIdentity(person,{studentNo:enrollment.studentNo,name:enrollment.user.firstName+' '+enrollment.user.lastName}))throw fail('Mevcut öğrenci hesabı tam numara/ad/kurum/yıl ile doğrulanmalı.',409);}
 const created=await prisma.$transaction(async tx=>{await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'portal-year:'+b.schoolId+':'+v.academicYear}))`;const closed=await tx.schoolResultYear.findUnique({where:{schoolId_academicYear:{schoolId:b.schoolId,academicYear:v.academicYear}}});if(closed?.closedAt)throw fail('Bu yılın erişimi kapalı.',409);const old=await tx.studentPortal.findUnique({where:{schoolId_academicYear_studentNo:{schoolId:b.schoolId,academicYear:v.academicYear,studentNo:person.studentNo}}});if(old){if(old.disabledAt||!sameStudentIdentity(person,{studentNo:old.studentNo,name:old.studentName})||v.enrollmentId&&old.enrollmentId&&old.enrollmentId!==v.enrollmentId)throw fail('Eski portal başka veya belirsiz öğrenciye bağlı; açık inceleme gerekli.',409);if(v.enrollmentId&&!old.enrollmentId)await tx.studentPortal.update({where:{id:old.id},data:{enrollmentId:v.enrollmentId}});return {id:old.id,code:null,existing:true};}const code=portalCode(),portal=await tx.studentPortal.create({data:{schoolId:b.schoolId,academicYear:v.academicYear,studentNo:person.studentNo,studentName:person.name,enrollmentId:v.enrollmentId,codeHash:portalHash(code)}});return {id:portal.id,code,existing:false};});await prisma.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'YKS_PORTAL_PREPARED',targetType:'StudentPortal',targetId:created.id,summary:JSON.stringify({schoolId:b.schoolId,linkedAccount:!!v.enrollmentId})}});r.json(created);
}));
yksRouter.get('/results/:id/student-grants',wrap(async(q,r)=>{const b=await scopedBatch(q,String(q.params.id));r.json(await prisma.yksStudentGrant.findMany({where:{batchId:b.id},select:{id:true,portalId:true,studentId:true,evaluationId:true,expiresAt:true,revokedAt:true},take:1000}));}));
yksRouter.post('/results/:id/student-grants',wrap(async(q,r)=>{
 const input=z.object({studentId:z.string().min(1).max(100),portalId:z.string().min(1).max(100),expectedEvaluationId:z.string().min(1).max(100),expiresAt:z.string().datetime(),confirm:z.literal(true)}).strict().parse(q.body);const expiresAt=new Date(input.expiresAt);if(+expiresAt<=Date.now()||+expiresAt>Date.now()+366*86400000)throw fail('Erişim süresi gelecekte ve en çok bir yıl olmalı.');
 const b=await scopedBatch(q,String(q.params.id));await school(q,b.schoolId,q.user!.role==='SCHOOL_ADMIN'?null:'canEditResult');if(b.deletedAt||b.evaluations[0]?.id!==input.expectedEvaluationId)throw fail('Sonuç sürümü değişti.',409);
 const [student,portal]=await Promise.all([prisma.yksStudent.findFirst({where:{id:input.studentId,schoolId:b.schoolId}}),prisma.studentPortal.findFirst({where:{id:input.portalId,schoolId:b.schoolId,disabledAt:null}})]);
 if(!student||!portal||!sameStudentIdentity(student,{studentNo:portal.studentNo,name:portal.studentName}))throw fail('Kurum, tam numara ve ad soyad birlikte doğrulanmalı.',409);
 const matches=(b.evaluations[0].snapshot as any).students.filter((s:any)=>s.studentId===student.id&&!s.held&&!s.issues.length&&sameStudentIdentity(s,student));if(matches.length!==1)throw fail('Öğrenci satırı tekil ve değerlendirilmiş olmalı.',409);
 const grant=await prisma.$transaction(async tx=>{await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'yks-student-grant:'+portal.id+':'+b.id}))`;const latest=await tx.yksEvaluation.findFirst({where:{batchId:b.id},orderBy:{revision:'desc'},select:{id:true}});if(latest?.id!==input.expectedEvaluationId)throw fail('Sonuç sürümü değişti.',409);const data={portalVersion:portal.version,schoolId:b.schoolId,studentId:student.id,evaluationId:input.expectedEvaluationId,expiresAt,revokedAt:null,createdById:q.user!.id};const row=await tx.yksStudentGrant.upsert({where:{portalId_batchId:{portalId:portal.id,batchId:b.id}},create:{portalId:portal.id,batchId:b.id,...data},update:data});await tx.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'YKS_STUDENT_GRANT',targetType:'YksStudentGrant',targetId:row.id,summary:JSON.stringify({schoolId:b.schoolId,batchId:b.id})}});return row;});r.json({id:grant.id,expiresAt:grant.expiresAt});
}));
yksRouter.post('/results/:id/student-grants/:grantId/revoke',wrap(async(q,r)=>{const b=await scopedBatch(q,String(q.params.id));await school(q,b.schoolId,q.user!.role==='SCHOOL_ADMIN'?null:'canEditResult');const result=await prisma.yksStudentGrant.updateMany({where:{id:String(q.params.grantId),batchId:b.id,schoolId:b.schoolId},data:{revokedAt:new Date()}});if(!result.count)throw fail('Erişim bulunamadı.',404);await prisma.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'YKS_STUDENT_GRANT_REVOKED',targetType:'YksStudentGrant',targetId:String(q.params.grantId)}});r.json({revoked:true});}));
async function recheckReportHistory(q:AuthenticatedRequest,context:YksReportContext){for(const item of context.history??[]){const current=await reportContext(q,(item as any).batchId,false);if(current.evaluationId!==item.id)throw fail('Karne geçmişi hazırlanırken kaynak sürümü değişti.',409);}}
yksRouter.get('/results/:id/report',limit,wrap(async(q,r)=>{
 const input=z.object({kind:z.enum(['cards','school','classes']).default('cards'),format:z.enum(['pdf','zip']).default('pdf'),line:z.coerce.number().int().min(1).max(5000).optional(),grade:z.string().max(20).optional(),branch:z.string().max(20).optional(),expectedEvaluationId:z.string().min(1).max(100),progress:z.literal('frames').optional()}).strict().parse(q.query);
 await dealerPermission(q.user!,'canExport');const id=String(q.params.id),context=await reportContext(q,id);
 if(context.evaluationId!==input.expectedEvaluationId)throw fail('Sonuç sürümü değişti; listeyi yenileyin.',409);
 const selected=context.snapshot.students.filter((s:any)=>!s.held&&!s.issues.length&&(!input.line||s.line===input.line)&&(!input.grade||s.grade===input.grade)&&(!input.branch||s.branch===input.branch));
 if(!selected.length)throw fail('Seçilen öğrenci veya sınıf için sonuç yok.',404);if(input.format==='pdf'&&input.kind==='cards'&&selected.length>25)throw fail('Tek PDF en çok 25 karne içerir; daha büyük seçim için sınıf/şube filtresi ve ZIP kullanın.');
 if(input.line&&selected[0].studentId){const person=selected[0];context.history=await prisma.$queryRaw(Prisma.sql`SELECT e.id,b.id AS "batchId", k.metadata->>'examName' AS name, b."createdAt"::text AS date, k.metadata->>'examType' AS "examType",k.metadata->>'language' AS language,s.value AS student FROM "YksBatch" b JOIN "YksEvaluation" e ON e."batchId"=b.id JOIN "YksKeyRevision" k ON k.id=e."keyRevisionId" CROSS JOIN LATERAL jsonb_array_elements(e.snapshot->'students') s(value) WHERE b."schoolId"=${context.schoolId} AND b."deletedAt" IS NULL AND NOT EXISTS(SELECT 1 FROM "YksEvaluation" newer WHERE newer."batchId"=b.id AND newer.revision>e.revision) AND s.value->>'studentId'=${person.studentId} AND s.value->>'studentNo'=${person.studentNo} AND k.metadata->>'examType'=${context.examType} AND k.metadata->>'language' IS NOT DISTINCT FROM ${context.language??null} AND b."createdAt"<=${new Date(context.recordedAt!)} ORDER BY b."createdAt" DESC,e.id LIMIT 10`);context.history=context.history!.filter(item=>sameStudentIdentity(person,item.student));const currentHistory=[];for(const item of context.history){try{const current=await reportContext(q,(item as any).batchId,false);if(current.evaluationId===item.id)currentHistory.push(item);}catch(error){if(!(error instanceof SecurityError)||![404,409].includes(error.status))throw error;}}context.history=academicDevelopment(currentHistory.filter(item=>academicSignature(item.student)===academicSignature(person)),5).exams;}
 const release=acquireCpuLease(),controller=new AbortController();const abort=()=>controller.abort();r.once('close',abort);let directory:string|undefined;
 try{
  if(input.format==='zip'){
   if(input.kind!=='cards')throw fail('ZIP yalnız öğrenci karneleri içindir.');if(selected.length>250)throw fail('ZIP için en çok 250 öğrenci seçin.');
   if(input.progress){r.type('application/vnd.kurumsalsinav.report-frames');r.setHeader('X-Accel-Buffering','no');r.flushHeaders();}
   const output=await yksReportZip(context,path.join(env.STORAGE_DIR,'report-temp'),selected.map((s:any)=>s.line),controller.signal,input.progress?(done,total)=>writeReportFrame(r,'P',{stage:'pdf',done,total}):undefined);directory=output.directory;
   await recheckAuthorization(q);await dealerPermission(q.user!,'canExport');await recheckReportHistory(q,context);const fresh=await reportContext(q,id,false);if(fresh.evaluationId!==context.evaluationId)throw fail('Rapor hazırlanırken kaynak sürümü değişti.',409);
   if(input.progress){await writeReportFrame(r,'P',{stage:'zip'});for await(const chunk of createReadStream(output.file,{highWaterMark:64*1024})){controller.signal.throwIfAborted();await writeReportFrame(r,'Z',chunk as Buffer);}await writeReportFrame(r,'D',{size:output.size,count:output.count});r.end();}else await new Promise<void>((resolve,reject)=>r.download(output.file,'yks-ogrenci-karneleri.zip',error=>error?reject(error):resolve()));
  }else{const bytes=await yksReportPdf(context,input);controller.signal.throwIfAborted();await recheckAuthorization(q);await dealerPermission(q.user!,'canExport');await recheckReportHistory(q,context);const fresh=await reportContext(q,id,false);if(fresh.evaluationId!==context.evaluationId)throw fail('Kaynak sürümü değişti.',409);r.attachment('yks-raporu.pdf').type('application/pdf').send(bytes);}
  await prisma.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'YKS_REPORT_EXPORT',targetType:'YksBatch',targetId:id,summary:JSON.stringify({format:input.format,kind:input.kind,count:selected.length,revision:context.revision})}});
 }catch(error){if(input.progress&&r.headersSent){if(!r.destroyed){await writeReportFrame(r,'E',{error:'Rapor tamamlanamadı. Yetkiyi, güncel sürümü ve bağlantıyı kontrol edin.'});r.end();}}else throw error;}finally{r.removeListener('close',abort);release();if(directory)await fs.promises.rm(directory,{recursive:true,force:true});}
}));
yksRouter.get('/results/:id/source',wrap(async(q,r)=>{const b=await scopedBatch(q,String(q.params.id));await dealerPermission(q.user!,'canExport');const snapshot=b.evaluations[0]?.snapshot as any,format=await resolveYksFormat(prisma,q,snapshot?.format?.id,b.schoolId,snapshot?.format?.revision??1);let bytes:Buffer;try{bytes=Buffer.from(redactOpticalBytes(sourceBytes(b),[format.spec],format.spec.encoding).bytes);}catch{throw fail('Kaynak gizlilik alanları doğrulanamadı; indirme durduruldu.',422);}r.attachment(b.id+'.dat').type('application/octet-stream').send(bytes)}));
for(const save of [false,true])yksRouter.post('/results/:id/'+(save?'re-score':'re-score-preview'),limit,wrap(async(q,r)=>{
 if(!Object.prototype.hasOwnProperty.call(q.body??{},'scoring'))throw fail('Puanlama profilini veya puan hesaplanmaması seçimini açıkça gönderin.');
 const request=z.object({scoring:scoreSelectionSchema,linkedTytEvaluationId:z.string().max(100).nullable().optional(),expectedEvaluationId:z.string().min(1),note:z.string().trim().min(3).max(500),confirm:z.boolean().optional(),review:z.object({expires:z.number().int(),token:z.string().regex(/^[a-p]{64}$/)}).optional()}).strict().parse(q.body);
 const b=await scopedBatch(q,String(q.params.id)),old=b.evaluations[0];if(b.deletedAt||old.id!==request.expectedEvaluationId)throw fail('Sonuç sürümü değişti veya kayıt kaldırıldı.',409);
 const {row:institution,dealer}=await school(q,b.schoolId,'canReevaluate'),exam=await publication(q,b.publicationId);if(dealer&&!regionAllowed(dealer,exam.row.publisherId,institution.city,institution.district))throw regionError();
 if(old.keyRevision.fingerprint!==exam.fingerprint||runtimeStale(old.snapshot,old.formatVersion))throw fail('Netler güncel değil; önce kaynak üzerinden yeniden değerlendirin.',409);
 const fmt=await resolveYksFormat(prisma,q,(old.snapshot as any).format.id,b.schoolId,(old.snapshot as any).format.revision??1);if(fmt.revisionId!==old.formatRevisionId)throw fail('FMT değişti; önce kaynak üzerinden yeniden değerlendirin.',409);
 if(exam.row.examType==='LISE_GENEL'&&(request.scoring||request.linkedTytEvaluationId))throw fail('Genel lise YKS puanı veya TYT bağı kullanamaz.');
 const linkedId=request.linkedTytEvaluationId===undefined?old.linkedTytEvaluationId:request.linkedTytEvaluationId,linkedTyt=await resolveLinkedTyt(prisma,q,linkedId,b.schoolId),profile=await resolveYksScore(prisma,request.scoring,exam.row),snapshot=applyYksScoring(old.snapshot as any,profile,exam.key.questions,linkedTyt),contextHash=hash({old:old.id,linkedId,scoring:request.scoring,note:request.note,engine:'yks-linear-decimal-v1'});
 const proof=(expires:number)=>crypto.createHmac('sha256',env.JWT_SECRET).update(canonicalJson({user:q.user!.id,contextHash,expires})).digest('hex').replace(/[0-9a-f]/g,c=>String.fromCharCode(97+parseInt(c,16)));
 if(!save){const expires=Date.now()+15*60_000;r.json({...snapshot,previousScores:(old.snapshot as any).students.map((s:any)=>({line:s.line,score:s.scoring?.score??null})),review:{expires,token:proof(expires)}});return;}
 if(!request.confirm||!request.review||request.review.expires<Date.now()||request.review.expires>Date.now()+16*60_000||request.review.token!==proof(request.review.expires))throw fail('Güncel puan karşılaştırmasını açıkça onaylayın.',409);
 const result=await prisma.$transaction(async tx=>{
  const {row,dealer}=await school(q,b.schoolId,'canReevaluate',tx,true);if(dealer&&!regionAllowed(dealer,exam.row.publisherId,row.city,row.district))throw regionError();
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'yks-school:'+b.schoolId}))`;await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'high-school-id:'+b.publicationId}))`;
  const current=await scopedBatch(q,b.id,tx),key=await publication(q,b.publicationId,tx);if(current.deletedAt||current.evaluations[0].id!==old.id||key.fingerprint!==exam.fingerprint)throw fail('Sonuç veya cevap anahtarı değişti.',409);
  await resolveYksScore(tx,request.scoring,key.row,true);await resolveYksFormat(tx,q,fmt.id,b.schoolId,fmt.revision,true);await resolveLinkedTyt(tx,q,linkedId,b.schoolId,true);
  const evaluation=await tx.yksEvaluation.create({data:{batchId:b.id,keyRevisionId:old.keyRevisionId,revision:old.revision+1,contextHash,formatVersion:old.formatVersion,formatRevisionId:old.formatRevisionId,linkedTytEvaluationId:linkedId,rules:old.rules as any,snapshot:snapshot as any,scoringProfileRevisionId:profile?.id??null,createdById:q.user!.id}});
  await tx.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'YKS_RESCORE',targetType:'YksEvaluation',targetId:evaluation.id,summary:JSON.stringify({batchId:b.id,revision:evaluation.revision,reviewNoteProvided:!!request.note})}});return {id:b.id,revision:evaluation.revision,reused:false};
 },{maxWait:10000,timeout:30000});r.status(201).json(result);
}));
for(const save of [false,true])yksRouter.post('/results/:id/'+(save?'re-evaluate':'re-evaluate-preview'),limit,wrap(async(q,r)=>{
 const request=z.object({rules:academicRulesSchema,formatId:z.string().max(100).optional(),formatRevision:z.number().int().positive().optional(),profileId:z.string().max(150).optional(),linkedTytEvaluationId:z.string().max(100).nullable().optional(),scoring:scoreSelectionSchema.optional(),expectedEvaluationId:z.string().min(1),confirm:z.boolean().optional(),review:z.object({expires:z.number().int(),token:z.string()}).optional()}).strict().parse(q.body),b=await scopedBatch(q,String(q.params.id));if(b.deletedAt)throw fail('Silinmiş kayıt yeniden değerlendirilemez.',409);
 await school(q,b.schoolId,'canReevaluate');if(b.evaluations[0].id!==request.expectedEvaluationId)throw fail('Sonuç sürümü değişti.',409);if(!request.rules.note.trim())throw fail('Yeniden değerlendirme/düzeltme nedenini yazın.');
 const bytes=sourceBytes(b),input=inputSchema.parse({schoolId:b.schoolId,publicationId:b.publicationId,examType:(b.evaluations[0].keyRevision.metadata as any).examType,formatId:request.formatId??(b.evaluations[0].snapshot as any).format.id,formatRevision:request.formatRevision??(b.evaluations[0].snapshot as any).format.revision??1,profileId:request.profileId??(b.evaluations[0].snapshot as any).profile.id,linkedTytEvaluationId:request.linkedTytEvaluationId===undefined?b.evaluations[0].linkedTytEvaluationId:request.linkedTytEvaluationId,encoding:'auto',rules:request.rules,scoring:Object.prototype.hasOwnProperty.call(q.body,'scoring')?request.scoring:(b.evaluations[0].snapshot as any).scoring?{profileId:(b.evaluations[0].snapshot as any).scoring.profileId,revision:(b.evaluations[0].snapshot as any).scoring.revision}:null}),p=await prepare(q,input,bytes,prisma,b.evaluations[0].snapshot);
 if(!save){const expires=Date.now()+15*60_000;r.json({...p.result,review:{expires,token:reviewToken(q,p.input,p.checksum,p.exam.fingerprint,expires)}});return;}
 if(!request.confirm||!request.review||request.review.expires<Date.now()||request.review.expires>Date.now()+16*60_000||request.review.token!==reviewToken(q,p.input,p.checksum,p.exam.fingerprint,request.review.expires))throw fail('Güncel yeniden değerlendirme önizlemesini onaylayın.',409);
 r.status(201).json(await persist(q,p,bytes,b));
}));
yksRouter.post('/results/:id/deletion',wrap(async(q,r)=>{const input=z.object({confirm:z.literal(true),expectedEvaluationId:z.string().min(1),deleted:z.boolean()}).strict().parse(q.body),b=await scopedBatch(q,String(q.params.id));await school(q,b.schoolId,'canDeleteResult');
 const result=await prisma.$transaction(async tx=>{await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'yks-school:'+b.schoolId}))`;await school(q,b.schoolId,'canDeleteResult',tx,true);const latest=await tx.yksEvaluation.findFirst({where:{batchId:b.id},orderBy:{revision:'desc'}});if(latest?.id!==input.expectedEvaluationId)throw fail('Sonuç sürümü değişti.',409);return tx.yksBatch.update({where:{id:b.id},data:{deletedAt:input.deleted?new Date():null,deletedById:input.deleted?q.user!.id:null},select:{id:true,deletedAt:true}})});r.json(result);
}));

yksRouter.post('/institution-report',limit,wrap(async(q,r)=>{
 const input=z.object({schoolId:z.string().min(1).max(100),sources:z.array(z.object({id:z.string().min(1).max(100),evaluationId:z.string().min(1).max(100)}).strict()).min(1).max(20),format:z.enum(['json','pdf','xlsx']),examType:z.enum(['TYT','AYT','YDT','LISE_GENEL']).optional(),from:z.string().date().optional(),to:z.string().date().optional(),grade:z.string().regex(/^(9|10|11|12|13)$/).optional(),branch:z.string().trim().min(1).max(20).optional()}).strict().parse(q.body);
 if(new Set(input.sources.map(s=>s.id)).size!==input.sources.length)throw fail('Aynı kaynak iki kez seçilemez.');if(input.from&&input.to&&input.from>input.to)throw fail('Tarih aralığını kontrol edin.');await school(q,input.schoolId,null);await dealerPermission(q.user!,'canExport');
 if(q.user!.role==='SCHOOL_ADMIN'){const institution=await prisma.school.findUniqueOrThrow({where:{id:input.schoolId}});if(!institutionAllowed(institution.capabilityOverrides,['viewResults',input.format==='xlsx'?'excel':'pdf']))throw fail('Bu rapor biçimi için yetkiniz yok.',403);}
 const release=acquireCpuLease();try{const contexts:YksReportContext[]=[];let records=0;for(const source of input.sources){const ctx=await reportContext(q,source.id);if(ctx.schoolId!==input.schoolId)throw fail('Kaynak kurum kapsamında bulunamadı.',404);if(ctx.evaluationId!==source.evaluationId)throw fail('Seçilen kaynak sürümü değişti.',409);const batch=await prisma.yksBatch.findUniqueOrThrow({where:{id:source.id},select:{createdAt:true}});const day=batch.createdAt.toLocaleDateString('sv-SE',{timeZone:'Europe/Istanbul'});if(input.from&&day<input.from||input.to&&day>input.to||input.examType&&ctx.examType!==input.examType)throw fail('Kaynak seçilen tür veya kayıt tarihi aralığına uymuyor.');ctx.snapshot={...ctx.snapshot,createdAt:batch.createdAt.toISOString()};records+=ctx.snapshot.students.length;if(records>5000)throw fail('Tek raporda en fazla 5000 kaynak satırı seçin.');contexts.push(ctx);}
 const ids=[...new Set(contexts.flatMap(c=>c.snapshot.students.map((s:any)=>s.studentId).filter(Boolean)))] as string[],identities=await prisma.yksStudent.findMany({where:{id:{in:ids},schoolId:input.schoolId},select:{id:true,schoolId:true,studentNo:true,name:true}}),model=institutionReport(contexts,identities,input);if(!model.observations)throw fail('Seçimde doğrulanmış, değerlendirilmiş öğrenci yok.');const bytes=input.format==='json'?null:input.format==='pdf'?await institutionPdf(model):institutionWorkbook(model);
 await recheckAuthorization(q);await dealerPermission(q.user!,'canExport');for(const source of input.sources){if((await reportContext(q,source.id,false)).evaluationId!==source.evaluationId)throw fail('Rapor hazırlanırken kaynak sürümü değişti.',409);}
 await prisma.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'YKS_INSTITUTION_REPORT',targetType:'School',targetId:input.schoolId,summary:JSON.stringify({sources:input.sources.length,observations:model.observations,format:input.format})}});if(input.format==='json')r.json(model);else r.attachment('kurum-coklu-kaynak.'+input.format).type(input.format==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').send(bytes);
 }finally{release();}
}));
