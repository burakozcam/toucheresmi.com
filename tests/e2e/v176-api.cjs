require('./stabilization-env.cjs');
const path=require('node:path'),{app}=require(path.resolve(['baseline','compiled'].includes(process.argv[2])?'apps/api/dist/src/server.js':'apps/api/src/server.ts'));
const server=app.listen(4000,'127.0.0.1',()=>console.log('v176 localhost API ready; mode:',process.argv[2]||'source'));
process.once('SIGTERM',()=>{server.closeAllConnections();server.close(()=>process.exit(0))});
