require('./v200-env.cjs');require('tsx/cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const {PrismaClient}=require('@prisma/client'),db=new PrismaClient(),{syntheticHighSchool}=require('../fixtures/v200-high-school.ts'),{highSchoolDigest}=require('../../apps/api/src/high-school-routes.ts');
const out='test-results/v200-optional-date',source='apps/api/prisma',migration='20261217020000_v200_optional_high_school_date',temporary=fs.mkdtempSync('/tmp/ks-v200-date-migrations-');fs.mkdirSync(out,{recursive:true});
const deploy=schema=>execFileSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy','--schema',schema],{env:process.env,encoding:'utf8'});
(async()=>{try{
 assert.equal((await db.$queryRaw`SELECT count(*)::int AS count FROM information_schema.tables WHERE table_schema='public'`)[0].count,0,'Requires a NEW disposable database.');
 fs.cpSync(source,temporary,{recursive:true});fs.rmSync(path.join(temporary,'migrations',migration),{recursive:true});fs.writeFileSync(out+'/migration-before.log',deploy(path.join(temporary,'schema.prisma')));
 await db.user.create({data:{id:'v200-date-admin',email:'date-admin@example.invalid',passwordHash:'synthetic-only',firstName:'Sentetik',lastName:'Yönetici',phone:'0000000000',role:'SUPER_ADMIN',twoFactorEnabled:true}});
 await db.publisher.create({data:{id:'v200-date-p',name:'Sentetik Yayınları',normalizedName:'sentetik optional date',publicSlug:'sentetik-optional-date'}});
 const key=syntheticHighSchool('TYT',8000);
 await db.publishedAnswerKey.create({data:{id:'v200-date-existing',publisherId:'v200-date-p',educationLevel:'HIGH',grade:0,gradeLevels:key.metadata.gradeLevels,examType:'TYT',examName:key.metadata.examName,examDate:new Date(key.metadata.examDate),highSchoolQuestions:key.questions,highSchoolDigest:highSchoolDigest(key,'v200-date-p'),createdByUserId:'v200-date-admin',published:false}});
 await db.publishedAnswerKey.create({data:{id:'v200-date-middle',publisherId:'v200-date-p',grade:8,examName:'Eski tarihsiz ortaokul',examDate:null,createdByUserId:'v200-date-admin',published:false}});
 await assert.rejects(()=>db.publishedAnswerKey.update({where:{id:'v200-date-existing'},data:{examDate:null}}));
 const before=await db.publishedAnswerKey.findMany({orderBy:{id:'asc'}}),old=await db.$queryRaw`SELECT migration_name,checksum FROM "_prisma_migrations" ORDER BY migration_name`;
 const tables=await db.$queryRaw`SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename<>'_prisma_migrations' ORDER BY tablename`,counts={};for(const {tablename}of tables)counts[tablename]=(await db.$queryRawUnsafe('SELECT count(*)::int AS count FROM "'+tablename+'"'))[0].count;
 fs.writeFileSync(out+'/migration-after.log',deploy(path.join(source,'schema.prisma')));
 assert.deepEqual(await db.publishedAnswerKey.findMany({orderBy:{id:'asc'}}),before);
 for(const {tablename}of tables)assert.equal((await db.$queryRawUnsafe('SELECT count(*)::int AS count FROM "'+tablename+'"'))[0].count,counts[tablename]);
 const applied=await db.$queryRaw`SELECT migration_name,checksum FROM "_prisma_migrations" ORDER BY migration_name`;assert.equal(applied.length,old.length+1);for(const row of old)assert.deepEqual(applied.find(r=>r.migration_name===row.migration_name),row);
 const changed=await db.publishedAnswerKey.update({where:{id:'v200-date-existing'},data:{examDate:null}});assert.equal(changed.examDate,null);
 await assert.rejects(()=>db.publishedAnswerKey.update({where:{id:'v200-date-existing'},data:{showInEvaluation:true}}));
 await assert.rejects(()=>db.opticalKey.create({data:{name:'date-forbidden-optical',questions:[],publicationId:'v200-date-existing'}}));
 // Restore via test fixture only, so HTTP tests start with the original dated key.
 await db.publishedAnswerKey.update({where:{id:'v200-date-existing'},data:{examDate:new Date(key.metadata.examDate)}});
 fs.writeFileSync(out+'/migration.json',JSON.stringify({previousMigrations:old.length,totalMigrations:applied.length,tableCountsPreserved:tables.length,existingRowsAndDigestsPreserved:true,nullableHighDate:true,middleUnchanged:true,opticalScopePreserved:true},null,2));console.log('optional date migration passed');
}finally{await db.$disconnect();fs.rmSync(temporary,{recursive:true,force:true})}})().catch(e=>{console.error(e);process.exitCode=1});
