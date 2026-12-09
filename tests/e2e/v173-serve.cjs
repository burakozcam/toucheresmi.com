// Compiled API only, on localhost and the established synthetic database.
require('./stabilization-env.cjs');
const {app}=require('../../apps/api/dist/src/server.js'),{prisma}=require('../../apps/api/dist/src/db.js');
const server=app.listen(4000,'127.0.0.1',()=>console.log('V173 isolated compiled API ready'));
process.once('SIGTERM',()=>server.close(async()=>{await prisma.$disconnect();process.exit(0);}));
