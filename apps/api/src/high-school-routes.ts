import {highSchoolList} from './high-school-list';
import express from 'express';
import {matchPublisher} from '../lib/publisher-match';
import multer from 'multer';
import crypto from 'node:crypto';
import {Prisma,Role} from '@prisma/client';
import {z} from 'zod';
import {prisma} from './db';
import {requireAuth,requireRole,type AuthenticatedRequest} from './auth';
import {safeWorkbookRead,validateSupportedUpload} from './upload-security';
import {highSchoolKeySchema,highSchoolRows,parseHighSchoolRows,highSchoolSummary,type HighSchoolKey} from '../lib/high-school-key';
import {databaseUnavailable} from './security-errors';
import {safeFilename} from './file-names';

export const highSchoolRouter=express.Router();
const prefix='/api/admin/high-school-answer-keys';
const guards=[requireAuth,requireRole(Role.SUPER_ADMIN)];
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024,files:1,fields:0}});
const wrap=(fn:(q:AuthenticatedRequest,r:express.Response)=>Promise<void>):express.RequestHandler=>async(q,r,n)=>{try{await fn(q as AuthenticatedRequest,r)}catch(e){if(e instanceof z.ZodError){r.status(400).json({error:e.issues.map(x=>x.message).join('; ')});return;}if((e as any).status){r.status((e as any).status).json({error:(e as Error).message});return;}n(e)}};
const conflict=(message:string)=>Object.assign(Error(message),{status:409});
export const matchHighSchoolPublisher=matchPublisher;
export function highSchoolDigest(key:HighSchoolKey,publisherId:string){return crypto.createHash('sha256').update(JSON.stringify({publisherId,metadata:{...key.metadata,examDate:key.metadata.examDate??null,publisherName:undefined},questions:[...key.questions].sort((a,b)=>a.booklet.localeCompare(b.booklet)||a.test.localeCompare(b.test)||a.testNumber-b.testNumber)})).digest('hex');}
const savedKey=(row:any):HighSchoolKey=>highSchoolKeySchema.parse({metadata:{publisherName:row.publisher.name,examName:row.examName,examType:row.examType,gradeLevels:row.gradeLevels,examDate:row.examDate?.toISOString().slice(0,10)??null,language:row.language},questions:row.highSchoolQuestions});
highSchoolRouter.get(prefix,...guards,wrap(async(_q,r)=>{
 if(_q.query.summary==='true'){r.json(await highSchoolList(prisma,_q.query));return;}
 const rows=await prisma.publishedAnswerKey.findMany({where:{educationLevel:'HIGH'},include:{publisher:{select:{id:true,name:true}}},orderBy:[{updatedAt:'desc'},{id:'asc'}]});
 r.json(rows.map(row=>({id:row.id,publisherId:row.publisherId,published:row.published,updatedAt:row.updatedAt,...savedKey(row),...highSchoolSummary(savedKey(row).questions)})));
}));
highSchoolRouter.get(prefix+'/:id',...guards,wrap(async(q,r)=>{const row=await prisma.publishedAnswerKey.findFirst({where:{id:String(q.params.id),educationLevel:'HIGH'},include:{publisher:{select:{id:true,name:true}}}});if(!row){r.status(404).json({error:'Lise cevap anahtarı bulunamadı.'});return;}const key=savedKey(row);r.json({id:row.id,publisherId:row.publisherId,published:row.published,updatedAt:row.updatedAt,...key,...highSchoolSummary(key.questions)});}));
highSchoolRouter.post(prefix+'/preview',...guards,upload.single('file'),wrap(async(q,r)=>{
 if(!q.file||!q.file.originalname.toLowerCase().endsWith('.xlsx')){r.status(400).json({error:'KurumsalSınav lise .xlsx dosyası seçin.'});return;}
 try{
  await validateSupportedUpload(q.file.buffer,q.file.originalname);
  const x=require('xlsx'),book=safeWorkbookRead(q.file.buffer,{type:'buffer',cellFormula:true});
  if(!book.SheetNames.includes('Sorular'))throw Error('Sorular sayfası bulunamadı. Lise şablonunu kullanın.');
  if(book.SheetNames.some((name:string)=>!['Sorular','Kılavuz'].includes(name)))throw Error('Yalnız Sorular ve isteğe bağlı Kılavuz sayfaları desteklenir; bir dosyada tek sınav yükleyin.');
  const sheet=book.Sheets.Sorular;
  if(Object.values(sheet).some((cell:any)=>cell&&typeof cell==='object'&&cell.f))throw Error('Sorular sayfasında formül kullanmayın; yalnız değer yapıştırın.');
  const key=parseHighSchoolRows(x.utils.sheet_to_json(sheet,{header:1,defval:'',raw:true}));
  const publishers=await prisma.publisher.findMany({where:{active:true},select:{id:true,name:true}}),publisherId=matchHighSchoolPublisher(key.metadata.publisherName,publishers);
  r.json({key,publisherId,...highSchoolSummary(key.questions),warnings:publisherId?[]:['Yayınevi tek ve kesin eşleşmedi. Yayınevini elle seçip eşleştirmeyi onaylayın.']});
 }catch(e){if(databaseUnavailable(e))throw e;r.status(400).json({error:e instanceof z.ZodError?e.issues.map(x=>x.message).join('; '):(e as Error).message});}
}));
const saveInput=z.object({key:highSchoolKeySchema,publisherId:z.string().min(1),published:z.boolean(),confirm:z.literal(true),confirmPublisher:z.boolean().default(false),confirmOverwrite:z.boolean().default(false),expectedUpdatedAt:z.string().datetime().optional()}).strict();
for(const method of ['post','put'] as const)highSchoolRouter[method](prefix+(method==='put'?'/:id':''),...guards,wrap(async(q,r)=>{
 const input=saveInput.parse(q.body),id=method==='put'?String(q.params.id):undefined;
 const publisher=await prisma.publisher.findFirst({where:{id:input.publisherId,active:true},select:{id:true,name:true}});
 if(!publisher){r.status(400).json({error:'Etkin yayınevi seçin.'});return;}
 if(matchPublisher(input.key.metadata.publisherName,await prisma.publisher.findMany({where:{active:true},select:{id:true,name:true}}))!==publisher.id&&!input.confirmPublisher){r.status(400).json({error:'Dosyadaki yayınevi farklı. Elle eşleştirmeyi açıkça onaylayın.'});return;}
 const key=highSchoolKeySchema.parse({...input.key,metadata:{...input.key.metadata,publisherName:publisher.name}}),m=key.metadata,digest=highSchoolDigest(key,publisher.id);
 const examDate=m.examDate?new Date(m.examDate):null;
 const result=await prisma.$transaction(async tx=>{
  if(id)await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'high-school-id:'+id}))`;
  // Publisher lock covers name/date/class changes, duplicates and concurrent imports.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'high-school:'+publisher.id}))`;
  const existing=id?await tx.publishedAnswerKey.findFirst({where:{id,educationLevel:'HIGH'}}):null;
  if(id&&!existing)throw Object.assign(Error('Lise sınavı bulunamadı.'),{status:404});
  if(existing&&(!input.confirmOverwrite||input.expectedUpdatedAt!==existing.updatedAt.toISOString()))throw conflict('Güncel kaydı açıp üzerine yazmayı onaylayın.');
  const identical=await tx.publishedAnswerKey.findFirst({where:{highSchoolDigest:digest}});
  if(identical&&identical.id!==id){
   if(id)throw conflict('Bu içerik başka bir sınavda kayıtlı. Mevcut sınavlar otomatik birleştirilemez.');
   return {status:'skipped',id:identical.id};
  }
  // Explicit null means IS NULL, not an omitted Prisma filter. The publisher lock
  // serializes undated identity conflicts just as it does dated imports.
  const duplicate=await tx.publishedAnswerKey.findFirst({where:{educationLevel:'HIGH',publisherId:publisher.id,examName:{equals:m.examName,mode:'insensitive'},examType:m.examType,gradeLevels:{equals:m.gradeLevels},examDate,language:m.language,...(id?{id:{not:id}}:{})}});
  if(duplicate)throw conflict('Aynı kimlikte farklı içerikli sınav var. Mevcut kaydı açıp değişikliği onaylayın.');
  const data={publisherId:publisher.id,educationLevel:'HIGH',grade:0,examType:m.examType,gradeLevels:m.gradeLevels,language:m.language,examName:m.examName,examDate,highSchoolQuestions:key.questions as unknown as Prisma.InputJsonValue,highSchoolDigest:digest,published:input.published,showInEvaluation:false};
  const row=existing?await tx.publishedAnswerKey.update({where:{id:existing.id},data}):await tx.publishedAnswerKey.create({data:{...data,createdByUserId:q.user!.id}});
  return {status:'success',id:row.id};
 },{maxWait:5000,timeout:15000});r.status(result.status==='skipped'?200:id?200:201).json(result);
}));
// Publication is metadata-only: never reparses or replaces question/outcome snapshots.
highSchoolRouter.patch(prefix+'/:id/publication',...guards,wrap(async(q,r)=>{
 const input=z.object({published:z.boolean(),confirm:z.literal(true),expectedUpdatedAt:z.string().datetime()}).strict().parse(q.body),id=String(q.params.id);
 const row=await prisma.$transaction(async tx=>{
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'high-school-id:'+id}))`;
  const current=await tx.publishedAnswerKey.findFirst({where:{id,educationLevel:'HIGH'},select:{id:true,published:true,updatedAt:true,publisher:{select:{active:true}}}});
  if(!current)throw Object.assign(Error('Lise sınavı bulunamadı.'),{status:404});
  if(!current.publisher.active)throw conflict('Yayınevi etkin değil; yayın değiştirilemedi.');
  if(current.updatedAt.toISOString()!==input.expectedUpdatedAt)throw conflict('Kayıt değişti. Güncel listeyi açıp yayın seçimini tekrar onaylayın.');
  return tx.publishedAnswerKey.update({where:{id},data:{published:input.published},select:{id:true,published:true,updatedAt:true}});
 },{maxWait:5000,timeout:15000});r.json(row);
}));
highSchoolRouter.delete(prefix+'/:id',...guards,wrap(async(q,r)=>{
 const input=z.object({confirm:z.literal(true),expectedUpdatedAt:z.string().datetime()}).strict().parse(q.body);
 const deleted=await prisma.publishedAnswerKey.deleteMany({where:{id:String(q.params.id),educationLevel:'HIGH',updatedAt:new Date(input.expectedUpdatedAt),opticalKey:{is:null},files:{none:{}},scheduleEntries:{none:{}},yksRevisions:{none:{}}}});
 if(!deleted.count)throw conflict('Kayıt değişti, bağlı kayıt içeriyor veya bulunamadı. Listeyi yenileyin.');
 r.status(204).end();
}));
for(const admin of [false,true])highSchoolRouter.get((admin?prefix:'/api/high-school-answer-keys')+'/:id/excel',...(admin?guards:[]),wrap(async(q,r)=>{
 const row=await prisma.publishedAnswerKey.findFirst({where:{id:String(q.params.id),educationLevel:'HIGH',...(admin?{}:{published:true,publishedAt:{lte:new Date()},publisher:{active:true}})},include:{publisher:{select:{name:true}}}});
 if(!row){r.status(404).json({error:'Cevap anahtarı bulunamadı.'});return;}
 const x=require('xlsx'),book=x.utils.book_new();x.utils.book_append_sheet(book,x.utils.aoa_to_sheet(highSchoolRows(savedKey(row))),'Sorular');
 r.attachment(safeFilename(row.examName+'.xlsx')).type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').send(x.write(book,{type:'buffer',bookType:'xlsx'}));
}));
