// Uses only the pre-existing disposable localhost QA database; never loads production env.
require('./stabilization-env.cjs');process.env.KS_TEST_QUERY_METRICS='true';
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {app}=require('../../apps/api/src/server.ts'),{prisma,queryMetrics}=require('../../apps/api/src/db.ts'),{hashPassword}=require('../../apps/api/src/passwords.ts'),{issueSession}=require('../../apps/api/src/auth-sessions.ts'),{encryptMfa,totp}=require('../../apps/api/src/mfa-core.ts');
const {invalidatePublicCache}=require('../../apps/api/src/public-response-cache.ts');
const out='test-results/v177',checks=[],suffix=crypto.randomUUID().slice(0,8);let server;
function pass(id,details){checks.push({id,status:'passed',details});console.log('PASS',id);fs.writeFileSync(out+'/http.json',JSON.stringify(checks,null,2));}
(async()=>{try{
 server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port;
 const f=JSON.parse(fs.readFileSync(out+'/fixture.json')),admin=await prisma.user.findUniqueOrThrow({where:{id:f.roles.admin.user.id}}),adminToken=(await issueSession(admin,undefined,{mfaVerifiedAt:new Date()})).token;
 async function req(p,{body,token,method=body?'POST':'GET',status=200}={}){const r=await fetch(base+'/api'+p,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},...(body?{body:body instanceof FormData?body:JSON.stringify(body)}:{})});const d=await r.json();assert.equal(r.status,status,p+': '+JSON.stringify(d).slice(0,160));return d;}
 const password='Yerel güvenli kurum 177!',secret='JBSWY3DPEHPK3PXP',local='v177'+suffix;
 const school=await prisma.school.create({data:{name:'v177 QA Kurumu '+suffix,city:'İstanbul',district:'Kadıköy',duplicateKey:crypto.randomUUID()}});
 const user=await prisma.user.create({data:{email:local+'@kurumsalsinav.com',role:'SCHOOL_ADMIN',schoolId:school.id,firstName:'Örnek',lastName:'Kurum',passwordHash:await hashPassword(password),twoFactorEnabled:true,twoFactorSecret:encryptMfa(secret),twoFactorCounter:-1n}});
 const login=email=>req('/auth/login',{body:{email,password,role:'SCHOOL_ADMIN'}});
 for(const email of [local,' '+local.toUpperCase()+'@KURUMSALSINAV.COM ']){const result=await login(email);assert.equal(result.mfaRequired,true);assert(!result.token);}
 for(const email of [local+'@kurumsalsinav.com@kurumsalsinav.com','adı','ada sinav'])await req('/auth/login',{body:{email,password,role:'SCHOOL_ADMIN'},status:400});
 const challenge=await login(local);const verified=await req('/security/mfa/login',{body:{challengeToken:challenge.challengeToken,code:totp(secret,Math.floor(Date.now()/30000)),trustDevice:false}});assert.equal(verified.user.role,'SCHOOL_ADMIN');assert(verified.token);
 await req('/admin/institution-accounts',{token:verified.token,status:403});
 await prisma.user.update({where:{id:user.id},data:{active:false}});await req('/auth/login',{body:{email:local,password,role:'SCHOOL_ADMIN'},status:401});await prisma.user.update({where:{id:user.id},data:{active:true,twoFactorCounter:-1n}});
 pass('institution-normalization-mfa-isolation',{localAndPasted:true,malformedRejected:true,mfaRequired:true,inactiveRejected:true});
 const legacyEmail=local+'@legacy.example.invalid';const legacy=await prisma.user.create({data:{email:legacyEmail,role:'SCHOOL_ADMIN',schoolId:school.id,firstName:'Eski',lastName:'Adres',passwordHash:await hashPassword(password),twoFactorEnabled:true,twoFactorSecret:encryptMfa(secret)}});
 assert.equal((await login(legacyEmail.toUpperCase())).mfaRequired,true);await req('/auth/login',{body:{email:legacyEmail,password,role:'MEMBER'},status:401});await prisma.user.update({where:{id:legacy.id},data:{email:local+'+eski@kurumsalsinav.com'}});assert.equal((await login(local+'+ESKI@kurumsalsinav.com')).mfaRequired,true);await prisma.user.update({where:{id:legacy.id},data:{email:legacyEmail}});pass('legacy-address-and-role-boundary');
 const publisher=await prisma.publisher.create({data:{name:'v177 QA Logo '+suffix,normalizedName:'v177-qa-'+suffix,publicSlug:'v177-qa-'+suffix}}),without=await prisma.publisher.create({data:{name:'v177 QA Logosuz '+suffix,normalizedName:'v177-without-'+suffix,publicSlug:'v177-without-'+suffix}});
 const sharp=require('sharp'),bytes=await sharp({create:{width:240,height:80,channels:4,background:'#2154b2'}}).png().toBuffer();
 const body=new FormData();body.set('logo',new Blob([bytes],{type:'image/png'}),'qa-logo.png');body.set('expectedUpdatedAt','');await req('/admin/publisher-logos/'+publisher.id,{body,token:adminToken,method:'PUT'});
 const created=[];for(let i=0;i<20;i++)created.push(await prisma.publishedAnswerKey.create({data:{publisherId:i===19?without.id:publisher.id,examName:'v177 QA Deneme '+suffix+' '+i,grade:8,published:true,publishedAt:new Date(Date.now()+1000+i),createdByUserId:admin.id}}));
 const schedule=await prisma.examScheduleEntry.create({data:{publisherId:publisher.id,level:'8',sequence:1,examDate:new Date('2026-12-16'),scope:'Yalnız sentetik kabul kaydı',published:true,answerKeyId:created[0].id}});
 await invalidatePublicCache();
 let before=queryMetrics.count;const small=await req('/answer-keys?search='+suffix+'&limit=1');const smallQueries=queryMetrics.count-before;
 before=queryMetrics.count;const large=await req('/answer-keys?search='+suffix+'&limit=30');const largeQueries=queryMetrics.count-before;
 assert.equal(large.items.length,20);assert(largeQueries<=smallQueries+1,'Logo query cost grows with cards');
 for(const row of large.items)assert.equal(!!row.publisher.logo,row.publisherId===publisher.id);
 const stored=await prisma.publisherLogo.findUniqueOrThrow({where:{publisherId:publisher.id}});assert(!JSON.stringify(large).includes(stored.storedName));assert(!JSON.stringify(large).includes(stored.checksum));
 const imageUrl=base+'/api/publishers/'+publisher.id+'/logo?v='+encodeURIComponent(stored.updatedAt.toISOString());before=queryMetrics.count;const image=await fetch(imageUrl);assert.equal(image.status,200);assert.equal(crypto.createHash('sha256').update(Buffer.from(await image.arrayBuffer())).digest('hex'),stored.checksum);
 const logoColdQueries=queryMetrics.count-before;before=queryMetrics.count;const repeated=await fetch(imageUrl);await repeated.arrayBuffer();const logoHitQueries=queryMetrics.count-before;assert.equal(repeated.headers.get('x-public-cache'),'HIT');assert.equal(logoHitQueries,0);
 const detail=await req('/answer-keys/'+created[0].id);assert(detail.publisher.logo.updatedAt);
 const cal=await req('/exam-schedule/'+schedule.id);assert.equal(cal.publisher.id,publisher.id);assert.equal(cal.publisher.logo.updatedAt,detail.publisher.logo.updatedAt);
 pass('publisher-logo-relations-and-bounded-cost',{oneCardQueries:smallQueries,twentyCardQueries:largeQueries,privateMetadataExcluded:true,originalImageChecksum:true,logoColdQueries,logoHitQueries});
 // Independent server-side enforcement: OAuth has no accepting endpoint even with crafted roles/tokens.
 const disabled=await fetch(base+'/api/auth/google/callback?code=forged&state=forged');assert.equal(disabled.status,401);const authenticated=await fetch(base+'/api/auth/google/callback?code=forged&state=forged',{headers:{Authorization:'Bearer '+adminToken}});assert.equal(authenticated.status,404);pass('google-callback-unavailable');
 f.v177={schoolId:school.id,institutionId:user.id,local,email:user.email,password,secret,legacyEmail,publisherId:publisher.id,withoutLogoId:without.id,keyId:created[0].id,search:suffix,scheduleId:schedule.id};f.roles.admin.token=adminToken;
 fs.writeFileSync(out+'/fixture.json',JSON.stringify(f),{mode:0o600});
}finally{if(server){server.closeAllConnections();await new Promise(r=>server.close(r));}await prisma.$disconnect();fs.writeFileSync(out+'/http.json',JSON.stringify(checks,null,2)+'\n')}})().catch(e=>{console.error(e);process.exitCode=1});
