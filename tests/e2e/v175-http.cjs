require('./stabilization-env.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {app}=require('../../apps/api/src/server.ts'),{prisma}=require('../../apps/api/src/db.ts'),{issueSession}=require('../../apps/api/src/auth-sessions.ts'),{hashPassword}=require('../../apps/api/src/passwords.ts');
const out='test-results/v175',checks=[],suffix=crypto.randomUUID().slice(0,8);fs.mkdirSync(out,{recursive:true});let server;
const pass=s=>{checks.push(s);console.log('PASS',s)};
(async()=>{try{
 server=app.listen(4010,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const password='Yerel geçici kurum 42!',permanent='Yerel kalıcı kurum 63!',reset='Yerel sıfırlanan kurum 84!';
 const admin=await prisma.user.create({data:{role:'SUPER_ADMIN',email:`v175-${suffix}@example.invalid`,firstName:'Örnek',lastName:'Yönetici',passwordHash:await hashPassword('Yönetici sentetik parola 175!'),twoFactorEnabled:true}}),adminToken=(await issueSession(admin,undefined,{mfaVerifiedAt:new Date()})).token;
 const school=await prisma.school.create({data:{name:'Örnek Akademi '+suffix,city:'İstanbul',district:'Kadıköy',duplicateKey:crypto.randomUUID()}});
 async function req(path,body,token=adminToken,status=200,method='PATCH'){const r=await fetch('http://127.0.0.1:4010/api'+path,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const d=await r.json();assert.equal(r.status,status,path+': '+JSON.stringify(d).slice(0,200));return d;}
 const route='/admin/institution-accounts/'+school.id,patch=(body,status=200)=>req(route,body,adminToken,status),read=async()=> (await req('/admin/institution-accounts?id='+school.id,undefined,adminToken,200,'GET')).items[0];
 await patch({contactEmail:'contact@example.invalid'});await patch({capabilityOverrides:{pdf:false}});assert.equal((await read()).users.length,0);
 await patch({loginLocalPart:'ornek'+suffix});let row=await read();assert.equal(row.users.length,1);assert.equal(row.users[0].active,false);await patch({active:true},400);
 await patch({password:'12345678'},400);await patch({password});row=await read();assert.equal(row.users[0].active,false);assert.equal(row.users[0].setupExpiresAt,null);assert.equal(row.capabilityOverrides.pdf,false);
 await patch({active:true});const login=await req('/auth/login',{email:row.users[0].email,password,role:'SCHOOL_ADMIN'},'',200,'POST');assert.equal(login.user.mustChangePassword,true);
 await req('/account/password',{currentPassword:password,newPassword:permanent},login.token,200,'PATCH');
 const signed=await req('/auth/login',{email:row.users[0].email,password:permanent,role:'SCHOOL_ADMIN'},'',200,'POST'),schoolToken=signed.token;
 pass('Independent contact and permission patches do not create accounts; address preparation, password and activation are separate; weak passwords fail and first change is enforced');
 const before=await prisma.user.findUniqueOrThrow({where:{id:row.users[0].id}});
 const result=await patch({contactEmail:'changed@example.invalid'});assert(!('passwordHash'in result));await req('/account',undefined,schoolToken,200,'GET');
 await Promise.all([patch({capabilityOverrides:{excel:false}}),patch({capabilityOverrides:{tools:false}})]);
 row=await read();assert.equal(row.capabilityOverrides.pdf,false);assert.equal(row.capabilityOverrides.excel,false);assert.equal(row.capabilityOverrides.tools,false);
 const after=await prisma.user.findUniqueOrThrow({where:{id:before.id}});assert.equal(after.passwordHash,before.passwordHash);assert.equal(after.email,before.email);assert.equal(after.active,before.active);
 pass('Partial updates preserve credentials and live sessions; simultaneous different permission patches merge without overwriting earlier settings; responses never expose credential hashes');
 await patch({password:reset});await req('/account',undefined,schoolToken,401,'GET');const resetLogin=await req('/auth/login',{email:before.email,password:reset,role:'SCHOOL_ADMIN'},'',200,'POST');assert.equal(resetLogin.user.mustChangePassword,true);row=await read();assert.equal(row.contactEmail,'changed@example.invalid');assert.equal(row.capabilityOverrides.pdf,false);
 await patch({active:false});await req('/account',undefined,resetLogin.token,401,'GET');await patch({},400);await patch({capabilityOverrides:{invented:true}},400);await req(route,{active:true},schoolToken,401);
 pass('Password reset revokes sessions and reinstates the first-change gate; deactivation revokes sessions; empty/unknown patches and non-admin writes fail');
 const oldAdmin=(await issueSession(admin,undefined,{mfaVerifiedAt:new Date(Date.now()-10*60000)})).token;await req(route,{active:true},oldAdmin,403);const fresh=(await issueSession(admin,undefined,{mfaVerifiedAt:new Date()})).token;
 pass('The existing five-minute administrator MFA requirement remains mandatory for every partial write');
 const legacy=await prisma.school.create({data:{name:'Eski Adres Akademisi '+suffix,duplicateKey:crypto.randomUUID()}});const legacyUser=await prisma.user.create({data:{role:'SCHOOL_ADMIN',schoolId:legacy.id,email:`legacy-${suffix}@example.invalid`,passwordHash:before.passwordHash,firstName:'Eski',lastName:'Kurum'}});await req('/admin/institution-accounts/'+legacy.id,{contactEmail:'legacy-contact@example.invalid'},fresh);assert.equal((await prisma.user.findUniqueOrThrow({where:{id:legacyUser.id}})).email,legacyUser.email);
 pass('Legacy external login identities are preserved by unrelated partial writes');
 const base=JSON.parse(fs.readFileSync('test-results/v174/fixture.json'));
 const tokens={};for(const key of ['student']){const u=await prisma.user.findUniqueOrThrow({where:{id:base.users[key].id}});tokens[key]=(await issueSession(u)).token;}
 const dealer=await prisma.dealer.create({data:{name:'Örnek Bayi '+suffix}}),dealerUser=await prisma.user.create({data:{role:'DEALER',dealerId:dealer.id,email:'bayi'+suffix+'@example.invalid',passwordHash:before.passwordHash,firstName:'Örnek',lastName:'Bayi',emailVerifiedAt:new Date()}});tokens.dealer=(await issueSession(dealerUser)).token;
 // A usable institution fixture for visual acceptance, distinct from reset/deactivation tests.
 const institution=await prisma.school.create({data:{name:'Örnek Eğitim Kampüsü '+suffix,city:'İstanbul',district:'Kadıköy',duplicateKey:crypto.randomUUID()}}),institutionUser=await prisma.user.create({data:{role:'SCHOOL_ADMIN',schoolId:institution.id,email:'kampus'+suffix+'@kurumsalsinav.com',passwordHash:before.passwordHash,firstName:'Örnek',lastName:'Kurum'}});tokens.institution=(await issueSession(institutionUser)).token;
 fs.writeFileSync(out+'/fixture.json',JSON.stringify({admin:{token:fresh},school,legacy,base,tokens,password,permanent,reset}));fs.chmodSync(out+'/fixture.json',0o600);
}finally{fs.writeFileSync(out+'/http.json',JSON.stringify({checks},null,2));if(server){server.closeAllConnections();await new Promise(r=>server.close(r))}await prisma.$disconnect()}})().catch(e=>{console.error(e.stack);process.exitCode=1});
