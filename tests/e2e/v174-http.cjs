require('./stabilization-env.cjs');
process.env.KS_TEST_QUERY_METRICS='true';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const {app}=require('../../apps/api/src/server.ts'),{prisma,queryMetrics}=require('../../apps/api/src/db.ts'),{hashPassword}=require('../../apps/api/src/passwords.ts'),{issueSession}=require('../../apps/api/src/auth-sessions.ts'),{recoveryCodes,encryptMfa}=require('../../apps/api/src/mfa-core.ts');
const f=JSON.parse(fs.readFileSync('test-results/stabilization/platform/fixture.json')),out='test-results/v174',checks=[];fs.mkdirSync(out,{recursive:true});let server;const suffix=crypto.randomUUID(),password='Kurum ilk parola 38!',newPassword='Kurum yeni parola 49!';
const pass=label=>{checks.push(label);console.log('PASS',label)};
async function req(route,token,body,expected=200,method){const r=await fetch('http://127.0.0.1:4008/api'+route,{method:method??(body?'POST':'GET'),headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body instanceof FormData?{}:{'Content-Type':'application/json'})},...(body?{body:body instanceof FormData?body:JSON.stringify(body)}:{})});const bytes=Buffer.from(await r.arrayBuffer());let d;try{d=JSON.parse(bytes)}catch{d=bytes}assert.equal(r.status,expected,route+': '+(Buffer.isBuffer(d)?d.toString().slice(0,100):JSON.stringify(d).slice(0,220)));return d;}
const put=(id,email,password,extra={})=>({email,active:true,capabilityOverrides:{},...(password?{password}:{}),...extra});
async function user(role,extra={}){return prisma.user.create({data:{email:role.toLowerCase()+'-'+crypto.randomUUID()+'@example.invalid',passwordHash:await hashPassword(password),firstName:'Sentetik',lastName:'Test',role,...extra}})}
(async()=>{try{
 server=app.listen(4008,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const statQueries=queryMetrics.count;await req('/home-statistics');assert.equal(queryMetrics.count-statQueries,0);pass('Public statistics performs zero actual Prisma SQL queries');
 let admin=await prisma.user.findUniqueOrThrow({where:{id:f.users.admin.id}}),adminToken=(await issueSession(admin,undefined,{mfaVerifiedAt:new Date()})).token;
 for(const role of ['DEALER','SCHOOL_ADMIN','MEMBER','STUDENT','PARENT']){
  const school=role==='SCHOOL_ADMIN'?await prisma.school.create({data:{name:'Oturum kurumu '+suffix,duplicateKey:crypto.randomUUID()}}):null;
  const a=await user(role,{...(role==='DEALER'?{dealerId:f.school.dealerId}:{}),...(school?{schoolId:school.id}:{})});const first=(await issueSession(a)).token,second=(await issueSession(a)).token;
  const old=await req('/account',first,null,401);assert.equal(old.code,'SESSION_REPLACED');assert.match(old.error,/başka bir cihaz/);assert.equal((await req('/account',second)).id,a.id);
  const unrelated=await user(role,{...(role==='DEALER'?{dealerId:f.school.dealerId}:{}),...(school?{schoolId:school.id}:{})});await issueSession(unrelated);await req('/account',second);
  const simultaneous=await Promise.all(Array.from({length:5},()=>issueSession(a)));assert.equal(await prisma.authSession.count({where:{userId:a.id,actorAdminId:null,revokedAt:null,expiresAt:{gt:new Date()}}}),1);
  let valid=0;for(const session of simultaneous){const r=await fetch('http://127.0.0.1:4008/api/account',{headers:{Authorization:'Bearer '+session.token}});if(r.status===200)valid++;else assert.equal(r.status,401);}assert.equal(valid,1);
 }pass('Five permanent roles: replacement message, old API rejection, independent accounts and five concurrent issuances retain one session');
 const admin2=await user('SUPER_ADMIN',{twoFactorEnabled:true,twoFactorSecret:encryptMfa(f.mfa.adminSecret)}),a2=(await issueSession(admin2,undefined,{mfaVerifiedAt:new Date()})).token;
 assert.equal((await req('/account',adminToken,null,401)).code,'SESSION_REPLACED');await req('/account',a2);
 adminToken=(await issueSession(admin,undefined,{mfaVerifiedAt:new Date()})).token;await req('/account',a2,null,401);
 const races=await Promise.all([issueSession(admin,undefined,{mfaVerifiedAt:new Date()}),issueSession(admin2,undefined,{mfaVerifiedAt:new Date()})]);assert.equal(await prisma.authSession.count({where:{role:'SUPER_ADMIN',actorAdminId:null,revokedAt:null,expiresAt:{gt:new Date()}}}),1);
 adminToken=(await issueSession(admin,undefined,{mfaVerifiedAt:new Date()})).token;
 pass('Global SUPER_ADMIN scope revokes other admins and serializes simultaneous different-admin logins');
 const {execFile}=require('node:child_process');await Promise.all(Array.from({length:3},(_,i)=>new Promise((resolve,reject)=>execFile(process.execPath,['--import','tsx','tests/e2e/v174-session-worker.cjs',i%2?admin.id:admin2.id],{env:process.env},(error,stdout)=>error?reject(error):resolve(stdout)))));assert.equal(await prisma.authSession.count({where:{role:'SUPER_ADMIN',actorAdminId:null,revokedAt:null,expiresAt:{gt:new Date()}}}),1);adminToken=(await issueSession(admin,undefined,{mfaVerifiedAt:new Date()})).token;
 const critical=await user('DEALER',{dealerId:f.school.dealerId}),session=await issueSession(critical),sessionId=require('jsonwebtoken').decode(session.token).jti;let release,entered,enterFailed;const enteredPromise=new Promise((r,j)=>{entered=r;enterFailed=j}),releasePromise=new Promise(r=>release=r);const transaction=prisma.$transaction(async tx=>{await require('../../apps/api/src/dealer-policy.ts').dealerPermission({...critical,sessionId},'canEvaluate',tx,true);entered();await releasePromise;},{timeout:10000});transaction.catch(enterFailed);await enteredPromise;let replaced=false;const replacing=issueSession(critical).then(value=>{replaced=true;return value});try{await new Promise(r=>setTimeout(r,50));assert.equal(replaced,false);}finally{release();}await transaction;await replacing;assert.equal((await req('/account',session.token,null,401)).code,'SESSION_REPLACED');
 pass('Three independent Node processes share global admin revocation; a critical transaction finishes under the session lock before replacement commits');

 const codes=recoveryCodes();const mfaUser=await user('DEALER',{dealerId:f.school.dealerId,twoFactorEnabled:true,twoFactorSecret:encryptMfa(f.mfa.adminSecret),recoveryHashes:codes.hashes});
 const previous=(await issueSession(mfaUser,undefined,{mfaVerifiedAt:new Date()})).token;
 const challenge=await req('/auth/login',null,{email:mfaUser.email,password,role:'DEALER'});assert(challenge.mfaRequired);await req('/account',previous);
 const signed=await req('/security/mfa/login',null,{challengeToken:challenge.challengeToken,code:codes.codes[0],trustDevice:false});await req('/account',previous,null,401);await req('/account',signed.token);
 await req('/security/mfa/login',null,{challengeToken:challenge.challengeToken,code:codes.codes[0]},401);
 await req('/security/logout',signed.token,{},200);await req('/account',signed.token,null,401);
 pass('Real password/MFA challenge leaves old session until successful factor; recovery code is single-use and logout revokes access');
 const schools=await Promise.all([0,1,2].map(i=>prisma.school.create({data:{name:'V174 sentetik kurum '+i+' '+suffix,duplicateKey:crypto.randomUUID(),dealerId:f.school.dealerId,activeAcademicYear:'2026-2027'}})));
 const emails=schools.map((_,i)=>'kurum'+i+'-'+suffix+'@kurumsalsinav.com');
 await req('/admin/institution-accounts/'+schools[0].id,adminToken,put('',emails[0]),200,'PUT');
 await req('/auth/login',null,{email:emails[0],password,role:'SCHOOL_ADMIN'},401);
 let list=await req('/admin/institution-accounts?search='+encodeURIComponent(suffix),adminToken);assert.equal(list.items.find(s=>s.id===schools[0].id).status,'PASSWORD_PENDING');
 await req('/admin/institution-accounts/'+schools[0].id,adminToken,put('',emails[0],password),200,'PUT');
 await req('/admin/institution-accounts/'+schools[1].id,adminToken,put('',emails[1],password),200,'PUT');
 await req('/admin/institution-accounts/'+schools[2].id,adminToken,put('',emails[0],password),409,'PUT');
 assert.equal(await prisma.user.count({where:{schoolId:schools[0].id,role:'SCHOOL_ADMIN'}}),1);
 let first=await req('/auth/login',null,{email:emails[0],password,role:'SCHOOL_ADMIN'});assert(first.user.mustChangePassword);
 await req('/optical/result-catalog',first.token,null,403);await req('/institution',first.token,null,403);
 await req('/account/password',first.token,{currentPassword:password,newPassword:'12345678'},400,'PATCH');
 const changed=await req('/account/password',first.token,{currentPassword:password,newPassword},200,'PATCH');await req('/account',first.token,null,401);let schoolToken=changed.token;
 assert.equal((await req('/account',schoolToken)).mustChangePassword,false);
 pass('Institution preparation rejects missing password and email collisions; one account, mandatory first change and eight-character common-password guard');
 const source=await prisma.opticalResult.findFirstOrThrow({where:{schoolId:f.school.id,nextRevision:null}}),snapshot=require('../../apps/api/src/result-snapshot-validation.ts').readResultSnapshot(source.snapshot);
 const own=structuredClone(snapshot);own.schoolName=schools[0].name;
 const {encryptIdentity}=require('../../apps/api/src/result-identity.ts');own.data.students[0].identityEncrypted=encryptIdentity('10000000146');own.data.students[0].identityHash='sensitive-identity-fixture';
 const r1=await prisma.opticalResult.create({data:{schoolId:schools[0].id,keyId:source.keyId,templateId:source.templateId,academicYear:'2026-2027',filename:'sentetik-admin.txt',createdById:admin.id,snapshot:own,studentPublished:true}});
 const r2=await prisma.opticalResult.create({data:{schoolId:schools[1].id,keyId:source.keyId,templateId:source.templateId,academicYear:'2026-2027',filename:'sentetik-bayi.txt',createdById:f.users.dealer.id,snapshot:own,studentPublished:true}});
 const dealerOwn=await prisma.opticalResult.create({data:{schoolId:schools[0].id,keyId:source.keyId,templateId:source.templateId,academicYear:'2026-2027',filename:'sentetik-ortak-bayi.txt',createdById:f.users.dealer.id,snapshot:own,studentPublished:true}});
 const catalog=await req('/optical/result-catalog',schoolToken);assert.deepEqual(catalog.schools.map(s=>s.id),[schools[0].id]);assert(catalog.exams.some(e=>e.id===source.keyId));
 const ownView=await req('/optical/result-exams/'+source.keyId+'?schoolId='+schools[0].id,schoolToken);assert(ownView.sourceResultIds.includes(r1.id));assert(ownView.sourceResultIds.includes(dealerOwn.id));assert(!ownView.sourceResultIds.includes(r2.id));const serialized=JSON.stringify(ownView);assert(!serialized.includes('identityEncrypted'));assert(!serialized.includes('sensitive-identity-fixture'));assert(!serialized.includes('10000000146'));
 await req('/optical/result-exams/'+source.keyId+'?schoolId='+schools[1].id,schoolToken,null,403);await req('/optical/results/'+r2.id,schoolToken,null,404);
 await req('/optical/result-exams/'+source.keyId+'/export?schoolId='+schools[1].id,schoolToken,null,403);
 for(const format of ['pdf','xlsx','zip']){
  const bytes=await req('/optical/result-exams/'+source.keyId+'/export?schoolId='+schools[0].id+'&format='+format+'&hideIdentity=false',schoolToken);assert(Buffer.isBuffer(bytes));assert(bytes.length>100);fs.writeFileSync(out+'/institution-report.'+format,bytes);
  if(format==='pdf'){const pages=await require('../../apps/api/lib/pdf-text.cjs').readPdfText(bytes);assert(!JSON.stringify(pages).includes('10000000146'));}
  if(format==='zip'){const JSZip=require('../../apps/web/public/vendor/jszip.min.js'),zip=await JSZip.loadAsync(bytes,{checkCRC32:true});for(const file of Object.values(zip.files)){if(file.dir)continue;const pages=await require('../../apps/api/lib/pdf-text.cjs').readPdfText(await file.async('nodebuffer'));assert(!JSON.stringify(pages).includes('10000000146'));}}
  if(format==='xlsx'){const x=require('xlsx'),book=x.read(bytes);const text=JSON.stringify(book);assert(!text.includes('10000000146'));assert(!text.includes('sensitive-identity-fixture'));}
 }
 await req('/optical/txt-files/'+f.txtId+'/download',schoolToken,null,403);await req('/admin/home-statistics',schoolToken,null,403);await req('/optical/keys',schoolToken,{name:'forbidden'},403);await req('/schools',schoolToken,{name:'forbidden'},403);
 pass('Shared admin/dealer result visibility, institution ID isolation, PDF/XLSX/ZIP generation and TC/identity response boundary; global/raw-file writes denied');
 // Give the institution the original public FMT and exercise the real TXT/CPU/save path.
 const template=await prisma.opticalTemplate.findUniqueOrThrow({where:{id:f.templateId}});await prisma.opticalTemplate.update({where:{id:template.id},data:{ownerDealerId:null}});
 const upload=new FormData();upload.append('files',new Blob([fs.readFileSync('tests/fixtures/v165/7108-anonymous.txt')]),'kurum-sentetik.txt');
 const uploaded=await req('/optical/txt-files',schoolToken,upload,201);const evalBody={fileIds:[uploaded[0].id],schoolId:schools[0].id,templateId:template.id,keyId:f.keyId,confirmWarnings:'true'};
 const preview=await req('/optical/preview',schoolToken,evalBody);const evaluated=await req('/optical/evaluate',schoolToken,{...evalBody,previewToken:preview.previewToken},201);assert(evaluated.id);const nextPreview=await req('/optical/preview',schoolToken,evalBody);const repeated=await req('/optical/evaluate',schoolToken,{...evalBody,previewToken:nextPreview.previewToken});assert.equal(repeated.id,evaluated.id);
 pass('Institution real TXT archive, FMT preview, CPU evaluation, persistence and duplicate submission reuse the shared engine');
 const questions=own.data.questions;const privateKey=await req('/institution/exams',schoolToken,{name:'Özel Matematik Denemesi',grade:8,penalty:3,questions},201);assert.equal(privateKey.name,'Özel Matematik Denemesi');assert((await req('/institution/exams',schoolToken)).some(k=>k.id===privateKey.id));assert(!(await req('/optical/keys',schoolToken)).some(k=>k.id===privateKey.id));
 const privateBody={...evalBody,keyId:privateKey.id};const pp=await req('/optical/preview',schoolToken,privateBody);const privateResult=await req('/optical/evaluate',schoolToken,{...privateBody,previewToken:pp.previewToken},201);assert.equal(privateResult.keyName,'Özel Matematik Denemesi');
 let secondSchool=await req('/auth/login',null,{email:emails[1],password,role:'SCHOOL_ADMIN'});secondSchool=await req('/account/password',secondSchool.token,{currentPassword:password,newPassword},200,'PATCH');assert.equal((await req('/institution/exams',secondSchool.token)).length,0);const foreignUpload=new FormData();foreignUpload.append('files',new Blob([fs.readFileSync('tests/fixtures/v165/7108-anonymous.txt')]),'ikinci-kurum.txt');const ownArchive=await req('/optical/txt-files',secondSchool.token,foreignUpload,201);await req('/optical/preview',secondSchool.token,{...privateBody,fileIds:[ownArchive[0].id],schoolId:schools[1].id},400);
 pass('Private institution exam is evaluated by the shared engine, excluded from global catalogs and rejected for a second institution');
 const layout=template.layout;const ownFmt=await req('/optical/fmt-authoring',schoolToken,{name:'Kuruma özel FMT',grade:8,layout,source:null,choices:{},confirmed:true},201);const storedFmt=await prisma.opticalTemplate.findUniqueOrThrow({where:{id:ownFmt.id}});assert.equal(storedFmt.ownerSchoolId,schools[0].id);assert.equal(storedFmt.active,false);assert.equal(storedFmt.institutionEnabled,true);
 assert((await req('/optical/evaluation-templates',schoolToken)).some(t=>t.id===ownFmt.id));assert(!(await req('/optical/evaluation-templates',secondSchool.token)).some(t=>t.id===ownFmt.id));await req('/optical/fmt-inspect/'+ownFmt.id,secondSchool.token,null,404);await req('/optical/templates/'+template.id,schoolToken,{active:false},404,'PATCH');
 const ownFmtBody={...evalBody,templateId:ownFmt.id};const ofp=await req('/optical/preview',schoolToken,ownFmtBody);assert(ofp.previewToken);
 await req('/optical/templates/'+ownFmt.id,schoolToken,{active:false},200,'PATCH');assert(!(await req('/optical/evaluation-templates',schoolToken)).some(t=>t.id===ownFmt.id));await req('/optical/templates/'+ownFmt.id,schoolToken,{active:true},200,'PATCH');assert.equal((await prisma.opticalTemplate.findUniqueOrThrow({where:{id:ownFmt.id}})).active,false);
 pass('Institution-owned FMT persists, previews through the shared parser, excludes other institutions and stays globally inactive across enable/disable');

 const removal=await req('/optical/result-groups/remove',adminToken,{resultIds:[privateResult.id],confirm:false});assert.equal(removal.groups[0].school,schools[0].name);assert(removal.groups[0].students>0);await req('/optical/result-groups/remove',schoolToken,{resultIds:[privateResult.id],confirm:true,expectedDigest:removal.digest},403);
 await req('/optical/result-groups/remove',adminToken,{resultIds:[privateResult.id,'missing-id'],confirm:true,expectedDigest:removal.digest},404);assert(!(await prisma.opticalResult.findUniqueOrThrow({where:{id:privateResult.id}})).snapshot.deletedAt);
 await req('/optical/result-groups/remove',adminToken,{resultIds:[privateResult.id],confirm:true,expectedDigest:'0'.repeat(64)},409);await req('/optical/result-groups/remove',adminToken,{resultIds:[privateResult.id],confirm:true,expectedDigest:removal.digest});assert((await prisma.opticalResult.findUniqueOrThrow({where:{id:privateResult.id}})).snapshot.deletedAt);assert(await prisma.opticalKey.findUnique({where:{id:privateKey.id}}));assert(!(await prisma.opticalResult.findUniqueOrThrow({where:{id:r2.id}})).snapshot.deletedAt);
 pass('Result group removal previews real counts, rejects foreign/missing/stale input without partial writes and preserves definitions/other institutions');

 await req('/admin/institution-accounts/'+schools[0].id,adminToken,put('',emails[0],null,{capabilityOverrides:{viewResults:false,evaluate:false,pdf:false,tools:false}}),200,'PUT');
 await req('/optical/result-catalog',schoolToken,null,403);await req('/optical/preview',schoolToken,evalBody,403);await req('/tools/authorize',schoolToken,null,403);
 await req('/admin/institution-accounts/'+schools[0].id,adminToken,put('',emails[0],null,{active:false}),200,'PUT');await req('/account',schoolToken,null,401);
 await req('/admin/institution-accounts/'+schools[0].id,adminToken,put('',emails[0],password),200,'PUT');first=await req('/auth/login',null,{email:emails[0],password,role:'SCHOOL_ADMIN'});assert(first.user.mustChangePassword);schoolToken=(await req('/account/password',first.token,{currentPassword:password,newPassword},200,'PATCH')).token;
 pass('Permission changes reject existing sessions immediately, deactivation revokes and admin password reset re-enforces first change');
 const tasks=await req('/admin/action-items?category=institutions',adminToken);assert(tasks.total>0);await req('/admin/action-items',schoolToken,null,403);const targeted=await req('/admin/institution-accounts?id='+schools[0].id,adminToken);assert.equal(targeted.total,1);assert.equal(targeted.items[0].id,schools[0].id);pass('Action items derive real missing account/password states and reject non-admin access');
 const {homeStatisticsStore}=require('../../apps/api/src/home-statistics-routes.ts');let stats=await req('/admin/home-statistics',adminToken);const beforeDraft=await req('/home-statistics');const data={enabled:true,animate:true,cards:[{id:'exams',value:17,visible:true},{id:'keys',value:9,visible:false}]};
 await req('/admin/home-statistics',adminToken,{data,revision:stats.revision,publish:false},200,'PUT');assert.deepEqual(await req('/home-statistics'),beforeDraft);
 stats=await req('/admin/home-statistics',adminToken);await req('/admin/home-statistics',adminToken,{data,revision:stats.revision,publish:true},200,'PUT');assert.equal((await req('/home-statistics')).cards.length,1);
 await req('/admin/home-statistics',adminToken,{data,revision:stats.revision,publish:true},409,'PUT');await req('/admin/home-statistics',adminToken,{data:{...data,cards:[{id:'users',value:-1,visible:true}]},revision:'bad',publish:true},400,'PUT');
 await req('/admin/home-statistics',null,{data,revision:'bad',publish:true},401,'PUT');
 const {StatisticsStore}=require('../../apps/api/src/home-statistics.ts');assert.equal((await new StatisticsStore(process.env.STORAGE_DIR).read()).published.cards[0].value,17);
 stats=await homeStatisticsStore.read();await homeStatisticsStore.write({...data,enabled:false},stats.revision,true);assert.equal((await req('/home-statistics')).cards.length,0);
 pass('Statistics draft/publication, hidden cards/section, optimistic concurrency, invalid/unauthorized writes and process-independent file persistence');
 const account=await prisma.user.findUniqueOrThrow({where:{email:emails[0]}});f.users.admin.token=adminToken;f.v174={schools,schoolUser:{id:account.id,email:emails[0],token:schoolToken,password:newPassword},adminToken};fs.writeFileSync(out+'/fixture.json',JSON.stringify(f));
}finally{fs.writeFileSync(out+'/http.json',JSON.stringify({checks},null,2));if(server){server.closeAllConnections();await new Promise(r=>server.close(r));}await prisma.$disconnect();}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
