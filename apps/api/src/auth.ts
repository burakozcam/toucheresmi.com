import {teacherRequestAllowed} from '../lib/teacher-access';
import {SecurityError} from './security-errors';
import type { NextFunction, Request, Response } from "express";
import {requestSpan} from './request-timing';
import {capabilityAllowed,requestCapabilities} from "../lib/dealer-capabilities";
import {institutionRequest, institutionAllowed} from "../lib/institution-capabilities";
import {institutionPrivacy} from "./institution-privacy";
import {schoolLogoSelect} from './school-logo-storage';
import jwt from "jsonwebtoken";
import { Role } from "@prisma/client";
import { env } from "./config";
import { prisma } from "./db";
import { credentialVersion, passwordOperationVersion } from "./credentials";
import { accessIsValid, temporaryPathAllowed } from "./temporary-core";
export { credentialVersion } from "./credentials";
export interface AuthenticatedRequest extends Request {
  user?: { id: string; role: Role; dealerId: string | null; schoolId: string | null; emailVerifiedAt?: Date | null; mustChangePassword?: boolean; passwordOperationId?:string; sessionId?: string; actorAdminId?: string; parentSessionId?: string; temporary?: {id:string;scopes:string[];expiresAt:Date} };
}
// Trust is shared only within the same HTTP request, never across requests/processes.
const verifiedRequests=new WeakMap<Request,{authorization:string;path:string;method:string;user:unknown;principal:string}>();
/** Long operations must recheck the current DB session before releasing private output. */
export async function recheckAuthorization(request:AuthenticatedRequest){
 verifiedRequests.delete(request);let allowed=false,status=401,message='Oturum artık geçerli değil.';
 const probe={locals:{},status(value:number){status=value;return this},json(value:any){message=value?.error??message;return this}} as unknown as Response;
 await requireAuth(request,probe,(error?:unknown)=>{if(error)throw error;allowed=true;});
 if(!allowed)throw new SecurityError(status,message,'REPORT_SESSION_ENDED');
}
const principal=(u:AuthenticatedRequest['user'])=>JSON.stringify(u&&[u.id,u.role,u.dealerId,u.schoolId,u.sessionId,u.actorAdminId,u.parentSessionId,u.mustChangePassword]);
function memberPathAllowed(method:string,pathname:string){
  return method==='POST'&&pathname==='/api/institution-staff/accept' || (['GET','DELETE'].includes(method)&&pathname==='/api/account/google'||method==='POST'&&pathname==='/api/auth/google/start') || (method==='GET'&&/^\/api\/privacy\/requests(?:\/[^/]+)?$/.test(pathname)||method==='POST'&&(pathname==='/api/privacy/requests'||/^\/api\/privacy\/requests\/[^/]+\/reply$/.test(pathname)))
    || ['GET','PATCH'].includes(method)&&pathname==='/api/account/email-preferences'
    || method==="GET"&&pathname==="/api/account"
    || method==="PATCH"&&pathname==="/api/account"
    || method==="PATCH"&&pathname==="/api/account/password"
    || method==="POST"&&pathname==="/api/security/logout"
    || method==="GET"&&pathname==="/api/tools/authorize";
}
export async function requireAuth(request: AuthenticatedRequest, response: Response, next: NextFunction): Promise<void> {
  const authorization = request.header("authorization"), token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : undefined;
  if (!token) { response.status(401).json({ error: "Oturum açmanız gerekiyor." }); return; }
  const verified=verifiedRequests.get(request);
  if(verified&&verified.authorization===authorization&&verified.path===request.originalUrl&&verified.method===request.method&&verified.user===request.user&&verified.principal===principal(request.user)){next();return;}
  let claims: jwt.JwtPayload;
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof decoded === "string" || typeof decoded.sub !== "string" || typeof decoded.jti !== "string" || decoded.purpose || !Object.values(Role).includes(decoded.role)) throw Error();
    claims = decoded;
  } catch { response.status(401).json({ error: "Oturum geçersiz veya süresi dolmuş. Yeniden giriş yapın." }); return; }
  const authDone=requestSpan(request,"session_validation");
  try {
    const accountRequest=request.originalUrl?.split("?")[0]==="/api/account"&&request.method==='GET';
    const brandingRequest=accountRequest&&['SCHOOL_ADMIN','STUDENT','PARENT'].includes(claims.role);
    const panelAccount=accountRequest&&request.query?.panel==='1',includeAvatar=accountRequest&&request.query?.session!=='1';
    const session=await prisma.authSession.findUnique({where:{id:claims.jti},include:{user:{select:{id:true,email:true,firstName:accountRequest,lastName:accountRequest,phone:accountRequest,avatar:includeAvatar,emailVerifiedAt:true,active:true,role:true,passwordHash:true,twoFactorEnabled:true,mustChangePassword:true,dealerId:true,schoolId:true,dealer:{select:{active:true,capabilityOverrides:true,...(panelAccount?{canCreateSchool:true as const,canEditSchool:true as const,canEvaluate:true as const,canDeleteResult:true as const,canEditResult:true as const,canReevaluate:true as const,canExport:true as const,regions:true as const,restrictedRegions:true as const,dailyStudentLimit:true as const}:{})}},school:{select:{active:true,capabilityOverrides:true,...(brandingRequest?{name:true,logo:{select:schoolLogoSelect}}:{})}}}}}});
    const user=session?.user;
    if(session?.userId===user?.id && session?.revokedAt && session.revokedReason==='SESSION_REPLACED'){
      response.status(401).json({code:'SESSION_REPLACED',error:'Bu hesabınızla başka bir cihazdan giriş yapıldığı için mevcut oturumunuz güvenliğiniz amacıyla sonlandırılmıştır. Tekrar giriş yapabilirsiniz.'});return;
    }
    const valid = user && session && user.active && user.role === claims.role && session.userId === user.id && session.role === user.role && !session.revokedAt && +session.expiresAt > Date.now() && session.credentialVersion === credentialVersion(user.passwordHash) && claims.credentialVersion === session.credentialVersion;
    if (!valid || user.role === "DEALER" && (!user.dealerId || !user.dealer?.active) || user.role === "SUPER_ADMIN" && !user.twoFactorEnabled || user.twoFactorEnabled && !session.actorAdminId && !session.mfaVerifiedAt && !session.trustedDeviceId) {
      response.status(401).json({ error: "Kullanıcı oturumu artık geçerli değil." }); return;
    }
    if (["SCHOOL_ADMIN","TEACHER"].includes(user.role) && (!user.schoolId || !user.school?.active)) { response.status(401).json({ error: "Kurum hesabı artık etkin değil." }); return; }
    if (user.role === Role.MEMBER && !memberPathAllowed(request.method,request.originalUrl?.split("?")[0]??"")) { response.status(403).json({error:"Üye hesabı yalnızca kendi hesabını ve yetkili PDF/görsel araçlarını kullanabilir."}); return; }
    if (session.trustedDeviceId) {
      const device = await prisma.trustedDevice.findUnique({ where: { id: session.trustedDeviceId },select:{id:true,userId:true,revokedAt:true,expiresAt:true,credentialVersion:true} });
      if (!device || device.userId !== user.id || device.revokedAt || +device.expiresAt <= Date.now() || device.credentialVersion !== session.credentialVersion) { response.status(401).json({ error: "Güvenilir cihaz izni sonlandırıldı." }); return; }
    }
    if (session.actorAdminId) {
      if(typeof claims.dealerId!=="string"||claims.dealerId!==user.dealerId){await prisma.authSession.updateMany({where:{id:session.id},data:{revokedAt:new Date()}});response.status(401).json({error:"Temsil edilen bayi kapsamı değişti. Geçişi yeniden başlatın."});return;}
      const [actor, parent] = await Promise.all([prisma.user.findUnique({ where: { id: session.actorAdminId },select:{id:true,active:true,role:true,twoFactorEnabled:true,passwordHash:true} }), prisma.authSession.findUnique({ where: { id: session.parentSessionId ?? "__none__" } })]);
      if(parent?.revokedReason==='SESSION_REPLACED'){response.status(401).json({code:'SESSION_REPLACED',error:'Bu hesabınızla başka bir cihazdan giriş yapıldığı için mevcut oturumunuz güvenliğiniz amacıyla sonlandırılmıştır. Tekrar giriş yapabilirsiniz.'});return;}
      if (user.role !== "DEALER" || !actor?.active || actor.role !== "SUPER_ADMIN" || !actor.twoFactorEnabled || !parent || parent.actorAdminId || parent.role !== "SUPER_ADMIN" || parent.userId !== actor.id || parent.revokedAt || +parent.expiresAt <= Date.now() || parent.credentialVersion !== credentialVersion(actor.passwordHash) || !parent.mfaVerifiedAt && !parent.trustedDeviceId) { response.status(401).json({ error: "Temsil oturumu sonlandı." }); return; }
      if (parent.trustedDeviceId) {
        const device = await prisma.trustedDevice.findUnique({ where: { id: parent.trustedDeviceId },select:{id:true,userId:true,revokedAt:true,expiresAt:true,credentialVersion:true} });
        if (!device || device.userId !== actor.id || device.revokedAt || +device.expiresAt <= Date.now() || device.credentialVersion !== parent.credentialVersion) { response.status(401).json({ error: "Temsil oturumunun güvenilir cihaz izni sonlandırıldı." }); return; }
      }
    }
    if(session.passwordOperationId){
      const operation=await prisma.passwordOperation.findUnique({where:{id:session.passwordOperationId}});
      if(!operation||operation.userId!==user.id||operation.kind!=="TEMPORARY"||operation.mailStatus!=="ACCEPTED"||!operation.usedAt||operation.cancelledAt||+operation.expiresAt<=Date.now()||operation.credentialVersion!==passwordOperationVersion(user)){response.status(401).json({error:"Geçici şifre oturumu sona erdi. Normal giriş yapın veya yeni kod isteyin."});return;}
    }
    response.locals??={};
    if(panelAccount&&user.role==='DEALER')response.locals.panelAccess=user.dealer;
    if(user){const {id,email,firstName,lastName,phone,role,avatar,dealerId,schoolId,emailVerifiedAt,mustChangePassword}=user;
      response.locals.accountProfile={id,email,firstName,lastName,phone,role,avatar,dealerId,schoolId,emailVerifiedAt,mustChangePassword,...(brandingRequest&&schoolId&&user.school&&user.school.active?{schoolBranding:{id:schoolId,name:user.school.name,logo:user.school.logo}}:{}),...(role==='SCHOOL_ADMIN'?{institutionCapabilities:user.school?.capabilityOverrides??{}}:{})};}
    request.user = { id: user.id, role: user.role, dealerId: user.dealerId, schoolId: user.schoolId, emailVerifiedAt:user.emailVerifiedAt, mustChangePassword: !!session.passwordOperationId || user.mustChangePassword, ...(session.passwordOperationId?{passwordOperationId:session.passwordOperationId}:{}), sessionId: session.id, ...(session.actorAdminId ? { actorAdminId: session.actorAdminId, parentSessionId: session.parentSessionId! } : {}) };
    const pathname = request.originalUrl?.split("?")[0];
    if (user.role === 'TEMPORARY') {
      const grant = await prisma.temporaryAccess.findUnique({where:{userId:user.id}});
      if (!grant || !accessIsValid(grant) || +session.expiresAt > +grant.expiresAt) { response.status(401).json({error:'Geçici erişim sona erdi.'}); return; }
      if (!temporaryPathAllowed(request.method, pathname || '', grant.scopes)) { response.status(403).json({error:'Bu işlem geçici erişim kapsamında değil.'}); return; }
      request.user.temporary = {id:grant.id,scopes:grant.scopes,expiresAt:grant.expiresAt};
      if (grant.scopes.includes('DEALER_EXAMS')) {
        if (!user.dealerId || !user.dealer?.active || claims.dealerId !== user.dealerId) { response.status(401).json({error:'Geçici erişimin bayi kapsamı artık geçerli değil.'}); return; }
        // The persisted identity/session remain TEMPORARY. Reuse dealer guards
        // only after current grant validation and the explicit route allowlist.
        request.user.role = 'DEALER';
      }
    }
    if (session.actorAdminId && pathname?.startsWith("/api/account") && request.method !== "GET") { response.status(403).json({ error: "Temsil oturumunda bayi hesap bilgileri ve şifresi değiştirilemez." }); return; }
    if ((user.mustChangePassword || session.passwordOperationId) && !(pathname === "/api/account/password" || pathname === "/api/account" && request.method === "GET" || pathname === "/api/security/logout")) { response.status(403).json({ code: "PASSWORD_CHANGE_REQUIRED", error: "Devam etmek için kendi şifrenizi belirlemelisiniz." }); return; }
    if(user.role==='TEACHER'&&!teacherRequestAllowed(request.method,pathname??'')){response.status(403).json({error:'Bu işlem atanmış öğretmen kapsamında değil.'});return;}
    if(user.role==='SCHOOL_ADMIN' && !institutionAllowed(user.school?.capabilityOverrides,institutionRequest(request.method,pathname??'',request.query))){response.status(403).json({code:'INSTITUTION_CAPABILITY_DISABLED',error:'Bu kurum işlemi için yetkiniz bulunmuyor.'});return;}
    if(request.user.role==="DEALER"&&requestCapabilities(request.method,pathname??"").some(key=>!capabilityAllowed(user.dealer?.capabilityOverrides,key))){response.status(403).json({error:"Bu menü veya işlem yetkiniz kapatılmış.",code:"DEALER_CAPABILITY_DISABLED"});return;}
    if(user.role==='SCHOOL_ADMIN'){
      const send=response.json.bind(response);response.json=((body:unknown)=>send(institutionPrivacy(body))) as typeof response.json;
    }
    verifiedRequests.set(request,{authorization:authorization!,path:request.originalUrl,method:request.method,user:request.user,principal:principal(request.user)});
    authDone();next();
  } catch (error) { next(error); }
}
export function requireRole(role: Role) {
  return (request: AuthenticatedRequest, response: Response, next: NextFunction) => { if (request.user?.role !== role) { response.status(403).json({ error: "Bu işlem için yetkiniz yok." }); return; } next(); };
}
