import fs from 'node:fs/promises';
import {constants} from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {cpuOwnerIdentity} from './cpu-lease-recovery';

/** Private output has a process owner. Never expire a live job by elapsed time,
 * or remove legacy/unknown directories whose owner cannot be established. */
export async function prepareReportDirectory(root:string,prefix:'report-'|'yks-report-'){
 await fs.mkdir(root,{recursive:true,mode:0o700});const rootStat=await fs.lstat(root);if(!rootStat.isDirectory()||rootStat.isSymbolicLink())throw Error('Rapor geçici dizini güvenli değil.');
 const entries=await fs.readdir(root,{withFileTypes:true});let inspected=0;
 for(const entry of entries){if(inspected>=100)break;if(!entry.isDirectory()||!(/^(?:yks-)?report-[A-Za-z0-9]{6}$/.test(entry.name)||/^\.dead-report-[0-9a-f-]{36}$/.test(entry.name)))continue;inspected++;const directory=path.join(root,entry.name);
  try{const stat=await fs.lstat(directory);if(!stat.isDirectory()||stat.isSymbolicLink()||process.getuid&&stat.uid!==process.getuid())continue;const handle=await fs.open(path.join(directory,'.owner.json'),constants.O_RDONLY|(constants.O_NOFOLLOW??0));let owner:any;try{const info=await handle.stat();if(!info.isFile()||info.size>1024)continue;owner=JSON.parse(await handle.readFile('utf8'));}finally{await handle.close();}if(!Number.isSafeInteger(owner.pid)||owner.pid<=1)continue;
   let dead=false;try{process.kill(owner.pid,0)}catch(error){dead=(error as NodeJS.ErrnoException).code==='ESRCH';}const current=cpuOwnerIdentity(owner.pid);if(!dead&&!(typeof owner.start==='string'&&current&&owner.start!==current))continue;
   const after=await fs.lstat(directory);if(after.dev!==stat.dev||after.ino!==stat.ino)continue;const removed=path.join(root,'.dead-report-'+crypto.randomUUID());await fs.rename(directory,removed);await fs.rm(removed,{recursive:true,force:true});
  }catch{/* Another process may already have reclaimed a dead directory. Unknown owners remain private. */}
 }
 const directory=await fs.mkdtemp(path.join(root,prefix));try{await fs.chmod(directory,0o700);await fs.writeFile(path.join(directory,'.owner.json'),JSON.stringify({pid:process.pid,start:cpuOwnerIdentity(process.pid)}),{mode:0o600,flag:'wx'});return directory;}catch(error){await fs.rm(directory,{recursive:true,force:true});throw error;}
}
