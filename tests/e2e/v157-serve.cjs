require('./v157-env.cjs');
const fs=require('node:fs'),{execFileSync}=require('node:child_process');
const {prisma}=require('../../apps/api/dist/src/db.js'),{app}=require('../../apps/api/dist/src/server.js'),{issueSession}=require('../../apps/api/dist/src/auth-sessions.js');
(async()=>{
 execFileSync(process.execPath,[require.resolve('prisma/build/index.js'),'migrate','deploy','--schema','apps/api/prisma/schema.prisma'],{stdio:'inherit',env:process.env});
 const suffix=Date.now().toString(36);
 const user=await prisma.user.create({data:{email:`qa157-${suffix}@example.test`,firstName:'Test',lastName:'Yonetici',passwordHash:'local-test-only',role:'SUPER_ADMIN',twoFactorEnabled:true}});
 const token=(await issueSession(user,undefined,{mfaVerifiedAt:new Date()})).token;
 const publisher=await prisma.publisher.create({data:{name:'QA157 Yayınları '+suffix,normalizedName:'qa157-'+suffix}});
 const school=await prisma.school.create({data:{name:'QA157 Ortaokulu '+suffix,city:'İstanbul',district:'Kadıköy',duplicateKey:'qa157-'+suffix}});
 const template=await prisma.opticalTemplate.create({data:{name:'QA157 FMT '+suffix,originalFmt:'QA157 local fixture',layout:{lineLength:110,fields:{id:{start:1,length:5},name:{start:6,length:20},grade:{start:26,length:1},branch:{start:27,length:1},booklet:{start:28,length:1}},lessons:[{name:'MATEMATİK',start:38,length:73}]}}});
 fs.writeFileSync('/tmp/ks157-fixture.json',JSON.stringify({token,publisher,school,templateId:template.id,suffix}),{mode:0o600});
 app.listen(4158,'127.0.0.1',()=>console.log('v157 local production API ready'));
})().catch(async e=>{console.error(e);await prisma.$disconnect();process.exitCode=1});
