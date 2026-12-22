'use strict';
require('./v210-continuation-env.cjs');process.env.KS_TEST_QUERY_METRICS='true';
const fs=require('fs'),assert=require('assert/strict'),{prisma,queryMetrics}=require('../../apps/api/src/db.ts'),{app,flushAuditWrites}=require('../../apps/api/src/server.ts');
let server;
(async()=>{
 const identity=await prisma.$queryRaw`SELECT current_database() AS name,current_user AS role`;assert.equal(identity[0].name,'ks_v210_continuation');assert.equal(identity[0].role,'ks_v210_test');
 const f=JSON.parse(fs.readFileSync('test-results/v210-continuation/postgres-browser-session.json'));
 server=app.listen(4217,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const start=performance.now(),before=queryMetrics.count;
 for(const n of [3,5,10]){const r=await fetch('http://127.0.0.1:4217/api/student-yks/development?examType=LISE_GENEL&limit='+n,{headers:{Authorization:'Bearer '+f.tokens.student}});assert.equal(r.status,200);assert.equal((await r.json()).exams.length,n);}
 const result={comparisons:[3,5,10],durationMs:performance.now()-start,queries:queryMetrics.count-before,realPostgres:true,includesLegacyEnrollmentScopeGuard:true};
 fs.writeFileSync('test-results/v210-continuation/development-resources.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
})().catch(e=>{console.error(e.name+': '+e.message);process.exitCode=1}).finally(async()=>{if(server)await new Promise(r=>server.close(r));await flushAuditWrites();await prisma.$disconnect();});
