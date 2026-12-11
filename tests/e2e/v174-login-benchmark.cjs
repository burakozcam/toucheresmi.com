require('./stabilization-env.cjs');
process.env.KS_TEST_QUERY_METRICS='true';
if(process.argv[2]==='before'){
 const Module=require('node:module'),path=require('node:path'),{execFileSync}=require('node:child_process'),original=Module._extensions['.ts'];
 Module._extensions['.ts']=(module,file)=>{
  const rel=path.relative(process.cwd(),file).replaceAll('\\','/');
  if(['apps/api/src/security-routes.ts','apps/api/src/auth.ts','apps/api/src/auth-sessions.ts','apps/api/src/dealer-policy.ts','apps/api/src/server.ts'].includes(rel))return module._compile(require('typescript').transpile(execFileSync('git',['show','ddaa8bb:'+rel],{encoding:'utf8'}),{module:1,target:9,esModuleInterop:true}),file);
  return original(module,file);
 };
}
const fs=require('node:fs'),crypto=require('node:crypto'),{app}=require('../../apps/api/src/server.ts'),{prisma,queryMetrics}=require('../../apps/api/src/db.ts'),{hashPassword}=require('../../apps/api/src/passwords.ts');
(async()=>{let server;try{server=app.listen(4007,'127.0.0.1');await new Promise(r=>server.once('listening',r));const rows=[];
const dealer=await prisma.dealer.create({data:{name:'Benchmark '+crypto.randomUUID()}}),school=await prisma.school.create({data:{name:'Sentetik benchmark',duplicateKey:crypto.randomUUID()}}),password='Sentetik ölçüm parolası 94!';
for(const role of ['SUPER_ADMIN','DEALER','SCHOOL_ADMIN','MEMBER','STUDENT','PARENT']){
 const u=await prisma.user.create({data:{email:crypto.randomUUID()+'@example.invalid',passwordHash:await hashPassword(password),firstName:'Sentetik',lastName:'Ölçüm',role,...(role==='DEALER'?{dealerId:dealer.id}:{}),...(role==='SCHOOL_ADMIN'?{schoolId:school.id}:{})}});
 for(let i=0;i<3;i++){const loginQueries=queryMetrics.count,t=performance.now(),r=await fetch('http://127.0.0.1:4007/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:u.email,password,role})}),d=await r.json();if(!r.ok)throw Error(JSON.stringify(d));const loginMs=performance.now()-t;const loginQueryCount=queryMetrics.count-loginQueries;let accountQueryCount=null;let accountMs=null;if(d.token){const aq=queryMetrics.count,a=performance.now();const ar=await fetch('http://127.0.0.1:4007/api/account?panel=1',{headers:{Authorization:'Bearer '+d.token}});await ar.json();if(!ar.ok)throw Error('Account failed');accountMs=performance.now()-a;accountQueryCount=queryMetrics.count-aq;}rows.push({role,loginQueryCount,accountQueryCount,sample:i,cold:i===0,loginMs,accountMs,timing:r.headers.get('server-timing'),mfaChallenge:!!d.mfaRequired});}
}
const {newAccessSecrets,accessHash}=require('../../apps/api/src/temporary-core.ts'),secrets=newAccessSecrets(),temporary=await prisma.user.create({data:{email:crypto.randomUUID()+'@example.invalid',passwordHash:'!not-a-password',firstName:'Sentetik',lastName:'Geçici',role:'TEMPORARY'}});
await prisma.temporaryAccess.create({data:{userId:temporary.id,note:'Sentetik ölçüm',scopes:['PDF_TOOLS'],codeHash:accessHash('code',secrets.code),expiresAt:new Date(Date.now()+3600000),createdById:temporary.id}});
for(let i=0;i<3;i++){const q=queryMetrics.count,t=performance.now(),r=await fetch('http://127.0.0.1:4007/api/temporary/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:secrets.code})}),d=await r.json();if(!r.ok)throw Error('Temporary login failed');const loginMs=performance.now()-t,loginQueryCount=queryMetrics.count-q,aq=queryMetrics.count,a=performance.now(),ar=await fetch('http://127.0.0.1:4007/api/account?panel=1',{headers:{Authorization:'Bearer '+d.token}});await ar.json();if(!ar.ok)throw Error('Temporary account failed');rows.push({role:'TEMPORARY',sample:i,cold:i===0,loginMs,loginQueryCount,accountMs:performance.now()-a,accountQueryCount:queryMetrics.count-aq,mfaChallenge:false});}
fs.writeFileSync('test-results/v174/login-'+(process.argv[2]||'after')+'.json',JSON.stringify({environment:'isolated localhost PostgreSQL; no CAPTCHA/SMTP/network; SUPER_ADMIN password-to-MFA challenge only',rows},null,2));
}finally{if(server){server.closeAllConnections();await new Promise(r=>server.close(r));}await prisma.$disconnect();}})().catch(e=>{console.error(e.message);process.exitCode=1;});
