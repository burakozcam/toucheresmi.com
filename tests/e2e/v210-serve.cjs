require('./v210-env.cjs');require('tsx/cjs');
const fs=require('node:fs'),{app}=require('../../apps/api/src/server.ts'),{prisma}=require('../../apps/api/src/db.ts'),{issueSession}=require('../../apps/api/src/auth-sessions.ts');
(async()=>{const session=await issueSession(await prisma.user.findUniqueOrThrow({where:{id:'v210-admin'}}),undefined,{mfaVerifiedAt:new Date()});fs.writeFileSync('test-results/v210/auth.json',JSON.stringify({token:session.token}),{mode:0o600});app.listen(4191,'127.0.0.1',()=>console.log('v210 isolated API ready'));})();
