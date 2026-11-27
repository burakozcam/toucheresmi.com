// Local disposable PostgreSQL only. No production URLs or customer data.
require('./v149-env.cjs');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {check}=require('../../scripts/quick-deploy-db-check.cjs');
const schema=path.resolve('apps/api/prisma/schema.prisma'),apiRoot=process.env.CLEAN_API_ROOT||path.resolve('apps/api');
(async()=>{
 const proof=await check({apiRoot,schema,databaseUrl:process.env.DATABASE_URL}),root=fs.mkdtempSync(path.join(os.tmpdir(),'ks-v150-db-gate-'));
 try{
  const prisma=path.join(root,'prisma');fs.cpSync(path.dirname(schema),prisma,{recursive:true});
  const pending=path.join(prisma,'migrations/20261128020000_pending_gate_test');fs.mkdirSync(pending);fs.writeFileSync(path.join(pending,'migration.sql'),'SELECT 1;\n');
  await assert.rejects(()=>check({apiRoot,schema:path.join(prisma,'schema.prisma'),databaseUrl:process.env.DATABASE_URL}),/Migration uygulanmamış/);
  fs.rmSync(pending,{recursive:true});
  fs.appendFileSync(path.join(prisma,'migrations/20261128010000_v150_profile_type/migration.sql'),'\n-- synthetic checksum mismatch\n');
  await assert.rejects(()=>check({apiRoot,schema:path.join(prisma,'schema.prisma'),databaseUrl:process.env.DATABASE_URL}),/checksum farklı/);
  fs.mkdirSync('test-results/v150',{recursive:true});fs.writeFileSync('test-results/v150/deploy-gate.json',JSON.stringify({scope:'Disposable localhost PostgreSQL',proof,pendingMigrationRejected:true,checksumMismatchRejected:true},null,2));
  console.log('PASS actual PostgreSQL: matching 30 migrations and generated client; pending migration and checksum mismatch rejected.');
 }finally{fs.rmSync(root,{recursive:true,force:true});}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
