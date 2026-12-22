import {API_VERSION} from './version';
import {Prisma} from '@prisma/client';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type {RequestHandler,Request,Response} from 'express';
import {env} from './config';
import {acquirePublicCacheLock} from './public-cache-lock';

const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
export function uploadTrace(value:unknown){
 if(typeof value!=='string'||value.length>400)return undefined;
 try{const v=JSON.parse(value);if(!uuid.test(v.batch)||!uuid.test(v.item)||!['preview','save'].includes(v.phase))return;
  if(!['total','completed','active','pending'].every(k=>Number.isSafeInteger(v[k])&&v[k]>=0&&v[k]<=5000)||v.active>2||v.total!==v.completed+v.active+v.pending)return;
  return {batch:v.batch,item:v.item,phase:v.phase,total:v.total,completed:v.completed,active:v.active,pending:v.pending,source:'client-reported'};
 }catch{return;}
}
export function createDiagnosticLogger(directory:string,maxBytes=1024*1024){
 let chain=Promise.resolve(),queued=0,dropped=0;
 return {
  write(event:Record<string,unknown>){
   if(queued>=128){dropped++;return;}queued++;
   // All callers must pass the fixed schema below, never a request/body/Error object.
   chain=chain.then(async()=>{let release:(()=>Promise<void>)|null=null;
    try{await fs.mkdir(directory,{recursive:true,mode:0o700});release=await acquirePublicCacheLock(path.join(directory,'rotation.lock'),250);if(!release){dropped++;return;}
     const file=path.join(directory,'requests.jsonl'),line=JSON.stringify({...event,dropped})+'\n';if(Buffer.byteLength(line)>8192){dropped++;return;}
     const size=await fs.stat(file).then(s=>s.size).catch(()=>0);
     if(size+Buffer.byteLength(line)>maxBytes){await fs.rm(file+'.2',{force:true});await fs.rename(file+'.1',file+'.2').catch(e=>{if(e.code!=='ENOENT')throw e;});await fs.rename(file,file+'.1').catch(e=>{if(e.code!=='ENOENT')throw e;});}
     await fs.appendFile(file,line,{mode:0o600});dropped=0;
    }catch{dropped++;}finally{if(release)await release();queued--;}
   });
  },
  flush(){return chain;},
 };
}
export const diagnostics=createDiagnosticLogger(path.resolve(env.STORAGE_DIR,'diagnostics-v210'));
let activeUploads=0;
export const requestDiagnostics:RequestHandler=(q,r,next)=>{
 const requestId=crypto.randomUUID(),started=performance.now(),upload=q.path.startsWith('/api/admin/high-school-answer-keys');
 r.locals.requestId=requestId;r.locals.requestStarted=started;r.setHeader('X-Request-Id',requestId);
 const trace=upload?uploadTrace(q.header('X-Upload-Trace')):undefined;
 if(upload)activeUploads++;let ended=false;
 const finish=(disconnected:boolean)=>{if(ended)return;ended=true;if(upload)activeUploads--;
  if(!upload&&r.statusCode<500&&!r.locals.diagnosticCode)return;
  diagnostics.write({source:'server',version:API_VERSION,timestamp:new Date().toISOString(),event:disconnected?'request_disconnected':'request_finished',requestId,
   method:['GET','HEAD','POST','PUT','PATCH','DELETE','OPTIONS'].includes(q.method)?q.method:'OTHER',
   route:typeof q.route?.path==='string'?q.route.path.slice(0,180):upload?'/api/admin/high-school-answer-keys/*':'unresolved',
   status:r.statusCode,durationMs:Math.round(performance.now()-started),...(r.locals.diagnosticCode?{code:r.locals.diagnosticCode}:{}),
   ...(trace?{upload:trace}:{}),...(upload?{activeUploads}:{}),rssBytes:process.memoryUsage().rss});
 };
 r.once('finish',()=>finish(false));r.once('close',()=>finish(!r.writableFinished));next();
};
export function diagnosticFailure(_q:Request,r:Response,error:unknown){
 const value=error as {code?:unknown;errorCode?:unknown}|null;const code=String(value?.code??value?.errorCode??'');
 r.locals.diagnosticCode=/^P\d{4}$/.test(code)?code:error instanceof Prisma.PrismaClientInitializationError?'DATABASE_INITIALIZATION':'INTERNAL_ERROR';
 return r.locals.requestId as string;
}
