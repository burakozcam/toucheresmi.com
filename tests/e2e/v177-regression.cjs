// Reuse unchanged regression assertions, with this release's synthetic sessions/output paths.
require('./stabilization-env.cjs');
const {spawn}=require('node:child_process'),path=require('node:path');
const {app}=require('../../apps/api/dist/src/server.js'),{prisma}=require('../../apps/api/src/db.ts');
const modes={tools:['v176-tools.cjs','merge,image-crop'],institutions:['v176-browser.cjs','institutions,exams']};
const selected=modes[process.argv[2]];if(!selected)throw Error('Choose tools or institutions');
(async()=>{let server;try{
 server=app.listen(4000,'127.0.0.1');await new Promise((resolve,reject)=>{server.once('listening',resolve);server.once('error',reject)});
 const fs=require('node:fs'),{issueSession}=require('../../apps/api/src/auth-sessions.ts'),file='test-results/v177/fixture.json',f=JSON.parse(fs.readFileSync(file));
 const admin=await prisma.user.findUniqueOrThrow({where:{id:f.roles.admin.user.id}});f.roles.admin.token=(await issueSession(admin,undefined,{mfaVerifiedAt:new Date()})).token;fs.writeFileSync(file,JSON.stringify(f),{mode:0o600});
 const check=await fetch('http://localhost:4000/api/account',{headers:{Authorization:'Bearer '+f.roles.admin.token}});if(check.status!==200)throw Error('Synthetic admin session check: '+check.status);
 const child=spawn(process.execPath,['--import','tsx',path.join(__dirname,selected[0]),selected[1]],{stdio:'inherit',env:{...process.env,KS_QA_RELEASE:'v177'}});
 const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('exit',resolve)});if(code!==0)process.exitCode=1;
}finally{if(server?.listening){server.closeAllConnections();await new Promise(r=>server.close(r));}await prisma.$disconnect();}})().catch(e=>{console.error(e);process.exitCode=1});
