'use strict';
// Explicit, separately approved maintenance only. quick-publish never invokes this file.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {spawnSync}=require('node:child_process'),{createRequire}=require('node:module');
const {SERVER,liveSettings}=require('./quick-deploy.cjs');
const {hiddenInput}=require('./quick-publish.cjs');
const additions=['20261210120000_v174_institution_sessions','20261210130000_v174_institution_exams','20261210140000_v174_institution_fmt','20261211090000_v174_institution_login'];
function privateTree(root,base=root,files=[]){for(const entry of fs.readdirSync(root,{withFileTypes:true})){const file=path.join(root,entry.name);if(entry.isSymbolicLink())throw Error('Şema/client yedeği sembolik dosya içeriyor.');const mode=fs.statSync(file).mode&0o777;if(entry.isFile())files.push({path:path.relative(base,file),mode,sha:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')});fs.chmodSync(file,entry.isDirectory()?0o700:0o600);if(entry.isDirectory())privateTree(file,base,files);}return files;}
function cli(node,entry,args,cwd,environment){const result=spawnSync(node,[entry,...args],{cwd,env:environment,stdio:'pipe',encoding:'utf8',timeout:180000,maxBuffer:4*1024*1024});if(result.error||result.status!==0)throw Error(`Prisma ${args[0]} işlemi tamamlanamadı. Ham bağlantı/komut çıktısı yazdırılmadı; üretim DB durumunu kontrol edin.`);}
async function prepare({source,apiRoot,node,generatedRoot,prismaCli,databaseUrl,backupReference,restoreTested,run=cli,verify,expectedVersion='1.7.4'}){
 if(!restoreTested||!backupReference||!/^[A-Za-z0-9_. /:-]{3,200}$/.test(backupReference)||/postgres|password|secret|token|\/\//i.test(backupReference))throw Error('Gerçek DB yedeğinin sır içermeyen referansı ve ayrı boş DB restore kabulü gerekir.');
 const url=new URL(databaseUrl);if(!['postgres:','postgresql:'].includes(url.protocol)||!url.hostname||!url.pathname.slice(1))throw Error('Geçerli DATABASE_URL gerekli.');
 const schema=path.join(source,'apps/api/prisma/schema.prisma'),version=JSON.parse(fs.readFileSync(path.join(source,'package.json'))).version;
 if(!['1.7.4','1.7.7'].includes(expectedVersion)||version!==expectedVersion)throw Error(`Bu bakım komutu yalnız v${expectedVersion} içindir.`);
 const lock=path.join(source,'.quick-deploy.lock'),fd=fs.openSync(lock,'wx',0o600);fs.writeFileSync(fd,String(process.pid));let backup;
 try{
  // Verify existing migration checksums before any database or runtime mutation.
  await verify('before');
  const root=path.join(path.dirname(source),'release-backups');fs.mkdirSync(root,{recursive:true,mode:0o700});const stats=fs.statfsSync(root);if(Number(stats.bavail)*Number(stats.bsize)<1024**3)throw Error('Hazırlık yedeği için en az 1 GiB boş alan gerekir.');
  backup=fs.mkdtempSync(path.join(root,'v'+version.replaceAll('.','')+'-schema-'));fs.chmodSync(backup,0o700);
  fs.cpSync(generatedRoot,path.join(backup,'generated-client'),{recursive:true,errorOnExist:true,force:false});
  if(fs.existsSync(path.join(apiRoot,'prisma')))fs.cpSync(path.join(apiRoot,'prisma'),path.join(backup,'prisma'),{recursive:true,errorOnExist:true,force:false});
  const files=privateTree(backup);for(const file of files)if(crypto.createHash('sha256').update(fs.readFileSync(path.join(backup,file.path))).digest('hex')!==file.sha)throw Error('Şema/Client yedeği checksum doğrulanamadı.');
  fs.writeFileSync(path.join(backup,'preparation.json'),JSON.stringify({files,version,createdAt:new Date().toISOString(),backupReference,restoreTested:true,sourceSchemaSha:crypto.createHash('sha256').update(fs.readFileSync(schema)).digest('hex')}),{mode:0o600});
  const environment={PATH:process.env.PATH,DATABASE_URL:databaseUrl,PRISMA_GENERATE_SKIP_AUTOINSTALL:'true',PRISMA_HIDE_UPDATE_MESSAGE:'true'};
  run(node,prismaCli,['migrate','deploy','--schema',schema],source,environment);
  fs.mkdirSync(path.join(apiRoot,'prisma'),{recursive:true});fs.copyFileSync(schema,path.join(apiRoot,'prisma/schema.prisma'));
  run(node,prismaCli,['generate','--schema',path.join(apiRoot,'prisma/schema.prisma')],apiRoot,environment);
  await verify('after');return {backup};
 }catch(e){if(backup){e.preparationBackup=backup;e.message+=` Hazırlık yedeği: ${backup}. DB geri dönüşü otomatik yapılmadı.`;}throw e;}finally{fs.closeSync(fd);fs.unlinkSync(lock);}
}
async function main(){
 if(process.argv.length===2){console.log('Salt bilgi: v1.7.4 dört eklemeli migration gerektirir. Bu komut varsayılan olarak DB veya dosya değiştirmez. Ayrı kullanıcı onayı, DB yedeği, boş DB restore kabulü ve cPanel API/Web STOP gerekir. Onaydan sonra --apply --restore-tested --backup-reference REFERANS kullanılır.');return;}
 const {values}=require('node:util').parseArgs({options:{apply:{type:'boolean'},'restore-tested':{type:'boolean'},'backup-reference':{type:'string'}}});
 if(!values.apply)throw Error('Migration otomatik çalıştırılmaz. Açık --apply gerekir.');
 if(path.resolve(__dirname,'..')!==SERVER.source||process.versions.node.split('.')[0]!=='22')throw Error('Yalnız bilinen cPanel kaynak kökünde Node 22 ile çalıştırılır.');
 if(!values['restore-tested']||!values['backup-reference'])throw Error('DB backup referansı ve doğrulanmış restore beyanı eksik.');
 const settings=liveSettings(SERVER.api),databaseUrl=process.env.DATABASE_URL||settings.env.DATABASE_URL||await hiddenInput();
 const resolve=createRequire(path.join(SERVER.api.root,'node_modules/@prisma/client/default.js'));
 const generatedRoot=path.dirname(resolve.resolve('.prisma/client/schema.prisma'));
 const prismaCli=createRequire(path.join(SERVER.api.root,'package.json')).resolve('prisma/build/index.js');
 const gate=require('./quick-deploy-db-check.cjs'),schema=path.join(SERVER.source,'apps/api/prisma/schema.prisma');
 const verify=async(stage)=>{if(stage==='after'){const result=spawnSync(SERVER.api.node,[path.join(__dirname,'quick-deploy-db-check.cjs'),'--api-root',SERVER.api.root,'--schema',schema],{env:{PATH:process.env.PATH,DATABASE_URL:databaseUrl},stdio:'pipe',encoding:'utf8',timeout:30000});if(result.status!==0)throw Error('Migration / Client salt okunur kapısı geçmedi. Uygulamaları açmayın.');return;}
  const {PrismaClient}=resolve('@prisma/client'),db=new PrismaClient({datasourceUrl:databaseUrl});try{const actual=await db.$queryRawUnsafe('SELECT migration_name, checksum, finished_at, rolled_back_at FROM "_prisma_migrations"');gate.verifyMigrationRows(gate.migrationFiles(schema).filter(row=>!additions.includes(row.name)),actual);}finally{await db.$disconnect();}};
 const result=await prepare({source:SERVER.source,apiRoot:SERVER.api.root,node:SERVER.api.node,generatedRoot,prismaCli,databaseUrl,backupReference:values['backup-reference'],restoreTested:true,verify});console.log('DB şeması / Client hazırlandı. Hazırlık yedeği: '+result.backup+' . Sonraki adım: mevcut quick-publish.');
}
module.exports={prepare,additions};
if(require.main===module)main().catch(e=>{console.error('ŞEMA HAZIRLIĞI DURDURULDU: '+(e.code==='EEXIST'?'Yayın kilidi var. Çalışan işlemi doğrulayın.':e.message));process.exitCode=1;});
