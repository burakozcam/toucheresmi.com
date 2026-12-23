import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
/** A kernel recovery mutex disappears on process death. Ordinary admission and
 * ordinary capacity rejection never create a subprocess. Legacy unknown .reap
 * directories remain fail-closed until a drained, explicit operator review. */
const script=String.raw`
import os,sys,json,stat,fcntl
try:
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
    current=boot+':'+fields[19] if ':' in info['start'] else fields[19]
    dead=info['start']!=current
   if not dead:raise ValueError()
   after=os.stat(file,follow_symlinks=False)
   if (before.st_dev,before.st_ino)!=(after.st_dev,after.st_ino):raise ValueError()
   os.unlink(file)
  finally:os.close(f)
 finally:os.close(g)
except Exception:pass
`;
export function cpuOwnerIdentity(pid:number){try{const boot=fs.readFileSync('/proc/sys/kernel/random/boot_id','utf8').trim(),stat=fs.readFileSync(`/proc/${pid}/stat`,'utf8'),start=stat.slice(stat.lastIndexOf(')')+1).trim().split(/\s+/)[19];return start?boot+':'+start:null;}catch{return null;}}
export function recoverDeadCpuLease(file:string){
 if(process.platform!=='linux'||fs.existsSync(file+'.reap'))return false;
 try{const stat=fs.lstatSync(file);if(!stat.isFile()||stat.size>1024||stat.uid!==process.getuid?.())return false;const owner=JSON.parse(fs.readFileSync(file,'utf8'));if(!Number.isSafeInteger(owner.pid)||owner.pid<=1)return false;let dead=false;try{process.kill(owner.pid,0)}catch(error){dead=(error as NodeJS.ErrnoException).code==='ESRCH';}const current=cpuOwnerIdentity(owner.pid),start=owner.start?.includes(':')?current:current?.split(':').at(-1);if(!dead&&!(owner.start&&start&&owner.start!==start))return false;execFileSync('python3',['-I','-c',script,file,path.join(path.dirname(file),'cpu-recovery.guard')],{timeout:1200,maxBuffer:1024,stdio:'ignore'});return !fs.existsSync(file);}catch{return false;}
}
