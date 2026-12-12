import fs from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

const execute=promisify(execFile);
const sleep=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
function identity(pid:number){
 try{
  const boot=readFileSync('/proc/sys/kernel/random/boot_id','utf8').trim();
  const stat=readFileSync(`/proc/${pid}/stat`,'utf8');
  const start=stat.slice(stat.lastIndexOf(')')+1).trim().split(/\s+/)[19];
  return start?`${boot}:${start}`:null;
 }catch{return null;}
}
const ownIdentity=identity(process.pid);
function gone(owner:{pid?:number;start?:string|null}){
 const pid=owner.pid;
 if(typeof pid!=='number'||!Number.isSafeInteger(pid)||pid<=1)return false;
 try{process.kill(pid,0);}catch(error){return (error as NodeJS.ErrnoException).code==='ESRCH';}
 const current=owner.start?identity(pid):null;
 return Boolean(current&&owner.start!==current);
}

// Serialize *reapers* with a kernel lock, which is released even after a crash.
// Ordinary acquisition remains an atomic hard link; no Python process on hits.
// Re-read ownership under flock: two workers must never unlink a replacement lock.
const recoverScript=String.raw`
import os,sys,json,stat
try:
 import fcntl
 file,guard=sys.argv[1:]
 g=os.open(guard,os.O_CREAT|os.O_RDWR|os.O_NOFOLLOW,0o600)
 try:
  if os.fstat(g).st_uid!=os.getuid():raise ValueError()
  fcntl.flock(g,fcntl.LOCK_EX|fcntl.LOCK_NB)
  f=os.open(file,os.O_RDONLY|os.O_NOFOLLOW)
  try:
   before=os.fstat(f)
   if not stat.S_ISREG(before.st_mode) or before.st_uid!=os.getuid() or before.st_size>1024:raise ValueError()
   info=json.loads(os.read(f,1025));pid=info.get('pid')
   if type(pid) is not int or pid<=1:raise ValueError()
   dead=False
   try:os.kill(pid,0)
   except ProcessLookupError:dead=True
   if not dead and info.get('start'):
    with open('/proc/sys/kernel/random/boot_id') as b:boot=b.read().strip()
    with open('/proc/%d/stat'%pid) as p:fields=p.read().rsplit(')',1)[1].split()
    dead=info['start']!=boot+':'+fields[19]
   if not dead:raise ValueError()
   after=os.stat(file,follow_symlinks=False)
   if (before.st_dev,before.st_ino)!=(after.st_dev,after.st_ino):raise ValueError()
   os.unlink(file)
  finally:os.close(f)
 finally:os.close(g)
except Exception:pass
`;
async function recover(file:string){
 // An abandoned mutation requires explicit review, not automatic publication.
 if(path.basename(file)==='writer.lock'||process.platform!=='linux')return;
 try{
  const stat=await fs.lstat(file);
  if(!stat.isFile()||stat.size>1024)return;
  const owner=JSON.parse(await fs.readFile(file,'utf8'));
  if(!gone(owner))return;
  await execute('python3',['-I','-c',recoverScript,file,path.join(path.dirname(file),'recovery.guard')],{timeout:1200,maxBuffer:1024});
 }catch{/* Missing Python/permissions/ambiguous owners fail closed. */}
}

export async function acquirePublicCacheLock(file:string,wait=2000):Promise<(()=>Promise<void>)|null>{
 const candidate=`${file}.${process.pid}.${crypto.randomUUID()}.candidate`;
 const deadline=Date.now()+wait;
 try{
  // Publish complete ownership atomically; a crash cannot leave an empty lock.
  await fs.writeFile(candidate,JSON.stringify({pid:process.pid,start:ownIdentity}),{flag:'wx',mode:0o600});
  const held=await fs.stat(candidate,{bigint:true});
  for(;;){
   try{
    await fs.link(candidate,file);
    let released=false;
    return async()=>{
     if(released)return;released=true;
     try{
      const current=await fs.lstat(file,{bigint:true});
      if(current.isFile()&&current.dev===held.dev&&current.ino===held.ino)await fs.unlink(file);
     }catch{/* A release never removes another owner's replacement. */}
    };
   }catch(error){if((error as NodeJS.ErrnoException).code!=='EEXIST')throw error;}
   await recover(file);
   if(Date.now()>=deadline)return null;
   await sleep(25);
  }
 }finally{await fs.unlink(candidate).catch(()=>{});}
}
