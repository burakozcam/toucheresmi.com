import crypto from "node:crypto";
import { prisma } from "./db";
import { env } from "./config";
import { passwordOperationVersion } from "./credentials";
import { hashPassword, verifyPassword } from "./passwords";
import { SecurityError } from "./security-errors";
import { sendPasswordMail } from "./password-mail";
import { mailConfigured } from "./mail-service";
export const OTP_MS=10*60_000, TEMP_MS=30*60_000, RESEND_MS=60_000;
export const newRecoveryCode=()=>String(crypto.randomInt(0,1_000_000)).padStart(6,"0");
export const newTemporaryPassword=()=>crypto.randomBytes(24).toString("base64url");
export function recoveryDigest(purpose:string,id:string,value:string) {
  // Domain separation with the existing independent server encryption key; no low-entropy unkeyed hashes.
  if(!env.MFA_ENCRYPTION_KEY)throw new SecurityError(503,"Hesap kurtarma güvenlik yapılandırması kullanılamıyor.");
  return crypto.createHmac("sha256",Buffer.from(env.MFA_ENCRYPTION_KEY,"hex")).update(JSON.stringify(["password-v167",purpose,id,value])).digest("hex");
}
export async function lockPasswordUser(tx:any,id:string) { await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id"=${id} FOR UPDATE`; }
export const eligibleDealer=(u:any)=>!!(u?.active&&u.role==="DEALER"&&u.dealerId&&u.dealer?.active);
export const eligiblePasswordRecoveryUser=(u:any)=>!!(u?.active&&(u.role==="MEMBER"&&u.emailVerifiedAt||eligibleDealer(u)));
export async function cancelPasswordOperations(tx:any,userId:string,except?:string) {
  await tx.passwordOperation.updateMany({where:{userId,cancelledAt:null,...(except?{id:{not:except}}:{})},data:{cancelledAt:new Date(),secretHash:null,grantHash:null}});
}
export async function invalidateCredentials(tx:any,userId:string) {
  await tx.authSession.updateMany({where:{userId,revokedAt:null},data:{revokedAt:new Date()}});
  await tx.trustedDevice.updateMany({where:{userId,revokedAt:null},data:{revokedAt:new Date()}});
  await cancelPasswordOperations(tx,userId);
}
async function operationAudit(tx:any,op:any,action:string) {
  await tx.auditLog.create({data:{actorUserId:op.actorId||null,actorName:op.actorId||"Bayi kurtarma",action,targetType:"PasswordOperation",targetId:op.id,summary:JSON.stringify({userId:op.userId,kind:op.kind,channel:op.channel})}});
}
export async function requestPasswordOperation(userId:string,kind:"RECOVERY"|"TEMPORARY",actorId?:string, requestId?:string) {
  const generatedAt=new Date();
  const secret=kind==="RECOVERY"?newRecoveryCode():newTemporaryPassword(),id=requestId||crypto.randomUUID();
  const secretHash=kind==="RECOVERY"?recoveryDigest("otp",id,secret):await hashPassword(secret);
  const reservation=await prisma.$transaction(async tx=>{
    await lockPasswordUser(tx,userId);
    const user=await tx.user.findUnique({where:{id:userId},include:{dealer:true}});
    if(!eligiblePasswordRecoveryUser(user))throw new SecurityError(404,"Etkin hesap bulunamadı.");
    // A shared cooldown covers both admin actions and self-service, even across API workers.
    const previous=await tx.passwordOperation.findFirst({where:{userId,kind:{in:["RECOVERY","TEMPORARY"]}},orderBy:{createdAt:"desc"}});
    if(previous&&Date.now()-+previous.createdAt<RESEND_MS)throw new SecurityError(429,"Yeni bir gönderim için en az 60 saniye bekleyin.");
    const op=await tx.passwordOperation.create({data:{id,userId,kind,channel:actorId?"ADMIN":"SELF",actorId,secretHash,credentialVersion:passwordOperationVersion(user!),createdAt:generatedAt,expiresAt:new Date(+generatedAt+(kind==="RECOVERY"?OTP_MS:TEMP_MS))}});
    await operationAudit(tx,op,"PASSWORD_MAIL_REQUESTED");
    return {op,email:user!.email,member:user!.role==="MEMBER"};
  });
  let accepted=false;
  try { await sendPasswordMail(reservation.email,kind,secret,!!actorId,{id,expiresAt:reservation.op.expiresAt},reservation.member);accepted=true; } catch { /* Raw SMTP errors and bodies never enter logs. */ }
  const usable=await prisma.$transaction(async tx=>{
    await lockPasswordUser(tx,userId);
    const [current,user]=await Promise.all([tx.passwordOperation.findUniqueOrThrow({where:{id}}),tx.user.findUniqueOrThrow({where:{id:userId},include:{dealer:true}})]);
    const valid=accepted&&!current.cancelledAt&&+current.expiresAt>Date.now()&&eligiblePasswordRecoveryUser(user)&&current.credentialVersion===passwordOperationVersion(user);
    await tx.passwordOperation.update({where:{id},data:{mailStatus:accepted?"ACCEPTED":"FAILED",acceptedAt:accepted?new Date():null,failureCode:accepted?null:mailConfigured()?"SMTP_NOT_ACCEPTED":"NOT_CONFIGURED",...(!valid?{cancelledAt:new Date(),secretHash:null,grantHash:null}:{})}});
    if(valid)await tx.passwordOperation.updateMany({where:{userId,kind,id:{not:id},cancelledAt:null},data:{cancelledAt:new Date(),secretHash:null,grantHash:null}});
    await operationAudit(tx,current,accepted?"PASSWORD_MAIL_ACCEPTED":"PASSWORD_MAIL_FAILED");
    return valid;
  });
  return {id,accepted,usable};
}
export function liveOperation(op:any,user:any,kind:string) {
  return eligiblePasswordRecoveryUser(user)&&op?.userId===user.id&&op.kind===kind&&op.mailStatus==="ACCEPTED"&&!op.cancelledAt&&!op.usedAt&&+op.expiresAt>Date.now()&&op.credentialVersion===passwordOperationVersion(user);
}
export async function verifyRecovery(id:string,code:string) {
  const candidate=await prisma.passwordOperation.findUnique({where:{id}});
  if(!candidate)return null;
  return prisma.$transaction(async tx=>{
    await lockPasswordUser(tx,candidate.userId);
    const op=await tx.passwordOperation.findUniqueOrThrow({where:{id}}),user=await tx.user.findUnique({where:{id:op.userId},include:{dealer:true}});
    if(!liveOperation(op,user,"RECOVERY")||op.verifiedAt||op.attempts>=5)return null;
    const digest=recoveryDigest("otp",id,code);
    if(!op.secretHash||!crypto.timingSafeEqual(Buffer.from(op.secretHash),Buffer.from(digest))){
      await tx.passwordOperation.update({where:{id},data:{attempts:{increment:1},...(op.attempts>=4?{cancelledAt:new Date(),secretHash:null}:{})}});
      await operationAudit(tx,op,op.attempts>=4?"PASSWORD_CODE_LOCKED":"PASSWORD_CODE_REJECTED");return null;
    }
    const grant=crypto.randomBytes(32).toString("base64url");
    await tx.passwordOperation.update({where:{id},data:{verifiedAt:new Date(),secretHash:null,grantHash:recoveryDigest("grant",id,grant),grantExpiresAt:new Date(Math.min(+op.expiresAt,Date.now()+5*60_000))}});
    await operationAudit(tx,op,"PASSWORD_CODE_VERIFIED");
    return {grant};
  });
}
export async function finishRecovery(id:string,grant:string,password:string) {
  const candidate=await prisma.passwordOperation.findUnique({where:{id}});if(!candidate)return false;
  const passwordHash=await hashPassword(password);
  const email=await prisma.$transaction(async tx=>{
    await lockPasswordUser(tx,candidate.userId);
    const op=await tx.passwordOperation.findUniqueOrThrow({where:{id}}),user=await tx.user.findUnique({where:{id:op.userId},include:{dealer:true}});
    if(!liveOperation(op,user,"RECOVERY")||!op.verifiedAt||!op.grantExpiresAt||+op.grantExpiresAt<=Date.now()||!op.grantHash||!crypto.timingSafeEqual(Buffer.from(op.grantHash),Buffer.from(recoveryDigest("grant",id,grant))))return null;
    if(await verifyPassword(password,user!.passwordHash))throw new SecurityError(400,"Yeni şifre önceki şifreden farklı olmalıdır.");
    await tx.user.update({where:{id:user!.id},data:{passwordHash,mustChangePassword:false,setupTokenHash:null,setupExpiresAt:null}});
    await invalidateCredentials(tx,user!.id);
    await tx.passwordOperation.update({where:{id},data:{usedAt:new Date(),cancelledAt:null,grantHash:null,secretHash:null}});
    await operationAudit(tx,op,"PASSWORD_RECOVERY_COMPLETED");
    return user!.email;
  });
  if(!email)return false;
  await passwordChangedNotice(candidate.userId,email,candidate.actorId||undefined);
  return true;
}
export async function passwordChangedNotice(userId:string,email:string,actorId?:string) {
  // Notice failure cannot roll back a committed password change. It remains visible to admins.
  try{const op=await prisma.passwordOperation.create({data:{userId,kind:"CHANGED",channel:actorId?"ADMIN":"ACCOUNT",actorId,credentialVersion:"notice",expiresAt:new Date()}});
  let accepted=false;try{await sendPasswordMail(email,"CHANGED");accepted=true;}catch{}
  await prisma.passwordOperation.update({where:{id:op.id},data:{mailStatus:accepted?"ACCEPTED":"FAILED",acceptedAt:accepted?new Date():null,failureCode:accepted?null:mailConfigured()?"SMTP_NOT_ACCEPTED":"NOT_CONFIGURED"}});
  }catch{console.error("Şifre değişimi bildirimi kaydedilemedi");try{await prisma.systemEvent.create({data:{kind:"PASSWORD_NOTICE_FAILED",severity:"critical",route:"/api/account/password",status:500,actorId:userId}});}catch{}}
}
export async function findTemporaryPassword(user:any,password:string) {
  if(!user||user.role!=="DEALER"||!user.active)return null;
  const op=await prisma.passwordOperation.findFirst({where:{userId:user.id,kind:"TEMPORARY",mailStatus:"ACCEPTED",cancelledAt:null,usedAt:null,expiresAt:{gt:new Date()}},orderBy:{createdAt:"desc"}});
  if(!op?.secretHash||op.credentialVersion!==passwordOperationVersion(user)||!await verifyPassword(password,op.secretHash))return null;
  return op.id;
}
// Called only inside the same user-row lock as session issuance, after any required MFA.
export async function consumeTemporaryPassword(tx:any,user:any,id:string) {
  const op=await tx.passwordOperation.findUnique({where:{id}});
  const dealer=await tx.dealer.findUnique({where:{id:user.dealerId||"__none__"}});
  if(!liveOperation(op,{...user,dealer},"TEMPORARY"))throw new SecurityError(401,"Geçici şifre kullanılmış, iptal edilmiş veya süresi dolmuş.");
  await tx.passwordOperation.update({where:{id},data:{usedAt:new Date()}});
  await operationAudit(tx,op,"TEMPORARY_PASSWORD_USED");
  return op;
}
export function passwordOperationState(op:any) {
  if(op.kind==="CHANGED")return "BİLGİLENDİRME";
  if(op.usedAt)return "KULLANILDI";
  if(op.cancelledAt)return op.attempts>=5?"DENEME SINIRI":"İPTAL";
  if(+op.expiresAt<=Date.now())return "SÜRESİ DOLDU";
  return op.verifiedAt?"KOD DOĞRULANDI":"BEKLİYOR";
}
