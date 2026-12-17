require('./v200-phase4-env.cjs');const {app}=require('../../apps/api/dist/src/server.js'),{prisma}=require('../../apps/api/dist/src/db.js');
const server=app.listen(4189,'127.0.0.1',()=>console.log('YKS phase4 isolated compiled API 4189'));process.once('SIGTERM',()=>{server.closeAllConnections();server.close(async()=>{await prisma.$disconnect();process.exit(0)})});
