/** Public content never forwards account credentials or provider response bodies. */
export class PublicReadError extends Error {
 constructor(readonly status:number|null,readonly category:string){super(status===401?'Bu içerik hizmeti kimlik doğrulaması istiyor. Lütfen daha sonra yeniden deneyin.':status===403?'Bu içeriğe erişim izni bulunmuyor.':status===404?'İçerik bulunamadı.':status===429?'İstek sınırına ulaşıldı. Lütfen biraz bekleyin.':status===400?'Filtre seçimini kontrol edin.':category==='timeout'?'İçerik isteği zaman aşımına uğradı. Yeniden deneyin.':category==='network'?'İnternet veya içerik hizmeti bağlantısı kurulamadı. Yeniden deneyin.':'İçerik hizmeti geçici olarak kullanılamıyor. Yeniden deneyin.');this.name='PublicReadError';}
}
export async function publicRead<T>(url:string,options:{signal?:AbortSignal;valid:(value:unknown)=>boolean;timeoutMs?:number;fetcher?:typeof fetch}){
 const request=options.fetcher??fetch;
 for(let attempt=0;attempt<2;attempt++){
  options.signal?.throwIfAborted();const timeout=AbortSignal.timeout(options.timeoutMs??8000),signal=options.signal?AbortSignal.any([options.signal,timeout]):timeout;
  try{const response=await request(url,{credentials:'omit',cache:'no-store',signal});if(!response.ok)throw new PublicReadError(response.status,'http');let value:unknown;try{value=await response.json();}catch{throw new PublicReadError(response.status,'invalid-response');}if(!options.valid(value))throw new PublicReadError(response.status,'invalid-response');return value as T;}
  catch(error){if(options.signal?.aborted)throw error;const failure=error instanceof PublicReadError?error:new PublicReadError(null,timeout.aborted?'timeout':'network');if(attempt||failure.status!==null&&![502,503,504].includes(failure.status)){if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('ks-public-read-failed',{detail:{category:failure.category==='invalid-response'?'http':failure.category,status:failure.status??0}}));throw failure;}await new Promise<void>((resolve,reject)=>{const abort=()=>{clearTimeout(timer);reject(options.signal?.reason);},timer=setTimeout(()=>{options.signal?.removeEventListener('abort',abort);resolve();},200);options.signal?.addEventListener('abort',abort,{once:true});});}
 }
 throw new PublicReadError(null,'network');
}
