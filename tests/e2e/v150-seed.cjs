require('./v149-env.cjs');
const fs=require('node:fs'),crypto=require('node:crypto'),bcrypt=require('bcryptjs');
const {prisma}=require('../../apps/api/src/db.ts'),{issueSession}=require('../../apps/api/src/auth-sessions.ts'),{credentialVersion}=require('../../apps/api/src/credentials.ts');
(async()=>{
 const fixture=JSON.parse(fs.readFileSync('/tmp/ks-v149-browser-fixture.json'));
 const password=crypto.randomBytes(20).toString('base64url'),passwordHash=await bcrypt.hash(password,12),suffix=fixture.suffix;
 const users={};
 for(const role of ['DEALER','SUPER_ADMIN']){
  const user=await prisma.user.create({data:{email:`v150-${role.toLowerCase()}-${suffix}@example.test`,firstName:'Sentetik',lastName:role,role,passwordHash,twoFactorEnabled:role==='SUPER_ADMIN',...(role==='DEALER'?{dealer:{create:{name:'V150 sentetik bayi'}}}:{})}});
  users[role]={email:user.email,password,token:(await issueSession(user,undefined,role==='SUPER_ADMIN'?{mfaVerifiedAt:new Date()}:{})).token};
  if(role==='SUPER_ADMIN'){
   const cookie=crypto.randomBytes(32).toString('base64url');
   await prisma.trustedDevice.create({data:{userId:user.id,tokenHash:crypto.createHash('sha256').update(cookie).digest('hex'),credentialVersion:credentialVersion(passwordHash),label:'Yerel v150 kabul',expiresAt:new Date(Date.now()+86400000)}});
   users[role].cookie=cookie;
  }
 }
 const source=await prisma.opticalResult.findFirstOrThrow({where:{schoolId:fixture.openSchool.id}});
 // School has several unrelated exams. Number lookup must not hydrate all snapshots.
 for(let i=0;i<8;i++){
  const key=await prisma.opticalKey.create({data:{name:`V150 ilgisiz sınav ${suffix}-${i}`,questions:source.snapshot.data.questions,penalty:3}});
  const snapshot=structuredClone(source.snapshot);snapshot.keyName=key.name;
  snapshot.data.students=Array.from({length:150},(_,n)=>({...source.snapshot.data.students[0],id:String(5000+n),studentNo:String(5000+n),name:`Sentetik ${n}`}));
  await prisma.opticalResult.create({data:{schoolId:source.schoolId,keyId:key.id,templateId:source.templateId,createdById:source.createdById,filename:'v150-synthetic',snapshot,studentPublished:true}});
 }
 fs.writeFileSync('/tmp/ks-v150-fixture.json',JSON.stringify({...fixture,users}),{mode:0o600});
 console.log('V150 sentetik hız örneği hazır; hesap bilgileri yazdırılmadı.');
})().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>prisma.$disconnect());
