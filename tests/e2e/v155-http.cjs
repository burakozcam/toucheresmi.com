require('./v155-env.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const {prisma}=require('../../apps/api/src/db.ts'),{app}=require('../../apps/api/src/server.ts');
const {issueSession}=require('../../apps/api/src/auth-sessions.ts');
const {calculate500}=require('../../apps/api/lib/score-adjustment.ts');
const {currentAcademicYear,istanbulPeriod}=require('../../apps/api/lib/academic-year.ts');
const {readPdfText}=require('../../apps/api/lib/pdf-text.cjs');
const checks=[],pass=name=>{checks.push(name);console.log('PASS',name);};
const txt=(name='Test Ogrenci',number='15515',branch='A',count=73)=>number.padStart(5,'0')+name.padEnd(20)+'8'+branch+'A'+' '.repeat(9)+'A'.repeat(count);
let server;
(async()=>{
 server=app.listen(4156,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const root='http://127.0.0.1:4156',suffix=crypto.randomBytes(3).toString('hex'),year=currentAcademicYear();
 const user=await prisma.user.create({data:{email:'qa155-'+suffix+'@example.test',firstName:'Test',lastName:'Yonetici',passwordHash:'local-test-only',role:'SUPER_ADMIN',twoFactorEnabled:true}});
 const token=(await issueSession(user,undefined,{mfaVerifiedAt:new Date()})).token;
 async function request(path,body,method=body?'POST':'GET',auth=token,expected=path==='/schools'&&body?201:200){
  const r=await fetch(root+'/api'+path,{method,headers:{...(auth?{Authorization:'Bearer '+auth}:{}),...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},...(body?{body:body instanceof FormData?body:JSON.stringify(body)}:{})});
  const d=r.headers.get('content-type')?.includes('json')?await r.json():Buffer.from(await r.arrayBuffer());
  assert.equal(r.status,expected,path+': '+(d.error??r.status));return d;
 }
 const publisher=await prisma.publisher.create({data:{name:'QA155 '+suffix,normalizedName:'qa155-'+suffix}});
 const school=await request('/schools',{name:'GPT Ortaokulu '+suffix,city:'İstanbul',district:'Kadıköy'});
 const stored=await prisma.school.findUniqueOrThrow({where:{id:school.id}});assert.equal(stored.publicNumberLookup,true);assert.equal(stored.activeAcademicYear,null);
 assert.equal((await request('/student-portal-admin/schools')).find(s=>s.id===school.id).activeAcademicYear,year);
 const questions=calculate500(Array.from({length:73},(_,i)=>({lesson:'MATEMATİK',number:i+1,answer:'A',positions:{A:i+1},weight:null})));
 const exams=[];
 for(let i=0;i<4;i++)exams.push(await prisma.publishedAnswerKey.create({data:{publisherId:publisher.id,examName:'QA155 Deneme '+(i+1)+' '+suffix,grade:8,createdByUserId:user.id,published:true,publishedAt:new Date(),showInEvaluation:true,opticalKey:{create:{name:'QA155-'+suffix+'-'+i,questions,penalty:3}},files:{create:{category:'ANSWER_KEY',originalFileName:'qa.pdf',storedFileName:'qa.pdf',mimeType:'application/pdf',size:1,storagePath:'/tmp/qa155.pdf'}}},include:{opticalKey:true}}));
 const template=await prisma.opticalTemplate.create({data:{name:'QA155 FMT '+suffix,originalFmt:'QA155 local fixture',layout:{lineLength:110,fields:{id:{start:1,length:5},name:{start:6,length:20},grade:{start:26,length:1},branch:{start:27,length:1},booklet:{start:28,length:1}},lessons:[{name:'MATEMATİK',start:38,length:73}]}}});
 async function evaluate(target,exam,source=txt()){
  const form=()=>{const f=new FormData();f.set('schoolId',target.id);f.set('keyId',exam.opticalKey.id);f.set('templateId',template.id);f.set('file',new Blob([source]),'qa.txt');return f;};
  const before=await prisma.studentPortal.count({where:{schoolId:target.id}}),yearsBefore=await prisma.schoolResultYear.count({where:{schoolId:target.id}});
  const preview=await request('/optical/preview',form());
  assert.equal(await prisma.studentPortal.count({where:{schoolId:target.id}}),before);assert.equal(await prisma.schoolResultYear.count({where:{schoolId:target.id}}),yearsBefore);
  const f=form();f.set('previewToken',preview.previewToken);f.set('confirmWarnings','true');
  const r=await fetch(root+'/api/optical/evaluate',{method:'POST',headers:{Authorization:'Bearer '+token},body:f}),d=await r.json();assert([200,201].includes(r.status),d.error);return d;
 }
 const usersBefore=await prisma.user.count(),results=[];
 for(const exam of exams.slice(0,2)){const result=await evaluate(school,exam);assert.equal(result.studentPublished,true);assert.equal(result.summary[0].score,500);results.push(result);}
 assert.equal(await prisma.user.count(),usersBefore);assert.equal(await prisma.studentPortal.count({where:{schoolId:school.id}}),1);
 const lookup=()=>request('/student-portal/lookup-number',{city:'İstanbul',district:'Kadıköy',schoolId:school.id,studentNo:'015515'},'POST','');
 const summaries=await lookup();assert.equal(summaries.results.length,2);assert.equal(summaries.token,undefined);assert.equal(summaries.results[0].academicYear,year);
 assert(!JSON.stringify(summaries).includes('identityHash'));assert(!JSON.stringify(summaries).includes('answers'));assert(summaries.results.every(r=>!('lessons' in r.summary)&&!('ranking' in r)));
 pass('New school: two normal TXT saves create one portal, two automatically published summaries, no settings or account');
 const repeat=await evaluate(school,exams[0]);assert(repeat.reused);assert.equal((await lookup()).results.length,2);
 const revision=await evaluate(school,exams[0],txt()+'\n'+txt('Ikinci Ogrenci','15516','B'));assert.notEqual(revision.id,repeat.id);assert.equal(revision.studentPublished,true);assert.equal((await lookup()).results.length,2);
 const conflict=await evaluate(school,exams[2],txt('Baska Cocuk')+'\n'+txt('Ucuncu Ogrenci','15517'));
 assert(conflict.portalStatus.warnings.some(w=>w.includes('15515')));assert.equal((await lookup()).results.length,2);
 assert.equal(await prisma.studentPortal.count({where:{schoolId:school.id}}),3);
 pass('Repeat and revision stay unique; conflicting identity is omitted while other pupils continue');
 const codeSchool=await request('/schools',{name:'Kodlu Kurum '+suffix,city:'İstanbul',district:'Kadıköy'});
 await request('/student-portal-admin/settings',{schoolId:codeSchool.id,academicYear:year,method:'code'},'PATCH');
 const coded=await evaluate(codeSchool,exams[0]);assert.equal(coded.studentPublished,false);assert(coded.portalStatus.warnings.some(w=>w.includes('kodu')));
 await request('/student-portal/lookup-number',{city:'İstanbul',district:'Kadıköy',schoolId:codeSchool.id,studentNo:'15515'},'POST','',403);
 const codes=await request('/student-portal-admin/codes',{schoolId:codeSchool.id,academicYear:year});assert.equal(codes.created,1);
 const codeHash=(await prisma.studentPortal.findFirstOrThrow({where:{schoolId:codeSchool.id}})).codeHash;
 assert.equal((await request('/student-portal-admin/codes',{schoolId:codeSchool.id,academicYear:year})).created,0);
 await evaluate(codeSchool,exams[1]);assert.equal((await prisma.studentPortal.findFirstOrThrow({where:{schoolId:codeSchool.id}})).codeHash,codeHash);
 const review=await request('/optical/results/'+coded.id+'/checks');await request('/optical/results/'+coded.id+'/publication',{published:true,reviewToken:review.reviewToken,confirmWarnings:true},'PATCH');
 const login=await request('/student-portal/login',{code:codes.codes[0].code},'POST','');const reports=await request('/student-portal/reports',undefined,'GET',login.token);assert.equal(reports.length,1);
 const pdf=await request('/student-portal/pdf',{grantId:reports[0].grantId},'POST',login.token);assert.match((await readPdfText(pdf)).flat().map(v=>v.text).join(' '),/500/);
 pass('Code-mode upload stays private; one missing-code batch preserves codes and opens existing private PDF panel');
 const closed=await request('/schools',{name:'Kapali Kurum '+suffix,city:'İstanbul',district:'Kadıköy'});
 await request('/student-portal-admin/years/close',{schoolId:closed.id,academicYear:year,confirm:true});
 const stopped=await evaluate(closed,exams[0]);assert.equal(stopped.studentPublished,false);assert(stopped.portalStatus.warnings.some(w=>w.includes('kapalı')));assert.equal(await prisma.studentPortal.count({where:{schoolId:closed.id}}),0);
 assert((await prisma.schoolResultYear.findUniqueOrThrow({where:{schoolId_academicYear:{schoolId:closed.id,academicYear:year}}})).closedAt);
 pass('A closed effective year is not reopened by a normal upload');
 const oldYear='2025-2026';await request('/student-portal-admin/settings',{schoolId:school.id,academicYear:oldYear,method:'number'},'PATCH');
 const past=await evaluate(school,exams[0],txt('Gecmis Ogrenci'));assert.equal(past.studentPublished,true);
 const scoped=await lookup();assert.equal(scoped.results.length,3);assert.equal(scoped.results.filter(r=>r.academicYear===oldYear).length,1);
 await request('/student-portal-admin/settings',{schoolId:school.id,academicYear:year,method:'number'},'PATCH');
 pass('The same exam key and number stay separate across academic years');
 // Old records are never dated implicitly. Backfill previews all eligible records and confirms exact IDs.
 const legacy=await request('/schools',{name:'Gecmis Kurum '+suffix,city:'İstanbul',district:'Kadıköy'});
 const legacyResult=await prisma.opticalResult.create({data:{schoolId:legacy.id,keyId:exams[0].opticalKey.id,templateId:template.id,createdById:user.id,filename:'legacy.txt',snapshot:results[0]}});
 const before=await request('/student-portal-admin/backfill',{schoolId:legacy.id,academicYear:year});assert(before.resultIds.includes(legacyResult.id));
 assert.equal((await prisma.opticalResult.findUniqueOrThrow({where:{id:legacyResult.id}})).academicYear,null);
 for(let i=0;i<2;i++)await request('/student-portal-admin/backfill',{schoolId:legacy.id,academicYear:year,resultIds:before.resultIds,confirm:true});
 assert.equal(await prisma.studentPortal.count({where:{schoolId:legacy.id}}),1);
 pass('One bulk legacy preview/confirmation is repeatable and does not infer years from dates');
 const boundary=istanbulPeriod('today').gte,old=new Date(+boundary-86400000*10),inside=new Date(+boundary+1000);
 const ticket=await prisma.supportTicket.create({data:{userId:user.id,category:'GENERAL',subject:'Eski talep',description:'Sentetik yerel test',technical:{},status:'RESOLVED',createdAt:old,pendingSince:old}});
 await prisma.supportTicket.update({where:{id:ticket.id},data:{status:'SENT'}});
 assert((await prisma.supportTicket.findUniqueOrThrow({where:{id:ticket.id}})).pendingSince>=boundary);
 await prisma.registrationRequest.create({data:{email:'waiting-'+suffix+'@example.test',firstName:'Test',lastName:'Test',phone:'555',status:'PENDING',createdAt:old,pendingSince:old}});
 await prisma.systemEvent.create({data:{kind:'FILE_OR_EXAM_ERROR',severity:'error',route:'/qa155',status:500,createdAt:old}});
 await prisma.systemEvent.create({data:{kind:'FILE_OR_EXAM_ERROR',severity:'error',route:'/qa155',status:500,createdAt:inside}});
 const oldPublication=await prisma.publishedAnswerKey.create({data:{publisherId:publisher.id,examName:'Eski Yayin '+suffix,grade:7,createdByUserId:user.id,published:true,publishedAt:old,createdAt:old,pendingSince:old,opticalKey:{create:{name:'old-'+suffix,questions,penalty:3}}}});
 for(const period of ['today','week']){
  const d=await request('/admin/workspace/summary?period='+period);assert.equal(Object.keys(d.metrics).length,8);
  for(const metric of Object.values(d.metrics)){assert.equal(typeof metric.period,'number');assert.equal(typeof metric.total,'number');assert(metric.total>=metric.period);}
  assert(d.metrics.members.total>d.metrics.members.period);assert(d.metrics.failures.total>d.metrics.failures.period);assert(d.metrics.publications.total>d.metrics.publications.period);assert(d.metrics.support.period>=1);
 }
 const unknown=await prisma.publishedAnswerKey.create({data:{publisherId:publisher.id,examName:'Eski Belirsiz '+suffix,grade:7,createdByUserId:user.id,published:false,createdAt:old,pendingSince:null,opticalKey:{create:{name:'unknown-'+suffix,questions,penalty:3}}}});
 const unavailable=await request('/admin/workspace/summary?period=today');assert.equal(unavailable.metrics.unpublished.period,null);assert(unavailable.metrics.unpublished.total>=1);
 await prisma.publishedAnswerKey.update({where:{id:unknown.id},data:{published:true}});await prisma.publishedAnswerKey.update({where:{id:unknown.id},data:{published:false}});
 const reentered=await prisma.publishedAnswerKey.findUniqueOrThrow({where:{id:unknown.id}});assert(reentered.pendingSince>=boundary);
 await prisma.publishedAnswerKey.update({where:{id:unknown.id},data:{examName:unknown.examName+' edit'}});assert.equal(+(await prisma.publishedAnswerKey.findUniqueOrThrow({where:{id:unknown.id}})).pendingSince,+reentered.pendingSince);
 pass('Unknown legacy waiting time is explicit; republishing/unpublishing records an exact transition independent of edits');
 const schoolAdmin=await prisma.user.create({data:{email:'school-'+suffix+'@example.test',firstName:'Test',lastName:'Kurum',passwordHash:'local-test-only',role:'SCHOOL_ADMIN',schoolId:school.id}});
 await request('/admin/workspace/summary',undefined,'GET',(await issueSession(schoolAdmin)).token,403);
 pass('Eight dashboard period/total metrics, old totals, reopened support and Super Admin authorization verified');
 fs.mkdirSync('test-results/v155',{recursive:true});fs.writeFileSync('test-results/v155/http.json',JSON.stringify({checks},null,2));
 fs.writeFileSync('/tmp/ks155-fixture.json',JSON.stringify({token,school,publisher,exams,templateId:template.id,year,suffix,results:results.map(r=>r.id)}),{mode:0o600});
 if(process.argv.includes('--serve'))console.log('v155 local acceptance API ready');else{server.close();await prisma.$disconnect();}
})().catch(async e=>{console.error(e);server?.close();await prisma.$disconnect();process.exitCode=1;});
