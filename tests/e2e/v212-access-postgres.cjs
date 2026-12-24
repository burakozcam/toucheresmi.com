'use strict';
require('./v210-continuation-env.cjs');
process.env.STORAGE_DIR='/tmp/ks-v212-storage';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const {prisma}=require('../../apps/api/src/db.ts'),{app,flushAuditWrites}=require('../../apps/api/src/server.ts'),{issueSession}=require('../../apps/api/src/auth-sessions.ts');
const checks=[],prefix='V212-'+crypto.randomBytes(5).toString('hex');let server;
async function call(path,token,body,expected=200){
 const started=performance.now(),r=await fetch('http://127.0.0.1:4214'+path,{method:body?'POST':'GET',headers:{Origin:process.env.WEB_ORIGIN,...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const bytes=Buffer.from(await r.arrayBuffer());let data;try{data=JSON.parse(bytes.toString())}catch{}
 assert.equal(r.status,expected,path+' status; error type: '+(data?.code??'none'));assert.match(r.headers.get('cache-control')??'',/no-store/);
 checks.push({path:path.split('?')[0],status:r.status,durationMs:performance.now()-started});return {r,data,bytes};
}
(async()=>{
 const [identity]=await prisma.$queryRaw`SELECT current_database() AS database,current_user AS username`;assert.equal(identity.database,'ks_v210_continuation');assert.equal(identity.username,'ks_v210_test');
 const admin=await prisma.user.create({data:{email:prefix+'@example.invalid',firstName:'Sentetik',lastName:'Yönetici',passwordHash:'synthetic-only',role:'SUPER_ADMIN',active:true,emailVerifiedAt:new Date(),twoFactorEnabled:true,mustChangePassword:false}}),dealer=await prisma.dealer.create({data:{name:prefix}}),school=await prisma.school.create({data:{name:prefix,dealerId:dealer.id,createdByUserId:admin.id,city:'İstanbul',district:'Kadıköy',duplicateKey:prefix,active:true}}),token=(await issueSession(admin,undefined,{mfaVerifiedAt:new Date()})).token;
 server=app.listen(4214,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const academicYear='2026-2027';
 await prisma.school.update({where:{id:school.id},data:{publicNumberLookup:false}});
 if(process.argv.includes('--reproduce')){
  await prisma.studentPortal.createMany({data:Array.from({length:250},(_,i)=>({schoolId:school.id,academicYear,studentNo:String(i).padStart(5,'0'),studentName:'V212_SLOW_SENTETIK'}))});
  // Only explicitly named synthetic rows are delayed; no production datasource is accepted.
  await prisma.$executeRawUnsafe(`CREATE OR REPLACE FUNCTION v212_access_delay() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW."studentName"='V212_SLOW_SENTETIK' THEN PERFORM pg_sleep(0.025); END IF; RETURN NEW; END $$`);
  await prisma.$executeRawUnsafe('CREATE TRIGGER v212_access_delay BEFORE UPDATE ON "StudentPortal" FOR EACH ROW EXECUTE FUNCTION v212_access_delay()');
  // The original route's transaction body is reproduced directly, without adding a diagnostic product endpoint.
  await assert.rejects(prisma.$transaction(async tx=>{
   await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${'portal-year:'+school.id+':'+academicYear}))`;
   const rows=await tx.studentPortal.findMany({where:{schoolId:school.id,academicYear,codeHash:null,disabledAt:null}});
   for(const portal of rows)await tx.studentPortal.update({where:{id:portal.id},data:{codeHash:crypto.randomBytes(32).toString('hex')}});
  }),e=>e.code==='P2028');
  assert.equal(await prisma.studentPortal.count({where:{schoolId:school.id,codeHash:{not:null}}}),0);
  fs.mkdirSync('test-results/v212',{recursive:true});fs.writeFileSync('test-results/v212/access-reproduction.json',JSON.stringify({checks,defaultTransactionTimeoutReproduced:true,rolledBackSyntheticCodes:250,liveIncidentLogAvailable:false,syntheticOnly:true},null,2));
  console.log('Original transaction body: 250-row delayed synthetic baseline P2028 and complete rollback reproduced');return;
 }
 const studentNo=i=>String(i).padStart(6,'0'),scope={schoolId:school.id,academicYear};
 const created=await prisma.studentPortal.createMany({data:Array.from({length:1000},(_,i)=>({...scope,studentNo:studentNo(i),studentName:'Sentetik Öğrenci '+i}))});assert.equal(created.count,1000);
 const portals=await prisma.studentPortal.findMany({where:scope,orderBy:{studentNo:'asc'}}),issue=async(ids,expected=200)=>call('/api/student-portal-admin/codes',token,{...scope,portalIds:ids,limit:250},expected);
 let cursor=0;for(const count of [1,10,100,250]){const before=performance.now(),ids=portals.slice(cursor,cursor+count).map(p=>p.id);cursor+=count;const result=await issue(ids);assert.equal(result.data.created,count);assert.equal(result.data.remaining,0);assert(result.data.codes.every(row=>/^[A-Za-z0-9_-]{24}$/.test(row.code)));checks.push({scenario:'issue-'+count,durationMs:performance.now()-before});}
 const untouched=portals.slice(cursor).map(p=>p.id);let issued=cursor;
 while(issued<1000){const result=await issue(untouched);assert(result.data.created>0);issued+=result.data.created;}
 assert.equal(await prisma.studentPortal.count({where:{...scope,codeHash:{not:null},codeCiphertext:{not:null}}}),1000);
 const preserved=await prisma.studentPortal.findMany({where:scope,select:{id:true,codeHash:true,version:true}});assert.equal((await issue(portals.slice(0,10).map(p=>p.id))).data.created,0);assert.deepEqual(await prisma.studentPortal.findMany({where:scope,select:{id:true,codeHash:true,version:true}}),preserved);
 // A lost response is recovered through authorized decryption, without rotating existing codes.
 const viewed=await call('/api/student-portal-admin/students/'+portals[0].id+'/code',token),code=viewed.data.code;assert.equal(code.length,24);
 const login=await call('/api/student-portal/login',null,{code}),studentToken=login.data.token;await call('/api/student-portal/session',studentToken);await call('/api/student-portal/assistant',studentToken,{message:'Merhaba'});
 const legacy=await prisma.studentPortal.create({data:{...scope,studentNo:'999999',studentName:'Eski Sentetik',codeHash:crypto.randomBytes(32).toString('hex')}});const old=await call('/api/student-portal-admin/students/'+legacy.id+'/code',token);assert.equal(old.data.code,null);assert.equal(old.data.legacy,true);await issue([legacy.id]);assert.equal((await prisma.studentPortal.findUniqueOrThrow({where:{id:legacy.id}})).codeHash,legacy.codeHash);
 const foreign=await prisma.school.create({data:{name:prefix+' Diger',dealerId:dealer.id,createdByUserId:admin.id,duplicateKey:prefix+'foreign',active:true}}),outsider=await prisma.user.create({data:{email:prefix+'foreign@example.invalid',firstName:'Diğer',lastName:'Kurum',passwordHash:'synthetic-only',role:'SCHOOL_ADMIN',schoolId:foreign.id,active:true,mustChangePassword:false,emailVerifiedAt:new Date()}}),outsiderToken=(await issueSession(outsider)).token;
 await call('/api/student-portal-admin/students/'+portals[0].id+'/code',outsiderToken,null,404);await call('/api/student-portal-admin/code-documents',outsiderToken,{...scope,format:'xlsx'},404);await call('/api/student-portal-admin/code-documents',studentToken,{...scope,format:'xlsx'},401);
 const selected=portals.slice(0,10).map(p=>p.id),xlsx=await call('/api/student-portal-admin/code-documents',token,{...scope,portalIds:selected,format:'xlsx'}),x=require('xlsx'),book=x.read(xlsx.bytes,{type:'buffer'}),cells=x.utils.sheet_to_json(book.Sheets[book.SheetNames[0]]);assert.equal(cells.length,10);assert.equal(cells[0]['Öğrenci No'],'000000');assert(cells.some(row=>row['Kişisel Erişim Kodu']===code));
 const pdf=await call('/api/student-portal-admin/code-documents',token,{...scope,portalIds:selected,format:'pdf'});assert.equal(pdf.bytes.subarray(0,5).toString(),'%PDF-');const pdfText=(await require('../../apps/api/lib/pdf-text.cjs').readPdfText(pdf.bytes)).flat().map(row=>row.text).join(' ');assert(pdfText.includes('000000'));assert(pdfText.includes(code));
 // Same request started twice: the shared year lock prevents competing valid codes.
 const fresh=await prisma.studentPortal.createMany({data:Array.from({length:10},(_,i)=>({...scope,studentNo:'D'+i,studentName:'Sentetik Yarış'}))}),freshRows=await prisma.studentPortal.findMany({where:{...scope,studentNo:{startsWith:'D'}}});
 const race=await Promise.all([issue(freshRows.map(p=>p.id)),issue(freshRows.map(p=>p.id))]);assert.equal(race.reduce((n,r)=>n+r.data.created,0),10);
 // A failed second batch cannot roll back the first 100; retry creates only the missing records.
 await prisma.studentPortal.createMany({data:Array.from({length:250},(_,i)=>({...scope,id:prefix+'partial'+String(i).padStart(3,'0'),studentNo:'P'+i,studentName:i===150?'V212_FAIL_SENTETIK':'Sentetik Tekrar'}))});
 await prisma.$executeRawUnsafe(`CREATE OR REPLACE FUNCTION v212_access_delay() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW."studentName"='V212_FAIL_SENTETIK' AND NEW."codeHash" IS NOT NULL THEN RAISE EXCEPTION 'Synthetic batch failure'; END IF; RETURN NEW; END $$`);
 await prisma.$executeRawUnsafe('CREATE TRIGGER v212_access_delay BEFORE UPDATE ON "StudentPortal" FOR EACH ROW EXECUTE FUNCTION v212_access_delay()');
 const partials=await prisma.studentPortal.findMany({where:{...scope,studentNo:{startsWith:'P'}},orderBy:{id:'asc'}}),partial=await issue(partials.map(p=>p.id));assert.equal(partial.data.created,150);assert.equal(partial.data.failed.length,100);
 const firstHash=(await prisma.studentPortal.findUniqueOrThrow({where:{id:partials[0].id}})).codeHash;
 await prisma.$executeRawUnsafe('DROP TRIGGER v212_access_delay ON "StudentPortal"');assert.equal((await issue(partials.map(p=>p.id))).data.created,100);assert.equal((await prisma.studentPortal.findUniqueOrThrow({where:{id:partials[0].id}})).codeHash,firstHash);
 const audits=await prisma.auditLog.findMany({where:{actorUserId:admin.id}});assert(!JSON.stringify(audits).includes(code));assert(!JSON.stringify(audits).includes(studentToken));
 // The existing year/profile center is tested independently of legacy portal-only records.
 const students=Array.from({length:1000},(_,i)=>({id:prefix+'student'+i,schoolId:school.id,studentNo:'N'+studentNo(i),name:'Sentetik Yeni Öğrenci '+i,grade:'8',branch:i%2?'B':'A'}));
 await prisma.yksStudent.createMany({data:students});
 const profiles=students.map((s,i)=>({id:prefix+'profile'+i,schoolId:school.id,academicYear,studentId:s.id,studentNo:s.studentNo,name:s.name,nameKey:require('../../apps/api/lib/student-identity.ts').studentNameKey(s.name),grade:s.grade,branch:s.branch}));
 await prisma.studentYearIdentity.createMany({data:profiles});
 let centerIssued=0;for(let start=0;start<profiles.length;start+=100){const body={...scope,targets:profiles.slice(start,start+100).map(p=>({profileId:p.id,expectedProfileVersion:1,expectedPortalVersion:null})),action:'missing',format:'json',requestId:crypto.randomUUID(),confirm:true},result=await call('/api/access-center/operations',token,body);assert.equal(result.data.issued,100);assert.equal(result.data.failed.length,0);centerIssued+=result.data.issued;if(start===0){const repeat=await call('/api/access-center/operations',token,body);assert.equal(repeat.data.reused,true);assert.equal(repeat.data.items.length,0);}}
 assert.equal(centerIssued,1000);const centerList=await call('/api/access-center/students?'+new URLSearchParams({...scope,page:'500'}),token);assert.equal(centerList.data.total,1000);assert.equal(centerList.data.items.length,0);
 const current=await prisma.studentPortal.findFirstOrThrow({where:{...scope,studentNo:profiles[0].studentNo}}),mixed=await call('/api/access-center/operations',token,{...scope,targets:[{profileId:profiles[0].id,expectedProfileVersion:1,expectedPortalVersion:current.version},{profileId:profiles[1].id,expectedProfileVersion:99,expectedPortalVersion:1}],action:'disable',requestId:crypto.randomUUID(),confirm:true});assert.equal(mixed.data.succeeded,1);assert.equal(mixed.data.failed.length,1);
 if(process.argv.includes('--browser'))await require('./v212-access-browser.cjs')({adminToken:token,schoolId:school.id,schoolName:school.name});
 fs.mkdirSync('test-results/v212',{recursive:true});fs.writeFileSync('test-results/v212/access-http.json',JSON.stringify({checks,syntheticOnly:true,acceptedCounts:[1,10,100,250,1000],lostResponseRecoveredWithoutRotation:true,partialBatchRetry:true,concurrentRequests:true,leadingZeroes:true,pdfAndXlsx:true,foreignSchoolDenied:true,realPersonalCodeLoginAndAssistant:true,secretValuesPersisted:false},null,2));console.log(checks.length+' v212 access checks passed');
})().catch(e=>{console.error(e.name,String(e.message).slice(0,250));process.exitCode=1}).finally(async()=>{await prisma.$executeRawUnsafe('DROP TRIGGER IF EXISTS v212_access_delay ON "StudentPortal"').catch(()=>{});await prisma.$executeRawUnsafe('DROP FUNCTION IF EXISTS v212_access_delay()').catch(()=>{});if(server)await new Promise(r=>server.close(r));await flushAuditWrites();await prisma.$disconnect()});
