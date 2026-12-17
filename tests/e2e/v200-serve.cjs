require('./v200-env.cjs');
const {app}=require('../../apps/api/dist/src/server.js'),{prisma}=require('../../apps/api/dist/src/db.js');
const server=app.listen(4186,'127.0.0.1',()=>console.log('v200 isolated API ready on 4186'));
process.once('SIGTERM',()=>{server.closeAllConnections();server.close(async()=>{await prisma.$disconnect();process.exit(0)})});
