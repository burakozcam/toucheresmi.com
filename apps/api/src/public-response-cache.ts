import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import type {Request,Response,NextFunction} from 'express';
import {env} from './config';
import {requireAuth,type AuthenticatedRequest} from './auth';
const address=new URL(env.DATABASE_URL),namespace=crypto.createHash('sha256').update(address.hostname+address.port+address.pathname).digest('hex').slice(0,16);
export const publicCacheDirectory=path.resolve(env.STORAGE_DIR,'public-cache-v174',namespace);
const root=publicCacheDirectory,memory=new Map<string,Entry>();
type Entry={generation:string;expires:number;staleUntil:number;status:number;type:string;body:string};
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
const mutation=/^\/api\/(?:admin\/(?:answer-keys|bulk-exams|blog|publishers|publisher-logos|publisher-transfers|exam-schedule|exam-schedule-bulk|schedule-imports|store|campus)(?:\/|$)|optical\/keys(?:\/|$)|publishers(?:\/|$))/;
export function publicCacheRoute(req:Pick<Request,'path'|'method'|'headers'|'query'>){
 if(!['GET','HEAD'].includes(req.method)||req.headers.authorization||req.headers.cookie)return null;
 if(!/^\/api\/(?:blog(?:\/[^/]+)?|answer-keys(?:\/[^/]+(?:\/thumbnail)?)?|publisher-pages(?:\/[^/]+(?:\/answer-keys)?)?|publishers\/[^/]+\/logo|exam-schedule(?:\/[^/]+)?|store\/status|campus\/status)$/.test(req.path))return null;
 if(Object.values(req.query).some(v=>typeof v!=='string'||v.length>200)||Object.keys(req.query).length>8)return null;
 const params=new URLSearchParams(Object.entries(req.query) as [string,string][]);params.sort();
 return {key:crypto.createHash('sha256').update(req.path+'?'+params).digest('hex'),gate:/\/(?:campus|store)\/status$/.test(req.path)};
}
async function init(){await fs.mkdir(root,{recursive:true,mode:0o700});}
async function atomic(file:string,value:unknown){const tmp=file+'.'+crypto.randomUUID()+'.tmp';try{const fd=await fs.open(tmp,'wx',0o600);try{await fd.writeFile(JSON.stringify(value));await fd.sync();}finally{await fd.close();}await fs.rename(tmp,file);}finally{await fs.unlink(tmp).catch(()=>{});}}
async function generation(){try{const v=await fs.readFile(path.join(root,'generation'),'utf8');return /^[a-f0-9-]{36}$/.test(JSON.parse(v))?JSON.parse(v):'empty';}catch(e){if((e as any).code==='ENOENT')return 'empty';throw e;}}
async function acquire(file:string,wait=2000){const deadline=Date.now()+wait;for(;;){try{const fd=await fs.open(file,'wx',0o600);await fd.writeFile(JSON.stringify({pid:process.pid}));await fd.close();return async()=>{await fs.unlink(file).catch(()=>{});};}catch(e){if((e as any).code!=='EEXIST')throw e;
 // Same-host Passenger workers. Never break a live writer's lock on a timer.
 try{const info=JSON.parse(await fs.readFile(file,'utf8'));if(Number.isInteger(info.pid)&&info.pid>0){try{process.kill(info.pid,0);}catch(error){if((error as any).code==='ESRCH'&&!['writer.lock','delivery.lock'].includes(path.basename(file))){await fs.unlink(file).catch(()=>{});continue;}}}}catch{}
 if(Date.now()>=deadline)return null;await sleep(25);}}
}
async function writer(){try{await fs.stat(path.join(root,'writer.lock'));return true;}catch(e){if((e as any).code==='ENOENT')return false;throw e;}}
async function read(file:string,gen:string){const mem=memory.get(file);if(mem?.generation===gen&&mem.expires>Date.now())return mem;try{const stat=await fs.stat(file);if(stat.size>800000)return null;const e=JSON.parse(await fs.readFile(file,'utf8')) as Entry;if(e.generation!==gen||!Number.isFinite(e.expires)||!Number.isFinite(e.staleUntil)||![200,404].includes(e.status)||typeof e.body!=='string'||e.body.length>700000||typeof e.type!=='string')return null;return e;}catch(e){if((e as any).code==='ENOENT'||e instanceof SyntaxError)return null;throw e;}}
async function prune(){const files=(await fs.readdir(root)).filter(f=>/^[a-f0-9]{64}\.json(?:\.retry)?$/.test(f));if(files.length<=128)return;const stats=await Promise.all(files.map(async name=>({name,mtime:(await fs.stat(path.join(root,name)).catch(()=>null))?.mtimeMs??0})));for(const f of stats.sort((a,b)=>a.mtime-b.mtime).slice(0,files.length-128))await fs.unlink(path.join(root,f.name)).catch(()=>{});}
export async function invalidatePublicCache(){await init();await atomic(path.join(root,'generation'),crypto.randomUUID());memory.clear();}
const unavailable=(r:Response)=>{if(!r.headersSent){r.setHeader('Retry-After','15');r.status(503).json({error:'İçerik hizmetine şu anda ulaşılamıyor. Lütfen kısa süre sonra yeniden deneyin.',code:'PUBLIC_CONTENT_UNAVAILABLE'});}};
export async function publicResponseCache(q:AuthenticatedRequest,r:Response,n:NextFunction){
 if(['POST','PUT','PATCH','DELETE'].includes(q.method)&&mutation.test(q.path)){
  return requireAuth(q,r,()=>{if(q.user?.role!=='SUPER_ADMIN'){n();return;}void(async()=>{await init();const release=await acquire(path.join(root,'writer.lock'),2500);if(!release){unavailable(r);return;}const delivery=await acquire(path.join(root,'delivery.lock'),2500);if(!delivery){await release();unavailable(r);return;}let ended=false;try{await invalidatePublicCache();const finish=()=>{if(ended)return;ended=true;void invalidatePublicCache().finally(async()=>{await delivery();await release();}).catch(()=>{});};r.once('finish',finish);const originalEnd=r.end.bind(r);r.end=((...args:any[])=>{try{return (originalEnd as any)(...args);}finally{finish();}}) as typeof r.end;/* Client disconnect alone cannot release a still-running DB mutation. */n();}catch(e){await delivery();await release();n(e);}})().catch(n);});
 }
 const route=publicCacheRoute(q);if(!route){n();return;}
 let release:(()=>Promise<void>)|null=null;
 try{
  await init();const waiting=Date.now();while(await writer()){if(Date.now()-waiting>2500){unavailable(r);return;}await sleep(20);}const gen=await generation(),key=crypto.createHash('sha256').update(gen+route.key).digest('hex'),file=path.join(root,key+'.json'),old=await read(file,gen);
  const send=async(e:Entry,status:string)=>{const unlock=await acquire(path.join(root,'delivery.lock'),2500);if(!unlock){unavailable(r);return;}let delivered=false;const end=()=>{if(!delivered){delivered=true;void unlock();}};r.once('finish',end);r.once('close',end);if(await writer()||await generation()!==gen){unavailable(r);return;}r.setHeader('X-Public-Cache',status);r.setHeader('Cache-Control','no-store');r.status(e.status).type(e.type).send(Buffer.from(e.body,'base64'));};
  if(old&&old.expires>Date.now()){if(await writer()||await generation()!==gen){unavailable(r);return;}await send(old,'HIT');return;}
  for(const retry of [file+'.retry',path.join(root,'db.retry')])try{const failure=JSON.parse(await fs.readFile(retry,'utf8'));if(failure.until>Date.now()){if(old&&!route.gate&&old.staleUntil>Date.now())await send(old,'STALE');else unavailable(r);return;}}catch{}
  release=await acquire(file+'.lock',2500);if(!release){const ready=await read(file,gen);if(ready&&ready.expires>Date.now()&&!(await writer())&&await generation()===gen)await send(ready,'HIT');else unavailable(r);return;}
  const ready=await read(file,gen);if(ready&&ready.expires>Date.now()){await release();release=null;if(await writer()||await generation()!==gen){unavailable(r);return;}await send(ready,'HIT');return;}
  const original=r.send.bind(r);let sending=false,ended=false;const timer=setTimeout(()=>{if(!r.headersSent)unavailable(r);},6500);
  const finish=()=>{if(ended)return;ended=true;clearTimeout(timer);void release?.();release=null;};r.once('finish',finish);r.once('close',finish);
  r.send=((body:any)=>{if(sending)return original(body);if(r.writableEnded)return r;sending=true;void(async()=>{
   const delivery=await acquire(path.join(root,'delivery.lock'),2500);if(!delivery){r.status(503);original(JSON.stringify({error:'İçerik hizmeti meşgul. Lütfen yeniden deneyin.'}));return;}let delivered=false;const end=()=>{if(!delivered){delivered=true;void delivery();}};r.once('finish',end);r.once('close',end);
   const changed=await writer()||await generation()!==gen;
   if(changed){r.removeHeader('Content-Length');r.status(503);r.type('application/json');original(JSON.stringify({error:'İçerik güncellendi. Lütfen yeniden açın.',code:'PUBLIC_CONTENT_CHANGED'}));return;}
   if(r.statusCode>=500){await atomic(file+'.retry',{until:Date.now()+15000});await atomic(path.join(root,'db.retry'),{until:Date.now()+15000});await prune();if(old&&!route.gate&&old.staleUntil>Date.now()){r.removeHeader('Content-Length');r.status(old.status).type(old.type).setHeader('X-Public-Cache','STALE');original(Buffer.from(old.body,'base64'));return;}}
   const bytes=Buffer.isBuffer(body)?body:Buffer.from(typeof body==='string'?body:JSON.stringify(body));
   if([200,404].includes(r.statusCode)&&bytes.length<=512*1024){const now=Date.now(),entry:Entry={generation:gen,expires:now+(r.statusCode===404?10000:route.gate?15000:120000),staleUntil:now+(route.gate?15000:86400000),status:r.statusCode,type:String(r.getHeader('Content-Type')||'application/json'),body:bytes.toString('base64')};await atomic(file,entry);memory.set(file,entry);if(memory.size>32)memory.delete(memory.keys().next().value!);await prune();}
   r.setHeader('X-Public-Cache','MISS');r.setHeader('Cache-Control','no-store');original(body);
  })().catch(()=>{if(!r.headersSent){r.removeHeader('Content-Length');r.status(503).type('application/json');original(JSON.stringify({error:'İçerik önbelleği şu anda kullanılamıyor.'}));}});return r;}) as typeof r.send;
  n();
 }catch{if(release)await release();unavailable(r);}
}
