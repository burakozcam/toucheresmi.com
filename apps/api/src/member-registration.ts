import {marketingChoice,recordEmailPreference} from './email-preferences';
import crypto from "node:crypto";
import express from "express";
import { Prisma, Role } from "@prisma/client";
import { z } from "zod";
import { prisma } from "./db";
import { env } from "./config";
import { hashPassword, normalPasswordSchema } from "./passwords";
import { issueSession } from "./auth-sessions";
import { RequestLimiter } from "./rate-limit";
import { mailConfigured } from "./mail-service";
import { sendMemberRegistrationMail } from "./password-mail";
import { SecurityError } from "./security-errors";

export const MEMBER_OTP_MS=10*60_000;
export const MEMBER_RESEND_MS=60_000;
const MAX_ATTEMPTS=5;
const digest=(purpose:string,id:string,value:string)=>crypto.createHmac("sha256",env.JWT_SECRET).update(JSON.stringify(["member-registration-v1",purpose,id,value])).digest("hex");
const normalizeEmail=(email:string)=>email.trim().toLowerCase();
const emailLimit=new RequestLimiter(4,60*60_000,10000,"member-registration-email");
const verifyLimit=new RequestLimiter(12,30*60_000,10000,"member-registration-challenge");
const finishLimit=new RequestLimiter(6,60*60_000,10000,"member-registration-finish");
const requestInput=z.object({
  firstName:z.string().trim().min(2).max(80),
  lastName:z.string().trim().min(2).max(80),
  email:z.string().trim().email().max(254).transform(normalizeEmail),
  humanToken:z.string().max(16384).optional(),
}).strict();
const verifyInput=z.object({challengeId:z.string().uuid(),code:z.string().regex(/^\d{6}$/)}).strict();
const finishInput=z.object({challengeId:z.string().uuid(),grant:z.string().regex(/^[A-Za-z0-9_-]{43}$/),password:normalPasswordSchema,marketingOptIn:z.boolean().default(false),adultConfirmed:z.boolean().default(false)}).strict().refine(v=>marketingChoice.safeParse({marketingOptIn:v.marketingOptIn,adultConfirmed:v.adultConfirmed}).success,'Tanıtım izni için yetişkinlik beyanı gerekir.');

export const memberRegistrationRouter=express.Router();
memberRegistrationRouter.use("/api/auth/member-registration",(_q,r,n)=>{r.setHeader("Cache-Control","private, no-store");r.setHeader("Referrer-Policy","no-referrer");n();});
const cleanupTimer=setInterval(()=>{void prisma.memberRegistrationChallenge.deleteMany({where:{expiresAt:{lt:new Date(Date.now()-24*60*60_000)}}}).catch(error=>{console.error("Member registration challenge cleanup failed");});},60*60_000);
cleanupTimer.unref();

