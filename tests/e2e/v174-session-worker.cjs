require('./stabilization-env.cjs');
const {prisma}=require('../../apps/api/src/db.ts'),{issueSession}=require('../../apps/api/src/auth-sessions.ts');
(async()=>{try{const user=await prisma.user.findUniqueOrThrow({where:{id:process.argv[2]}});await issueSession(user,undefined,user.role==='SUPER_ADMIN'?{mfaVerifiedAt:new Date()}:{});process.stdout.write('issued');}finally{await prisma.$disconnect();}})().catch(()=>{console.error('Isolated session worker failed');process.exitCode=1});
