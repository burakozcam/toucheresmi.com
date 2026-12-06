require('./v167-env.cjs');
const crypto=require('crypto'),fs=require('fs');
const {prisma}=require('../../apps/api/src/db.ts'),{app}=require('../../apps/api/src/server.ts'),{setTestMailTransport}=require('../../apps/api/src/mail-service.ts'),{hashPassword}=require('../../apps/api/src/passwords.ts'),{issueSession}=require('../../apps/api/src/auth-sessions.ts'),{passwordMail}=require('../../apps/api/src/password-mail.ts');
(async()=>{
 fs.mkdirSync('test-results/v167',{recursive:true});await prisma.securityRateBucket.deleteMany();
 const suffix=crypto.randomBytes(4).toString('hex'),password='Yerel tarayıcı başlangıç parolası!',passwordHash=await hashPassword(password),dealer=await prisma.dealer.create({data:{name:'V167 Tarayıcı Örnek Bayi'}});
 const make=(label,extra={})=>prisma.user.create({data:{email:`v167-ui-${crypto.randomUUID()}@example.invalid`,firstName:'Örnek',lastName:label,role:'DEALER',dealerId:dealer.id,passwordHash,...extra}});
 const desktop=await make('Masaüstü'),mobile=await make('Mobil'),temporary=await make('Geçici'),target=await make('Yöneticiİşlemi'),admin=await make('Yetkili',{role:'SUPER_ADMIN',dealerId:null,twoFactorEnabled:true});
 const session=await issueSession(admin,undefined,{mfaVerifiedAt:new Date()}),mails=[];
 setTestMailTransport({async sendMail(m){mails.push({to:m.to,subject:m.subject,text:m.text,html:m.html});fs.writeFileSync('test-results/v167/ui-mailbox.json',JSON.stringify(mails,null,2));return{accepted:[m.to],rejected:[]};}});
 const clean=u=>({id:u.id,email:u.email,firstName:u.firstName,lastName:u.lastName,role:u.role});
 fs.writeFileSync('test-results/v167/ui-fixture.json',JSON.stringify({password,users:{desktop:clean(desktop),mobile:clean(mobile),temporary:clean(temporary),target:clean(target),admin:clean(admin)},adminToken:session.token,mailTemplates:['RECOVERY','TEMPORARY','CHANGED'].map(kind=>passwordMail(kind,kind==='CHANGED'?undefined:kind==='RECOVERY'?'000123':'Synthetic-Long-Temporary-Password'))},null,2));
 const server=app.listen(4000,'127.0.0.1',()=>console.log('V167 synthetic API ready'));
 process.once('SIGTERM',()=>server.close(async()=>{await prisma.$disconnect();process.exit(0)}));
})().catch(()=>{console.error('Local v167 test service could not start');process.exitCode=1});
