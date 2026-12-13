// Fixed disposable localhost database only; no schema mutation in this verifier.
require('./stabilization-env.cjs');
const fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto'),path=require('path');
const {prisma}=require('../../apps/api/src/db.ts');
const out='test-results/v177/school-logo';fs.mkdirSync(out,{recursive:true});
const migration='20261213000000_school_logo';
(async()=>{try{
 const old=JSON.parse(fs.readFileSync('test-results/v177/migration-checksums.json'));assert.equal(old.count,48);
 for(const row of old.rows)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(row.path)).digest('hex'),row.sha256,row.path);
 const applied=await prisma.$queryRaw`SELECT migration_name, checksum, finished_at, rolled_back_at FROM "_prisma_migrations" ORDER BY migration_name`;
 assert(applied.every(r=>r.finished_at&&!r.rolled_back_at));for(const row of old.rows){const name=path.basename(path.dirname(row.path));assert.equal(applied.find(r=>r.migration_name===name)?.checksum,row.sha256);}
 const tables=await prisma.$queryRaw`SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename NOT IN ('_prisma_migrations','SchoolLogo') ORDER BY tablename`;
 const counts={};for(const {tablename}of tables){const [row]=await prisma.$queryRawUnsafe('SELECT count(*)::integer AS count FROM "'+tablename.replaceAll('"','""')+'"');counts[tablename]=row.count;}
 if(process.argv[2]==='before'){assert(!applied.some(r=>r.migration_name===migration));fs.writeFileSync(out+'/migration-before.json',JSON.stringify({applied:applied.length,counts},null,2));console.log('PASS before: 48 applied checksums, existing table counts recorded');}
 else{const before=JSON.parse(fs.readFileSync(out+'/migration-before.json'));assert.equal(applied.length,49);assert(applied.some(r=>r.migration_name===migration));assert.deepEqual(counts,before.counts);assert.equal(await prisma.schoolLogo.count(),0);fs.writeFileSync(out+'/migration.json',JSON.stringify({status:'passed',oldMigrationsUnchanged:48,totalApplied:49,existingTablesUnchanged:tables.length,schoolLogoInitiallyEmpty:true},null,2));console.log('PASS after: one additive migration, old 48 unchanged, all existing table counts unchanged');}
}finally{await prisma.$disconnect()}})().catch(e=>{console.error(e);process.exitCode=1});
