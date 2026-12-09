import express from "express";
import crypto from "node:crypto";
import { z } from "zod";
import { Role } from "@prisma/client";
import { prisma } from "./db";
import { requireAuth, requireRole, type AuthenticatedRequest } from "./auth";
import { assertFreshAdmin } from "./auth-sessions";
import { RequestLimiter } from "./rate-limit";
import { normalPasswordSchema } from "./passwords";
import { SecurityError } from "./security-errors";
import { mailConfigured } from "./mail-service";
import { eligiblePasswordRecoveryUser, requestPasswordOperation, verifyRecovery, finishRecovery, passwordOperationState, OTP_MS, RESEND_MS, recoveryDigest } from "./password-recovery";
export const passwordRecoveryRouter=express.Router();
const wrap=(fn:(q:AuthenticatedRequest,r:express.Response)=>Promise<void>):express.RequestHandler=>async(q,r,n)=>{try{await fn(q as AuthenticatedRequest,r);}catch(e){if(e instanceof z.ZodError){r.status(400).json({error:"Bilgileri kontrol edin."});return;}n(e);}};
passwordRecoveryRouter.use(["/api/auth/recovery","/api/admin/password-operations"],(_q,r,n)=>{r.set("Cache-Control","private, no-store");r.set("Referrer-Policy","no-referrer");n();});
const ip=new RequestLimiter(30,10*60_000,10000,"recovery-ip"),account=new RequestLimiter(6,10*60_000,10000,"recovery-account");
passwordRecoveryRouter.use("/api/auth/recovery",ip.middleware());
const requestSchema=z.object({email:z.string().trim().email().max(254)});
passwordRecoveryRouter.post("/api/auth/recovery/request",wrap(async(q,r)=>{
 const {email:input}=requestSchema.parse(q.body),email=input.toLowerCase();
 const limit=await account.checkShared(recoveryDigest("account-limit","",email));
 if(!limit.allowed){r.set("Retry-After",String(limit.retryAfter));r.status(429).json({error:"Çok sık talep gönderildi. Lütfen daha sonra tekrar deneyin."});return;}
 const now=Date.now(),user=await prisma.user.findUnique({where:{email},include:{dealer:true}});
 const id=crypto.randomUUID();
 // SMTP runs after reservation without delaying this public response: mailbox existence
 // cannot be inferred from provider response times. The durable row records actual outcome.
 if(eligiblePasswordRecoveryUser(user))void requestPasswordOperation(user!.id,"RECOVERY",undefined,id).catch(async e=>{
   if(e instanceof SecurityError&&[404,429].includes(e.status))return;
   console.error("Bayi kurtarma gönderim işlemi tamamlanamadı");
   try{await prisma.auditLog.create({data:{actorName:"Bayi kurtarma",action:"PASSWORD_REQUEST_FAILED",targetType:"User",targetId:user!.id,summary:"Kurtarma isteği sunucuda tamamlanamadı; sır içermeyen hata kaydı."}});}catch{}
 });
 // A decoy handle and uniform timing/wording conceal account/role/activity/cooldown state.
 await new Promise(resolve=>setTimeout(resolve,Math.max(0,300-(Date.now()-now))));
 if(!mailConfigured()){r.status(503).json({error:"E-posta hizmeti şu anda kullanılamıyor. Lütfen daha sonra tekrar deneyin veya destekle iletişime geçin."});return;}
 r.json({requestId:id,expiresAt:new Date(now+OTP_MS),resendAt:new Date(now+RESEND_MS),message:"Bu adresle kayıtlı etkin bir bayi veya doğrulanmış üye hesabı varsa kod gönderim talebi alındı. E-postanıza gelen kodla devam edebilirsiniz."});
}));
const proof=z.object({requestId:z.string().uuid(),code:z.string().regex(/^\d{6}$/)});
passwordRecoveryRouter.post("/api/auth/recovery/verify",wrap(async(q,r)=>{const d=proof.parse(q.body),v=await verifyRecovery(d.requestId,d.code);if(!v){r.status(400).json({error:"Kod geçersiz, kullanılmış veya süresi dolmuş. Gerekirse yeni kod isteyin."});return;}r.json(v);}));
passwordRecoveryRouter.post("/api/auth/recovery/complete",wrap(async(q,r)=>{const d=z.object({requestId:z.string().uuid(),grant:z.string().regex(/^[A-Za-z0-9_-]{43}$/),newPassword:normalPasswordSchema}).parse(q.body);if(!await finishRecovery(d.requestId,d.grant,d.newPassword)){r.status(400).json({error:"Şifre belirleme izni geçersiz veya süresi dolmuş. Yeni kod isteyin."});return;}r.json({message:"Şifreniz değiştirildi. Normal giriş ekranından, varsa iki aşamalı doğrulamanızla giriş yapabilirsiniz."});}));
const adminLimit=new RequestLimiter(20,10*60_000,10000,"admin-password-mail");
passwordRecoveryRouter.post("/api/admin/users/:id/password-email",requireAuth,requireRole(Role.SUPER_ADMIN),adminLimit.middleware(q=>(q as AuthenticatedRequest).user!.id),wrap(async(q,r)=>{
 await assertFreshAdmin(q.user);
 const {kind}=z.object({kind:z.enum(["RECOVERY","TEMPORARY"])}).parse(q.body);
 const result=await requestPasswordOperation(String(q.params.id),kind,q.user!.id);
 if(!result.accepted){r.status(503).json({error:"E-posta gönderimi kabul edilmedi. İşlem kaydı oluşturuldu; mevcut şifre değiştirilmedi."});return;}
 if(!result.usable){r.status(409).json({error:"Gönderim sırasında hesap/işlem değişti. Gönderilen bilgi kullanılamaz; kayıtları kontrol edin."});return;}
 r.json({message:"SMTP sunucusu gönderimi kabul etti. Alıcının gelen kutusuna teslim doğrulanmış değildir. Mevcut şifre değiştirilmedi."});
}));
passwordRecoveryRouter.get("/api/admin/password-operations",requireAuth,requireRole(Role.SUPER_ADMIN),wrap(async(q,r)=>{
 const query=z.object({userId:z.string().max(100).optional(),kind:z.enum(["RECOVERY","TEMPORARY","CHANGED","MANUAL"]).optional(),mailStatus:z.enum(["PENDING","ACCEPTED","FAILED"]).optional(),state:z.enum(["used","cancelled","expired","waiting"]).optional(),search:z.string().max(100).optional()}).parse(q.query);
 const now=new Date(),where:any={...(query.userId?{userId:query.userId}:{}),...(query.kind?{kind:query.kind}:{}),...(query.mailStatus?{mailStatus:query.mailStatus}:{}),...(query.search?{user:{OR:[{email:{contains:query.search,mode:"insensitive"}},{firstName:{contains:query.search,mode:"insensitive"}},{lastName:{contains:query.search,mode:"insensitive"}}]}}:{})};
 if(query.state==="used")where.usedAt={not:null};
 if(query.state==="cancelled"){where.cancelledAt={not:null};where.usedAt=null;}
 if(query.state==="expired"){where.expiresAt={lte:now};where.cancelledAt=null;where.usedAt=null;where.AND=[{kind:{in:["RECOVERY","TEMPORARY"]}}];}
 if(query.state==="waiting"){where.expiresAt={gt:now};where.cancelledAt=null;where.usedAt=null;}
 const rows=await prisma.passwordOperation.findMany({where,orderBy:{createdAt:"desc"},take:100,select:{id:true,userId:true,kind:true,channel:true,actorId:true,mailStatus:true,failureCode:true,createdAt:true,expiresAt:true,acceptedAt:true,verifiedAt:true,usedAt:true,cancelledAt:true,attempts:true,user:{select:{email:true,firstName:true,lastName:true}}}});
 const actors=await prisma.user.findMany({where:{id:{in:rows.flatMap(v=>v.actorId?[v.actorId]:[])}},select:{id:true,firstName:true,lastName:true}});
 r.json(rows.map(v=>({...v,state:passwordOperationState(v),actorName:actors.find(a=>a.id===v.actorId)?`${actors.find(a=>a.id===v.actorId)!.firstName} ${actors.find(a=>a.id===v.actorId)!.lastName}`:v.channel==="SELF"?"Bayi talebi":"Hesap işlemi"})));
}));
