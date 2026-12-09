require('./stabilization-env.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),jwt=require('jsonwebtoken');
const {app}=require('../../apps/api/src/server.ts'),{prisma}=require('../../apps/api/src/db.ts'),{env}=require('../../apps/api/src/config.ts'),{hashPassword}=require('../../apps/api/src/passwords.ts'),{issueSession}=require('../../apps/api/src/auth-sessions.ts'),{portalHash}=require('../../apps/api/src/automatic-portals.ts'),{unsubscribeToken,MARKETING_ACTION}=require('../../apps/api/src/email-preferences.ts');
const f=JSON.parse(fs.readFileSync('test-results/stabilization/platform/fixture.json')),checks=[],out='test-results/v173';fs.mkdirSync(out,{recursive:true});let server;
const pass=s=>{checks.push(s);console.log('PASS',s);};
async function req(path,token,body,expected=200,method){const r=await fetch('http://127.0.0.1:4004/api'+path,{method:method??(body?'POST':'GET'),headers:{...(token?{Authorization:`Bearer ${token}`}:{ }),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();assert.equal(r.status,expected,path+': '+JSON.stringify(d).slice(0,200));return d;}
(async()=>{try{
 await new Promise(ok=>{server=app.listen(4004,'127.0.0.1',ok);});
 const portal=await prisma.studentPortal.findUniqueOrThrow({where:{codeHash:portalHash(f.portal.code)}});
 const personal=(await req('/student-portal/login',null,{code:f.portal.code})).token;
 assert((await req('/student-portal/tools/authorize?tool=merge',personal)).allowed.includes('merge'));
 await req('/tools/authorize',personal,null,401);await req('/account',personal,null,401);
 await req('/student-portal/pdf',personal,{grantId:'foreign-grant'},404);
 await req('/student-portal/assistant',personal,{message:'Sonucumu göster',context:{examId:'foreign-exam'}},404);
 pass('Personal portal capability opens tools while account, foreign report and foreign assistant context remain inaccessible');
 const originalSchool=await prisma.school.findUniqueOrThrow({where:{id:portal.schoolId}});
 await req('/student-portal/login-number',null,{city:originalSchool.city,district:originalSchool.district,schoolId:originalSchool.id,studentNo:portal.studentNo},409);
 const school=await prisma.school.create({data:{name:'V173 tek kimlik '+crypto.randomUUID(),duplicateKey:crypto.randomUUID(),dealerId:originalSchool.dealerId,city:originalSchool.city,district:originalSchool.district,activeAcademicYear:portal.academicYear,publicNumberLookup:true}});
 const source=await prisma.opticalResult.findFirstOrThrow({where:{schoolId:portal.schoolId,academicYear:portal.academicYear},orderBy:{createdAt:'desc'}});
 const snap=require('../../apps/api/src/result-snapshot-validation.ts').readResultSnapshot(source.snapshot);
 await prisma.opticalResult.create({data:{schoolId:school.id,academicYear:portal.academicYear,keyId:source.keyId,templateId:source.templateId,createdById:source.createdById,filename:'synthetic-v173.txt',snapshot:snap,studentPublished:true}});
 await prisma.school.update({where:{id:school.id},data:{publicNumberLookup:true}});
 let number;
 try{
  number=(await req('/student-portal/login-number',null,{city:school.city,district:school.district,schoolId:school.id,studentNo:portal.studentNo})).token;
  assert((await req('/student-portal/tools/authorize?tool=image-blur&schoolId='+f.otherSchool.id,number)).allowed.includes('image-blur'));
  await req('/account',number,null,401);
  await prisma.school.update({where:{id:school.id},data:{publicNumberLookup:false}});await req('/student-portal/tools/authorize',number,null,401);
 }finally{await prisma.school.update({where:{id:school.id},data:{publicNumberLookup:school.publicNumberLookup}});}
 pass('Number portal opens only local tools; institution policy revocation immediately rejects the same token');
 await prisma.studentPortal.update({where:{id:portal.id},data:{disabledAt:new Date()}});
 try{await req('/student-portal/tools/authorize',personal,null,401);}finally{await prisma.studentPortal.update({where:{id:portal.id},data:{disabledAt:portal.disabledAt}});}
 const expired=jwt.sign({purpose:'STUDENT_PORTAL',version:portal.version},env.JWT_SECRET,{subject:portal.id,expiresIn:-1});await req('/student-portal/tools/authorize',expired,null,401);await req('/student-portal/tools/authorize',null,null,401);await req('/student-portal/tools/authorize?tool=unknown',personal,null,400);
 pass('Disabled, expired, missing and unknown-tool requests fail closed without redirects');
 const password='Kaya!7',member=await prisma.user.create({data:{email:'v173-'+crypto.randomUUID()+'@example.invalid',firstName:'Sentetik',lastName:'Üye',role:'MEMBER',passwordHash:await hashPassword(password),emailVerifiedAt:new Date()}}),memberToken=(await issueSession(member)).token;
 assert.equal((await req('/account/email-preferences',memberToken)).enabled,false);
 await req('/account/email-preferences',memberToken,{marketingOptIn:true},400,'PATCH');
 await req('/account/email-preferences',memberToken,{marketingOptIn:true,adultConfirmed:true},200,'PATCH');assert.equal((await req('/account/email-preferences',memberToken)).enabled,true);
 const unsubscribe=unsubscribeToken(member);await req('/email-preferences/unsubscribe',null,{token:unsubscribe+'bad'},400);assert.equal((await req('/account/email-preferences',memberToken)).enabled,true);
 await req('/email-preferences/unsubscribe',null,{token:unsubscribe});await req('/email-preferences/unsubscribe',null,{token:unsubscribe});assert.equal((await req('/account/email-preferences',memberToken)).enabled,false);
 assert.equal(await prisma.auditLog.count({where:{actorUserId:member.id,action:MARKETING_ACTION}}),2);
 assert.equal((await req('/account',memberToken)).id,member.id);assert((await req('/tools/authorize?tool=merge',memberToken)).allowed.includes('merge'));
 await req('/account/email-preferences',memberToken,{marketingOptIn:true,adultConfirmed:true,userId:f.users.student.id},400,'PATCH');
 pass('Optional consent defaults off, requires adult declaration, rejects tampering and cross-user override; idempotent unauthenticated opt-out preserves account/tools');
 await req('/account/password',memberToken,{currentPassword:password,newPassword:'Nehir8!'},200,'PATCH');await req('/tools/authorize',memberToken,null,401);
 const student=await prisma.user.create({data:{email:'v173-student-'+crypto.randomUUID()+'@example.invalid',firstName:'Sentetik',lastName:'Öğrenci',role:'STUDENT',passwordHash:await hashPassword(f.password)}}),newStudent=(await issueSession(student)).token;
 await req('/account/password',newStudent,{currentPassword:f.password,newPassword:'Deniz9!'},200,'PATCH');
 const admin=await prisma.user.findUniqueOrThrow({where:{id:f.users.admin.id}}),adminToken=(await issueSession(admin,undefined,{mfaVerifiedAt:new Date()})).token;
 await req('/account/password',adminToken,{currentPassword:f.password,newPassword:'Kaya!7'},400,'PATCH');
 const original=await prisma.user.findUniqueOrThrow({where:{id:admin.id}});assert.equal(original.passwordHash,admin.passwordHash);
 pass('Six-character normal-account password changes revoke old sessions; admin short passwords are rejected without changing the existing hash');
 const health=await req('/health');assert.equal(health.database,'ok');assert.equal(health.version,'1.7.3');
 pass('Real API health checks an actual PostgreSQL query and the 1.7.3 runtime version');
 // Refresh the account token after the deliberate password test for subsequent browser checks.
 f.users.student.token=(await issueSession(await prisma.user.findUniqueOrThrow({where:{id:f.users.student.id}}))).token;
 f.portal.token=personal;fs.writeFileSync(out+'/fixture.json',JSON.stringify({...f,member:{id:member.id,token:(await issueSession(await prisma.user.findUniqueOrThrow({where:{id:member.id}}))).token},numberToken:number}),{mode:0o600});
 }finally{fs.writeFileSync(out+'/http.json',JSON.stringify({checks},null,2));if(server){server.closeAllConnections();await new Promise(ok=>server.close(ok));}await prisma.$disconnect();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
