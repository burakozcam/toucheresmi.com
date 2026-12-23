import {cpuOwnerIdentity,recoverDeadCpuLease} from './cpu-lease-recovery';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {env} from './config';
import {SecurityError} from './security-errors';
const MiB=1048576;
/** Account limits, not os.totalmem()/CPU count. No timing penalty or durable queue. */
export function readResourcePolicy(values:Record<string,string|undefined>){const integer=(name:string,fallback:number,min:number,max:number)=>{const raw=values[name];if(raw===undefined)return fallback;const value=Number(raw);if(!/^\d+$/.test(raw)||!Number.isSafeInteger(value)||value<min||value>max)throw Error('Geçersiz ağır işlem kaynak bütçesi: '+name);return value;};const accountRam=integer('KS_CPU_ACCOUNT_RAM_MIB',4096,512,8192)*MiB,reserveRam=integer('KS_CPU_RESERVE_RAM_MIB',768,128,4096)*MiB,processCeiling=integer('KS_CPU_PROCESS_RSS_MIB',1024,256,4096)*MiB;if(accountRam-reserveRam<=320*MiB||processCeiling>accountRam-reserveRam)throw Error('Ağır işlem bellek bütçesi ve rezervi uyumsuz.');return {accountRam,reserveRam,workerReserve:320*MiB,maxWorkers:2,processCeiling};}
export const resourcePolicy=readResourcePolicy(process.env);
export function admissionAllowed(processRss:number,accountRss:number|null){return processRss<resourcePolicy.processCeiling&&(accountRss===null||accountRss+resourcePolicy.workerReserve<resourcePolicy.accountRam-resourcePolicy.reserveRam);}
// Enable only after validating that /proc UID visibility represents this CloudLinux account.
export function accountResidentMemory():number|null{
 if(process.platform!=='linux'||!process.getuid)return null;
 try{let total=0,found=false;const uid=process.getuid();for(const entry of fs.readdirSync('/proc')){if(!/^\d+$/.test(entry))continue;try{if(fs.statSync(`/proc/${entry}`).uid!==uid)continue;const status=fs.readFileSync(`/proc/${entry}/status`,'utf8'),rss=/^VmRSS:\s+(\d+)/m.exec(status);if(rss){total+=Number(rss[1])*1024;found=true;}}catch{/* A process may exit during inspection. */}}return found?total:null;}catch{return null;}
}
/** Atomic account-wide slots on a shared local STORAGE_DIR. Dead PIDs can be reclaimed.
 * PID reuse is detected with Linux start time. Active leases are never expired by age.
 * No claim of cross-host coordination or persistence across Passenger termination.
 */
export function acquireCpuLease(tenant?:string){
 if(!admissionAllowed(process.memoryUsage().rss,(process.env.CPU_ACCOUNT_PROC_MEMORY==='true'?accountResidentMemory():null)))throw new SecurityError(503,'Bellek kullanımı şu anda yüksek. Devam eden işlemler tamamlandıktan sonra yeniden deneyin.','CPU_MEMORY_PRESSURE');
 const dir=path.join(env.STORAGE_DIR,'.cpu-admission');fs.mkdirSync(dir,{recursive:true,mode:0o700});
 const tenantRelease=tenant?acquireSlots(dir,'tenant-'+crypto.createHash('sha256').update(tenant).digest('hex').slice(0,32),1):null;
 try{const release=acquireSlots(dir,'slot',resourcePolicy.maxWorkers);return()=>{release();tenantRelease?.();};}catch(error){tenantRelease?.();throw error;}
}
function acquireSlots(dir:string,prefix:string,count:number){
 for(let i=0;i<count;i++){

  const file=path.join(dir,`${prefix}-${i}.json`),nonce=crypto.randomBytes(16).toString('hex');
  try{const temporary=path.join(dir,`owner-${process.pid}-${nonce}.json`);try{fs.writeFileSync(temporary,JSON.stringify({pid:process.pid,start:cpuOwnerIdentity(process.pid),nonce}),{flag:'wx',mode:0o600});fs.linkSync(temporary,file);}finally{try{fs.unlinkSync(temporary);}catch{}}return()=>{try{const current=JSON.parse(fs.readFileSync(file,'utf8'));if(current.nonce===nonce)fs.unlinkSync(file);}catch{}};
  }catch(error){if((error as NodeJS.ErrnoException).code!=='EEXIST')throw new SecurityError(503,'Ortak işlem kapasitesi denetlenemedi. Özel depo izinlerini kontrol edin.','CPU_LEASE_UNAVAILABLE');}
  if(recoverDeadCpuLease(file))i--;

 }
 throw new SecurityError(429,prefix==='slot'?'Ağır işlem kapasitesi şu anda kullanımda. Kısa süre sonra yeniden deneyin.':'Bu kurumun ağır işlemi sürüyor. İşlem tamamlandıktan sonra diğer paketi başlatın.',prefix==='slot'?'CPU_CAPACITY':'SCHOOL_CPU_CAPACITY');
}
