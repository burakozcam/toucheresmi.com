require('./v200-phase3-env.cjs');const {app}=require('../../apps/api/dist/src/server.js'),{prisma}=require('../../apps/api/dist/src/db.js');
const server=app.listen(4188,'127.0.0.1',()=>console.log('YKS phase3 isolated compiled API 4188'));process.once('SIGTERM',()=>{server.closeAllConnections();server.close(async()=>{await prisma.$disconnect();process.exit(0)})});
