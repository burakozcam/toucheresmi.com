import type {Request,RequestHandler} from 'express';
const spans=new WeakMap<Request,Array<{name:string;duration:number}>>();
export function requestSpan(request:Request|undefined,name:string){const start=performance.now();return()=>{if(!request)return;const rows=spans.get(request);if(rows)rows.push({name,duration:performance.now()-start})}}
/** Numeric durations only, on authentication/bootstrap endpoints, without user data. */
export const authTiming:RequestHandler=(q,r,n)=>{
 if(!/^\/api\/(auth\/login|security\/mfa\/(login|confirm)|account|dealer-policy)$/.test(q.path)){n();return}
 const start=performance.now();spans.set(q,[]);const send=r.json.bind(r);
 r.json=((body:unknown)=>{const rows=spans.get(q)??[];r.setHeader('Server-Timing',[...rows,{name:'total',duration:performance.now()-start}].map(x=>`${x.name};dur=${x.duration.toFixed(2)}`).join(', '));return send(body)}) as typeof r.json;n();
};
