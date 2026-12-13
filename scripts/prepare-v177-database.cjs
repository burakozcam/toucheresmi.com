'use strict';
// Explicit operator action only. Default is information, with no database connection.
const fs=require('fs'),path=require('path'),{createRequire}=require('module');
const {SERVER,liveSettings}=require('./quick-deploy.cjs'),{hiddenInput}=require('./quick-publish.cjs');
const {prepare}=require('./prepare-v174-database.cjs'),gate=require('./quick-deploy-db-check.cjs');
const addition='20261213000000_school_logo';
async function main(){
 if(process.argv.length===2){console.log('Salt bilgi: v1.7.7 yalnız bir SchoolLogo migration ekler; eski 48 korunur. Bu komut varsayılan olarak DB/dosya değiştirmez. Canlı uygulama yalnız ayrı yayın onayı, API/Web STOP, güncel DB ve storage yedeği ve ayrı restore doğrulaması sonrasında --apply --restore-tested --backup-reference DB_REFERANS --storage-backup-reference DOSYA_REFERANS ile yapılır.');return;}
 const {values}=require('util').parseArgs({options:{apply:{type:'boolean'},'restore-tested':{type:'boolean'},'backup-reference':{type:'string'},'storage-backup-reference':{type:'string'}}});
 if(!values.apply||!values['restore-tested'])throw Error('Açık --apply, yedek ve restore kabulü gerekli.');
 if(path.resolve(__dirname,'..')!==SERVER.source||process.versions.node.split('.')[0]!=='22')throw Error('Yalnız bilinen cPanel kaynak kökünde Node 22 ile çalıştırılır.');
 const storageRef=values['storage-backup-reference'];if(!storageRef||!/^[A-Za-z0-9_. /:-]{3,200}$/.test(storageRef)||/postgres|password|secret|token|\/\//i.test(storageRef))throw Error('Sır içermeyen storage yedek referansı gerekli.');
 const settings=liveSettings(SERVER.api);if(process.env.DATABASE_URL&&settings.env.DATABASE_URL&&process.env.DATABASE_URL!==settings.env.DATABASE_URL)throw Error('Terminal ve API bağlantıları farklı. Değerler yazdırılmadı.');
 const databaseUrl=process.env.DATABASE_URL||settings.env.DATABASE_URL||await hiddenInput();
 const resolve=createRequire(path.join(SERVER.api.root,'node_modules/@prisma/client/default.js')),generatedRoot=path.dirname(resolve.resolve('.prisma/client/schema.prisma'));
 const prismaCli=createRequire(path.join(SERVER.api.root,'package.json')).resolve('prisma/build/index.js'),schema=path.join(SERVER.source,'apps/api/prisma/schema.prisma');
 const apiRequire=createRequire(path.join(SERVER.api.root,'package.json'));
 for(const pkg of ['prisma','@prisma/client'])if(JSON.parse(fs.readFileSync(apiRequire.resolve(pkg+'/package.json'))).version!=='6.19.3')throw Error('Kurulu Prisma sürümü 6.19.3 olmalıdır. Otomatik kurulum yapılmadı.');
 for(const pkg of ['package.json','apps/api/package.json','apps/web/package.json'])if(JSON.parse(fs.readFileSync(path.join(SERVER.source,pkg))).version!=='1.7.7')throw Error('Kaynak paket sürümleri eşleşmiyor.');
 const expected=gate.migrationFiles(schema);if(expected.length!==49||expected.at(-1).name!==addition)throw Error('Beklenen 48 eski + 1 kurum logosu migration zinciri bulunamadı.');
 async function verify(stage){
  if(stage==='after'){await gate.check({apiRoot:SERVER.api.root,schema,databaseUrl});const {PrismaClient}=resolve('@prisma/client'),db=new PrismaClient({datasourceUrl:databaseUrl});try{await db.$queryRawUnsafe('SELECT "schoolId", "storedName", "checksum", "size", "width", "height", "revision", "updatedById", "createdAt", "updatedAt" FROM "SchoolLogo" LIMIT 0');}finally{await db.$disconnect();}return;}
  const {PrismaClient}=resolve('@prisma/client'),db=new PrismaClient({datasourceUrl:databaseUrl});
  try{const actual=await db.$queryRawUnsafe('SELECT migration_name, checksum, finished_at, rolled_back_at FROM "_prisma_migrations"');gate.verifyMigrationRows(expected.filter(r=>r.name!==addition),actual);const applied=actual.filter(r=>r.migration_name===addition&&r.finished_at&&!r.rolled_back_at);if(applied.length)gate.verifyMigrationRows(expected,actual);if(actual.some(r=>!expected.some(e=>e.name===r.migration_name)))throw Error('Bilinmeyen migration kaydı var; bakım durduruldu.');}finally{await db.$disconnect();}
 }
 const result=await prepare({source:SERVER.source,apiRoot:SERVER.api.root,node:SERVER.api.node,generatedRoot,prismaCli,databaseUrl,backupReference:values['backup-reference'],restoreTested:true,expectedVersion:'1.7.7',verify});
 fs.writeFileSync(path.join(result.backup,'storage-reference.json'),JSON.stringify({reference:storageRef,storagePreserved:true})+'\n',{mode:0o600});
 console.log('49 migration / Prisma Client hazır. Şema ve önceki client yedeği: '+result.backup+'. DB/storage otomatik geri alınmadı. Sonraki adım: mevcut Quick Publish.');
}
module.exports={addition};
if(require.main===module)main().catch(error=>{console.error('v1.7.7 şema hazırlığı tamamlanamadı. Uygulamaları açmayın; migration/Client ve özel yedek kaydını inceleyin. Ham bağlantı ve komut çıktısı yazdırılmadı.');if(error.preparationBackup)console.error('Özel hazırlık yedeği: '+error.preparationBackup);process.exitCode=1});
