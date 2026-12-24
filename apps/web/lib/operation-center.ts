export type OperationPhase='processing'|'review'|'completed'|'ready'|'failed'|'cancelled';
export type Operation={id:string;scope:number;name:string;phase:OperationPhase;startedAt:number;processed?:number;total?:number;failed?:number;detail?:string};
let account:string|null=null,scope=0,rows:Operation[]=[];const empty:Operation[]=[],listeners=new Set<()=>void>();
const notify=()=>listeners.forEach(fn=>fn());
export const operationSnapshot=()=>rows;
export const serverOperationSnapshot=()=>empty;
export const subscribeOperations=(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn)}};
export function bindOperationAccount(token:string){if(account!==token){account=token;scope++;rows=[];notify()}return()=>{if(account===token){account=null;scope++;rows=[];notify()}}}
export function startOperation(name:string){if(typeof window==='undefined'||!account)return null;const operation:Operation={id:crypto.randomUUID(),scope,name,phase:'processing',startedAt:Date.now()};rows=[operation,...rows].slice(0,40);notify();return {id:operation.id,scope};}
export type OperationHandle=ReturnType<typeof startOperation>;
export function updateOperation(handle:OperationHandle,change:Partial<Pick<Operation,'phase'|'processed'|'total'|'failed'|'detail'>>){if(!handle||handle.scope!==scope)return;rows=rows.map(row=>row.id===handle.id?{...row,...change}:row);notify()}
