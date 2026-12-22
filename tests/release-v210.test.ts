import {read7108WithNumbers} from './synthetic-optical-identity';
import './test-environment';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {withoutUnnecessaryIdentifiers,rejectUnnecessaryIdentifiers} from '../apps/api/src/data-minimization';
import {privacyDeadlineState,retentionDraft} from '../apps/api/lib/privacy-requests';
import {privacyRouter} from '../apps/api/src/privacy-center';
import {prisma} from '../apps/api/src/db';
import {institutionRequest,institutionSectionAllowed} from '../apps/api/lib/institution-capabilities';
import {demoYks,demoHistory} from '../apps/web/lib/demo-data';
import {academicDevelopment} from '../apps/api/lib/academic-development';
import {yksStudentReport,yksReportPdf,type YksReportContext} from '../apps/api/src/yks-report';
import {yksReportZip} from '../apps/api/src/yks-report-zip';
import {requestCapabilities} from '../apps/api/lib/dealer-capabilities';
import {mergeStudentData} from '../apps/api/src/result-data';
import jwt from 'jsonwebtoken';
import {env} from '../apps/api/src/config';
import {credentialVersion,requireAuth,recheckAuthorization} from '../apps/api/src/auth';
import {examDateBounds} from '../apps/api/lib/exam-date-filter';
import {highSchoolList} from '../apps/api/src/high-school-list';
import {searchCatalog} from '../apps/api/src/catalog-search';
const context=(kind:'TYT'|'AYT'='TYT'):YksReportContext=>{const d=demoYks(kind);return {schoolId:'demo-school',schoolName:'Sentetik Kurum',examName:d.key.metadata.examName,examType:kind,examDate:d.key.metadata.examDate,revision:1,evaluationId:'synthetic-evaluation',snapshot:d.snapshot,questions:d.key.questions,sourceRows:d.source.rows,history:demoHistory(kind),demo:true};};
async function invoke(method:string,route:string,q:any){const handler=(privacyRouter as any).stack.find((l:any)=>l.route?.path===route&&l.route.methods[method]).route.stack.at(-1).handle;let value:any,status=200;const r:any={status(v:number){status=v;return this},json(v:any){value=v},attachment(){return this},type(){return this},send(v:any){value=v}};await handler(q,r,(e:any)=>{if(e)throw e});return {value,status};}
test('v210 JSON minimization excludes scalar legacy identifiers while preserving FMT positions, zeroes and dates',()=>{
 const input={phone:'old',studentNo:'00007',createdAt:new Date(0),students:[{name:'Sentetik',identityHash:'old',identityEncrypted:'old',unverifiedIdentityHash:'old',identityOrPhone:'old'}],fields:{phone:{start:15,length:11}}};
 const output=withoutUnnecessaryIdentifiers(input);assert.equal((output as any).phone,undefined);assert.equal(output.studentNo,'00007');assert(output.createdAt instanceof Date);assert.deepEqual(output.fields.phone,{start:15,length:11});assert.deepEqual(output.students,[{name:'Sentetik'}]);assert.equal(input.phone,'old');
});
test('v210 identifier input guard rejects named phone/TC fields before writes, accepts coordinate definitions',()=>{
 for(const body of [{phone:'unnecessary'},{nested:{tcNo:'unnecessary'}},{items:[{identityHash:'unnecessary'}]}]){let next=false,status=0;rejectUnnecessaryIdentifiers({method:'POST',body} as any,{status(n:number){status=n;return this},json(){}} as any,()=>{next=true});assert.equal(status,400);assert.equal(next,false);}
 let next=false;rejectUnnecessaryIdentifiers({method:'POST',body:{layout:{fields:{phone:{start:10,length:11}}}}} as any,{} as any,()=>{next=true});assert(next);
});
test('v210 privacy deadline warns in final three days and after expiry; resolved requests stop warning',()=>{
 const created='2026-12-01T12:00:00Z';assert.equal(privacyDeadlineState(created,'SENT',new Date('2026-12-28T12:00:00Z')).warning,true);assert.equal(privacyDeadlineState(created,'SENT',new Date('2026-12-20')).warning,false);assert.equal(privacyDeadlineState(created,'IN_PROGRESS',new Date('2027-01-01')).overdue,true);assert.equal(privacyDeadlineState(created,'RESOLVED',new Date('2027-01-01')).warning,false);const policy=retentionDraft();assert.equal(policy.automaticDestruction,false);assert(policy.policies.every(p=>p.retentionDays===null&&!p.approved));
});
test('v210 institution policy exposes privacy center but keeps separate PDF/Excel permissions',()=>{
 assert(institutionSectionAllowed('privacy-center',{}));assert.deepEqual(institutionRequest('GET','/api/privacy/students/export'),['students','viewResults','excel']);assert.deepEqual(institutionRequest('GET','/api/yks/results/own/report'),['viewResults','report','pdf']);assert.equal(institutionRequest('GET','/api/yks/results/own/source'),null);assert(requestCapabilities('GET','/api/yks/results/own/report').includes('results.download'));assert(requestCapabilities('GET','/api/privacy/students/export').includes('results.download'));
});
test('v210 privacy student listing cannot override the institution identity with a supplied school ID',async()=>{
 const old=prisma.school.findFirst;let query:any;prisma.school.findFirst=(async(q:any)=>{query=q;return null}) as any;
 try{await assert.rejects(()=>invoke('get','/api/privacy/students',{user:{id:'manager',role:'SCHOOL_ADMIN',schoolId:'own'},query:{schoolId:'foreign'}}),/Yetkili kurum/);assert.deepEqual(query.where.AND,[{id:'foreign',active:true},{AND:[{id:'own'}]}]);assert.equal(query.select.name,true);}finally{prisma.school.findFirst=old;}
});
test('v210 privacy dry-run counts scoped records without deletion, snapshot reads or personal audit content',async()=>{
 const undo:(()=>void)[]=[],queries:any[]=[],audit:any[]=[];const stub=(obj:any,k:string,fn:any)=>{const old=obj[k];obj[k]=fn;undo.push(()=>obj[k]=old)};
 stub(prisma.school,'findFirst',async()=>({id:'own',name:'Demo'}));for(const model of ['opticalResult','yksBatch','studentEnrollment','studentPortal','uploadBatch'])stub((prisma as any)[model],'count',async(q:any)=>{queries.push(q);return 3;});stub(prisma.auditLog,'create',async(q:any)=>{audit.push(q);return{}});
 try{const result=await invoke('post','/api/privacy/retention/dry-run',{user:{id:'admin',role:'SUPER_ADMIN'},body:{schoolId:'own'}});assert.equal(result.value.deleted,0);assert.equal(result.value.eligibleForDestruction,null);assert.equal(queries.length,5);assert(queries.every(q=>q.where.schoolId==='own'));assert.equal(audit.length,1);assert.equal(audit[0].data.action,'PRIVACY_RETENTION_PREVIEW');}finally{undo.reverse().forEach(fn=>fn())}
});
test('v210 privacy request details are owner scoped and non-admin cannot open the global inbox',async()=>{
 const old=prisma.supportTicket.findFirst;let query:any;prisma.supportTicket.findFirst=(async(q:any)=>{query=q;return null}) as any;
 try{await assert.rejects(()=>invoke('get','/api/privacy/requests/:id',{user:{id:'owner',role:'MEMBER'},params:{id:'other-request'}}),/Başvuru bulunamadı/);assert.equal(query.where.userId,'owner');assert.equal(query.where.id,'other-request');assert.equal(query.where.category,'Kişisel Veriler ve Gizlilik');await assert.rejects(()=>invoke('get','/api/privacy/requests',{user:{id:'school',role:'SCHOOL_ADMIN'},query:{inbox:'true'}}),/Sistem yöneticisi/);}finally{prisma.supportTicket.findFirst=old;}
});
test('v210 privacy request text stays in its private ticket and never enters the audit summary',async()=>{
 const old=[prisma.supportTicket.create,prisma.auditLog.create];let ticket:any,audit:any;
 prisma.supportTicket.create=(async(q:any)=>{ticket=q;return{id:'request',number:1,status:'SENT',createdAt:new Date('2026-12-01')}}) as any;prisma.auditLog.create=(async(q:any)=>{audit=q;return{}}) as any;
 try{const result=await invoke('post','/api/privacy/requests',{user:{id:'member',role:'MEMBER'},body:{kind:'Bilgi alma',message:'PRIVATE-TICKET-SENTINEL-ONLY'}});assert.equal(result.status,201);assert.equal(ticket.data.description,'PRIVATE-TICKET-SENTINEL-ONLY');assert(!JSON.stringify(audit).includes('PRIVATE-TICKET-SENTINEL-ONLY'));assert.equal(result.value.deadlineAt,'2026-12-31T00:00:00.000Z');}finally{[prisma.supportTicket.create,prisma.auditLog.create]=old as any;}
});
test('v210 TYT/AYT report answer totals match the scoring engines and cohort ranks use actual records',()=>{
 for(const type of ['TYT','AYT'] as const){const ctx=context(type),r=yksStudentReport(ctx,1);assert.equal(r.answers.length,r.student.total.capacity);for(const [state,key]of [['Doğru','correct'],['Yanlış','wrong'],['Boş','blank'],['İptal','cancelled']] as const)assert.equal(r.answers.filter(q=>q.state===state).length,r.student.total[key]);assert.equal(r.school.count,24);assert.equal(r.classroom.count,12);assert.equal(r.school.rank,1+ctx.snapshot.students.filter((s:any)=>s.total.net>r.student.total.net+1e-8).length);assert.equal(r.history.exams.length,5);assert(r.outcomes.length>0);assert.equal(r.linkedTyt,null);}
 const linked=context('AYT'),person=linked.snapshot.students[0];person.studentId='verified-id';const source=structuredClone(person);linked.linkedTyt={id:'selected-tyt',snapshot:{students:[source]}};assert(yksStudentReport(linked,1).linkedTyt);source.name='Başka Öğrenci';assert.equal(yksStudentReport(linked,1).linkedTyt,null);source.name=person.name;source.studentNo=person.studentNo.replace(/^0+/,'');assert.equal(yksStudentReport(linked,1).linkedTyt,null);
 const missing=context();missing.questions=missing.questions.map(q=>({...q,outcomeCode:'',outcomeName:'',topic:''}));assert.equal(yksStudentReport(missing,1).outcomes.length,0);
});
test('v210 academic development supports 3/5/10 and excludes different exam structures',()=>{
 const rows=demoHistory('TYT'),other=structuredClone(rows[0]);other.id='different';other.date='2026-12-05';other.student.tests.Türkçe.capacity=39;
 for(const limit of [3,5,10] as const){const result=academicDevelopment([...rows,other],limit);assert.equal(result.exams.length,limit);assert(!result.exams.some(e=>e.id==='different'));assert(result.lessons.every(l=>l.netChange===null||Number.isFinite(l.netChange)));}
});
test('v210 generated PDF has Turkish text, A4 content pages and no footer-only blank pages or legacy identifiers',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'ks-v210-pdf-'));try{const ctx=context();ctx.snapshot.students[0].identityEncrypted='LEGACY-PRIVATE-SENTINEL';const file=path.join(root,'report.pdf'),bytes=await yksReportPdf(ctx,{kind:'cards',line:1});await fs.writeFile(file,bytes);assert.equal(bytes.subarray(0,5).toString(),'%PDF-');const {readPdfText}=require('../apps/api/lib/pdf-text.cjs'),pages=await readPdfText(bytes),text=pages.flat().map((v:any)=>v.text).join(' ');assert(pages.length>=2&&pages.length<=12);assert(pages.every((p:any[])=>p.map(v=>v.text).join(' ').includes('KURUMSAL SINAV')));assert(text.includes('Demo Öğrenci 01'));assert(text.includes('00001'));assert(!text.includes('LEGACY-PRIVATE-SENTINEL'));assert(text.includes('Sentetik örnek kazanım'));assert(text.includes('94,5'));assert(bytes.toString('latin1').includes('/MediaBox [0 0 595.28 841.89]'));}finally{await fs.rm(root,{recursive:true,force:true})}
});
test('v210 ZIP generation is sequential, bounded and removes temporary data on cancellation',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'ks-v210-zip-'));try{const ctx=context(),abort=new AbortController();abort.abort();await assert.rejects(()=>yksReportZip(ctx,root,[1,2],abort.signal));assert.deepEqual(await fs.readdir(root),[]);await assert.rejects(()=>yksReportZip(ctx,root,Array.from({length:251},(_,i)=>i+1)),/250/);const progress:number[]=[],output=await yksReportZip(ctx,root,[1,2],undefined,async done=>{progress.push(done)});assert.deepEqual(progress,[1,2]);assert.equal(output.count,2);assert.equal((await fs.readFile(output.file)).readUInt32LE(0),0x04034b50);assert.equal((await fs.stat(output.file)).mode&0o777,0o600);await fs.rm(output.directory,{recursive:true});assert.deepEqual(await fs.readdir(root),[]);}finally{await fs.rm(root,{recursive:true,force:true})}
});
test('v210 later result revisions cannot persist legacy identity fields copied from old snapshots',async()=>{
 const {parseOptical,layout7108}=await import('../apps/api/src/optical-core');const raw=read7108WithNumbers('tests/fixtures/7108-anonymous.txt','utf8'),data=parseOptical(raw,layout7108,[{lesson:'TÜRKÇE',number:1,answer:'A',weight:null,positions:{A:1,B:1}}],'Demo',{allowMismatch:true});data.students[0].identityHash='legacy';data.students[0].identityEncrypted='legacy';const result=mergeStudentData(data,{...data,students:[],lineCount:0});assert.equal(result.students[0].identityHash,undefined);assert.equal(result.students[0].identityEncrypted,undefined);assert.equal(data.students[0].identityHash,'legacy');
});
test('v210 a session revoked during a long report cannot reuse the initial request authorization cache',async()=>{
 const original=prisma.authSession.findUnique,version=credentialVersion('synthetic-password'),user={id:'report-owner',role:'DEALER',active:true,passwordHash:'synthetic-password',twoFactorEnabled:false,dealerId:'dealer',dealer:{active:true}},session={id:'long-report-session',userId:user.id,user,role:user.role,credentialVersion:version,expiresAt:new Date(Date.now()+60000),revokedAt:null as Date|null};let reads=0;
 prisma.authSession.findUnique=(async()=>{reads++;return session}) as any;
 const token=jwt.sign({role:user.role,credentialVersion:version},env.JWT_SECRET,{subject:user.id,jwtid:session.id,expiresIn:'1m'}),q:any={method:'GET',originalUrl:'/api/yks/results/own/report',query:{},header:()=>`Bearer ${token}`},r:any={locals:{},status(){return this},json(){}};
 try{let allowed=false;await requireAuth(q,r,()=>{allowed=true});assert(allowed);assert.equal(reads,1);await requireAuth(q,r,()=>{});assert.equal(reads,1);session.revokedAt=new Date();await assert.rejects(()=>recheckAuthorization(q),e=>(e as any).status===401);assert.equal(reads,2);prisma.authSession.findUnique=(async()=>{throw Error('synthetic-session-store-down')}) as any;await assert.rejects(()=>recheckAuthorization(q),/synthetic-session-store-down/);}finally{prisma.authSession.findUnique=original;}
});
test('v210 catalog dates use real inclusive calendar dates without assigning dates to undated exams',async()=>{
 const dates=examDateBounds({dateFrom:'2026-12-01',dateTo:'2026-12-06'});assert.equal(dates.from?.toISOString(),'2026-12-01T00:00:00.000Z');assert.equal(dates.to?.toISOString(),'2026-12-07T00:00:00.000Z');assert.throws(()=>examDateBounds({dateFrom:'2026-12-20',dateTo:'2026-12-01'}));assert.throws(()=>examDateBounds({dateFrom:'2026-02-30'}));assert.deepEqual(examDateBounds({}),{from:undefined,to:undefined});const queries:any[]=[];
 await searchCatalog({$queryRaw:async(q:any)=>{queries.push(q);return q.sql.includes('count(*)')?[{total:0n}]:[]}} as any,{search:'Sentetik TYT',dateFrom:'2026-12-01',dateTo:'2026-12-06',page:1,limit:30});assert.equal(queries.length,2);assert(queries.every(q=>q.values.filter((v:any)=>v instanceof Date).length===2));assert(queries.every(q=>q.sql.includes('"examDate">=')&&q.sql.includes('"examDate"<')));
});
test('v210 large high-school lists fetch one metadata page and keep question content for explicit detail only',async()=>{
 let request:any;const db={publishedAnswerKey:{findMany:async(q:any)=>{request=q;return [{id:'key-26',publisherId:'p',published:false,updatedAt:new Date(),examName:'Sentetik',examType:'TYT',gradeLevels:[12],examDate:null,language:null,publisher:{name:'Sentetik Yayın'}}]},count:async()=>270},$queryRaw:async()=>[{id:'key-26',questionCount:120,booklets:['B','A']}]};
 const data=await highSchoolList(db,{page:2,pageSize:25,state:'draft',search:'Sentetik'});assert.equal(request.take,25);assert.equal(request.skip,25);assert.equal(request.select.highSchoolQuestions,undefined);assert.equal(request.where.published,false);assert.equal(data.total,270);assert.equal(data.items[0].questions,undefined);assert.equal(data.items[0].questionCount,120);assert.deepEqual(data.items[0].booklets,['A','B']);assert.equal(data.items[0].metadata.examDate,null);assert.throws(()=>{examDateBounds({dateTo:'invalid'})});db.$queryRaw=async()=>[];await assert.rejects(()=>highSchoolList(db,{page:2}),/Liste değişti/);
});
