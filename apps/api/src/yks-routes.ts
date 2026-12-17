import express from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {z} from 'zod';
import {Prisma} from '@prisma/client';
import {prisma} from './db';
import {env} from './config';
import {requireAuth,type AuthenticatedRequest} from './auth';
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
import {resolveLinkedTyt} from './yks-linked-tyt';
import {queryYksRows,yksResultQuery} from './yks-result-query';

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
const inputSchema=z.object({schoolId:z.string().min(1).max(100),publicationId:z.string().min(1).max(100),examType:z.enum(['TYT','AYT','YDT']),formatId:z.string().min(1).max(100),formatRevision:z.number().int().positive().default(1),profileId:z.string().min(1).max(150),encoding:z.enum(yksEncodings).default('auto'),rules:academicRulesSchema,scoring:scoreSelectionSchema,linkedTytEvaluationId:z.string().max(100).nullable().default(null)}).strict();
type Input=z.output<typeof inputSchema>;
async function school(q:AuthenticatedRequest,id:string,permission:'canEvaluate'|'canReevaluate'|'canEditResult'|'canDeleteResult'|null,db:any=prisma,lock=false){
 const dealer=permission?await dealerPermission(q.user!,permission,db,lock):null;
 const row=await db.school.findFirst({where:{id,active:true,...schoolScope(q.user!)}});if(!row)throw fail('Kurum bulunamadı.',404);return {row,dealer};
}
async function publication(q:AuthenticatedRequest,id:string,db:any=prisma){
 const row=await db.publishedAnswerKey.findFirst({where:{id,educationLevel:'HIGH',examType:{in:['TYT','AYT','YDT']},...(q.user!.role==='SUPER_ADMIN'?{}:{published:true,publishedAt:{lte:new Date()},publisher:{active:true}})},include:{publisher:{select:{id:true,name:true}}}});
 if(!row)throw fail('Erişilebilir TYT cevap anahtarı bulunamadı.',404);
 const key=highSchoolKeySchema.parse({metadata:{publisherName:row.publisher.name,examName:row.examName,examType:row.examType,gradeLevels:row.gradeLevels,examDate:row.examDate?.toISOString().slice(0,10)??null,language:row.language},questions:row.highSchoolQuestions});
 return {row,key,fingerprint:hash(key)};
}
function reviewToken(q:AuthenticatedRequest,input:Input,checksum:string,fingerprint:string,expires:number){return crypto.createHmac('sha256',env.JWT_SECRET).update(canonicalJson({kind:'yks-review-v1',user:q.user!.id,input,checksum,fingerprint,formatVersion:systemYksFormats.find(f=>f.id===input.formatId)?.version??'custom-'+input.formatRevision,engineVersion:input.formatId===yks129.id?YKS_ENGINE_VERSION:'yks-academic-v1',profileVersion:1,expires})).digest('hex').replace(/[0-9a-f]/g,c=>String.fromCharCode(97+parseInt(c,16)));}
async function prepare(q:AuthenticatedRequest,input:Input,bytes:Buffer,db:any=prisma,provenance?:any){
 const {row:institution,dealer}=await school(q,input.schoolId,'canEvaluate',db);
 const exam=await publication(q,input.publicationId,db);if(dealer&&!regionAllowed(dealer,exam.row.publisherId,institution.city,institution.district))throw regionError();
 const format=await resolveYksFormat(db,q,input.formatId,input.schoolId,input.formatRevision);if(format.spec.status!=='ACTIVE'||exam.row.examType!==input.examType||bindingId(format,input.examType)!==input.profileId||!format.spec.profiles.some(p=>p.examType===input.examType))throw fail('Sınav türü, FMT ve akademik profil açıkça eşleşmeli.');
 let source;try{source=decodeAcademic(bytes,format,input.encoding==='auto'?format.spec.encoding:input.encoding)}catch(e){throw fail((e as Error).message)}
 const profile=await resolveYksScore(db,input.scoring,exam.row),netResult=evaluateAcademic(source,format,exam.key,input.rules),linkedTyt=await resolveLinkedTyt(db,q,input.linkedTytEvaluationId,input.schoolId),result=applyYksScoring(netResult,profile,exam.key.questions,linkedTyt),candidates:ExistingYksStudent[]=await db.yksStudent.findMany({where:{schoolId:input.schoolId}});
 for(const s of result.students){if(s.held)continue;if(!s.studentId&&provenance){const old=provenance.students?.find((v:any)=>v.line===s.line);if(old?.studentId&&['name','studentNo','grade','branch'].every(k=>(old as any)[k]===(s as any)[k]))s.studentId=old.studentId;}const match=matchYksStudent(s,source.rows[s.line-1],candidates);if(match.issue)s.issues.push(match.issue);else if(match.student)s.studentId=match.student.id;}
 const rescored=applyYksScoring(result,profile,exam.key.questions,linkedTyt);result.students=rescored.students;
 result.counts.ready=result.students.filter(s=>!s.held&&!s.issues.length).length;result.counts.pending=result.students.filter(s=>!s.held&&s.issues.length).length;
 const checksum=bytesHash(bytes),canonicalHash=hash(source.rows.map(r=>r.raw)),contextHash=hash({fingerprint:exam.fingerprint,format:format.version,engineVersion:result.engineVersion,profile:result.profile,input});
 return {input,source,result,exam,profile,format,linkedTyt,checksum,canonicalHash,contextHash};
}
function requireSavable(p:Awaited<ReturnType<typeof prepare>>){if(p.result.counts.pending)throw fail('Bekleyen satırları düzeltin veya neden yazarak açıkça bekletin.');if(!p.result.counts.ready)throw fail('Kaydedilebilir öğrenci yok.');if(p.result.counts.warnings&&!p.input.rules.ackWarnings)throw fail('Kaynak/kimlik/kapsam dışı işaret uyarılarını açıkça onaylayın.');}
async function scopedBatch(q:AuthenticatedRequest,id:string,db:any=prisma){const b=await db.yksBatch.findFirst({where:{id,school:schoolScope(q.user!)},include:{evaluations:{orderBy:{revision:'desc'},take:1,include:{keyRevision:true}}}});if(!b)throw fail('YKS sonucu bulunamadı.',404);return b;}
function sourceBytes(b:any){const bytes=openTxt(fs.readFileSync(privateStoragePath(storageRoot(),b.sourcePath)));if(bytes.length!==b.sourceSize||bytesHash(bytes)!==b.sourceChecksum)throw fail('Şifreli kaynak bütünlüğü doğrulanamadı.',409);return bytes;}
async function persist(q:AuthenticatedRequest,p:Awaited<ReturnType<typeof prepare>>,bytes:Buffer,previous?:any){
 requireSavable(p);let createdPath='';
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
   const match=matchYksStudent(s,p.source.rows[s.line-1],candidates);if(match.issue)throw fail(`Satır ${s.line}: ${match.issue}`,409);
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
yksRouter.get('/exams',wrap(async(q,r)=>{const items=await prisma.publishedAnswerKey.findMany({where:{educationLevel:'HIGH',examType:q.query.examType?z.enum(['TYT','AYT','YDT']).parse(q.query.examType):{in:['TYT','AYT','YDT']},...(q.user!.role==='SUPER_ADMIN'?{}:{published:true,publishedAt:{lte:new Date()},publisher:{active:true}})},select:{id:true,examType:true,examName:true,publisherId:true,gradeLevels:true,examDate:true,publisher:{select:{id:true,name:true}}},orderBy:[{publisher:{name:'asc'}},{examName:'asc'}]});r.json(items)}));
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
yksRouter.get('/results',wrap(async(q,r)=>{const schoolId=typeof q.query.schoolId==='string'?q.query.schoolId:undefined;if(schoolId)await school(q,schoolId,null);
 const rows=await prisma.yksBatch.findMany({where:{school:schoolScope(q.user!),...(schoolId?{schoolId}:{}),...(q.query.examType?{evaluations:{some:{keyRevision:{metadata:{path:['examType'],equals:z.enum(['TYT','AYT','YDT']).parse(q.query.examType)}}}}}:{}),...(q.query.deleted==='true'?{deletedAt:{not:null}}:{deletedAt:null})},select:{id:true,schoolId:true,createdAt:true,deletedAt:true,school:{select:{name:true}},evaluations:{orderBy:{revision:'desc'},take:1,select:{id:true,revision:true,createdAt:true,keyRevision:{select:{metadata:true,fingerprint:true}}}}},orderBy:[{createdAt:'desc'},{id:'asc'}],take:q.query.pageSize?Number(z.enum(['25','50','100']).parse(q.query.pageSize)):200,...(q.query.pageSize?{skip:(z.coerce.number().int().min(1).max(1000000).default(1).parse(q.query.page)-1)*Number(q.query.pageSize)}:{})});if(q.query.pageSize){const total=await prisma.yksBatch.count({where:{school:schoolScope(q.user!),...(schoolId?{schoolId}:{}),...(q.query.examType?{evaluations:{some:{keyRevision:{metadata:{path:['examType'],equals:z.enum(['TYT','AYT','YDT']).parse(q.query.examType)}}}}}:{}),...(q.query.deleted==='true'?{deletedAt:{not:null}}:{deletedAt:null})}});r.json({items:rows,total,page:Number(q.query.page??1),pageSize:Number(q.query.pageSize)})}else r.json(rows)}));
yksRouter.get('/results/:id',wrap(async(q,r)=>{const b=await scopedBatch(q,String(q.params.id));const current=await prisma.publishedAnswerKey.findFirst({where:{id:b.publicationId,educationLevel:'HIGH'},include:{publisher:{select:{name:true}}}});let currentHash='';if(current)currentHash=hash({metadata:{publisherName:current.publisher.name,examName:current.examName,examType:current.examType,gradeLevels:current.gradeLevels,examDate:current.examDate?.toISOString().slice(0,10)??null,language:current.language},questions:current.highSchoolQuestions});
 const history=await prisma.yksEvaluation.findMany({where:{batchId:b.id},select:{id:true,revision:true,createdAt:true,keyRevisionId:true},orderBy:{revision:'desc'}});const requested=typeof q.query.revision==='string'?Number(q.query.revision):undefined;
 const e=requested?await prisma.yksEvaluation.findFirst({where:{batchId:b.id,revision:requested},include:{keyRevision:true}}):b.evaluations[0];if(!e)throw fail('Sonuç sürümü bulunamadı.',404);
 const fmt=e.formatRevisionId?await prisma.yksFormatRevision.findUnique({where:{id:e.formatRevisionId},include:{format:true}}):null;const formatStale=!!fmt&&fmt.revision!==fmt.format.currentRevision;let linkStale=false;if(e.linkedTytEvaluationId)try{await resolveLinkedTyt(prisma,q,e.linkedTytEvaluationId,b.schoolId)}catch{linkStale=true;}
 const scoringProfile=e.scoringProfileRevisionId?await prisma.yksScoreProfileRevision.findUnique({where:{id:e.scoringProfileRevisionId},include:{profile:true}}):null;const scoreStale=!!scoringProfile&&(scoringProfile.revision!==scoringProfile.profile.currentRevision||(e.snapshot as any).scoring?.engineVersion!=='yks-linear-decimal-v1');
 r.json({id:b.id,schoolId:b.schoolId,publicationId:b.publicationId,deletedAt:b.deletedAt,revision:e.revision,evaluationId:e.id,isLatest:e.id===b.evaluations[0]?.id,scoreStale,stale:scoreStale||e.keyRevision.fingerprint!==currentHash||runtimeStale(e.snapshot,e.formatVersion)||formatStale||linkStale,history,metadata:e.keyRevision.metadata,sourceChecksum:b.sourceChecksum,sourceSize:b.sourceSize,snapshot:e.snapshot});
}));
yksRouter.get('/results/:id/source',wrap(async(q,r)=>{const b=await scopedBatch(q,String(q.params.id));await dealerPermission(q.user!,'canExport');r.attachment(b.id+'.dat').type('application/octet-stream').send(sourceBytes(b))}));
for(const save of [false,true])yksRouter.post('/results/:id/'+(save?'re-score':'re-score-preview'),limit,wrap(async(q,r)=>{
 if(!Object.prototype.hasOwnProperty.call(q.body??{},'scoring'))throw fail('Puanlama profilini veya puan hesaplanmaması seçimini açıkça gönderin.');
 const request=z.object({scoring:scoreSelectionSchema,linkedTytEvaluationId:z.string().max(100).nullable().optional(),expectedEvaluationId:z.string().min(1),note:z.string().trim().min(3).max(500),confirm:z.boolean().optional(),review:z.object({expires:z.number().int(),token:z.string().regex(/^[a-p]{64}$/)}).optional()}).strict().parse(q.body);
 const b=await scopedBatch(q,String(q.params.id)),old=b.evaluations[0];if(b.deletedAt||old.id!==request.expectedEvaluationId)throw fail('Sonuç sürümü değişti veya kayıt kaldırıldı.',409);
 const {row:institution,dealer}=await school(q,b.schoolId,'canReevaluate'),exam=await publication(q,b.publicationId);if(dealer&&!regionAllowed(dealer,exam.row.publisherId,institution.city,institution.district))throw regionError();
 if(old.keyRevision.fingerprint!==exam.fingerprint||runtimeStale(old.snapshot,old.formatVersion))throw fail('Netler güncel değil; önce kaynak üzerinden yeniden değerlendirin.',409);
 const fmt=await resolveYksFormat(prisma,q,(old.snapshot as any).format.id,b.schoolId,(old.snapshot as any).format.revision??1);if(fmt.revisionId!==old.formatRevisionId)throw fail('FMT değişti; önce kaynak üzerinden yeniden değerlendirin.',409);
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
  await tx.auditLog.create({data:{actorUserId:q.user!.id,actorName:q.user!.id,action:'YKS_RESCORE',targetType:'YksEvaluation',targetId:evaluation.id,summary:JSON.stringify({batchId:b.id,revision:evaluation.revision,note:request.note})}});return {id:b.id,revision:evaluation.revision,reused:false};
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
