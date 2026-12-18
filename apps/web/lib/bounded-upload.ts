export const UPLOAD_CONCURRENCY=2;
export class UploadRequestError extends Error{
 constructor(message:string,public uncertain:boolean,public requestId?:string){super(message);}
}
// Deadline includes response body consumption. An abort does not undo a server write.
export async function uploadRequest(url:string,options:RequestInit={},timeoutMs=45000):Promise<any>{
 const controller=new AbortController();
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{
  return await Promise.race([
   (async()=>{
    const response=await fetch(url,{...options,cache:'no-store',signal:controller.signal});
    if(response.status===204)return null;
    const data=await response.json().catch(()=>null);
    if(!response.ok)throw new UploadRequestError((data?.error||`Sunucu hatası (HTTP ${response.status}).`)+(data?.requestId?` Destek takip kodu: ${data.requestId}`:''),response.status>=500,data?.requestId);
    if(!data)throw new UploadRequestError('Sunucu yanıtı okunamadı.',true);
    return data;
   })(),
   new Promise<never>((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(new UploadRequestError('İstek zaman aşımına uğradı. Sunucudaki işlem tamamlanmış olabilir; aynı içerikle güvenle tekrar deneyin.',true));},timeoutMs);}),
  ]);
 }catch(e){if(e instanceof UploadRequestError)throw e;const error=new UploadRequestError('Bağlantı kesildi. Aynı içerikle güvenle tekrar deneyin.',true);error.cause=e;throw error;}
 finally{clearTimeout(timer);}
}
// Each item settles independently, so one rejected request cannot strand later files.
export type UploadQueueState={total:number;completed:number;active:number;pending:number};
export function uploadTraceHeaders(batch:string,item:string,phase:'preview'|'save',state:UploadQueueState){return {'X-Upload-Trace':JSON.stringify({batch,item,phase,...state})};}
export async function runUploadQueue<T>(items:readonly T[],work:(item:T,state:UploadQueueState)=>Promise<void>,settled:()=>void=()=>{}){
 let index=0,completed=0,active=0;
 const results:PromiseSettledResult<void>[]=new Array(items.length);
 await Promise.all(Array.from({length:Math.min(UPLOAD_CONCURRENCY,items.length)},async()=>{
  while(index<items.length){const current=index++;
   active++;try{await work(items[current],{total:items.length,completed,active,pending:items.length-index});results[current]={status:'fulfilled',value:undefined};}
   catch(reason){results[current]={status:'rejected',reason};}
   finally{active--;completed++;settled();}
  }
 }));
 return results;
}
