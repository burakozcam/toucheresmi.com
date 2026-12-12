'use strict';
const fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process'),{once}=require('node:events');
const {acquirePublicCacheLock:acquire}=require('../apps/api/src/public-cache-lock.ts');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

async function worker(root,mode){
 const file=path.join(root,'delivery.lock');
 if(mode==='holder'){
  const release=await acquire(file);assert(release);process.send('held');
  await new Promise(()=>{setInterval(()=>{},1000)});
 }
 for(let i=0;i<8;i++){
  const release=await acquire(file,8000);assert(release,'worker must eventually acquire');
  const marker=path.join(root,'critical-section');
  await fs.mkdir(marker); // EEXIST proves overlapping owners in different processes.
  await sleep(3);await fs.rmdir(marker);await release();
 }
}
function child(root,mode){return spawn(process.execPath,['--import','tsx',__filename,mode,root],{stdio:['ignore','ignore','pipe','ipc']});}
function completed(p){return new Promise((resolve,reject)=>{let error='';p.stderr.on('data',b=>error+=b);p.once('error',reject);p.once('exit',(code,signal)=>code===0?resolve():reject(Error(`lock worker failed (${code}/${signal}): ${error}`)));});}

async function main(){const root=await fs.mkdtemp(path.join(os.tmpdir(),'ks-cache-lock-')),children=[];let passed=0;try{
 const exited=spawn(process.execPath,['-e',''],{stdio:'ignore'});await once(exited,'exit');assert.throws(()=>process.kill(exited.pid,0),{code:'ESRCH'});
 const file=path.join(root,'delivery.lock');await fs.writeFile(file,JSON.stringify({pid:exited.pid}));let held=0,max=0;
 await Promise.all(Array.from({length:8},async()=>{const release=await acquire(file,2500);assert(release);held++;max=Math.max(max,held);await sleep(8);held--;await release();}));assert.equal(max,1);passed++;
 await fs.writeFile(file,JSON.stringify({pid:process.pid}));assert.equal(await acquire(file,60),null);assert.equal(JSON.parse(await fs.readFile(file,'utf8')).pid,process.pid);await fs.unlink(file);passed++;
 const writer=path.join(root,'writer.lock');await fs.writeFile(writer,JSON.stringify({pid:exited.pid}));assert.equal(await acquire(writer,60),null);assert.equal(JSON.parse(await fs.readFile(writer,'utf8')).pid,exited.pid);await fs.unlink(writer);passed++;
 const first=await acquire(file);assert(first);await first();const second=await acquire(file);assert(second);await first();await fs.stat(file);await second();passed++;
 await fs.writeFile(file,JSON.stringify({pid:process.pid,start:'old-boot:1'}));const reused=await acquire(file);assert(reused);await reused();passed++;
 // A real worker dies with a newly formatted lock; four processes race to recover it.
 const holder=child(root,'holder');children.push(holder);const holderExit=once(holder,'exit');
 await Promise.race([once(holder,'message'),holderExit.then(()=>{throw Error('holder exited before acquiring')})]);
 const owner=JSON.parse(await fs.readFile(file,'utf8'));assert.equal(owner.pid,holder.pid);assert.match(owner.start,/:\d+$/);
 holder.kill('SIGKILL');await holderExit;
 const workers=Array.from({length:4},()=>child(root,'contender'));children.push(...workers);await Promise.all(workers.map(completed));await assert.rejects(fs.stat(file),{code:'ENOENT'});passed++;
 // Multiple processes must also safely recover legacy pid-only locks.
 await fs.writeFile(file,JSON.stringify({pid:exited.pid}));const legacy=Array.from({length:4},()=>child(root,'contender'));children.push(...legacy);await Promise.all(legacy.map(completed));passed++;
 // Ambiguous or symlink locks must remain untouched; missing Python fails closed.
 for(const value of ['', '{', JSON.stringify({pid:0})]){await fs.writeFile(file,value);assert.equal(await acquire(file,30),null);assert.equal(await fs.readFile(file,'utf8'),value);await fs.unlink(file);}passed++;
 const target=path.join(root,'private');await fs.writeFile(target,JSON.stringify({pid:exited.pid}));await fs.symlink(target,file);assert.equal(await acquire(file,30),null);assert((await fs.lstat(file)).isSymbolicLink());await fs.unlink(file);passed++;
 await fs.writeFile(file,JSON.stringify({pid:exited.pid}));const originalPath=process.env.PATH;try{process.env.PATH=root;assert.equal(await acquire(file,30),null);}finally{process.env.PATH=originalPath;}assert.equal(JSON.parse(await fs.readFile(file,'utf8')).pid,exited.pid);passed++;
 console.log('PASS',passed,'focused cache-lock scenarios: real worker crash/recovery, multiprocess exclusion, legacy locks, live ownership, writer barrier, idempotent release, PID reuse, ambiguous/symlink locks and missing Python. No DB/build/general regression.');
 }finally{for(const p of children)if(p.exitCode===null&&p.signalCode===null)p.kill('SIGKILL');await fs.rm(root,{recursive:true,force:true})}}

if(process.argv[2])worker(process.argv[3],process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});
else main().catch(e=>{console.error(e);process.exitCode=1});
