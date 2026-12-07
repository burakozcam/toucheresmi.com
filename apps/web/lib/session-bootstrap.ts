import {API_URL} from './api';
/** No persisted trust cache. Concurrent mounts may share only the live request. */
const pending=new Map<string,Promise<any>>();
export async function checkedAccount(token:string,signal:AbortSignal){
 let request=pending.get(token);
 if(!request){request=fetch(`${API_URL}/api/account?panel=1`,{headers:{Authorization:`Bearer ${token}`},cache:'no-store',signal:AbortSignal.timeout(15000)}).then(async r=>{if(r.status===401)throw Object.assign(Error('Oturum sona erdi.'),{status:401});if(!r.ok)throw Error('Hesap bilgileri alınamadı.');return r.json()});pending.set(token,request);void request.finally(()=>{if(pending.get(token)===request)pending.delete(token)}).catch(()=>{});}
 return new Promise<any>((resolve,reject)=>{if(signal.aborted){reject(signal.reason);return}const abort=()=>reject(signal.reason);signal.addEventListener('abort',abort,{once:true});request!.then(value=>{signal.removeEventListener('abort',abort);if(!signal.aborted)resolve(value)},error=>{signal.removeEventListener('abort',abort);if(!signal.aborted)reject(error)})});
}
