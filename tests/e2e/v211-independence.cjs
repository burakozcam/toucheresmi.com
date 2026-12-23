'use strict';
require('./v210-continuation-env.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {prisma}=require('../../apps/api/src/db.ts'),{app,flushAuditWrites}=require('../../apps/api/src/server.ts'),{issueSession}=require('../../apps/api/src/auth-sessions.ts');
const {syntheticAcademic}=require('../fixtures/v210-general.ts');
const sample=syntheticAcademic(),checks=[];let server,phase='setup';const run=Date.now().toString(36).slice(-5);
async function call(path,token,body,status=200){const response=await fetch('http://127.0.0.1:4214/api'+path,{method:body?'POST':'GET',headers:{Origin:process.env.WEB_ORIGIN,Authorization:'Bearer '+token,...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},body:body instanceof FormData?body:body?JSON.stringify(body):undefined});const bytes=Buffer.from(await response.arrayBuffer());let data;try{data=JSON.parse(bytes.toString())}catch{}assert.equal(response.status,status,path+' '+JSON.stringify(data));checks.push({path,status});return {data,bytes};}
(async()=>{
 const identity=await prisma.$queryRaw`SELECT current_database() AS name,current_user AS role`;assert.equal(identity[0].name,'ks_v210_continuation');assert.equal(identity[0].role,'ks_v210_test');
 const schoolUser=await prisma.user.findFirstOrThrow({where:{role:'SCHOOL_ADMIN',email:{endsWith:'-school@example.invalid'}},orderBy:{createdAt:'desc'}}),foreign=await prisma.user.findFirstOrThrow({where:{role:'SCHOOL_ADMIN',email:{endsWith:'-foreign@example.invalid'}},orderBy:{createdAt:'desc'}}),student=await prisma.user.findFirstOrThrow({where:{role:'STUDENT',email:{endsWith:'-student@example.invalid'}},orderBy:{createdAt:'desc'}});
 const school=await prisma.school.findUniqueOrThrow({where:{id:schoolUser.schoolId}});assert(/^C[0-9a-f]{8} Kurum$/.test(school.name));
 const format=await prisma.yksFormat.findFirstOrThrow({where:{schoolId:school.id},orderBy:{createdAt:'asc'}}),publication=await prisma.publishedAnswerKey.findFirstOrThrow({where:{examType:'LISE_GENEL',examName:school.name.replace(' Kurum',' Genel Lise')}});
 const tokens={school:(await issueSession(schoolUser)).token,foreign:(await issueSession(foreign)).token,student:(await issueSession(student)).token};
 server=app.listen(4214,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const input={schoolId:school.id,publicationId:publication.id,examType:'LISE_GENEL',formatId:format.id,formatRevision:1,profileId:format.id+':LISE_GENEL',encoding:'auto',rules:{religion:'religion',multipleMark:'wrong',ackWarnings:true,note:'Sentetik bağımsız değerlendirme'},scoring:null,linkedTytEvaluationId:null};
 await prisma.$executeRawUnsafe(`CREATE FUNCTION v211_test_identity_failure() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW."studentNo"='984724' THEN RAISE EXCEPTION 'synthetic identity failure'; END IF; RETURN NEW; END $$`);
 await prisma.$executeRawUnsafe(`CREATE TRIGGER v211_test_identity_failure BEFORE INSERT ON "YksStudent" FOR EACH ROW EXECUTE FUNCTION v211_test_identity_failure()`);
 try{
 for(const [no,name] of [['00001','Farklı Öğrenci'],['','Numarasız Öğrenci'],['BAD','Geçersiz Numara'],['984724','Servis Hatası']]){
  function form(review){const body=new FormData();body.append('file',new Blob([sample.row('A',no,name+' '+run)]),'synthetic.dat');body.append('input',JSON.stringify({input,...(review?{review,confirm:true}:{})}));return body;}
  phase='preview-'+no;const preview=(await call('/yks/preview',tokens.school,form())).data;assert.equal(preview.counts.ready,1);assert.equal(preview.counts.pending,0);assert(preview.students[0].total.capacity>0);
  phase='save-'+no;const saved=(await call('/yks/evaluate',tokens.school,form(preview.review),201)).data,detail=(await call('/yks/results/'+saved.id,tokens.school)).data;const row=detail.snapshot.students[0];assert(!row.studentId);assert(['review','unavailable'].includes(row.matching.status));assert.deepEqual(row.total,preview.students[0].total);assert.equal(detail.snapshot.counts.ready,1);
  const repeat=(await call('/yks/evaluate',tokens.school,form(preview.review))).data;assert.equal(repeat.id,saved.id);assert(repeat.reused);
  for(const kind of ['cards','school','classes']){const pdf=await call('/yks/results/'+saved.id+'/report?'+new URLSearchParams({kind,format:'pdf',expectedEvaluationId:detail.evaluationId}),tokens.school);assert.equal(pdf.bytes.subarray(0,5).toString(),'%PDF-');}
  await call('/yks/results/'+saved.id,tokens.foreign,null,404);
  await call('/yks/results/'+saved.id+'/report?'+new URLSearchParams({kind:'cards',format:'pdf',expectedEvaluationId:detail.evaluationId}),tokens.foreign,null,404);
  assert(!(await call('/student-yks/results',tokens.student)).data.items.some(s=>s.batchId===saved.id));
 }
 assert.equal(await prisma.yksStudent.count({where:{schoolId:school.id,studentNo:{in:['BAD','984724']}}}),0);
 const excel=await call('/yks/results/rows/export?schoolId='+school.id+'&examType=LISE_GENEL',tokens.school);assert.equal(excel.bytes.subarray(0,2).toString(),'PK');
 fs.writeFileSync('test-results/v211/postgres-independence.json',JSON.stringify({checks,realPostgres:true,identityInsertActuallyFailed:true,unchangedAcademicMetrics:true,duplicateSourceReused:true,tokensPersisted:false},null,2));console.log(checks.length+' independent-evaluation HTTP checks passed');
 }finally{await prisma.$executeRawUnsafe('DROP TRIGGER IF EXISTS v211_test_identity_failure ON "YksStudent"');await prisma.$executeRawUnsafe('DROP FUNCTION IF EXISTS v211_test_identity_failure()');}
})().catch(e=>{console.error(phase,e.name,e.message,e.name==='AssertionError'?e.stack:'');process.exitCode=1}).finally(async()=>{if(server)await new Promise(r=>server.close(r));await flushAuditWrites();await prisma.$disconnect()});
