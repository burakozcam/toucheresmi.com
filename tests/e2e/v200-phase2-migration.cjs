require('./v200-phase2-env.cjs');const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto'),{execFileSync}=require('child_process'),{PrismaClient}=require('@prisma/client');
const db=new PrismaClient(),out='test-results/v200-phase2',migration='20261217030000_v200_yks_evaluation',tmp=fs.mkdtempSync('/tmp/ks-v200-p2-migration-');fs.mkdirSync(out,{recursive:true});
const deploy=p=>execFileSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy','--schema',p],{env:process.env,encoding:'utf8'});
(async()=>{try{
 assert.equal((await db.$queryRaw`SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema='public'`)[0].n,0);
 fs.cpSync('apps/api/prisma',tmp,{recursive:true});fs.rmSync(path.join(tmp,'migrations',migration),{recursive:true});fs.writeFileSync(out+'/migration-before.log',deploy(path.join(tmp,'schema.prisma')));
 await db.user.create({data:{id:'p2-admin',email:'p2-admin@example.invalid',passwordHash:'synthetic',firstName:'Sentetik',lastName:'Yönetici',phone:'0000000000',role:'SUPER_ADMIN',twoFactorEnabled:true}});
 await db.publisher.create({data:{id:'p2-publisher',name:'Sentetik Referans',normalizedName:'p2 sentetik',publicSlug:'p2-sentetik'}});
 await db.school.create({data:{id:'p2-school',name:'Sentetik Kurum',duplicateKey:'p2-school',city:'İstanbul',district:'Kartal'}});
 await db.publishedAnswerKey.create({data:{id:'p2-middle',publisherId:'p2-publisher',grade:8,examName:'Eski Anonim Ortaokul',examDate:null,published:false,createdByUserId:'p2-admin',opticalKey:{create:{name:'p2-old-key',questions:[],penalty:3}}}});
 const before=await db.publishedAnswerKey.findMany(),old=await db.$queryRaw`SELECT migration_name,checksum FROM "_prisma_migrations" ORDER BY migration_name`,tables=await db.$queryRaw`SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename<>'_prisma_migrations'`;
 const counts={};for(const {tablename}of tables)counts[tablename]=(await db.$queryRawUnsafe('SELECT count(*)::int AS n FROM "'+tablename+'"'))[0].n;
 fs.writeFileSync(out+'/migration-after.log',deploy('apps/api/prisma/schema.prisma'));const applied=await db.$queryRaw`SELECT migration_name,checksum FROM "_prisma_migrations" ORDER BY migration_name`;assert.equal(old.length,51);assert.equal(applied.length,52);for(const row of old)assert.deepEqual(applied.find(r=>r.migration_name===row.migration_name),row);
 assert.deepEqual(await db.publishedAnswerKey.findMany(),before);for(const {tablename}of tables)assert.equal((await db.$queryRawUnsafe('SELECT count(*)::int AS n FROM "'+tablename+'"'))[0].n,counts[tablename]);assert.equal(await db.yksBatch.count(),0);assert.equal(await db.yksStudent.count(),0);
 await assert.rejects(()=>db.yksKeyRevision.create({data:{publicationId:'p2-middle',fingerprint:'forbidden',metadata:{},questions:[]}}));
 fs.writeFileSync(out+'/migration.json',JSON.stringify({oldMigrations:51,totalMigrations:52,existingTableCountsPreserved:tables.length,existingRecordsPreserved:true,newTables:['YksKeyRevision','YksStudent','YksBatch','YksEvaluation'],middleKeyRejected:true},null,2));console.log('YKS isolated migration passed');
}finally{await db.$disconnect();fs.rmSync(tmp,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1});
