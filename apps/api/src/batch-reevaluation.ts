import fs from 'node:fs';
import path from 'node:path';
import {opticalQuestionsSchema} from './optical-core';
import {scoringRevision} from '../lib/scoring-revision';
import {recordKeyRevision} from './key-revision';
import {createAnswerKeyPdf} from './answer-key-pdf';
import express from 'express';
import crypto from 'node:crypto';
import {z} from 'zod';
import {Prisma} from '@prisma/client';
import {prisma} from './db';
import {env} from './config';
import type {AuthenticatedRequest} from './auth';
import {schoolScope,dealerPermission,activity} from './dealer-policy';
import {withResultSnapshots,writeResultSnapshot} from './result-snapshot-storage';
import {isDeleted,snapshotFingerprint} from './result-data';
import {keyFingerprint,reviewSnapshot,scoreChanges,type Snapshot} from './optical-review';
import {cpuJob} from './cpu-jobs';
import {attachResultPortals} from './automatic-portals';
import {carryReaderGrants} from './reader-grants';
import {evaluationPublicationWhere,evaluationQuestions} from './optical-catalog';
import {exportDigest} from './export-core';
import {SecurityError} from './security-errors';
const inputSchema=z.object({keyId:z.string().min(1).max(100),schoolId:z.string().min(1).max(100).optional(),dealerId:z.string().min(1).max(100).optional()}).strict();
const scoringSchema=z.object({questions:opticalQuestionsSchema,penalty:z.union([z.literal(0),z.literal(3),z.literal(4)])}).strict();
const rank=(s:Snapshot,id:string)=>{const row=s.summary.find(r=>r.id===id);return row?.score==null?null:1+s.summary.filter(r=>r.score!==null&&r.score>row.score!).length};
const sign=(proof:unknown)=>crypto.createHmac('sha256',env.JWT_SECRET).update('batch-reevaluate:'+JSON.stringify(proof)).digest('hex');
export const batchReevaluationRouter=express.Router();
async function load(db:Prisma.TransactionClient,q:AuthenticatedRequest,input:z.infer<typeof inputSchema>,scoring?:z.infer<typeof scoringSchema>){
 const key=await db.opticalKey.findFirst({where:{id:input.keyId,publication:evaluationPublicationWhere},include:{publication:{select:{id:true,examName:true,grade:true,publisher:{select:{name:true}}}}}});if(!key)throw new SecurityError(404,'Değerlendirme anahtarı bulunamadı.');
 const sourceFingerprint=keyFingerprint(key.questions,key.penalty);
 if(scoring&&(q.user!.role!=='SUPER_ADMIN'||input.schoolId||input.dealerId))throw new SecurityError(403,'Sınav katsayıları yalnız yönetici tarafından tüm kurumlar kapsamında değiştirilebilir. Kurum/bayi filtresini kaldırın.');
 const effective=scoring?{...key,questions:scoringRevision(key.questions,scoring.questions,key.publication?.grade??0),penalty:scoring.penalty}:key;
 const school:Prisma.SchoolWhereInput={AND:[schoolScope(q.user!),...(scoring?[]:[{active:true}]),...(input.schoolId?[{id:input.schoolId}]:[]),...(input.dealerId?[{dealerId:input.dealerId}]:[])]};
 const metadata=await db.opticalResult.findMany({where:{keyId:key.id,nextRevision:null,school},omit:{snapshot:true},include:{txtUses:{select:{fileId:true}},txtFiles:{select:{id:true}}},orderBy:{id:'asc'},take:101});
 if(metadata.length>100)throw new SecurityError(400,scoring?'Katsayı değişimi tek transaction içinde en fazla 100 yüklemeyi kapsar. Bu sınav için kontrollü yönetici incelemesi gerekli.':'En fazla 100 sonuç yüklemesi için kapsamı kurum veya bayiyle daraltın.');
 const rows=(await withResultSnapshots(db,metadata)).filter(row=>!isDeleted(row.snapshot)),fingerprint=keyFingerprint(effective.questions,effective.penalty),pending=rows.filter(row=>snapshotFingerprint(row.snapshot)!==fingerprint);
 if(pending.reduce((n,row)=>n+row.snapshot.data.students.length,0)>5000)throw new SecurityError(400,scoring?'Katsayı değişimi tek transaction içinde en fazla 5.000 öğrenci kaydını kapsar. Bu sınav için kontrollü yönetici incelemesi gerekli.':'Bir işlemde en fazla 5.000 öğrenci kaydı için kurum kapsamını daraltın.');
 return {key,effective,rows,pending,fingerprint,sourceFingerprint,digest:exportDigest({input,fingerprint,sourceFingerprint,rows:rows.map(row=>({id:row.id,revision:row.revision,snapshot:row.snapshot}))})};
}
for(const preview of [true,false])batchReevaluationRouter.post(`/re-evaluate-batch${preview?'/preview':''}`,async(q:AuthenticatedRequest,r,n)=>{let generatedPath:string|undefined,committed=false;try{
 const body=z.object({scope:inputSchema,scoring:scoringSchema.optional(),token:z.string().length(64).optional(),expires:z.number().finite().int().safe().optional(),confirmation:z.string().optional()}).strict().parse(q.body);
 if(body.scoring&&q.user!.role!=='SUPER_ADMIN')throw new SecurityError(403,'Yeni katsayılarla yeniden puanlama yalnız yöneticiye açıktır.');
 await dealerPermission(q.user!,'canReevaluate');
 const state=await prisma.$transaction(tx=>load(tx,q,body.scope,body.scoring),{isolationLevel:Prisma.TransactionIsolationLevel.RepeatableRead,timeout:30000});
 const proof={actor:q.user!.id,scope:body.scope,digest:state.digest,expires:preview?Date.now()+15*60000:body.expires??0};
 if(!preview&&(body.confirmation!=='ONAYLA'||!body.expires||body.expires<Date.now()||!body.token||!crypto.timingSafeEqual(Buffer.from(sign(proof)),Buffer.from(body.token))))throw new SecurityError(409,'ONAYLA yazın; kapsam önizlemesini yenileyin.');
 const prepared:Array<{old:typeof state.pending[number];next:Snapshot}>=[],errors:string[]=[];
 for(const row of state.pending){try{
  const next=await cpuJob<Snapshot>({kind:'reevaluate',snapshot:row.snapshot,questions:evaluationQuestions(state.effective.questions),penalty:state.effective.penalty});next.keyName=state.key.publication?.examName??state.key.name;
  const checks=reviewSnapshot(next);if(checks.blockers.length)throw Error(checks.blockers.join(' '));prepared.push({old:row,next});
 }catch{errors.push(`${row.id}: kaynak soru/kitapçık verisi uyumsuz veya hesaplama tamamlanamadı. Özgün TXT ve anahtarı kontrol edin.`);}}
 const sourceTxtCount=new Set(state.pending.flatMap(row=>[...row.txtUses.map(t=>t.fileId),...row.txtFiles.map(t=>t.id)])).size;
 if(preview){r.json({scoringChange:!!body.scoring,...(body.scoring?{scoringBefore:{questions:state.key.questions,penalty:state.key.penalty},scoringAfter:{questions:state.effective.questions,penalty:state.effective.penalty}}:{}),keyName:state.key.publication?.examName??state.key.name,currentFingerprint:state.fingerprint,previousFingerprints:[...new Set(state.pending.map(row=>snapshotFingerprint(row.snapshot)))],resultCount:state.pending.length,studentRecordCount:state.pending.reduce((n,row)=>n+row.snapshot.data.students.length,0),schoolCount:new Set(state.pending.map(row=>row.schoolId)).size,sourceTxtCount,scoreChanges:prepared.map(({old,next})=>({resultId:old.id,schoolId:old.schoolId,revision:old.revision,nextRevision:old.revision+1,changes:scoreChanges(old.snapshot,next).map(change=>({...change,beforeRank:rank(old.snapshot,change.id),afterRank:rank(next,change.id)}))})),ready:prepared.length,alreadyCurrent:state.rows.length-state.pending.length,errors,expires:proof.expires,token:sign(proof)});return;}
 if(errors.length)throw new SecurityError(422,'Uyumsuz kayıtlar var. Hiçbir sonuç kaydedilmedi; önizlemeyi inceleyin.');
 const publication=state.key.publication;
 const answerPdf=body.scoring&&state.fingerprint!==state.sourceFingerprint&&publication?await createAnswerKeyPdf(evaluationQuestions(state.effective.questions),{examName:publication.examName,grade:publication.grade,publisherName:publication.publisher?.name??state.key.name}):null;
 const saved=await prisma.$transaction(async tx=>{
  await dealerPermission(q.user!,'canReevaluate',tx,true);const current=await load(tx,q,body.scope,body.scoring);if(current.digest!==state.digest)throw new SecurityError(409,'Sonuç veya anahtar değişti; kapsamı yeniden önizleyin.');
  if(body.scoring&&state.fingerprint!==state.sourceFingerprint){
   await recordKeyRevision(tx,current.key,{questions:state.effective.questions,penalty:state.effective.penalty},q.user!.id,'Yeniden puanlama önizlemesi onaylandı; anahtar ve sonuçlar birlikte kaydedildi.');
   await tx.opticalKey.update({where:{id:current.key.id},data:{questions:state.effective.questions as Prisma.InputJsonValue,penalty:state.effective.penalty}});
   if(answerPdf&&publication?.id){const directory=path.resolve(env.STORAGE_DIR,'answer-keys',publication.id);fs.mkdirSync(directory,{recursive:true,mode:0o700});const storedFileName=crypto.randomUUID()+'.generated-answer.pdf';generatedPath=path.join(directory,storedFileName);fs.writeFileSync(generatedPath,answerPdf,{mode:0o600});await tx.answerKeyFile.create({data:{answerKeyId:publication.id,category:'ANSWER_KEY',generated:true,originalFileName:'Onaylı Cevap Anahtarı.pdf',storedFileName,mimeType:'application/pdf',size:answerPdf.length,storagePath:generatedPath}});}
  }
  const ids:string[]=[];
  for(const {old,next}of prepared){const created=await tx.opticalResult.create({data:{academicYear:old.academicYear,schoolId:old.schoolId,keyId:old.keyId,templateId:old.templateId,createdById:q.user!.id,filename:old.filename,seriesId:old.seriesId,revision:old.revision+1,supersedesId:old.id,uploadChecksum:old.uploadChecksum,studentPublished:false,snapshot:{}}});await writeResultSnapshot(tx,created.id,JSON.stringify(next));await carryReaderGrants(tx,old,created.id,next.data);await attachResultPortals(tx,created,next);const fileIds=[...new Set([...old.txtUses.map(t=>t.fileId),...old.txtFiles.map(t=>t.id)])];if(fileIds.length)await tx.opticalTxtUse.createMany({data:fileIds.map(fileId=>({fileId,resultId:created.id})),skipDuplicates:true});await tx.opticalResult.update({where:{id:old.id},data:{studentPublished:false}});ids.push(created.id);}
  await activity(tx,q.user!,'REEVALUATE',{keyId:state.key.id,studentCount:prepared.reduce((n,row)=>n+row.next.data.students.length,0)});return ids;
 },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable,timeout:60000});
 committed=true;
 r.json({successCount:saved.length,failedCount:0,alreadyCurrent:state.rows.length-state.pending.length,resultIds:saved,note:'Kapsamdaki yeni revizyonlar tek transaction ile kaydedildi. Öğrenci yayını ayrıca kontrol edilip açılmalıdır. PDF’ler talep edildiğinde üretilir.'});
 }catch(e){if(e instanceof z.ZodError){r.status(400).json({error:'Yeniden değerlendirme kapsamı veya onayı geçersiz.'});return;}n(e);}finally{if(generatedPath&&!committed)fs.rmSync(generatedPath,{force:true});}});
