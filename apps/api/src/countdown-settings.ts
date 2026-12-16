import {z} from 'zod';
import {StatisticsStore} from './home-statistics';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {SecurityError} from './security-errors';
export const createCountdownSchema=(authority='meb.gov.tr')=>z.object({enabled:z.boolean(),date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal('')),time:z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),source:z.string().trim().max(500),official:z.boolean()}).strict().superRefine((v,ctx)=>{
 if(v.date&&(Number.isNaN(Date.parse(v.date))||new Date(v.date).toISOString().slice(0,10)!==v.date))ctx.addIssue({code:'custom',message:'Geçerli bir tarih girin.'});
 if(v.enabled&&!v.date)ctx.addIssue({code:'custom',message:'Sayacı açmak için geçerli bir tarih ve saat girin.'});
 if(v.official&&!v.source)ctx.addIssue({code:'custom',message:`Resmî tarih için ${authority==='meb.gov.tr'?'MEB':'ÖSYM'} kaynak bağlantısı gerekli.`});
 if(v.official&&v.source){let valid=false;try{const url=new URL(v.source);valid=url.protocol==='https:'&&(url.hostname===authority||url.hostname.endsWith('.'+authority))}catch{}if(!valid)ctx.addIssue({code:'custom',message:`Resmî tarih için HTTPS ${authority==='meb.gov.tr'?'MEB':'ÖSYM'} kaynak bağlantısı gerekli.`});}
});
export const countdownSchema=createCountdownSchema();
export type CountdownSettings=z.infer<typeof countdownSchema>;
export const emptyCountdown:CountdownSettings={enabled:false,date:'',time:'09:30',source:'',official:false};
// Used only when no settings file exists; an explicit disabled record always wins.
export const initialCountdown:CountdownSettings={enabled:true,date:'2027-06-13',time:'09:30',source:'',official:false};
/** Same private settings directory, optimistic revision and atomic rename pattern as home statistics. */
export class CountdownStore{
 readonly file:string;
 readonly schema;readonly initial:CountdownSettings;
 constructor(root:string,kind:'lgs'|'yks'='lgs'){this.schema=createCountdownSchema(kind==='lgs'?'meb.gov.tr':'osym.gov.tr');this.initial=kind==='lgs'?initialCountdown:{...emptyCountdown,date:'2027-06-19',time:'10:15',source:'https://osym.gov.tr/Sayfa/SinavTakvimi'};this.file=path.join(path.dirname(new StatisticsStore(root).file),kind+'-countdown.json')}
 async read(){try{return z.object({revision:z.string(),data:this.schema}).parse(JSON.parse(await fs.readFile(this.file,'utf8')))}catch(e:any){return {revision:e.code==='ENOENT'?'empty':'invalid',data:{...(e.code==='ENOENT'?this.initial:emptyCountdown)}}}}
 async write(input:unknown,revision:string){const data=this.schema.parse(input);await fs.mkdir(path.dirname(this.file),{recursive:true,mode:0o700});let lock;try{lock=await fs.open(this.file+'.lock','wx',0o600)}catch(e:any){if(e.code==='EEXIST')throw new SecurityError(409,'Ayar kaydı sürüyor; yenileyin.');throw e}const temp=this.file+'.'+crypto.randomUUID()+'.tmp';
 try{const old=await this.read();if(old.revision!==revision)throw new SecurityError(409,'Sayaç ayarı değişti; yeniden yükleyin.');const record={revision:crypto.randomUUID(),data},handle=await fs.open(temp,'wx',0o600);try{await handle.writeFile(JSON.stringify(record));await handle.sync()}finally{await handle.close()}await fs.rename(temp,this.file);return record}finally{await fs.rm(temp,{force:true});await lock.close();await fs.rm(this.file+'.lock',{force:true})}}
}
