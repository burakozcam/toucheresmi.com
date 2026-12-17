require('./v200-phase2-env.cjs');
const {app}=require('../../apps/api/dist/src/server.js'),{prisma}=require('../../apps/api/dist/src/db.js');const server=app.listen(4187,'127.0.0.1',()=>console.log('YKS isolated compiled API 4187'));
process.once('SIGTERM',()=>{server.closeAllConnections();server.close(async()=>{await prisma.$disconnect();process.exit(0)})});
