import {API_URL} from './api';
// A small, server-only cache for these three anonymous homepage widgets.
const paths=new Set(['/api/store/status','/api/publisher-pages?withLogo=true','/api/answer-keys?limit=10&page=1']);
const entries=new Map<string,{expires:number;pending:Promise<unknown>}>();
export async function homePublic<T>(path:string):Promise<T|null>{
 if(!paths.has(path))throw Error('Unsupported public homepage resource');
 const cached=entries.get(path);if(cached&&cached.expires>Date.now())return cached.pending as Promise<T|null>;
 const pending=(async()=>{try{const r=await fetch(API_URL+path,{cache:'no-store',signal:AbortSignal.timeout(4000)});return r.ok?await r.json():null;}catch{return null;}})();
 entries.set(path,{expires:Date.now()+15000,pending});return pending;
}
