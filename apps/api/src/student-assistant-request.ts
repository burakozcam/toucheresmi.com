import type {Request,Response} from 'express';
/** Keep the existing final authorization check before returning written replies. */
export async function withAssistantRequest<T>(q:Request,r:Response,revalidate:()=>Promise<void>,work:()=>Promise<T>):Promise<T>{
 if(q.aborted||r.destroyed)throw new DOMException('İstek iptal edildi.','AbortError');
 const answer=await work();
 await revalidate();
 if(q.aborted||r.destroyed)throw new DOMException('İstek iptal edildi.','AbortError');
 return answer;
}
