import fs from 'node:fs/promises';
import path from 'node:path';
import {setImmediate as yieldTurn} from 'node:timers/promises';
import {StoredZip} from './report-zip';
import {yksReportPdf,type YksReportContext} from './yks-report';
/** The caller owns final removal after sending. One PDF is resident at a time. */
export async function yksReportZip(context:YksReportContext,root:string,lines:number[],signal?:AbortSignal,onProgress?:(done:number,total:number)=>Promise<void>){
 if(!lines.length||lines.length>250)throw Error('Bir ZIP için 1–250 öğrenci seçin; sınıf/şube filtresini daraltın.');
 await fs.mkdir(root,{recursive:true,mode:0o700});const directory=await fs.mkdtemp(path.join(root,'yks-report-'));await fs.chmod(directory,0o700);
 try{const file=path.join(directory,'reports.zip'),handle=await fs.open(file,'wx',0o600);let size=0;
  try{const zip=new StoredZip(handle);for(const [i,line]of lines.entries()){signal?.throwIfAborted();await yieldTurn();const bytes=await yksReportPdf(context,{kind:'cards',line});signal?.throwIfAborted();await zip.add(`${i+1}-karne-satir-${line}.pdf`,bytes);await onProgress?.(i+1,lines.length);}size=await zip.finish();}finally{await handle.close();}
  return {file,directory,size,count:lines.length};
 }catch(error){await fs.rm(directory,{recursive:true,force:true});throw error;}
}
