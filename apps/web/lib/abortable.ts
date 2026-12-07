/** Bound one awaited stage without retrying it; late results cannot continue login. */
export function awaitWithSignal<T>(pending:Promise<T>,signal:AbortSignal):Promise<T>{
 return new Promise((resolve,reject)=>{
  if(signal.aborted){void pending.catch(()=>{});reject(signal.reason);return}
  const abort=()=>reject(signal.reason);
  signal.addEventListener('abort',abort,{once:true});
  pending.then(value=>{signal.removeEventListener('abort',abort);if(!signal.aborted)resolve(value)},error=>{signal.removeEventListener('abort',abort);if(!signal.aborted)reject(error)});
 });
}