memberRegistrationRouter.post("/api/auth/member-registration/request",async(q,r,n)=>{
  const parsed=requestInput.safeParse(q.body);
  if(!parsed.success){r.status(400).json({error:"Ad, soyad ve e-posta adresini kontrol edin."});return;}
  const {firstName,lastName,email}=parsed.data;
  try{
    const limit=await emailLimit.checkShared(digest("email-limit","",email));
    if(!limit.allowed){r.setHeader("Retry-After",limit.retryAfter);r.status(429).json({error:"Bu adres için çok sık kod istendi. Daha sonra tekrar deneyin."});return;}
    const now=new Date(),ip=q.ip||q.socket.remoteAddress||"unknown",id=crypto.randomUUID(),code=String(crypto.randomInt(0,1_000_000)).padStart(6,"0");
    const reservation=await prisma.$transaction(async tx=>{
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${email}))`;
      const current=await tx.memberRegistrationChallenge.findFirst({where:{email,consumedAt:null},orderBy:{createdAt:"desc"}});
      if(current&&+current.resendAt>Date.now())throw new SecurityError(429,"Yeni bir kod için en az 60 saniye bekleyin.");
      if(current?.verifiedAt&&+current.expiresAt>Date.now()&&Date.now()-+current.verifiedAt<5*60_000)throw new SecurityError(409,"Kod doğrulandı. Şifre adımını tamamlayın veya e-postayı yeniden kontrol edin.");
      await tx.memberRegistrationChallenge.updateMany({where:{email,consumedAt:null},data:{consumedAt:now,otpDigest:"",verificationGrantHash:null}});
      const challenge=await tx.memberRegistrationChallenge.create({data:{
        id,email,firstName,lastName,otpDigest:digest("otp",id,code),expiresAt:new Date(+now+MEMBER_OTP_MS),
        resendAt:new Date(+now+MEMBER_RESEND_MS),ipHash:digest("ip",id,ip),
      }});
      return challenge;
    },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
    try{await sendMemberRegistrationMail(email,code);}catch{
      await prisma.memberRegistrationChallenge.updateMany({where:{id,consumedAt:null},data:{consumedAt:new Date(),otpDigest:""}});
      r.status(503).json({error:mailConfigured()?"Doğrulama e-postası gönderilemedi. Lütfen daha sonra yeniden deneyin.":"E-posta hizmeti şu anda kullanılamıyor. Lütfen daha sonra yeniden deneyin."});
      return;
    }
    r.status(202).json({challengeId:id,expiresAt:reservation.expiresAt,resendAt:reservation.resendAt,message:"Doğrulama kodunu gönderdik. Gelen kutunu ve gereksiz e-posta klasörünü kontrol et."});
  }catch(error){
    if(error instanceof SecurityError){r.status(error.status).json({error:error.message});return;}
    n(error);
  }
});

memberRegistrationRouter.post("/api/auth/member-registration/verify",async(q,r,n)=>{
  const parsed=verifyInput.safeParse(q.body);
  if(!parsed.success){r.status(400).json({error:"Altı haneli doğrulama kodunu kontrol edin."});return;}
  const {challengeId,code}=parsed.data;
  try{
    const limit=await verifyLimit.checkShared(challengeId);
    if(!limit.allowed){r.setHeader("Retry-After",limit.retryAfter);r.status(429).json({error:"Bu kod için çok sık deneme yapıldı. Daha sonra tekrar deneyin."});return;}
    const candidate=await prisma.memberRegistrationChallenge.findUnique({where:{id:challengeId},select:{id:true}});
    if(!candidate){r.status(400).json({error:"Kod geçersiz, kullanılmış veya süresi dolmuş. Yeni kod isteyin."});return;}
    const grant=await prisma.$transaction(async tx=>{
      await tx.$queryRaw`SELECT "id" FROM "MemberRegistrationChallenge" WHERE "id"=${challengeId} FOR UPDATE`;
      const item=await tx.memberRegistrationChallenge.findUnique({where:{id:challengeId}});
      const now=new Date();
      if(!item||item.consumedAt||item.verifiedAt||+item.expiresAt<=+now||item.attempts>=MAX_ATTEMPTS)return null;
      const expected=digest("otp",challengeId,code);
      if(!crypto.timingSafeEqual(Buffer.from(item.otpDigest),Buffer.from(expected))){
        const attempts=item.attempts+1;
        await tx.memberRegistrationChallenge.update({where:{id:challengeId},data:{attempts,...(attempts>=MAX_ATTEMPTS?{consumedAt:now,otpDigest:""}:{})}});
        return null;
      }
      const rawGrant=crypto.randomBytes(32).toString("base64url");
      await tx.memberRegistrationChallenge.update({where:{id:challengeId},data:{verifiedAt:now,verificationGrantHash:digest("grant",challengeId,rawGrant),otpDigest:""}});
      return rawGrant;
    },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
    if(!grant){r.status(400).json({error:"Kod geçersiz, kullanılmış veya süresi dolmuş. Yeni kod isteyin."});return;}
    r.json({challengeId,grant,message:"E-posta adresi doğrulandı. Şifre belirleyebilirsin."});
  }catch(error){n(error);}
});

memberRegistrationRouter.post("/api/auth/member-registration/cancel",async(q,r,n)=>{
  const parsed=z.object({challengeId:z.string().uuid()}).strict().safeParse(q.body);
  if(!parsed.success){r.status(400).json({error:"Kayıt adımı geçersiz."});return;}
  try{
    await prisma.memberRegistrationChallenge.updateMany({where:{id:parsed.data.challengeId,consumedAt:null},data:{consumedAt:new Date(),otpDigest:"",verificationGrantHash:null}});
    r.status(204).end();
  }catch(error){n(error);}
});

memberRegistrationRouter.post("/api/auth/member-registration/complete",async(q,r,n)=>{
  const parsed=finishInput.safeParse(q.body);
  if(!parsed.success){r.status(400).json({error:"Kayıt bilgileri veya şifre geçersiz. Şifre en az 6 karakter olmalı ve yaygın bir şifre olmamalıdır."});return;}
  const {challengeId,grant,password}=parsed.data;
  try{
    const limit=await finishLimit.checkShared(challengeId);
    if(!limit.allowed){r.setHeader("Retry-After",limit.retryAfter);r.status(429).json({error:"Kayıt için çok sık deneme yapıldı. Daha sonra tekrar deneyin."});return;}
    const passwordHash=await hashPassword(password);
    const session=await prisma.$transaction(async tx=>{
      await tx.$queryRaw`SELECT "id" FROM "MemberRegistrationChallenge" WHERE "id"=${challengeId} FOR UPDATE`;
      const challenge=await tx.memberRegistrationChallenge.findUnique({where:{id:challengeId}});
      const now=new Date();
      if(!challenge||challenge.consumedAt||!challenge.verifiedAt||Date.now()-+challenge.verifiedAt>5*60_000||+challenge.expiresAt<=+now||!challenge.verificationGrantHash||!crypto.timingSafeEqual(Buffer.from(challenge.verificationGrantHash),Buffer.from(digest("grant",challengeId,grant))))throw new SecurityError(400,"E-posta doğrulaması geçersiz veya süresi dolmuş. Doğrulamayı yeniden başlatın.");
      if(await tx.user.findUnique({where:{email:challenge.email},select:{id:true}}))throw new SecurityError(409,"Bu kayıt tamamlanamadı. Mevcut hesabınla giriş yap veya şifreni sıfırla.");
      const consumed=await tx.memberRegistrationChallenge.updateMany({where:{id:challengeId,consumedAt:null,verifiedAt:challenge.verifiedAt,expiresAt:{gt:now}},data:{consumedAt:now,verificationGrantHash:null}});
      if(consumed.count!==1)throw new SecurityError(409,"Kayıt isteği daha önce tamamlanmış. Giriş yapmayı deneyin.");
      const user=await tx.user.create({data:{
        firstName:challenge.firstName,lastName:challenge.lastName,email:challenge.email,passwordHash,role:Role.MEMBER,
        emailVerifiedAt:challenge.verifiedAt,
      }});
      await tx.user.update({where:{id:user.id},data:{lastLoginAt:now}});
      await tx.auditLog.create({data:{actorName:"Üye kaydı",action:"MEMBER_REGISTERED",targetType:"User",targetId:user.id,summary:"E-posta doğrulamalı Üye hesabı oluşturuldu."}});
      await recordEmailPreference(tx,user.id,parsed.data.marketingOptIn,'registration',parsed.data.adultConfirmed);
      return issueSession({...user,lastLoginAt:now},q,{},tx);
    },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
    r.status(201).json(session);
  }catch(error){
    if(error instanceof SecurityError){r.status(error.status).json({error:error.message});return;}
    if(error instanceof Prisma.PrismaClientKnownRequestError&&error.code==="P2002"){r.status(409).json({error:"Bu kayıt tamamlanamadı. Mevcut hesabınla giriş yap veya şifreni sıfırla."});return;}
    n(error);
  }
});
