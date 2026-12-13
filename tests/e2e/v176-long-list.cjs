require('./stabilization-env.cjs');
const fs=require('node:fs'),{prisma}=require('../../apps/api/src/db.ts');
(async()=>{try{const f=JSON.parse(fs.readFileSync('test-results/v176/fixture.json'));const first=await prisma.publishedAnswerKey.findFirstOrThrow({select:{publisherId:true}}),publisher=await prisma.publisher.findUniqueOrThrow({where:{id:first.publisherId}});
 const data=Array.from({length:120},(_,i)=>({id:'v176-long-list-'+String(i).padStart(3,'0'),publisherId:publisher.id,grade:5+i%4,examName:'v176 Kurgusal Deneme '+String(i+1).padStart(3,'0'),createdByUserId:f.roles.admin.user.id,published:false,showInEvaluation:false,publishedAt:new Date('2026-12-01T12:00:00Z')}));await prisma.publishedAnswerKey.createMany({data,skipDuplicates:true});
 fs.writeFileSync('test-results/v176/long-list-fixture.json',JSON.stringify({count:data.length,publisherId:publisher.id,ids:data.map(r=>r.id),publiclyPublished:false},null,2));console.log('120 deterministic private synthetic exam records ready on localhost.');
}finally{await prisma.$disconnect()}})().catch(e=>{console.error(e);process.exitCode=1});
