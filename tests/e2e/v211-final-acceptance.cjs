'use strict';
// Local acceptance only. The shared gate rejects every non-fixture datasource.
const invocationEnvironment={...process.env};
require('./v210-continuation-env.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {spawn,execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'test-results/v211-final');
fs.mkdirSync(out,{recursive:true});
const flags=new Set(process.argv.slice(2));
for(const flag of flags)assert(['--offline','--regression','--prepare-local-db','--http','--browser','--build','--web-build','--api-build','--lgs','--links','--roster','--workspaces','--publish','--compatibility','--business'].includes(flag),'Unknown acceptance option');
assert(flags.size,'Choose acceptance steps explicitly');
const stepsFile=flags.size===1&&flags.has('--regression')?'steps-regression.json':'steps.json';
const results=[];let web;
async function run(name,args,extra={},cwd=root,baseEnvironment=process.env){
 const log=fs.openSync(path.join(out,name+'.log'),'w'),started=Date.now();
 const code=await new Promise(resolve=>{const child=spawn(process.execPath,args,{cwd,env:{...baseEnvironment,...extra},stdio:['ignore',log,log]});child.once('error',()=>resolve(-1));child.once('exit',code=>resolve(code??-1));});
 fs.closeSync(log);results.push({name,code,elapsedMs:Date.now()-started});console.log(name+': '+(code===0?'passed':'FAILED'));
 fs.writeFileSync(path.join(out,stepsFile),JSON.stringify({results,syntheticOnly:true,hostingCapacityClaim:false,tokensPersisted:false},null,2));
 return code===0;
}
async function stopWeb(){if(!web||web.exitCode!==null)return;await new Promise(resolve=>{web.once('exit',resolve);web.kill('SIGTERM');});}
async function startWeb(){
 const log=fs.openSync(path.join(out,'web-server.log'),'w');
 web=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'start','--hostname','127.0.0.1','--port','3213'],{cwd:path.join(root,'apps/web'),env:{...process.env,NODE_ENV:'production',NEXT_PUBLIC_API_URL:'http://127.0.0.1:4214'},stdio:['ignore',log,log]});fs.closeSync(log);
 for(let attempt=0;attempt<100;attempt++){
  if(web.exitCode!==null)throw Error('Local Web startup failed');
  try{const response=await fetch('http://127.0.0.1:3213/login',{signal:AbortSignal.timeout(1000)});if(response.ok)return;}catch{}
  await new Promise(resolve=>setTimeout(resolve,200));
 }
 throw Error('Local Web startup timed out');
}
async function verifyDatabase(){
 const {prisma}=require('../../apps/api/src/db.ts');
 try{
  const [identity]=await prisma.$queryRaw`SELECT current_database() AS database,current_user AS username`;
  assert.equal(identity.database,'ks_v210_continuation');assert.equal(identity.username,'ks_v210_test');
  const gate=require('../../scripts/quick-deploy-db-check.cjs'),schema=path.join(root,'apps/api/prisma/schema.prisma'),migrations=gate.migrationFiles(schema);
  const applied=await prisma.$queryRaw`SELECT migration_name,checksum,finished_at,rolled_back_at FROM "_prisma_migrations"`;
  gate.verifyMigrationRows(migrations,applied);gate.generatedClient(path.join(root,'apps/api'),schema);
  const previous=execFileSync('git',['ls-tree','-r','--name-only','HEAD','--','apps/api/prisma/migrations'],{cwd:root,encoding:'utf8'}).trim().split('\n').filter(name=>name.endsWith('/migration.sql'));
  assert.equal(previous.length,57);
  for(const file of previous)assert(fs.readFileSync(path.join(root,file)).equals(execFileSync('git',['show','HEAD:'+file],{cwd:root})),file+' changed');
  fs.writeFileSync(path.join(out,'database-integrity.json'),JSON.stringify({host:'127.0.0.1',port:55438,...identity,previousMigrationsUnchanged:previous.length,matchingAppliedChecksums:migrations.length,newMigrations:migrations.length-previous.length,generatedClientMatches:true,syntheticOnly:true},null,2));
  console.log('database-integrity: '+migrations.length+' checksums; '+previous.length+' earlier SQL files unchanged');
 }finally{await prisma.$disconnect();}
}
(async()=>{
 if(flags.has('--offline')||flags.has('--regression')){
  await run('regression',['--max-old-space-size=512','--import','tsx','tests/run.ts'],{KS_ISOLATED_TEST:undefined,STORAGE_DIR:'/tmp/ks-v211-final-unit-storage'},root,invocationEnvironment);
 }
 if(flags.has('--offline')||flags.has('--publish')){
  // Deployment fixtures supply their own synthetic DSN; never pass another DSN.
  const saved=process.env.DATABASE_URL;delete process.env.DATABASE_URL;
  try{await run('publish',['--test','tests/build-resources.test.cjs','tests/retained-static.test.cjs','tests/quick-deploy.test.cjs','tests/quick-deploy-db-check.test.cjs','tests/verify-release.test.cjs']);}finally{process.env.DATABASE_URL=saved;}
  await run('static',['scripts/static-assets-preflight.cjs']);
 }
 if(flags.has('--prepare-local-db')){
  if(!await run('migrations',[require.resolve('prisma/build/index.js'),'migrate','deploy','--schema','apps/api/prisma/schema.prisma']))return;
  await verifyDatabase();
 }
 if(flags.has('--build')||flags.has('--api-build')){
  await run('api-build',[require.resolve('typescript/bin/tsc'),'-p','apps/api/tsconfig.json']);
  await run('api-assets',[path.join(root,'apps/api/scripts/copy-assets.cjs')],{},path.join(root,'apps/api'));
 }
 if(flags.has('--build')||flags.has('--web-build')){
  await run('web-assets',[path.join(root,'apps/web/scripts/prepare-ocr.cjs')],{},path.join(root,'apps/web'));
  await run('web-build',[require.resolve('next/dist/bin/next'),'build'],{NODE_ENV:'production',NEXT_PUBLIC_API_URL:'http://127.0.0.1:4214',KS_LOW_RESOURCE_BUILD:'1',UV_THREADPOOL_SIZE:'1',RAYON_NUM_THREADS:'1',NODE_OPTIONS:'--max-old-space-size=768'},path.join(root,'apps/web'));
 }
 if(flags.has('--http')||flags.has('--browser')||flags.has('--lgs')||flags.has('--links')||flags.has('--roster')||flags.has('--workspaces')||flags.has('--compatibility')||flags.has('--business')){
  if(!flags.has('--prepare-local-db'))await verifyDatabase();
  if(flags.has('--browser'))await startWeb();
  const selected=flags.has('--lgs')||flags.has('--links')||flags.has('--roster')||flags.has('--workspaces')||flags.has('--compatibility')||flags.has('--business')?[...(flags.has('--lgs')?['lgs']:[]),...(flags.has('--links')?['links']:[]),...(flags.has('--roster')?['roster']:[]),...(flags.has('--workspaces')?['report-workspace']:[]),...(flags.has('--compatibility')?['existing']:[]),...(flags.has('--business')?['business']:[])]:['lgs','links','quota','staff','roster','access','report-workspace'];
  for(const name of selected){
   await run(name+'-http',['--max-old-space-size=512','--import','tsx','tests/e2e/v211-'+name+'-postgres.cjs'],{KS_LINK_BROWSER:flags.has('--browser')?'true':'false',KS_WORKSPACE_BROWSER:flags.has('--browser')?'true':'false'});
  }
 }
})().catch(error=>{console.error(error.name,String(error.message).replace(/postgresql:\/\/\S+/g,'[datasource]').slice(0,200));process.exitCode=1;}).finally(async()=>{await stopWeb();if(results.some(result=>result.code!==0))process.exitCode=1;});
