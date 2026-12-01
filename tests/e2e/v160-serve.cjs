require('./v160-env.cjs');
const fs=require('node:fs'),{execFileSync}=require('node:child_process');
const {prisma}=require('../../apps/api/dist/src/db.js'),{app}=require('../../apps/api/dist/src/server.js'),{issueSession}=require('../../apps/api/dist/src/auth-sessions.js');
const {opticalQuestionsSchema,opticalSummary}=require('../../apps/api/dist/src/optical-core.js'),{attachResultPortals,portalCode,portalHash}=require('../../apps/api/dist/src/automatic-portals.js');
(async()=>{
 if(process.argv.includes('--reuse')){app.listen(4160,'127.0.0.1',()=>console.log('v160 local production API ready (existing synthetic fixture)'));return;}
 execFileSync(process.execPath,[require.resolve('prisma/build/index.js'),'migrate','deploy','--schema','apps/api/prisma/schema.prisma'],{stdio:'inherit',env:process.env});
 const suffix=Date.now().toString(36),year='2026-2027';
 const user=await prisma.user.create({data:{email:`qa160-${suffix}@example.test`,firstName:'Test',lastName:'Yonetici',passwordHash:'local-test-only',role:'SUPER_ADMIN',twoFactorEnabled:true}}),token=(await issueSession(user,undefined,{mfaVerifiedAt:new Date()})).token;
 const publisher=await prisma.publisher.create({data:{name:'QA160 Yayınları '+suffix,normalizedName:'qa160-'+suffix}});
 const school=await prisma.school.create({data:{name:'QA160 Ortaokulu '+suffix,city:'İstanbul',district:'Kadıköy',duplicateKey:'qa160-'+suffix,publicNumberLookup:true,activeAcademicYear:year}});
 const otherSchool=await prisma.school.create({data:{name:'QA160 Diğer Kurum '+suffix,city:'İstanbul',district:'Kadıköy',duplicateKey:'qa160-other-'+suffix,publicNumberLookup:false,activeAcademicYear:year}});
 const template=await prisma.opticalTemplate.create({data:{name:'QA160 FMT '+suffix,originalFmt:'QA160 local fixture',layout:{lineLength:40,fields:{id:{start:1,length:5},name:{start:6,length:15},booklet:{start:21,length:1}},lessons:[{name:'MATEMATİK',start:22,length:10}]}}});
 const exams=[],results=[];
 for(let i=0;i<6;i++){
  const questions=opticalQuestionsSchema.parse(Array.from({length:20},(_,j)=>({lesson:j<10?'MATEMATİK':'TÜRKÇE',number:j%10+1,answer:'A',weight:i===2?null:20,scoreBase:100,positions:{A:j%10+1},outcomeCode:j<10?'M.1':'T.1',outcomeName:j<10?'Üslü ifadeler':'Paragrafta anlam'})));
  const record=await prisma.publishedAnswerKey.create({data:{publisherId:publisher.id,grade:8,examName:`QA160 Deneme ${i+1} ${suffix}`,examDate:new Date(Date.UTC(2026,10,30-i)),published:i===1,showInEvaluation:i===1,createdByUserId:user.id,opticalKey:{create:{name:'QA160 key '+i+' '+suffix,questions,penalty:3,active:true}},files:{create:{category:'ANSWER_KEY',originalFileName:'sentetik.pdf',storedFileName:'sentetik.pdf',mimeType:'application/pdf',size:30,storagePath:'/tmp/ks160-storage/sentetik.pdf'}}},include:{opticalKey:true}});exams.push(record);
  const students=['00123','00456'].map((no,k)=>({id:no,studentNo:no,name:k?'Diğer Öğrenci':'Deniz Öğrenci',school:school.name,branch:'8-A',booklets:{MATEMATİK:'A','TÜRKÇE':'A'},sourceLines:[k+1],answers:questions.map((_,j)=>j<(i===0?14:i===1?10:8)?'A':j<18?'B':'')}));
  const data={questions:questions.map(q=>({...q,column:q.lesson+' '+q.number})),students,lineCount:2,warnings:[]};
  const snapshot={data,penalty:3,summary:opticalSummary(data,3),schoolName:school.name,templateName:template.name,keyName:record.examName,expectedGrade:8,...(i===4?{deletedAt:new Date().toISOString()}:{})};
  const result=await prisma.opticalResult.create({data:{schoolId:school.id,keyId:record.opticalKey.id,templateId:template.id,createdById:user.id,filename:'sentetik.txt',academicYear:year,studentPublished:i!==3,snapshot,createdAt:new Date(Date.UTC(2026,10,30-i,10))}});results.push(result);
  if(i!==4)await prisma.$transaction(tx=>attachResultPortals(tx,result,snapshot,year));
 }
 // No answer file: a single invalid selected row must fail without blocking others.
 const invalid=await prisma.publishedAnswerKey.create({data:{publisherId:publisher.id,grade:8,examName:'QA160 Eksik Anahtar '+suffix,published:false,showInEvaluation:false,createdByUserId:user.id}});
 const code=portalCode(),wrongCode=portalCode(),otherCode=portalCode();
 const portal=await prisma.studentPortal.update({where:{schoolId_academicYear_studentNo:{schoolId:school.id,academicYear:year,studentNo:'123'}},data:{codeHash:portalHash(code)}});
 const wrongPortal=await prisma.studentPortal.update({where:{schoolId_academicYear_studentNo:{schoolId:school.id,academicYear:year,studentNo:'456'}},data:{codeHash:portalHash(wrongCode)}});
 const otherPortal=await prisma.studentPortal.create({data:{schoolId:otherSchool.id,academicYear:year,studentNo:'123',codeHash:portalHash(otherCode)}});
 const account=await prisma.user.create({data:{email:`student158-${suffix}@example.test`,passwordHash:await require('bcryptjs').hash('Synthetic158!',10),firstName:'Deniz',lastName:'Öğrenci',role:'STUDENT',schoolId:school.id,readerStudentNo:'00123'}});
 for(const result of results.filter((_,i)=>i!==4))await prisma.studentResultAccess.create({data:{userId:account.id,resultId:result.id,studentNo:'00123',studentName:'Deniz Öğrenci'}});
 const accountToken=(await issueSession(account)).token;
 const announcement=await prisma.announcement.create({data:{title:'QA160 Deneme sonrası buluşma',summary:'Matematik tekrar atölyesi cuma günü.',content:'Sentetik kurum duyurusu.',category:'GENERAL',audience:'SCHOOL_IDS',targets:{create:{targetId:school.id}},state:'ACTIVE',startsAt:new Date(Date.now()-60000),endsAt:new Date(Date.now()+86400000),createdById:user.id}});
 await prisma.announcement.createMany({data:[{title:'Cevap anahtarı hazır',summary:exams[1].examName,content:'Sentetik cevap anahtarı.',category:'ANSWER_KEY',source:'ANSWER_KEY',sourceEvent:'answer-key:'+exams[1].id,publicationId:exams[1].id,audience:'ALL',startsAt:new Date('2026-11-29T08:00:00Z'),createdById:user.id},{title:'Yeni sınav · '+('Uzun sınav adı '.repeat(10)),summary:exams[1].examName,content:'Sentetik sınav.',category:'GENERAL',source:'ANSWER_KEY',sourceEvent:'exam:'+exams[1].id,publicationId:exams[1].id,audience:'ALL',startsAt:new Date('2026-11-28T08:00:00Z'),createdById:user.id}]});
 fs.mkdirSync('/tmp/ks160-storage',{recursive:true});fs.writeFileSync('/tmp/ks160-storage/sentetik.pdf','%PDF-1.4\nSynthetic local fixture\n');
 fs.writeFileSync('/tmp/ks160-fixture.json',JSON.stringify({token,publisher,school,otherSchool,templateId:template.id,suffix,exams,invalid,results,code,wrongCode,otherCode,portal,wrongPortal,otherPortal,accountToken,account,announcement},(_,v)=>typeof v==='bigint'?v.toString():v),{mode:0o600});
 app.listen(4160,'127.0.0.1',()=>console.log('v160 local production API ready'));
})().catch(async e=>{console.error(e);await prisma.$disconnect();process.exitCode=1});
