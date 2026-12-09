import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import express from 'express';
import {z} from 'zod';
import {env} from './config';
import {prisma} from './db';
import {requireAuth,type AuthenticatedRequest} from './auth';
import {SecurityError} from './security-errors';
import {corporateMail} from './mail-template';
import {RequestLimiter} from './rate-limit';
export const MARKETING_ACTION='EMAIL_MARKETING_PREFERENCE';
export const MARKETING_TEXT_VERSION='2026-12-v1';
export const marketingChoice=z.object({marketingOptIn:z.boolean().default(false),adultConfirmed:z.boolean().default(false)}).strict().refine(v=>!v.marketingOptIn||v.adultConfirmed,'Tanıtım izni yalnız 18 yaşını doldurduğunu beyan eden üyeler içindir.');
export async function readEmailPreference(db:any,userId:string){
 const row=await db.auditLog.findFirst({where:{actorUserId:userId,action:MARKETING_ACTION,targetType:'User',targetId:userId},orderBy:[{createdAt:'desc'},{id:'desc'}],select:{summary:true,createdAt:true}});
 let enabled=false;try{enabled=JSON.parse(row?.summary??'{}').enabled===true;}catch{}
 return {enabled,changedAt:row?.createdAt??null,textVersion:MARKETING_TEXT_VERSION};
}
/** Consent is business history, protected from telemetry retention. No schema migration. */
export async function recordEmailPreference(db:any,userId:string,enabled:boolean,source:'registration'|'account'|'unsubscribe',adultConfirmed=false){
 if(enabled&&!adultConfirmed)throw new SecurityError(400,'Tanıtım izni için yetişkinlik beyanı gerekir.');
 const previous=await db.auditLog.findFirst({where:{actorUserId:userId,action:MARKETING_ACTION},orderBy:{createdAt:'desc'},select:{createdAt:true}});
 const createdAt=new Date(Math.max(Date.now(),previous?+previous.createdAt+1:0));
 return db.auditLog.create({data:{createdAt,actorUserId:userId,actorName:'İleti tercihi',action:MARKETING_ACTION,targetType:'User',targetId:userId,summary:JSON.stringify({enabled,source,textVersion:MARKETING_TEXT_VERSION,adultConfirmed:enabled&&adultConfirmed})}});
}
const addressVersion=(email:string)=>crypto.createHmac('sha256',env.JWT_SECRET).update('marketing-address:'+email.toLowerCase()).digest('hex');
export function unsubscribeToken(user:{id:string;email:string}){return jwt.sign({purpose:'EMAIL_MARKETING_UNSUBSCRIBE',address:addressVersion(user.email)},env.JWT_SECRET,{algorithm:'HS256',subject:user.id,issuer:'kurumsalsinav',audience:'marketing-unsubscribe',expiresIn:'365d'});}
export function unsubscribeClaims(token:string){
 try{const claims=jwt.verify(token,env.JWT_SECRET,{algorithms:['HS256'],issuer:'kurumsalsinav',audience:'marketing-unsubscribe'});if(typeof claims==='string'||claims.purpose!=='EMAIL_MARKETING_UNSUBSCRIBE'||typeof claims.sub!=='string'||typeof claims.address!=='string')throw Error();return {userId:claims.sub,address:claims.address};}catch{throw new SecurityError(400,'Abonelikten çıkma bağlantısı geçersiz veya süresi dolmuş. Hesap ayarlarından veya destek üzerinden tercihinizi değiştirebilirsiniz.');}
}
export function unsubscribeLink(user:{id:string;email:string}){return new URL('/eposta-tercihleri#'+unsubscribeToken(user),env.WEB_ORIGIN).toString();}
export const emailPreferencesRouter=express.Router();
const wrap=(fn:(q:AuthenticatedRequest,r:express.Response)=>Promise<unknown>):express.RequestHandler=>async(q,r,n)=>{try{r.setHeader('Cache-Control','private, no-store');r.setHeader('Referrer-Policy','no-referrer');await fn(q as AuthenticatedRequest,r);}catch(e){n(e);}};
emailPreferencesRouter.get('/api/account/email-preferences',requireAuth,wrap(async(q,r)=>{r.json(await readEmailPreference(prisma,q.user!.id));}));
emailPreferencesRouter.patch('/api/account/email-preferences',requireAuth,new RequestLimiter(12,60_000).middleware(),wrap(async(q,r)=>{
 const d=marketingChoice.parse(q.body);if(q.user!.role!=='MEMBER')throw new SecurityError(403,'Tanıtım izni yalnız yetişkin üye hesaplarında kullanılabilir.');
 await prisma.$transaction(async tx=>{await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id"=${q.user!.id} FOR UPDATE`;const current=await tx.user.findUnique({where:{id:q.user!.id},select:{role:true,active:true}});if(!current?.active||current.role!=='MEMBER')throw new SecurityError(403,'Hesap tanıtım izni için uygun değil.');await recordEmailPreference(tx,q.user!.id,d.marketingOptIn,'account',d.adultConfirmed);});
 r.json(await readEmailPreference(prisma,q.user!.id));
}));
emailPreferencesRouter.post('/api/email-preferences/unsubscribe',new RequestLimiter(20,60_000).middleware(),wrap(async(q,r)=>{
 const {token}=z.object({token:z.string().min(1).max(4096)}).strict().parse(q.body),claims=unsubscribeClaims(token);
 await prisma.$transaction(async tx=>{
  await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id"=${claims.userId} FOR UPDATE`;
  const user=await tx.user.findUnique({where:{id:claims.userId},select:{id:true,email:true}});
  if(!user||claims.address!==addressVersion(user.email))throw new SecurityError(400,'Bu bağlantı artık geçerli değil.');
  if((await readEmailPreference(tx,user.id)).enabled)await recordEmailPreference(tx,user.id,false,'unsubscribe');
 });
 r.json({message:'Tanıtım e-postaları kapatıldı. Hesabınız ve gerekli güvenlik e-postalarınız etkilenmez.'});
}));

/** Future campaigns must use this category and fragment link; sendMail currently blocks the category. */
export function marketingMail(user:{id:string;email:string},title:string,paragraphs:string[]){return {...corporateMail({title,paragraphs,unsubscribe:unsubscribeLink(user)}),category:'marketing' as const};}
