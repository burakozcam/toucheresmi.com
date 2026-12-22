import type {RequestHandler} from 'express';
const excluded=new Set(['phone','telephone','tc','tcNo','nationalId','nationalIdentity','identityOrPhone','identityEncrypted','identityHash','unverifiedIdentityHash']);
/** Narrow named fields only; never guess at digit sequences in student numbers or answers. */
export function withoutUnnecessaryIdentifiers<T>(value:T):T{
 if(Array.isArray(value))return value.map(withoutUnnecessaryIdentifiers) as T;
 if(!value||typeof value!=='object'||value instanceof Date)return value;
 return Object.fromEntries(Object.entries(value).filter(([key,val])=>!(excluded.has(key)&&(typeof val==='string'||val===null))).map(([key,val])=>[key,withoutUnnecessaryIdentifiers(val)])) as T;
}
export const rejectUnnecessaryIdentifiers:RequestHandler=(q,r,next)=>{
 if(!['POST','PUT','PATCH'].includes(q.method)||!q.body||typeof q.body!=='object')return next();
 const visit=(value:any):boolean=>Array.isArray(value)?value.some(visit):!!value&&typeof value==='object'&&Object.entries(value).some(([key,v])=>excluded.has(key)&&typeof v==='string'&&!!v.trim()||visit(v));
 if(visit(q.body)){r.status(400).json({error:'Telefon veya T.C. kimlik bilgisi göndermeyin. Bu alanlar hizmet için talep edilmemektedir.'});return;}
 next();
};
export const minimizeJsonResponse:RequestHandler=(_q,r,next)=>{
 const json=r.json.bind(r);r.json=(body:unknown)=>json(withoutUnnecessaryIdentifiers(body));next();
};
