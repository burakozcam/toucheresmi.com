// Real HTTP/response lifetime checks. Synthetic handlers; no database connections.
require('./neon-env.cjs');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),http=require('node:http');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn){for(let i=0;i<150;i++){if(await fn())return;await sleep(20);}throw Error('condition timed out');}
(async()=>{const storage=await fs.mkdtemp(path.join(os.tmpdir(),'ks-cache-http-'));process.env.STORAGE_DIR=storage;
 const express=require('express'),{publicResponseCache,publicCacheDirectory:root}=require('../../apps/api/src/public-response-cache.ts'),{acquirePublicCacheLock:acquire}=require('../../apps/api/src/public-cache-lock.ts');let server,release;let entered=0,closed=0;const checks=[];
 try{
  const app=express();app.use((q,r,n)=>{r.once('close',()=>closed++);n();});app.use(publicResponseCache);app.get('/api/blog',(_q,r)=>{entered++;r.json({items:['synthetic']})});
  server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));const base='http://127.0.0.1:'+server.address().port;
  await fs.mkdir(root,{recursive:true,mode:0o700});
  const dead=require('node:child_process').spawn(process.execPath,['-e',''],{stdio:'ignore'});await new Promise(r=>dead.once('exit',r));
  await fs.writeFile(path.join(root,'delivery.lock'),JSON.stringify({pid:dead.pid}));
  let response=await fetch(base+'/api/blog');assert.equal(response.status,200);assert.equal(response.headers.get('x-public-cache'),'MISS');assert.equal(response.headers.get('cache-control'),'no-store');await response.text();checks.push('Legacy dead delivery owner recovers through actual HTTP MISS');
  await until(async()=>!(await fs.stat(path.join(root,'delivery.lock')).catch(()=>null)));
  response=await fetch(base+'/api/blog');assert.equal(response.status,200);assert.equal(response.headers.get('x-public-cache'),'HIT');await response.text();assert.equal(entered,1);checks.push('Subsequent HTTP HIT needs no handler/DB query');
  for(const cached of [true,false]){
   await until(async()=>!(await fs.stat(path.join(root,'delivery.lock')).catch(()=>null)));
   release=await acquire(path.join(root,'delivery.lock'));assert(release);
   const before=closed,handlerCount=entered;
   const req=http.get(base+'/api/blog'+(cached?'':'?fresh=1'));req.on('error',()=>{});
   if(!cached)await until(async()=>entered>handlerCount);else await sleep(100);
   req.destroy();await until(async()=>closed>before);await release();release=null;
   // Allow the pending acquisition to complete after close already fired.
   await sleep(300);assert.equal(await fs.stat(path.join(root,'delivery.lock')).catch(()=>null),null,'disconnected response leaked a live-owner delivery.lock');
   response=await fetch(base+'/api/blog');assert.equal(response.status,200);await response.text();checks.push(`Disconnect while ${cached?'HIT':'MISS'} waits for delivery does not orphan the new lock`);
  }
  await fs.writeFile(path.join(root,'writer.lock'),JSON.stringify({pid:dead.pid}));response=await fetch(base+'/api/blog');assert.equal(response.status,503);assert.equal(response.headers.get('cache-control'),'no-store');await response.text();assert.equal(JSON.parse(await fs.readFile(path.join(root,'writer.lock'),'utf8')).pid,dead.pid);checks.push('Abandoned writer stays blocked with uncacheable 503');
  await fs.unlink(path.join(root,'writer.lock'));
  console.log('PASS',checks.length,'HTTP cache-lock checks:',checks.join('; '));
  await fs.mkdir('test-results/v175',{recursive:true});await fs.writeFile('test-results/v175/cache-lock-http.json',JSON.stringify({checks,noDatabaseConnection:true},null,2)+'\n');
 }finally{if(release)await release();if(server){server.closeAllConnections();await new Promise(r=>server.close(r));}await fs.rm(storage,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
