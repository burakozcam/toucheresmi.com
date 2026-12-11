import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {z} from 'zod';
import {SecurityError} from './security-errors';
export const statisticLabels={exams:'Okutulan Sınav Sayısı',keys:'Eklenen Cevap Anahtarı Sayısı',users:'Kayıtlı Kullanıcı Sayısı',results:'Oluşturulan Sınav Sonucu Sayısı'} as const;
const card=z.object({id:z.enum(['exams','keys','users','results']),value:z.number().int().min(0).max(9_000_000_000_000),visible:z.boolean()}).strict();
export const statisticsSchema=z.object({enabled:z.boolean(),animate:z.boolean(),cards:z.array(card).max(4).refine(c=>new Set(c.map(v=>v.id)).size===c.length)}).strict();
export type Statistics=z.infer<typeof statisticsSchema>;
const empty=():Statistics=>({enabled:false,animate:true,cards:[]});
const fileSchema=z.object({revision:z.string().max(80),draft:statisticsSchema,published:statisticsSchema});
export class StatisticsStore{
 private cache:{signature:string;data:z.infer<typeof fileSchema>}|undefined;
 readonly file:string;
 constructor(storageRoot:string){this.file=path.resolve(storageRoot,'settings','home-statistics.json');}
 async read(){
  try{const stat=await fs.stat(this.file);if(stat.size>16000)throw Error('size');const signature=`${stat.ino}:${stat.mtimeMs}:${stat.ctimeMs}:${stat.size}`;
   if(this.cache?.signature===signature)return structuredClone(this.cache.data);
   const data=fileSchema.parse(JSON.parse(await fs.readFile(this.file,'utf8')));this.cache={signature,data};return structuredClone(data);
  }catch(e:any){if(e?.code==='ENOENT')return {revision:'empty',draft:empty(),published:empty()};return {revision:'invalid',draft:empty(),published:empty()};}
 }
 async write(input:unknown,expectedRevision:string,publish:boolean){
  const data=statisticsSchema.parse(input);await fs.mkdir(path.dirname(this.file),{recursive:true,mode:0o700});
  let lock;for(let i=0;i<20;i++){try{lock=await fs.open(this.file+'.lock','wx',0o600);break;}catch(e:any){if(e.code!=='EEXIST')throw e;await new Promise(r=>setTimeout(r,25));}}
  if(!lock)throw new SecurityError(409,'Başka bir istatistik kaydı sürüyor. Yenileyip tekrar deneyin.');
  const temp=this.file+'.'+crypto.randomUUID()+'.tmp';
  try{const old=await this.read();if(old.revision!==expectedRevision)throw new SecurityError(409,'İstatistikler başka bir oturumda değişti. Yenileyip tekrar deneyin.');
   const record={revision:crypto.randomUUID(),draft:data,published:publish?data:old.published};
   const handle=await fs.open(temp,'wx',0o600);try{await handle.writeFile(JSON.stringify(record));await handle.sync();}finally{await handle.close();}
   await fs.rename(temp,this.file);const dir=await fs.open(path.dirname(this.file),'r');try{await dir.sync();}finally{await dir.close();}this.cache=undefined;return record;
  }finally{await fs.rm(temp,{force:true});await lock.close();await fs.rm(this.file+'.lock',{force:true});}
 }
}
