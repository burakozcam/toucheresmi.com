import {startOperation,updateOperation} from './operation-center';
import {plainText} from "./plain-text";
import {clearSessionViews} from './session-view-cache';
import { API_URL } from "./api";
import {minimizeOpticalForm} from './private-optical-file';
export class OpticalRequestError extends Error {
  constructor(message:string,public readonly status:number){super(message);this.name="OpticalRequestError";}
}
async function performOpticalRequest(token:string,path:string,init:RequestInit={}) {
  if(init.body instanceof FormData)init={...init,body:await minimizeOpticalForm(init.body,token)};
  const deadline=(!init.method||init.method==="GET")?AbortSignal.timeout(12000):undefined;
  const signal=deadline?(init.signal?AbortSignal.any([init.signal,deadline]):deadline):init.signal;
  let response:Response;
  try{response=await fetch(`${API_URL}/api/optical${path}`,{...init,signal,headers:{Authorization:`Bearer ${token}`,...init.headers}});}
  catch(error){
    if(signal?.aborted){
      if(signal.reason?.name==="TimeoutError")throw new OpticalRequestError("İşlem zaman aşımına uğradı. Dosya listesini kontrol edip yeniden deneyin.",0);
      throw error;
    }
    if(error instanceof TypeError)throw new OpticalRequestError("Sunucuya ulaşılamadı veya bağlantı kesildi. Bağlantınızı kontrol edin. Kayıt işlemi yaptıysanız yeniden denemeden önce dosya listesini yenileyin.",0);
    throw error;
  }
  if(response.status===204)return null;
  const data=await response.json().catch(()=>null);
  if(!response.ok){
    if([401,403].includes(response.status))clearSessionViews(token);
    const fallback=response.status===413?"Dosya veya istek boyutu sınırı aşıldı.":[408,504].includes(response.status)?"İşlem zaman aşımına uğradı.":response.status>=500?(path==="/evaluate"?"Değerlendirme sırasında sunucu hatası oluştu. Dosya listesini kontrol edin.":"Sunucu isteği tamamlayamadı. Lütfen yeniden deneyin."):`İstek tamamlanamadı (HTTP ${response.status}).`;
    throw new OpticalRequestError(typeof data?.error==="string"?plainText(data.error):fallback,response.status);
  }
  if(data===null)throw new OpticalRequestError("Sunucudan geçerli bir yanıt alınamadı. Dosya listesini yenileyin.",response.status);
  return data;
}
export const jsonBody=(data:unknown):RequestInit=>({method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});

export async function opticalRequest(token:string,path:string,init:RequestInit={}){const operation=init.method&&init.method!=='GET'?startOperation(path==='/evaluate'?'Optik değerlendirme':path==='/preview'?'Değerlendirme önizlemesi':'Sınav işlemi'):null;try{const result=await performOpticalRequest(token,path,init);updateOperation(operation,{phase:'completed'});return result}catch(error){updateOperation(operation,{phase:(error as Error).name==='AbortError'?'cancelled':'failed',detail:'Yeniden göndermeden önce ilgili kayıt durumunu kontrol edin.'});throw error}}
