// Existing disposable localhost DB only. Never loads production credentials.
require('./stabilization-env.cjs');
const fs=require('node:fs'),crypto=require('node:crypto'),{prisma}=require('../../apps/api/src/db.ts'),{issueSession}=require('../../apps/api/src/auth-sessions.ts'),{hashPassword}=require('../../apps/api/src/passwords.ts');
(async()=>{try{
 const old=JSON.parse(fs.readFileSync('test-results/v175/fixture.json')),roles={};
 for(const [name,token] of Object.entries({admin:old.admin.token,...old.tokens})){
  const claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url')),user=await prisma.user.findUniqueOrThrow({where:{id:claims.sub??claims.id}});roles[name]={user:{id:user.id,role:user.role,firstName:user.firstName,lastName:user.lastName},token:(await issueSession(user,undefined,{mfaVerifiedAt:new Date()})).token};
 }
 const password='Örnek yerel güvenli parola 176!';
 for(const role of ['MEMBER','PARENT']){
  const email=`v176-${role.toLowerCase()}@example.invalid`;let user=await prisma.user.findUnique({where:{email}});if(!user)user=await prisma.user.create({data:{email,role,firstName:'Örnek',lastName:role==='MEMBER'?'Öğretmen':'Veli',passwordHash:await hashPassword(password),emailVerifiedAt:new Date()}});roles[role.toLowerCase()]={user:{id:user.id,role:user.role,firstName:user.firstName,lastName:user.lastName},token:(await issueSession(user)).token};
 }
 await prisma.user.updateMany({where:{email:'v176-passwordless@kurumsalsinav.com'},data:{passwordHash:require('../../apps/api/lib/institution-login.ts').INSTITUTION_PASSWORD_NOT_SET}});
 const schools=[];for(const status of ['empty','passwordless','inactive','active']){
  const name='v176 Örnek '+status;let school=await prisma.school.findFirst({where:{name}});if(!school)school=await prisma.school.create({data:{name,city:'İstanbul',district:'Kadıköy',duplicateKey:crypto.randomUUID()}});
  if(status!=='empty'&&!await prisma.user.findFirst({where:{schoolId:school.id}}))await prisma.user.create({data:{role:'SCHOOL_ADMIN',schoolId:school.id,email:`v176-${status}@kurumsalsinav.com`,firstName:'Örnek',lastName:'Kurum',passwordHash:status==='passwordless'?require('../../apps/api/lib/institution-login.ts').INSTITUTION_PASSWORD_NOT_SET:await hashPassword(password),active:status==='active',mustChangePassword:status==='passwordless',setupExpiresAt:status==='passwordless'?new Date(0):null}});schools.push({...school,status});
 }
 fs.writeFileSync('test-results/v176/fixture.json',JSON.stringify({roles,schools,old,password}),{mode:0o600});console.log('v176 synthetic localhost fixture ready; credentials not logged.');
}finally{await prisma.$disconnect()}})().catch(e=>{console.error(e);process.exitCode=1});
