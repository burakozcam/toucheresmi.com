require('./stabilization-env.cjs');
const {app}=require('../../apps/api/src/server.ts'),{prisma}=require('../../apps/api/src/db.ts');
const server=app.listen(4000,'127.0.0.1',()=>console.log('v175 localhost source API ready'));
process.once('SIGTERM',()=>{server.closeAllConnections();server.close(async()=>{await prisma.$disconnect();process.exit(0)})});
