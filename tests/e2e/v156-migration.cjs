require('./v156-env.cjs');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{execFileSync}=require('node:child_process'),assert=require('node:assert/strict');
const {PrismaClient}=require('@prisma/client'),prisma=new PrismaClient({datasourceUrl:process.env.DATABASE_URL});
(async()=>{
 const applied=await prisma.$queryRaw`SELECT 1 FROM information_schema.columns WHERE table_schema='v156' AND table_name='Publisher' AND column_name='publicSlug'`;
 if(!applied.length){
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ks156-migration-')),source=path.resolve('apps/api/prisma');
  fs.copyFileSync(path.join(source,'schema.prisma'),path.join(temp,'schema.prisma'));fs.cpSync(path.join(source,'migrations'),path.join(temp,'migrations'),{recursive:true,filter:p=>!p.includes('20261130050000_publisher_page_slugs')});
  execFileSync(process.execPath,[require.resolve('prisma/build/index.js'),'migrate','deploy','--schema',path.join(temp,'schema.prisma')],{stdio:'inherit',env:process.env});
  for(const [id,name,normalized]of [['legacy-publisher-one','İğde Yayınları','legacy-igde-1'],['legacy-publisher-two','Igde Yayinlari','legacy-igde-2']])await prisma.$executeRaw`INSERT INTO "Publisher" (id,name,"normalizedName","createdAt","updatedAt") VALUES (${id},${name},${normalized},'2026-01-01','2026-01-01') ON CONFLICT(id) DO NOTHING`;
 }
 execFileSync(process.execPath,[require.resolve('prisma/build/index.js'),'migrate','deploy','--schema','apps/api/prisma/schema.prisma'],{stdio:'inherit',env:process.env});
 const rows=await prisma.publisher.findMany({where:{id:{startsWith:'legacy-publisher-'}},orderBy:{id:'asc'}});assert.equal(rows.length,2);assert.equal(rows[0].publicSlug,'igde-yayinlari');assert.equal(rows[1].publicSlug,'igde-yayinlari-legacy-publisher-two');
 console.log('PASS v156 migration upgrades existing publishers with unique Turkish slugs');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>prisma.$disconnect());
