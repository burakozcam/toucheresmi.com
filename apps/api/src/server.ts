import {reportWorkspaceRouter} from './report-workspace';
import {studyNotesRouter} from './study-notes';
import {workspaceSearchRouter} from './workspace-search';
import {accessCenterRouter} from './access-center';
import {rosterCenterRouter} from './roster-center';
import {institutionStaffRouter} from './institution-staff';
import {examDateBounds} from '../lib/exam-date-filter';
import {rejectUnnecessaryIdentifiers,minimizeJsonResponse} from './data-minimization';
import {googleRouter} from './google-routes';
import {clientDiagnosticsRouter} from './client-diagnostics';
import {yksStudentRouter} from './yks-student-routes';
import {privacyRouter} from './privacy-center';
import {highSchoolRouter} from './high-school-routes';
import {yksRouter} from './yks-routes';
import {resultLinksRouter} from './result-link-routes';
import {highSchoolSummary} from '../lib/high-school-key';
import {suggestCatalog,searchCatalog} from './catalog-search';
import {publisherBulkRouter} from './publisher-bulk';
import {validateScoringScope} from '../lib/scoring-selection';
import {examMetadataRouter,assertExamGradeChange} from './exam-metadata';
import {institutionSignInAddress} from "../lib/institution-login";
import {publicResponseCache} from './public-response-cache';
import {keyMetadata,coverPresence,publicKeySummary} from './optical-metadata';
import {actionItemsRouter} from './action-items';
import {institutionRouter} from './institution-routes';
import {schoolLogoRouter} from './school-logos';
import {schoolLogoSelect} from './school-logo-storage';
import {homeStatisticsRouter} from './home-statistics-routes';
import {emailPreferencesRouter} from './email-preferences';
import {isTransactionConflict} from './transaction-conflicts';
import {documentCatalogRouter} from './catalog-routes';
import {examVisibilityRouter} from './exam-visibility';
import {publisherPagesRouter} from "./publisher-pages";
import {questionSummary} from "./answer-key-summary";
import {opticalQuestionSchema,opticalQuestionsSchema} from './optical-core';
import { adminWorkspace } from "./admin-workspace";
import { panelNotificationsRouter } from "./panel-notifications";
import { temporaryRouter } from "./temporary-access";
import { supportRouter } from "./support";
import { API_VERSION } from './version';
import {examAnalyticsRouter} from './exam-analytics-routes';
import {auditMaintenanceRouter} from './audit-maintenance';
import {exportRouter} from './exports';
import {recordKeyRevision,revisionFingerprint} from './key-revision';
import {keyFingerprint} from './optical-review';
import {publisherPage} from './publisher-pagination';
import {announcementRouter,announceAnswerKey} from './announcements';
import {memberActivityRouter} from './member-activity';
import {searchHistoryRouter} from './search-history';
import {ownerGameAccess} from './game-access';
import {digitalExamRouter,startDigitalExamExpiryWorker} from './digital-exams';
import {studentPortalRouter} from "./student-portal";
import {panelDealerAccess} from './panel-access';
import {authTiming,requestSpan} from './request-timing';
import {campusRouter} from './campus-routes';
import {storeRouter} from "./store-routes";
import { publisherTransferRouter } from "./publisher-transfer";
import {resolveLocation,schoolLocationIdentity} from "../lib/turkey-locations";
import {validateSupportedUpload,privateStoragePath} from "./upload-security";
import { securityRouter, completePasswordLogin } from "./security-routes";
import { dealerRouter } from "./dealer-routes";
import { issueSession, assertFreshAdmin } from "./auth-sessions";
import { dealerPermission, schoolScope as tenantSchoolScope, activity } from "./dealer-policy";
import { databaseUnavailable,SecurityError } from "./security-errors";
import sharp from "sharp";
import {examAuthoringRouter,optimizedCover} from "./exam-authoring";
import {encryptShareToken} from "./share-security";
import {hashPassword,verifyPassword,normalPasswordSchema,rolePasswordProblem} from "./passwords";
import {configuredNewExamProfile} from "./scoring-profile";
import {presentPublisherNames} from "../lib/publisher-display";
import {testCenterRouter} from "./test-center";
import {humanVerificationConfig} from "./captcha-config";
import { requireHumanVerification } from "./human-verification-response";
import cors from "cors";
import express from "express";
import jwt from "jsonwebtoken";
import { sendMail } from "./mail-service";
import { passwordRecoveryRouter } from "./password-recovery-routes";
import { memberRegistrationRouter } from "./member-registration";
import { findTemporaryPassword, lockPasswordUser, invalidateCredentials, passwordChangedNotice } from "./password-recovery";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import multer from "multer";
import { AnswerKeyFileCategory, ApplicationType, Prisma, PublisherRequestStatus, RegistrationStatus, Role } from "@prisma/client";
import { capabilityKeys } from "../lib/dealer-capabilities";
import { z } from "zod";
import { env } from "./config";
import { AuthenticatedRequest, credentialVersion, requireAuth, requireRole } from "./auth";
import { RequestLimiter } from "./rate-limit";
import { prisma } from "./db";
import { scheduleRouter } from "./schedule";
import { opticalRouter } from "./optical-routes";
import { fmtShareRouter } from "./fmt-share";
import { inspectOutcomeFile } from "./outcome-file";
import { reviewImportedQuestions } from "./answer-import-review";
import { prepareEvaluation } from "./optical-catalog";
import { publicResultsRouter } from "./public-results";
import { readerRouter } from "./reader-routes";

import { systemObserver, systemRouter } from "./system-center";
import { contentRouter, imageSchema } from "./admin-content";

import { answerPdfRouter } from "./answer-pdf-routes";
import { publisherLogoRouter } from "./publisher-logos";

import {requestDiagnostics,diagnosticFailure} from './request-diagnostics';

export const app = express();
app.use(requestDiagnostics);
app.disable("x-powered-by");
if(env.TRUST_PROXY_CIDRS)app.set("trust proxy",env.TRUST_PROXY_CIDRS.split(",").map(v=>v.trim()).filter(Boolean));
app.use((_q,r,n)=>{r.setHeader("Cache-Control","private, no-store");r.setHeader("X-Content-Type-Options","nosniff");r.setHeader("X-Frame-Options","DENY");r.setHeader("Referrer-Policy","no-referrer");r.setHeader("Content-Security-Policy","default-src 'none'; frame-ancestors 'none'");if(process.env.NODE_ENV==="production")r.setHeader("Strict-Transport-Security","max-age=31536000");n();});
app.use((q,r,n)=>{if(["POST","PUT","PATCH","DELETE"].includes(q.method)&&q.header("origin")&&q.header("origin")!==env.WEB_ORIGIN){r.status(403).json({error:"İstek kaynağına izin verilmiyor."});return;}n();});
app.use(systemObserver);
app.use(authTiming);
app.use(cors({ origin: env.WEB_ORIGIN, credentials: true, exposedHeaders: ["Content-Disposition","X-Audit-Archive","X-Audit-Sha256","Server-Timing","X-Request-Id"] }));
app.use("/api/admin/exam-schedule", requireAuth, requireRole(Role.SUPER_ADMIN), express.json({ limit: "20mb" }));
app.use("/api/optical/templates/bulk-rows", requireAuth, requireRole(Role.SUPER_ADMIN), express.json({ limit: "8mb" }));
app.use("/api/optical/templates/bulk", requireAuth, requireRole(Role.SUPER_ADMIN), express.json({ limit: "8mb" }));
app.use("/api/admin/bulk-exams",requireAuth,requireRole(Role.SUPER_ADMIN),express.json({limit:"24mb"}));
app.use("/api/admin/answer-keys/:id/cover",requireAuth,requireRole(Role.SUPER_ADMIN),express.json({limit:"2mb"}));
app.use("/api/optical/result-exams/:id",requireAuth,express.json({limit:"6mb"}));
app.use('/api/yks',requireAuth,express.json({limit:'6mb'}));
app.use(express.json({ limit: "1mb" }));
app.use(rejectUnnecessaryIdentifiers,minimizeJsonResponse);
app.use(publicResponseCache);
// Audit only stable route templates and record references; no bodies, queries or credentials.
app.use((request:AuthenticatedRequest,response,next)=>{
 const path=request.path,method=request.method.toUpperCase();
 if(!path.startsWith('/api/')||['/api/search-history','/api/activity/navigation','/api/student-assistant','/api/student-portal/assistant'].includes(path)){next();return;}
 const mutation=['POST','PUT','PATCH','DELETE'].includes(method),read=method==='GET'&&/\/(?:export|download|pdf)(?:\/|$)/.test(path);
 if(!mutation&&!read){next();return;}
 response.once('finish',()=>{
  if(!request.user)return;
  const route=request.route?.path;if(typeof route!=='string')return;
  const targetId=Object.values(request.params).find((v):v is string=>typeof v==='string')??null;
  void recordAudit(request.user.actorAdminId??request.user.id,`${method} ${route}`,response.statusCode<400?'SERVER_SUCCESS':'SERVER_FAILURE',targetId,JSON.stringify({message:`Sunucu işlemi ${response.statusCode<400?'tamamlandı':'başarısız'} (HTTP ${response.statusCode}).`,...(request.user.actorAdminId?{actorAdminId:request.user.actorAdminId,effectiveUserId:request.user.id,dealerId:request.user.dealerId}: {})}));
 });next();
});

app.use(schoolLogoRouter);
app.use(institutionRouter);
app.use(institutionStaffRouter);
// Legacy management endpoints cannot mutate or expose high-school keys.
app.use('/api/admin/answer-keys/:id',requireAuth,requireRole(Role.SUPER_ADMIN),async(q,r,n)=>{try{
 const row=await prisma.publishedAnswerKey.findUnique({where:{id:String(q.params.id)},select:{educationLevel:true}});
 if(row?.educationLevel==='HIGH'){r.status(409).json({error:'Bu kayıt YKS / Lise yönetiminde açılmalıdır.'});return;}n();
}catch(e){n(e)}});
app.use(highSchoolRouter);
app.use(examAuthoringRouter);
// API responses may contain accounts or student results; CDN caching is never implicit.
app.use("/api",(_req,res,next)=>{res.setHeader("Cache-Control","private, no-store");next();});
// JSON presentation alias; does not change Prisma records or storage paths.
app.use((request,response,next)=>{
 const json=response.json.bind(response);
 response.json=((value:unknown)=>json(presentPublisherNames(value,/^\/api\/(?:admin\/)?(?:publishers|publisher-logos)(?:\/|$)/.test(request.path)))) as typeof response.json;
 next();
});

app.use(publisherPagesRouter);

const recentContactSubmissions = new Map<string, number>();
app.use("/api/auth/setup", new RequestLimiter(10, 10 * 60_000).middleware());
app.use("/api/auth/login", new RequestLimiter(20, 10 * 60_000).middleware());
const loginAccountLimiter=new RequestLimiter(20,10*60_000);
const limitLoginAccount:express.RequestHandler=async(req,res,next)=>{try{if(req.method!=="POST"){next();return;}const email=typeof req.body?.email==="string"?req.body.email.trim().toLowerCase():"";if(!email){next();return;}const key=crypto.createHmac("sha256",env.JWT_SECRET).update(email).digest("hex"),limit=await loginAccountLimiter.checkShared(key);if(limit.allowed){next();return;}res.setHeader("Retry-After",limit.retryAfter);res.status(429).json({error:"Çok sık deneme yapıldı. Lütfen biraz bekleyip tekrar deneyin."});}catch{res.status(503).json({error:"Giriş güvenlik sınırı doğrulanamadı."});}};
app.use("/api/account/password", new RequestLimiter(10, 10 * 60_000).middleware());
app.use("/api/auth/register", new RequestLimiter(8, 30 * 60_000).middleware());
app.use("/api/auth/member-registration/request",new RequestLimiter(8,30*60_000,10000,"member-registration-ip").middleware());
app.use("/api/auth/member-registration/verify",new RequestLimiter(30,30*60_000,10000,"member-registration-verify-ip").middleware());
app.use("/api/auth/member-registration/complete",new RequestLimiter(10,60*60_000,10000,"member-registration-complete-ip").middleware());
app.use("/api/auth/member-registration/cancel",new RequestLimiter(30,30*60_000,10000,"member-registration-cancel-ip").middleware());
app.use("/api/applications", new RequestLimiter(8, 30 * 60_000).middleware());
app.use("/api/contact", new RequestLimiter(10, 10 * 60_000).middleware());

async function writeAudit(
  actorUserId: string | null,
  action: string,
  targetType: string | null = null,
  targetId: string | null = null,
  summary: string | null = null,
) {
  try {
    await prisma.auditLog.create({
      data: {
        actorUserId,
        actorName: actorUserId ?? "Kimliği doğrulanmamış kullanıcı",
        action,
        targetType,
        targetId,
        summary,
      },
    });
  } catch (error) {
    console.error("Audit log kaydı oluşturulamadı");
  }
}


const pendingAuditWrites=new Set<Promise<void>>();
function recordAudit(...args:Parameters<typeof writeAudit>){const job=writeAudit(...args);pendingAuditWrites.add(job);void job.finally(()=>pendingAuditWrites.delete(job));return job;}
export async function flushAuditWrites(){while(pendingAuditWrites.size)await Promise.allSettled([...pendingAuditWrites]);}

function optionalAuth(request: AuthenticatedRequest, response: express.Response, next: express.NextFunction) {
  if (!request.header("authorization")) {
    next();
    return;
  }
  void requireAuth(request, response, next);
}

const getRouteParamId = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] ?? "" : value ?? "";

const storageRoot = path.resolve(env.STORAGE_DIR);
fs.mkdirSync(storageRoot, { recursive: true });

const normalizePublisherName = (value: string) => value
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/[^\p{L}\p{N}\s]/gu, " ")
  .replace(/\s+/g, " ")
  .trim()
  .toUpperCase();

const normalizeSchoolIdentityPart = (value: string | null | undefined) =>
  normalizePublisherName(value ?? "");

const schoolIdentityKey = (name: string, city?: string | null, district?: string | null) =>
  schoolLocationIdentity(name,city,district);

const schoolSchema = z.object({
  name: z.string().trim().min(2).max(180),
  city: z.string().trim().max(100).nullable().optional(),
  district: z.string().trim().max(100).nullable().optional(),
  code: z.string().trim().max(80).nullable().optional(),
  dealerId: z.string().min(1).nullable().optional(),
});

const schoolUpdateSchema = schoolSchema.omit({dealerId:true}).partial().extend({
  active: z.boolean().optional(),
}).strict();

const examSchema = z.object({
  schoolId: z.string().min(1),
  publisherId: z.string().min(1).nullable().optional(),
  name: z.string().trim().min(2).max(180),
  examDate: z.coerce.date(),
});

const allowedExtensions = new Set(["pdf", "xlsx", "xls", "csv", "tsv", "png", "jpg", "jpeg", "webp"]);
const allowedMimeTypes = new Set([
  "application/pdf",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/png",
  "text/csv",
  "text/tab-separated-values",
  "text/plain",
  "application/octet-stream",
  "image/jpeg",
  "image/webp",
]);

function answerKeyDownloadName(file: { originalFileName: string; category: AnswerKeyFileCategory; publishedAnswerKey: { examName: string; grade: number; publisher: { name: string } } }) {
  const key = file.publishedAnswerKey;
  const name = `${key.publisher.name} ${key.grade}. Sınıf ${key.examName} ${file.category === AnswerKeyFileCategory.ANSWER_KEY ? "Cevap Anahtarı" : "Kazanımlar"}`;
  return name.replace(/[\\/:*?"<>|\x00-\x1f]/g, "-").slice(0, 180).trim() + path.extname(file.originalFileName).toLowerCase();
}

function validateFileSignature(filePath: string, extension: string) {
  const buffer = fs.readFileSync(filePath).subarray(0, 16);
  const hex = Array.from(buffer).map((value) => value.toString(16).padStart(2, "0")).join("").toUpperCase();

  if (["csv","tsv"].includes(extension)) return !buffer.includes(0);
  if (extension === "pdf") return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  if (["xlsx", "xls"].includes(extension)) return hex.startsWith("D0CF11E0A1B11AE1") || hex.startsWith("504B0304");
  if (["png"].includes(extension)) return hex.startsWith("89504E470D0A1A0A");
  if (["jpg", "jpeg"].includes(extension)) return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (extension === "webp") return buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP";
  return false;
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_request, _file, callback) => callback(null, storageRoot),
    filename: (_request, file, callback) => {
      const extension = path.extname(file.originalname).toLowerCase();
      const uniqueName = `${Date.now()}-${crypto.randomUUID()}${extension}`;
      callback(null, uniqueName);
    },
  }),
  limits: { fileSize: env.MAX_UPLOAD_SIZE },
  fileFilter: (_request, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase().replace(".", "");
    const requiredMime = file.mimetype || "";
    if (!allowedExtensions.has(extension) || !allowedMimeTypes.has(requiredMime)) {
      callback(new Error("İzin verilen dosya türleri: PDF, Excel ve görseller (PNG, JPG, JPEG, WEBP)."));
      return;
    }
    callback(null, true);
  },
});

const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
  role: z.enum(["SUPER_ADMIN","DEALER","MEMBER","SCHOOL_ADMIN","TEACHER","STUDENT","PARENT"]),
});

const publisherRequestSchema = z.object({
  publisherName: z.string().trim().min(2).max(180),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
});

const publisherDetailsSchema = z.object({description:z.string().trim().max(1000).optional(),email:z.union([z.string().trim().email().max(254),z.literal("")]).optional(),phone:z.string().trim().max(40).optional(),active:z.boolean().optional()});

const publisherDecisionSchema = z.object({
  status: z.enum([PublisherRequestStatus.APPROVED, PublisherRequestStatus.REJECTED]),
});

const answerKeyUploadBodySchema = z.object({
  examDate:z.preprocess(v=>v===''||v===undefined?undefined:v,z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v).optional()),
  coverImage:z.string().max(1_000_000).optional(),
  importId:z.string().uuid().optional(),
  confirmOverwrite:z.preprocess(v=>v===true||v==="true",z.boolean()).optional(),
  skipDefaultProfile:z.preprocess(v=>v===true||v==="true",z.boolean()).default(false),
  confirmPublication:z.preprocess(v=>v===true||v==="true"||v==="on",z.boolean()),
  confirmImport:z.preprocess(v=>v===true||v==="true"||v==="on",z.boolean()),
  reviewedQuestions:z.string().max(1000000).optional(),
  sourceChecksum:z.string().max(64).optional(),
  evaluationFormat:z.enum(["auto","f","o","standard"]).default("auto"),
  showInEvaluation: z.preprocess(v=>v===undefined?undefined:v===true||v==="true"||v==="on"?true:v===false||v==="false"?false:v,z.boolean().optional()),
  penalty: z.preprocess(v=>v===undefined||v===""?undefined:Number(v),z.union([z.literal(0),z.literal(3),z.literal(4)]).optional()),
  publisherId: z.string().min(1),
  grade: z.coerce.number().int().min(1).max(8),
  examName: z.string().trim().min(2).max(180),
  published: z.preprocess((value) => {
    if (value === undefined) return undefined;
    if (value === true || value === "true" || value === "on") return true;
    if (value === false || value === "false") return false;
    return value;
  }, z.boolean().optional()),
  publishedAt: z.preprocess(
    (value) => typeof value === "string" && value.trim() ? value : undefined,
    z.coerce.date().optional(),
  ),
});

function toPublicPublisher(publisher: { id: string; name: string; normalizedName: string; active: boolean; createdAt: Date; updatedAt: Date }) {
  return {
    id: publisher.id,
    name: publisher.name,
    normalizedName: publisher.normalizedName,
    active: publisher.active,
    createdAt: publisher.createdAt,
    updatedAt: publisher.updatedAt,
  };
}

app.use(scheduleRouter);
app.use(campusRouter);
app.use(storeRouter);
app.use(studentPortalRouter);
app.use(digitalExamRouter);
app.use(documentCatalogRouter);
app.use('/api/exam-analytics',examAnalyticsRouter);
app.use("/api/admin", publisherTransferRouter);

app.use(homeStatisticsRouter,actionItemsRouter);
app.get("/api/live",(_q,r)=>r.json({status:"ok",version:API_VERSION}));
app.get("/api/health", (_request, response) => {
  const buildInfoFile=path.join(__dirname,"build-info.json");
  let commit="";
  try { const value=JSON.parse(fs.readFileSync(buildInfoFile,"utf8"));if(typeof value.commit==="string"&&/^[0-9a-f]{40,64}$/i.test(value.commit))commit=value.commit; } catch {}
  response.setHeader("Cache-Control", "no-store");
  return prisma.$transaction(async tx=>{await tx.$executeRaw`SET LOCAL statement_timeout = '3000ms'`;await tx.$queryRaw`SELECT 1`;},{maxWait:3000,timeout:4000}).then(()=>response.json({status:"ok",version:API_VERSION,commit,database:"ok"})).catch(()=>response.status(503).json({status:"unavailable",version:API_VERSION,commit,database:"unavailable"}));
});


const humanConfig=humanVerificationConfig();
app.get("/api/auth/human-verification",(_req,res)=>{res.setHeader("Cache-Control","no-store");res.json({enabled:humanConfig.enabled,siteKey:humanConfig.enabled?humanConfig.siteKey:undefined,...(humanConfig.provider?{provider:humanConfig.provider}:{})});});
for(const [route,action] of [["auth/login","login"],["auth/register","register"],["auth/member-registration/request","register"],["auth/setup","setup"],["contact","contact"],["applications","register"]])app.use(`/api/${route}`,async(req,res,next)=>{
 if(req.method!=="POST"){next();return;}
 const humanDone=requestSpan(req,"captcha");const humanValid=await requireHumanVerification(req,res,action,humanConfig);humanDone();
 if(!humanValid)return;if(action==="login"){limitLoginAccount(req,res,next);return;}next();
});

app.use(async(req,res,next)=>{
 if(!["PATCH","POST"].includes(req.method)||!(req.path==="/api/account/password"||/^\/api\/admin\/users\/[^/]+\/password$/.test(req.path))){next();return;}
 if(!await requireHumanVerification(req,res,"password",humanConfig))return;next();
});

app.post("/api/auth/login", async (request, response, next) => {
  const input=request.body;
  const normalized=input?.role==='SCHOOL_ADMIN'&&typeof input?.email==='string'?{...input,email:institutionSignInAddress(input.email)??''}:input;
  const parsed = loginSchema.safeParse(normalized);
  if (!parsed.success) {
    await recordAudit(null, "AUTH_LOGIN_FAILED", "AUTH", null, "Giriş formu geçersiz.");
    response.status(400).json({ error: "Giriş bilgileri geçersiz." });
    return;
  }

  try {
    const lookupDone=requestSpan(request,"user_lookup");
    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
    });lookupDone();
    const passwordDone=requestSpan(request,"password");
    const passwordMatches = user ? await verifyPassword(parsed.data.password,user.passwordHash) : false;passwordDone();
    const temporaryDone=requestSpan(request,"temporary_password");
    const temporaryPasswordId = !passwordMatches&&user?.active&&user.role==='DEALER'&&parsed.data.role==='DEALER' ? await findTemporaryPassword(user,parsed.data.password) : null;temporaryDone();

    if (!user || !user.active || user.role !== parsed.data.role || (!passwordMatches && !temporaryPasswordId)) {
      await recordAudit(null, "AUTH_LOGIN_FAILED", "AUTH", null, "Kimlik doğrulama başarısız.");
      response.status(401).json({ error: "E-posta, şifre veya kullanıcı türü hatalı." });
      return;
    }
    await recordAudit(user.id, "AUTH_PASSWORD_VERIFIED", "AUTH", user.id, "Parola doğrulandı; oturum için 2FA / cihaz doğrulaması ayrıca denetlenir.");

    await completePasswordLogin(user,request,response,temporaryPasswordId||undefined);
  } catch (error) {
    next(error);
  }
});

const profileSelect = { dealerId: true, avatar: true, id: true, email: true, firstName: true, lastName: true, phone: true, role: true, emailVerifiedAt:true, mustChangePassword: true } as const;
app.get("/api/account", requireAuth, async (request: AuthenticatedRequest, response, next) => {
  try {
    const accessRequest=request.query.panel==='1'&&request.user!.role==='DEALER'&&!request.user!.mustChangePassword
      ? (async()=>{const done=requestSpan(request,'panel_access');try{return response.locals.panelAccess??await panelDealerAccess(request.user!)}finally{done()}})()
      : Promise.resolve(undefined);
    const [account,access]=await Promise.all([Promise.resolve(response.locals.accountProfile),accessRequest]);
    const panelAccess=account.mustChangePassword?undefined:access;
    response.json({...account,...(panelAccess?{panelAccess}:{}),...(request.user!.passwordOperationId?{mustChangePassword:true}:{}),...(request.user!.temporary?{temporary:request.user!.temporary}:{}),canPlayGames:ownerGameAccess(account,request.user!.actorAdminId),impersonation:request.user!.actorAdminId?{dealerName:(await prisma.dealer.findUnique({where:{id:request.user!.dealerId!},select:{name:true}}))?.name,expiresAt:(await prisma.authSession.findUniqueOrThrow({where:{id:request.user!.sessionId}})).expiresAt}:null});
  } catch (error) { next(error); }
});
const profileSchema = z.object({
  avatar: imageSchema,
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  phone: z.literal("").default(""),
});
app.get("/api/owner/games",requireAuth,async(request:AuthenticatedRequest,response,next)=>{
 try{const user=await prisma.user.findUnique({where:{id:request.user!.id},select:{id:true,email:true,role:true,active:true}});if(!ownerGameAccess(user,request.user!.actorAdminId)){response.status(404).json({error:"Sayfa bulunamadı."});return;}response.json({allowed:true});}catch(error){next(error);}
});
app.patch("/api/account", requireAuth, async (request: AuthenticatedRequest, response, next) => {
  const parsed = profileSchema.safeParse(request.body);
  if (!parsed.success) { response.status(400).json({ error: "Ad, soyad ve e-posta bilgilerini kontrol edin." }); return; }
  try {
    const current=await prisma.user.findUniqueOrThrow({where:{id:request.user!.id},select:{email:true,role:true}});
    if(current.role===Role.SCHOOL_ADMIN&&parsed.data.email!==current.email){response.status(403).json({error:'Kurum giriş adresini yalnız yönetici Kurum Hesapları ekranından değiştirebilir. İletişim e-postası ayrı yönetilir.'});return;}
    if(current.role===Role.MEMBER&&parsed.data.email!==current.email){response.status(400).json({error:"Üye hesabının e-posta adresi doğrulama gerektirir. Değişiklik için destek ekibine başvurun."});return;}
    const user = await prisma.user.update({ where: { id: request.user!.id }, data: (({phone,...data})=>data)(parsed.data), select: profileSelect });
    await recordAudit(user.id, "ACCOUNT_UPDATED", "user", user.id, "Hesap bilgileri güncellendi.");
    response.json(user);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") { response.status(409).json({ error: "Bu e-posta adresi başka bir hesapta kullanılıyor." }); return; }
    next(error);
  }
});

const newAccountSchema = z.object({
  firstName: z.string().trim().min(2).max(80), lastName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254), phone: z.string().trim().max(30).refine((v) => !v || /^[+\d\s().-]+$/.test(v) && /^(?:0?5\d{9}|905\d{9}|00[1-9]\d{7,14}|[1-9]\d{7,14})$/.test(v.replace(/\D/g, ""))).default(""),
});
app.post("/api/admin/users", requireAuth, requireRole(Role.SUPER_ADMIN), async (request: AuthenticatedRequest, response, next) => {
  const parsed = newAccountSchema.safeParse(request.body);
  if (!parsed.success) { response.status(400).json({ error: "Kullanıcı bilgilerini kontrol edin." }); return; }
  try {
    const temporaryPassword = crypto.randomBytes(18).toString("base64url");
    const passwordHash = await hashPassword(temporaryPassword);
    const setupToken = crypto.randomBytes(32).toString("base64url");
    const setupTokenHash = crypto.createHash("sha256").update(setupToken).digest("hex");
    const setupExpiresAt = new Date(Date.now() + 30 * 60_000);
    const user = await prisma.$transaction(async tx=>{const created = await tx.user.create({ data: { setupTokenHash, setupExpiresAt, ...parsed.data, email: parsed.data.email.toLowerCase(), phone: parsed.data.phone || null, passwordHash, role: Role.DEALER, dealer:{create:{name:`${parsed.data.firstName} ${parsed.data.lastName}`}}, mustChangePassword: true }, select: profileSelect });
    await tx.fmtShare.create({data:{category:"MEMBERSHIP",targetId:created.id,name:`${created.firstName} ${created.lastName}`,createdById:(request as AuthenticatedRequest).user!.id,tokenHash:setupTokenHash,tokenEncrypted:encryptShareToken(setupToken),expiresAt:setupExpiresAt}});return created;});
    response.setHeader("Cache-Control", "no-store");
    response.status(201).json({ user, setupUrl: `${env.WEB_ORIGIN}/hesap-kur#${setupToken}`, expiresAt: setupExpiresAt, message: "30 dakika geçerli tek kullanımlık şifre belirleme bağlantısı oluşturuldu." });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") { response.status(409).json({ error: "Bu e-posta adresi zaten kullanılıyor." }); return; }
    next(error);
  }
});
app.post("/api/auth/setup", async (request, response, next) => {
  response.setHeader("Cache-Control", "no-store");
  const parsed = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{43}$/), password: normalPasswordSchema }).safeParse(request.body);
  if (!parsed.success) { response.status(400).json({ error: "Bağlantı veya şifre geçersiz. Şifre en az 6 karakter olmalı; yönetici hesaplarında en az 15 karakter gerekir. Yaygın şifreler kabul edilmez." }); return; }
  try {
    const setupTokenHash = crypto.createHash("sha256").update(parsed.data.token).digest("hex");
    const user=await prisma.$transaction(async tx=>{
      const candidate=await tx.user.findUnique({where:{setupTokenHash}});
      if(!candidate||!candidate.active||!candidate.mustChangePassword||!candidate.setupExpiresAt||candidate.setupExpiresAt<=new Date())return null;
      const issue=rolePasswordProblem(parsed.data.password,candidate.role);if(issue)throw new SecurityError(400,issue);
      const passwordHash=await hashPassword(parsed.data.password);
      const result=await tx.user.updateMany({where:{id:candidate.id,setupTokenHash,setupExpiresAt:{gt:new Date()},active:true,mustChangePassword:true,role:candidate.role},data:{passwordHash,mustChangePassword:false,setupTokenHash:null,setupExpiresAt:null}});
      if(result.count)await tx.fmtShare.updateMany({where:{category:"MEMBERSHIP",targetId:candidate.id,tokenHash:setupTokenHash,usedAt:null},data:{usedAt:new Date()}});
      return result.count?candidate:null;
    });
    if(!user){response.status(400).json({error:"Bağlantının süresi dolmuş veya daha önce kullanılmış."});return;}
    await prisma.trustedDevice.updateMany({where:{userId:user.id},data:{revokedAt:new Date()}});
    await completePasswordLogin(await prisma.user.findUniqueOrThrow({where:{id:user.id}}),request,response);
  } catch (error) { next(error); }
});
const ownPasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: normalPasswordSchema,
});
app.patch("/api/account/password", requireAuth, async (request: AuthenticatedRequest, response, next) => {
  const parsed = ownPasswordSchema.safeParse(request.body);
  if (!parsed.success) { response.status(400).json({ error: "Yeni şifre 6–128 karakter olmalı; yönetici hesaplarında en az 15 karakter gerekir." }); return; }
  try {
    const current = await prisma.user.findUniqueOrThrow({ where: { id: request.user!.id } });
    const issue=rolePasswordProblem(parsed.data.newPassword,current.role);if(issue)throw new SecurityError(400,issue);
    const temporaryOp=request.user!.passwordOperationId?await prisma.passwordOperation.findUnique({where:{id:request.user!.passwordOperationId}}):null;
    if (!await verifyPassword(parsed.data.currentPassword, temporaryOp?.secretHash||current.passwordHash)) { response.status(400).json({ error: "Geçerli / geçici şifre hatalı." }); return; }
    if (parsed.data.newPassword===parsed.data.currentPassword || await verifyPassword(parsed.data.newPassword, current.passwordHash)) { response.status(400).json({ error: "Yeni şifre önceki şifreden farklı olmalıdır." }); return; }
    const passwordHash = await hashPassword(parsed.data.newPassword);
    const result=await prisma.$transaction(async tx=>{
      await lockPasswordUser(tx,current.id);
      const user=await tx.user.findUniqueOrThrow({where:{id:current.id}});
      if(!user.active||user.passwordHash!==current.passwordHash)throw new SecurityError(409,"Hesap değişti. Yeniden giriş yapın.");
      const policyIssue=rolePasswordProblem(parsed.data.newPassword,user.role);if(policyIssue)throw new SecurityError(400,policyIssue);
      const oldSession=await tx.authSession.findUniqueOrThrow({where:{id:request.user!.sessionId}});
      if(oldSession.revokedAt||+oldSession.expiresAt<=Date.now())throw new SecurityError(401,"Oturum sona erdi.");
      if(oldSession.passwordOperationId){
        const op=await tx.passwordOperation.findUniqueOrThrow({where:{id:oldSession.passwordOperationId}});
        if(op.userId!==user.id||!op.usedAt||op.cancelledAt||+op.expiresAt<=Date.now()||!op.secretHash||!await verifyPassword(parsed.data.currentPassword,op.secretHash))throw new SecurityError(401,"Geçici şifre oturumu geçersiz.");
      }
      await tx.user.update({where:{id:user.id},data:{passwordHash,mustChangePassword:false,setupTokenHash:null,setupExpiresAt:null}});
      await invalidateCredentials(tx,user.id);
      await tx.auditLog.create({data:{actorUserId:user.id,actorName:user.id,action:"PASSWORD_CHANGED",targetType:"User",targetId:user.id,summary:"Şifre, oturumlar ve cihaz izinleri yenilendi."}});
      return issueSession({...user,passwordHash,mustChangePassword:false},request,{...((oldSession.mfaVerifiedAt||oldSession.trustedDeviceId)?{mfaVerifiedAt:new Date()}: {})},tx);
    });
    if(current.role===Role.DEALER)await passwordChangedNotice(current.id,current.email);
    response.json(result);
  } catch (error) { next(error); }
});

const registrationSchema = z.object({
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(80),
  phone: z.literal("").default(""),
  email: z.string().trim().email().max(254),
  password: normalPasswordSchema,
});

app.post("/api/auth/register", async (request, response, next) => {
  const parsed = registrationSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Kayıt bilgilerini kontrol edin. Şifre en az 6 karakter olmalı; yönetici hesaplarında en az 15 karakter gerekir. Yaygın şifreler kabul edilmez." });
    return;
  }

  try {
    const email = parsed.data.email.toLowerCase();
    const existingUser = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existingUser) {
      response.status(409).json({ error: "Bu e-posta adresiyle kayıtlı bir kullanıcı zaten var." });
      return;
    }

    const { password, ...registrationData } = parsed.data;
    const passwordHash = await hashPassword(password);
    const registration = await prisma.registrationRequest.create({
      data: {
        ...registrationData,
        email,
        passwordHash,
      },
      select: { id: true, status: true, createdAt: true },
    });
    response.status(201).json({
      ...registration,
      message: "Üyelik talebiniz alındı. Yönetici onayından sonra giriş yapabilirsiniz.",
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      response.status(409).json({ error: "Bu e-posta adresi için bekleyen bir üyelik talebi zaten var." });
      return;
    }
    next(error);
  }
});

const applicationSchema = z.object({
  type: z.nativeEnum(ApplicationType),
  organization: z.string().trim().min(2).max(160),
  contactName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  phone: z.literal("").default(""),
  message: z.string().trim().max(2000).optional(),
});

app.post("/api/applications", async (request, response, next) => {
  const parsed = applicationSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Başvuru bilgilerini kontrol edip tekrar deneyin." });
    return;
  }

  try {
    const application = await prisma.application.create({
      data: {
        ...parsed.data,
        email: parsed.data.email.toLowerCase(),
      },
      select: { id: true, status: true, createdAt: true },
    });
    response.status(201).json(application);
  } catch (error) {
    next(error);
  }
});

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  firstName: z.string().trim().min(1).max(80).optional(),
  lastName: z.string().trim().min(1).max(80).optional(),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  message: z.string().trim().min(5).max(2000),
}).superRefine((value, context) => {
  if (!(value.name || (value.firstName && value.lastName))) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["firstName"], message: "Ad ve soyad bilgilerini girin." });
  }
  if (value.phone) {
    const digitCount = value.phone.replace(/\D/g, "").length;
    if (!/^[+\d\s().-]+$/.test(value.phone) || digitCount < 7 || digitCount > 15) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["phone"], message: "Telefon numarasını kontrol edin." });
    }
  }
});

app.post("/api/contact", optionalAuth, async (request: AuthenticatedRequest, response, next) => {
  const parsed = contactSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "İletişim formundaki bilgileri kontrol edin." });
    return;
  }

  const now = Date.now();
  for (const [key, expiresAt] of recentContactSubmissions) {
    if (expiresAt <= now) recentContactSubmissions.delete(key);
  }
  const submissionKey = crypto.createHash("sha256")
    .update(`${request.ip || request.socket.remoteAddress || "unknown"}:${parsed.data.email.toLowerCase()}`)
    .digest("hex");
  if ((recentContactSubmissions.get(submissionKey) ?? 0) > now) {
    response.status(429).json({ error: "Mesajınız az önce alındı. Yeni mesaj göndermeden önce lütfen bir dakika bekleyin." });
    return;
  }
  recentContactSubmissions.set(submissionKey, now + 60_000);

  const nameParts = (parsed.data.name ?? "").trim().split(/\s+/).filter(Boolean);
  const firstName = parsed.data.firstName?.trim() || nameParts.slice(0, -1).join(" ") || nameParts[0] || "";
  const lastName = parsed.data.lastName?.trim() || (nameParts.length > 1 ? nameParts.slice(-1)[0] : "");

  try {
    const message = await prisma.contactMessage.create({
      data: {
        firstName,
        lastName,
        email: parsed.data.email.toLowerCase(),
        phone: parsed.data.phone?.trim() || null,
        message: parsed.data.message,
        userId: request.user?.id ?? null,
      },
      select: { id: true },
    });
    let warning: string | undefined;
    if (env.SMTP_HOST) {
      try {
        await sendMail({
          to: env.CONTACT_EMAIL,
          replyTo: parsed.data.email,
          subject: "Kurumsal Sınav web sitesi iletişim formu",
          text: [
            `Ad Soyad: ${firstName} ${lastName}`.trim(),
            `E-posta: ${parsed.data.email}`,
            `Telefon: ${parsed.data.phone || "-"}`,
            "",
            "Mesaj:",
            parsed.data.message,
          ].join("\n"),
        });
      } catch (error) {
        console.error("İletişim mesajı e-posta bildirimi gönderilemedi");
        warning = "Mesajınız kaydedildi; e-posta bildirimi gönderilemedi.";
      }
    } else {
      warning = "Mesajınız yönetici gelen kutusuna kaydedildi; e-posta bildirimi yapılandırılmamış.";
    }
    response.status(201).json({ id: message.id, message: "Mesajınız yönetici destek gelen kutusuna kaydedildi.", ...(warning ? { warning } : {}) });
  } catch (error) {
    recentContactSubmissions.delete(submissionKey);
    next(error);
  }
});

app.get(
  "/api/admin/contact-messages",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (request, response, next) => {
    const page = Math.max(1, Number(request.query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(request.query.pageSize) || 25));
    const unreadOnly = request.query.unreadOnly === "true";
    try {
      const where = unreadOnly ? { readAt: null } : {};
      const [items, total, unreadCount] = await Promise.all([
        prisma.contactMessage.findMany({
          where,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip: (page - 1) * pageSize,
          take: pageSize,
          include: { user: { select: { id: true, firstName: true, lastName: true, email: true, role: true } } },
        }),
        prisma.contactMessage.count({ where }),
        prisma.contactMessage.count({ where: { readAt: null } }),
      ]);
      response.json({ items, total, unreadCount, page, pageSize });
    } catch (error) {
      next(error);
    }
  },
);

app.patch(
  "/api/admin/contact-messages/:id",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (request, response, next) => {
    const messageId = getRouteParamId(request.params.id);
    const parsed = z.object({ read: z.boolean() }).safeParse(request.body);
    if (!messageId || !parsed.success) {
      response.status(400).json({ error: "Mesaj durumu geçersiz." });
      return;
    }
    try {
      const updated = await prisma.contactMessage.update({
        where: { id: messageId },
        data: { readAt: parsed.data.read ? new Date() : null },
        select: { id: true, readAt: true },
      });
      response.json(updated);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        response.status(404).json({ error: "Mesaj bulunamadı." });
        return;
      }
      next(error);
    }
  },
);

app.get(
  "/api/admin/audit-log-users",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (_request: AuthenticatedRequest, response, next) => {
    try {
      const users = await prisma.user.findMany({
        orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
        select: { id: true, firstName: true, lastName: true, email: true },
      });
      response.json(users);
    } catch (error) {
      next(error);
    }
  },
);

app.get(
  "/api/admin/audit-logs",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (request, response, next) => {
    const page = Math.min(100000,Math.max(1, Math.floor(Number(request.query.page) || 1)));
    const pageSize = Math.min(100, Math.max(1, Math.floor(Number(request.query.pageSize) || 25)));
    const userId = typeof request.query.userId === "string" ? request.query.userId : undefined;
    const from = typeof request.query.from === "string" ? new Date(`${request.query.from}T00:00:00+03:00`) : undefined;
    const to = typeof request.query.to === "string" ? new Date(`${request.query.to}T23:59:59.999+03:00`) : undefined;
    if ((from && Number.isNaN(from.getTime())) || (to && Number.isNaN(to.getTime()))) {
      response.status(400).json({ error: "Tarih aralığını kontrol edin." });
      return;
    }
    const where: Prisma.AuditLogWhereInput = {
      ...(userId ? { actorUserId: userId } : {}),
      ...(from || to ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
    };
    try {
      const [items, total] = await Promise.all([
        prisma.auditLog.findMany({
          where,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip: (page - 1) * pageSize,
          take: pageSize,
          select: { id: true, actorUserId: true, actorName: true, action: true, targetType: true, targetId: true, summary: true, createdAt: true },
        }),
        prisma.auditLog.count({ where }),
      ]);
      response.json({ items:items.map(item=>({...item,source:item.action==='CLIENT_NAVIGATION'?'CLIENT':'SERVER',outcome:item.targetType==='SERVER_FAILURE'?'Başarısız':item.targetType==='SERVER_SUCCESS'?'Başarılı':'İşlem türüne göre'})), total, page, pageSize });
    } catch (error) { next(error); }
  },
);

app.get(
  "/api/admin/applications",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (_request: AuthenticatedRequest, response, next) => {
    try {
      const applications = await prisma.application.findMany({
        orderBy: { createdAt: "desc" },
      });
      response.json(applications);
    } catch (error) {
      next(error);
    }
  },
);

app.get(
  "/api/admin/registration-requests",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (_request: AuthenticatedRequest, response, next) => {
    try {
      const registrations = await prisma.registrationRequest.findMany({
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { createdAt: "desc" },
      });
      response.json(registrations);
    } catch (error) {
      next(error);
    }
  },
);

app.get(
  "/api/admin/users",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (_request: AuthenticatedRequest, response, next) => {
    try {
      const users = await prisma.user.findMany({
        where: { role: { notIn: [Role.SUPER_ADMIN,Role.TEMPORARY] } },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          active: true,
          role: true,
          dealerId:true,
          formerDealerId:true,
          dealer: {select:{id:true,name:true,active:true}},
          createdAt: true,
          lastLoginAt: true,
        },
        orderBy: { createdAt: "desc" },
      });
      response.json(users);
    } catch (error) {
      next(error);
    }
  },
);

const userStatusSchema = z.object({ active: z.boolean() });

const membershipChangeSchema=z.object({
  role:z.enum(["DEALER","MEMBER"]),
  dealerId:z.string().min(1).max(100).optional(),
  newDealerName:z.string().trim().min(2).max(180).optional(),
  reason:z.string().trim().max(500).optional(),
}).strict().superRefine((value,context)=>{
  if(value.role==="DEALER"&&Boolean(value.dealerId)===Boolean(value.newDealerName))context.addIssue({code:"custom",path:["dealerId"],message:"Bayiye bağlayın veya yeni bayi adı girin."});
  if(value.role==="MEMBER"&&(value.dealerId||value.newDealerName))context.addIssue({code:"custom",path:["dealerId"],message:"Üye hesabına bayi kapsamı bağlanamaz."});
});

app.patch("/api/admin/users/:id/membership",requireAuth,requireRole(Role.SUPER_ADMIN),async(request:AuthenticatedRequest,response,next)=>{
  const parsed=membershipChangeSchema.safeParse(request.body),userId=getRouteParamId(request.params.id);
  if(!parsed.success||!userId){response.status(400).json({error:"Üyelik türü veya kapsamı geçersiz."});return;}
  try{
    await assertFreshAdmin(request.user);
    const saved=await prisma.$transaction(async tx=>{
      await assertFreshAdmin(request.user!,tx);
      await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id"=${userId} FOR UPDATE`;
      const target=await tx.user.findUnique({where:{id:userId},select:{id:true,role:true,dealerId:true,formerDealerId:true,email:true}});
      if(!target||target.role!==Role.MEMBER&&target.role!==Role.DEALER)throw new SecurityError(404,"Dönüştürülebilir Üye veya Bayi hesabı bulunamadı.");
      if(target.id===request.user!.id)throw new SecurityError(403,"Kendi hesabınızın üyelik türünü değiştiremezsiniz.");
      if(target.role===parsed.data.role)throw new SecurityError(409,"Kullanıcı zaten seçilen üyelik türünde.");
      let dealerId:string|null=null;
      if(parsed.data.role==="DEALER"){
        if(parsed.data.dealerId){
          const dealer=await tx.dealer.findUnique({where:{id:parsed.data.dealerId},select:{id:true,active:true}});
          if(!dealer?.active)throw new SecurityError(409,"Yalnızca etkin bir bayiye bağlanabilirsiniz.");
          dealerId=dealer.id;
        }else{
          const overrides=Object.fromEntries(capabilityKeys.map(key=>[key,key==="menu:pdf-tools"||key.startsWith("pdf:")]));
          const dealer=await tx.dealer.create({data:{
            name:parsed.data.newDealerName!,
            active:true,
            canCreateSchool:false,canEditSchool:false,canEvaluate:false,canDeleteResult:false,canEditResult:false,canReevaluate:false,canExport:false,
            capabilityOverrides:overrides,
          },select:{id:true}});
          dealerId=dealer.id;
        }
      }
      await tx.user.update({where:{id:userId},data:{
        role:parsed.data.role,dealerId,
        ...(parsed.data.role==="MEMBER"?{formerDealerId:target.dealerId??target.formerDealerId}:{}),
      }});
      await invalidateCredentials(tx,userId);
      await tx.auditLog.create({data:{
        actorUserId:request.user!.id,actorName:request.user!.id,action:"USER_MEMBERSHIP_CHANGED",targetType:"User",targetId:userId,
        summary:JSON.stringify({previousRole:target.role,newRole:parsed.data.role,previousDealerId:target.dealerId,newDealerId:dealerId,reason:parsed.data.reason||null}),
      }});
      return tx.user.findUniqueOrThrow({where:{id:userId},select:{id:true,firstName:true,lastName:true,email:true,role:true,dealerId:true,formerDealerId:true,active:true,dealer:{select:{id:true,name:true,active:true}}}});
    },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
    response.json({user:saved,message:parsed.data.role==="MEMBER"?"Üyelik türü Üye olarak değiştirildi. Mevcut veriler korundu.":"Üyelik türü Bayi olarak değiştirildi. Oturumlar sonlandırıldı."});
  }catch(error){next(error);}
});

app.patch(
  "/api/admin/users/:id/status",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (request, response, next) => {
    const parsed = userStatusSchema.safeParse(request.body);
    const userId = getRouteParamId(request.params.id);
    if (!parsed.success || !userId) {
      response.status(400).json({ error: "Kullanıcı durumu geçersiz." });
      return;
    }

    try {
      const result = await prisma.user.updateMany({
        where: { id: userId, role: { not: Role.SUPER_ADMIN } },
        data: { active: parsed.data.active },
      });
      if (result.count === 0) {
        response.status(404).json({ error: "Kullanıcı bulunamadı." });
        return;
      }
      response.json({ id: userId, active: parsed.data.active });
    } catch (error) {
      next(error);
    }
  },
);

app.delete(
  "/api/admin/users/:id",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (request, response, next) => {
    const userId = getRouteParamId(request.params.id);
    if (!userId) {
      response.status(400).json({ error: "Kullanıcı kimliği geçersiz." });
      return;
    }
    try {
      const user = await prisma.user.findFirst({
        where: { id: userId, role: { not: Role.SUPER_ADMIN } },
        select: { id: true, email: true },
      });
      if (!user) {
        response.status(404).json({ error: "Kullanıcı bulunamadı." });
        return;
      }
      await prisma.$transaction(async (transaction) => {
        await transaction.registrationRequest.deleteMany({
          where: { email: user.email, status: RegistrationStatus.APPROVED },
        });
        await transaction.user.delete({ where: { id: user.id } });
      });
      response.status(204).end();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
        response.status(409).json({ error: "Kullanıcı ilişkili kayıtlara sahip olduğu için silinemiyor. Erişimini kapatarak hesabı pasifleştirebilirsiniz." });
        return;
      }
      next(error);
    }
  },
);

const passwordResetSchema = z.object({
  password: normalPasswordSchema,
});

app.patch(
  "/api/admin/users/:id/password",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (request, response, next) => {
    const parsed = passwordResetSchema.safeParse(request.body);
    const userId = getRouteParamId(request.params.id);
    if (!parsed.success || !userId) {
      response.status(400).json({ error: "Yeni şifre 6–128 karakter olmalı; yönetici hesaplarında en az 15 karakter gerekir." });
      return;
    }
    try {
      await assertFreshAdmin((request as AuthenticatedRequest).user);
      const passwordHash = await hashPassword(parsed.data.password);
      const target=await prisma.$transaction(async tx=>{
        await lockPasswordUser(tx,userId);
        const user=await tx.user.findFirst({where:{id:userId,role:{notIn:[Role.SUPER_ADMIN,Role.TEMPORARY]}}});
        if(user){const issue=rolePasswordProblem(parsed.data.password,user.role);if(issue)throw new SecurityError(400,issue);}
        if(!user)throw new SecurityError(404,"Kullanıcı bulunamadı.");
        await tx.user.update({where:{id:userId},data:{passwordHash,mustChangePassword:true,setupTokenHash:null,setupExpiresAt:null}});
        await invalidateCredentials(tx,userId);
        const op=await tx.passwordOperation.create({data:{userId,kind:"MANUAL",channel:"ADMIN",actorId:(request as AuthenticatedRequest).user!.id,credentialVersion:"manual",mailStatus:"NOT_REQUESTED",usedAt:new Date(),expiresAt:new Date()}});
        await tx.auditLog.create({data:{actorUserId:(request as AuthenticatedRequest).user!.id,actorName:(request as AuthenticatedRequest).user!.id,action:"ADMIN_PASSWORD_CHANGED",targetType:"PasswordOperation",targetId:op.id,summary:"Elle yönetici şifre değişimi; oturum/cihazlar iptal, ilk girişte değişim zorunlu."}});
        return user;
      });
      if(target.role===Role.DEALER)await passwordChangedNotice(target.id,target.email,(request as AuthenticatedRequest).user!.id);
      response.json({ id: userId, message: "Kullanıcı şifresi güncellendi; oturumlar kapatıldı ve ilk girişte değişim zorunlu." });
    } catch (error) {
      next(error);
    }
  },
);

const registrationDecisionSchema = z.object({
  status: z.enum([RegistrationStatus.APPROVED, RegistrationStatus.REJECTED]),
});

app.patch(
  "/api/admin/registration-requests/:id",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (request: AuthenticatedRequest, response, next) => {
    const parsed = registrationDecisionSchema.safeParse(request.body);
    const registrationId = getRouteParamId(request.params.id);
    if (!parsed.success || !registrationId) {
      response.status(400).json({ error: "Onay veya ret kararı seçin." });
      return;
    }
    try {
      const result = await prisma.$transaction(async (transaction) => {
        const registration = await transaction.registrationRequest.findUnique({
          where: { id: registrationId },
        });
        if (!registration) return { kind: "not-found" as const };
        if (registration.status !== RegistrationStatus.PENDING) {
          return { kind: "already-reviewed" as const, status: registration.status };
        }
        if (parsed.data.status === RegistrationStatus.APPROVED) {
          if (!registration.passwordHash) return { kind: "missing-password" as const };
          await transaction.user.create({
            data: {
              email: registration.email,
              passwordHash: registration.passwordHash,
              firstName: registration.firstName,
              lastName: registration.lastName,
              phone: registration.phone,
              role: Role.DEALER,
              dealer:{create:{name:`${registration.firstName} ${registration.lastName}`}},
              active: true,
            },
            select: { id: true },
          });
        }
        const updated = await transaction.registrationRequest.update({
          where: { id: registration.id },
          data: { status: parsed.data.status, passwordHash: null },
          select: { id: true, status: true, updatedAt: true },
        });
        return { kind: "updated" as const, registration: updated };
      });
      if (result.kind === "not-found") {
        response.status(404).json({ error: "Üyelik talebi bulunamadı." });
        return;
      }
      if (result.kind === "already-reviewed") {
        response.status(409).json({ error: `Bu talep daha önce ${result.status === RegistrationStatus.APPROVED ? "onaylanmış" : "reddedilmiş"}.` });
        return;
      }
      if (result.kind === "missing-password") {
        response.status(409).json({ error: "Üyelik talebinde kullanılabilir bir şifre özeti bulunamadı." });
        return;
      }
      response.json(result.registration);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        response.status(409).json({ error: "Bu e-posta adresi başka bir kullanıcı tarafından kullanılıyor." });
        return;
      }
      next(error);
    }
  },
);

app.get("/api/publishers", async (_request, response, next) => {
  try {
    if(_request.query.page!==undefined){const p=publisherPage(_request.query,false,normalizePublisherName);const [rows,total]=await Promise.all([prisma.publisher.findMany({where:p.where,take:p.take,skip:p.skip,orderBy:[{name:'asc'},{id:'asc'}],select:{id:true,name:true,active:true,createdAt:true,updatedAt:true}}),prisma.publisher.count({where:p.where})]);response.json({rows,total,page:p.page,pageSize:p.pageSize});return;}
    const publishers = await prisma.publisher.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, normalizedName: true, active: true, createdAt: true, updatedAt: true },
    });
    response.json([...publishers].sort((left, right) => left.name.localeCompare(right.name, "tr-TR")));
  } catch (error) {
    next(error);
  }
});

app.get("/api/publishers/search", async (request, response, next) => {
  try {
    const search = String(request.query.q ?? "").trim();
    const publishers = await prisma.publisher.findMany({
      where: search ? {
        active: true,
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { normalizedName: { contains: normalizePublisherName(search), mode: "insensitive" } },
        ],
      } : { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, normalizedName: true, active: true, createdAt: true, updatedAt: true },
    });
    response.json([...publishers].sort((left, right) => left.name.localeCompare(right.name, "tr-TR")));
  } catch (error) {
    next(error);
  }
});

app.post(
  "/api/publisher-requests",
  requireAuth,
  async (request: AuthenticatedRequest, response, next) => {
    const parsed = publisherRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: "Yayınevi adı en az 2 karakter olmalıdır." });
      return;
    }

    const normalizedName = normalizePublisherName(parsed.data.publisherName);
    if (!normalizedName) {
      response.status(400).json({ error: "Yayınevi adı geçerli olmalıdır." });
      return;
    }

    try {
      const existingPublisher = await prisma.publisher.findUnique({ where: { normalizedName } });
      if (existingPublisher) {
        response.status(409).json({ error: "Bu yayınevi sistemde zaten kayıtlı." });
        return;
      }

      const existingRequest = await prisma.publisherRequest.findFirst({
        where: { normalizedName, status: PublisherRequestStatus.PENDING },
      });
      if (existingRequest) {
        response.status(409).json({ error: "Bu yayınevi için bekleyen bir talep zaten mevcut." });
        return;
      }

      const requestRecord = await prisma.publisherRequest.create({
        data: {
          publisherName: parsed.data.publisherName.trim(),
          normalizedName,
          description: parsed.data.description?.trim() || null,
          requestedByUserId: request.user!.id,
          status: PublisherRequestStatus.PENDING,
        },
        select: { id: true, status: true, createdAt: true, publisherName: true },
      });

      response.status(201).json({
        ...requestRecord,
        message: "Yayınevi ekleme talebiniz yönetici onayına gönderildi.",
      });
    } catch (error) {
      next(error);
    }
  },
);

app.get(
  "/api/publisher-requests",
  requireAuth,
  async (request: AuthenticatedRequest, response, next) => {
    try {
      const requests = await prisma.publisherRequest.findMany({
        where: { requestedByUserId: request.user!.id },
        orderBy: { createdAt: "desc" },
        include: {
          requestedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
          reviewedBy: { select: { id: true, firstName: true, lastName: true } },
        },
      });
      response.json(requests);
    } catch (error) {
      next(error);
    }
  },
);

app.get(
  "/api/admin/publisher-requests",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (_request: AuthenticatedRequest, response, next) => {
    try {
      const requests = await prisma.publisherRequest.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          requestedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
          reviewedBy: { select: { id: true, firstName: true, lastName: true } },
        },
      });
      response.json(requests);
    } catch (error) {
      next(error);
    }
  },
);

app.patch(
  "/api/admin/publisher-requests/:id",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (request: AuthenticatedRequest, response, next) => {
    const parsed = publisherDecisionSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: "Onay veya reddetme kararı seçin." });
      return;
    }

    try {
      const requestId = getRouteParamId(request.params.id);
      const result = await prisma.$transaction(async (transaction) => {
        const currentRequest = await transaction.publisherRequest.findUnique({
          where: { id: requestId },
        });
        if (!currentRequest) {
          return { kind: "not-found" as const };
        }
        if (currentRequest.status !== PublisherRequestStatus.PENDING) {
          return { kind: "already-reviewed" as const, status: currentRequest.status };
        }

        const normalizedName = currentRequest.normalizedName;
        const publisherName = currentRequest.publisherName;

        if (parsed.data.status === PublisherRequestStatus.APPROVED) {
          const existingPublisher = await transaction.publisher.findUnique({ where: { normalizedName } });
          if (existingPublisher) {
            return { kind: "duplicate-publisher" as const };
          }

          const publisher = await transaction.publisher.create({
            data: {
              name: publisherName,
              normalizedName,
              active: true,
            },
          });
          await transaction.publisherRequest.update({
            where: { id: currentRequest.id },
            data: {
              publisherId: publisher.id,
              status: PublisherRequestStatus.APPROVED,
              reviewedByUserId: request.user!.id,
              reviewedAt: new Date(),
            },
          });
          return { kind: "approved" as const, publisher };
        }

        await transaction.publisherRequest.update({
          where: { id: currentRequest.id },
          data: {
            status: PublisherRequestStatus.REJECTED,
            reviewedByUserId: request.user!.id,
            reviewedAt: new Date(),
          },
        });
        return { kind: "rejected" as const };
      });

      if (result.kind === "not-found") {
        response.status(404).json({ error: "Yayınevi talebi bulunamadı." });
        return;
      }
      if (result.kind === "already-reviewed") {
        response.status(409).json({ error: `Bu talep daha önce ${result.status === PublisherRequestStatus.APPROVED ? "onaylanmış" : "reddedilmiş"}.` });
        return;
      }
      if (result.kind === "duplicate-publisher") {
        response.status(409).json({ error: "Bu yayınevi aynı isimle mevcut olduğu için onaylanamaz." });
        return;
      }

      response.json({ status: parsed.data.status, message: parsed.data.status === PublisherRequestStatus.APPROVED ? "Yayınevi onaylandı." : "Yayınevi talebi reddedildi." });
    } catch (error) {
      next(error);
    }
  },
);

app.post(
  "/api/admin/publishers",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (request: AuthenticatedRequest, response, next) => {
    const parsed = publisherRequestSchema.merge(publisherDetailsSchema).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: "Yayınevi adı geçerli değil." });
      return;
    }

    const normalizedName = normalizePublisherName(parsed.data.publisherName);
    try {
      const existingPublisher = await prisma.publisher.findUnique({ where: { normalizedName } });
      if (existingPublisher) {
        response.status(409).json({ error: "Bu yayınevi zaten mevcut." });
        return;
      }

      const publisher = await prisma.$transaction(async tx=>{const saved=await tx.publisher.create({
        data: {
          name: parsed.data.publisherName.trim(),
          normalizedName,
          active: parsed.data.active ?? true,
          description: parsed.data.description || null, email: parsed.data.email || null, phone: parsed.data.phone || null,
        },
      });
      await tx.auditLog.create({data:{actorUserId:request.user!.id,actorName:"Yönetici",action:"PUBLISHER_CREATE",targetType:"Publisher",targetId:saved.id,summary:"Yayınevi oluşturuldu; kullanıcı yetkisi verilmedi."}});return saved;});

      response.status(201).json(publisher);
    } catch (error) {
      next(error);
    }
  },
);

app.get(
  "/api/admin/publishers",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (_request: AuthenticatedRequest, response, next) => {
    try {
      if(_request.query.page!==undefined){const p=publisherPage(_request.query,true,normalizePublisherName);const [rows,total]=await Promise.all([prisma.publisher.findMany({where:p.where,take:p.take,skip:p.skip,orderBy:[{name:'asc'},{id:'asc'}],select:{id:true,name:true,active:true,description:true,email:true,phone:true,createdAt:true,updatedAt:true,logo:{select:{updatedAt:true}}}}),prisma.publisher.count({where:p.where})]);response.json({rows,total,page:p.page,pageSize:p.pageSize});return;}
      const publishers = await prisma.publisher.findMany({
        orderBy: { name: "asc" },
        select: { id: true, name: true, normalizedName: true, active: true, description:true, email:true, phone:true, createdAt: true, updatedAt: true, logo:{select:{updatedAt:true}} },
      });
      response.json([...publishers].sort((left, right) => left.name.localeCompare(right.name, "tr-TR")));
    } catch (error) {
      next(error);
    }
  },
);

app.patch(
  "/api/admin/publishers/:id",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (request, response, next) => {
    const publisherId = getRouteParamId(request.params.id);
    const parsed = z.object({
      name: z.string().trim().min(2).max(180).optional(),
      active: z.boolean().optional(),
    }).merge(publisherDetailsSchema).refine((value) => Object.keys(value).length > 0).safeParse(request.body);
    if (!publisherId || !parsed.success) {
      response.status(400).json({ error: "Yayınevi bilgileri geçersiz." });
      return;
    }

    try {
      const currentPublisher = await prisma.publisher.findUnique({ where: { id: publisherId } });
      if (!currentPublisher) {
        response.status(404).json({ error: "Yayınevi bulunamadı." });
        return;
      }

      const normalizedName = parsed.data.name
        ? normalizePublisherName(parsed.data.name)
        : currentPublisher.normalizedName;
      if (normalizedName !== currentPublisher.normalizedName) {
        const duplicate = await prisma.publisher.findUnique({ where: { normalizedName } });
        if (duplicate) {
          response.status(409).json({ error: "Bu isimde başka bir yayınevi zaten kayıtlı." });
          return;
        }
      }

      const updated = await prisma.publisher.update({
        where: { id: publisherId },
        data: {
          ...(parsed.data.name ? { name: parsed.data.name.trim(), normalizedName } : {}),
          ...(parsed.data.active !== undefined ? { active: parsed.data.active } : {}),
          ...(parsed.data.description !== undefined ? {description:parsed.data.description || null}:{}),
          ...(parsed.data.email !== undefined ? {email:parsed.data.email || null}:{}),
          ...(parsed.data.phone !== undefined ? {phone:parsed.data.phone || null}:{}),
        },
        select: { id: true, name: true, normalizedName: true, active: true, description:true, email:true, phone:true, createdAt: true, updatedAt: true },
      });
      response.json(updated);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        response.status(409).json({ error: "Bu yayınevi adı başka bir kayıt tarafından kullanılıyor." });
        return;
      }
      next(error);
    }
  },
);

app.use(publisherBulkRouter);

app.delete(
  "/api/admin/publishers/:id",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (request: AuthenticatedRequest, response, next) => {
    const publisherId = getRouteParamId(request.params.id);
    if (!publisherId) {
      response.status(400).json({ error: "Yayınevi kimliği geçersiz." });
      return;
    }
    try {
      const publisher = await prisma.publisher.findUnique({
        where: { id: publisherId },
        include: { _count: { select: { exams: true, answerKeys: true, publisherRequests: true, scheduleEntries: true } } },
      });
      if (!publisher) {
        response.status(404).json({ error: "Yayınevi bulunamadı." });
        return;
      }
      const linkedRecords = [
        publisher._count.exams ? `${publisher._count.exams} sınav` : "",
        publisher._count.answerKeys ? `${publisher._count.answerKeys} yayımlanmış cevap anahtarı` : "",
        publisher._count.publisherRequests ? `${publisher._count.publisherRequests} yayınevi talebi` : "",
        publisher._count.scheduleEntries ? `${publisher._count.scheduleEntries} takvim kaydı` : "",
      ].filter(Boolean);
      if (linkedRecords.length) {
        response.status(409).json({
          error: `Yayınevi silinemiyor; ilişkili kayıtlar bulundu: ${linkedRecords.join(", ")}. Verileri korumak için yayınevini pasife alabilirsiniz.`,
        });
        return;
      }
      await prisma.publisher.delete({ where: { id: publisherId } });
      response.status(204).end();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
        response.status(409).json({ error: "İlişkili kayıtlar nedeniyle yayınevi silinemedi. Önce ilişkili kayıtları inceleyin veya yayınevini pasife alın." });
        return;
      }
      next(error);
    }
  },
);

app.get(
  "/api/admin/dealers",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (_request: AuthenticatedRequest, response, next) => {
    try {
      const dealers = await prisma.dealer.findMany({
        where: { active: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      });
      response.json(dealers);
    } catch (error) {
      next(error);
    }
  },
);

app.get(
  "/api/schools",
  requireAuth,
  async (request: AuthenticatedRequest, response, next) => {
    if (request.user!.role !== Role.SUPER_ADMIN && request.user!.role !== Role.DEALER && request.user!.role !== Role.SCHOOL_ADMIN) {
      response.status(403).json({ error: "Kurum listesini görüntüleme yetkiniz yok." });
      return;
    }
    try {
      const activeFilter = request.query.active === "true"
        ? { active: true }
        : request.query.active === "false"
          ? { active: false }
          : {};
      const ownership = tenantSchoolScope(request.user!);
      const schools = await prisma.school.findMany({
        where: { ...activeFilter, ...ownership },
        select: request.query.compact==="true" ? {id:true,name:true,city:true,district:true} : {
          logo: {select:schoolLogoSelect},
          id: true,
          name: true,
          code: true,
          city: true,
          district: true,
          active: true,
          publicNumberLookup: true,
          createdAt: true,
          updatedAt: true,
          dealer: { select: { id: true, name: true } },
          createdBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
        orderBy: [{ name: "asc" }, { city: "asc" }, { district: "asc" }],
      });
      response.json(schools);
    } catch (error) {
      next(error);
    }
  },
);

app.post(
  "/api/schools",
  requireAuth,
  async (request: AuthenticatedRequest, response, next) => {
    if (request.user!.role !== Role.SUPER_ADMIN && request.user!.role !== Role.DEALER) {
      response.status(403).json({ error: "Kurum ekleme yetkiniz yok." });
      return;
    }
    const parsed = schoolSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: "Kurum adı geçerli olmalı; il ve ilçe bilgilerini kontrol edin." });
      return;
    }

    const geo=resolveLocation(parsed.data.city,parsed.data.district);if(!geo){response.status(400).json({error:"Listeden geçerli il ve ilçe seçin."});return;}parsed.data.city=geo.city;parsed.data.district=geo.district;
    const identity = schoolIdentityKey(parsed.data.name, parsed.data.city, parsed.data.district);
    try {
      await dealerPermission(request.user!,"canCreateSchool");
      if(request.user!.role==="DEALER"&&parsed.data.dealerId&&parsed.data.dealerId!==request.user!.dealerId)throw new SecurityError(403,"Başka bayi adına kurum oluşturamazsınız.");
      const schools = await prisma.school.findMany({
        select: { id: true, name: true, city: true, district: true },
      });
      const duplicate = schools.find((school) =>
        schoolIdentityKey(school.name, school.city, school.district) === identity
      );
      if (duplicate) {
        await prisma.schoolDuplicateAttempt.create({
          data: {
            submittedByUserId: request.user!.id,
            matchedSchoolId: duplicate.id,
            submittedName: parsed.data.name,
            submittedCity: parsed.data.city?.trim() || null,
            submittedDistrict: parsed.data.district?.trim() || null,
          },
        });
        response.status(409).json({
          error: "Bu kurum aynı il ve ilçede zaten kayıtlı. Farklı bir il veya ilçedeki aynı adlı kurum eklenebilir.",
        });
        return;
      }

      const dealerId = request.user!.role === Role.SUPER_ADMIN
        ? parsed.data.dealerId ?? null
        : request.user!.dealerId;
      if (dealerId) {
        const dealer = await prisma.dealer.findUnique({ where: { id: dealerId }, select: { id: true } });
        if (!dealer) {
          response.status(400).json({ error: "Seçilen bayi bulunamadı." });
          return;
        }
      }
      const school = await prisma.$transaction(async tx=>{await dealerPermission(request.user!,"canCreateSchool",tx,true); return tx.school.create({
        data: {
          name: parsed.data.name,
          city: parsed.data.city?.trim() || null,
          district: parsed.data.district?.trim() || null,
          code: parsed.data.code?.trim() || null,
          dealerId,
          createdByUserId: request.user!.id,
          duplicateKey: identity,
        },
        select: {
          id: true,
          name: true,
          code: true,
          city: true,
          district: true,
          active: true,
          createdAt: true,
          updatedAt: true,
          dealer: { select: { id: true, name: true } },
          createdBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
      });},{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
      response.status(201).json(school);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        response.status(409).json({ error: "Bu kurum bilgileri veya kurum kodu başka bir kayıt tarafından kullanılıyor." });
        return;
      }
      next(error);
    }
  },
);

app.get(
  "/api/admin/school-duplicate-attempts",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (request, response, next) => {
    try {
      const reviewed = request.query.reviewed === "true"
        ? { reviewedAt: { not: null } }
        : request.query.reviewed === "false"
          ? { reviewedAt: null }
          : {};
      const attempts = await prisma.schoolDuplicateAttempt.findMany({
        where: reviewed,
        include: {
          submittedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
          matchedSchool: { select: { id: true, name: true, city: true, district: true } },
          reviewedBy: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 200,
      });
      response.json(attempts);
    } catch (error) {
      next(error);
    }
  },
);

app.patch(
  "/api/admin/school-duplicate-attempts/:id",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (request: AuthenticatedRequest, response, next) => {
    const attemptId = getRouteParamId(request.params.id);
    const parsed = z.object({ reviewNote: z.string().trim().max(500).optional() }).safeParse(request.body);
    if (!attemptId || !parsed.success) {
      response.status(400).json({ error: "İnceleme bilgileri geçersiz." });
      return;
    }
    try {
      const updated = await prisma.schoolDuplicateAttempt.update({
        where: { id: attemptId },
        data: {
          reviewedAt: new Date(),
          reviewedByUserId: request.user!.id,
          ...(parsed.data.reviewNote !== undefined ? { reviewNote: parsed.data.reviewNote || null } : {}),
        },
        select: { id: true, reviewedAt: true, reviewNote: true },
      });
      response.json(updated);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        response.status(404).json({ error: "Mükerrer kurum inceleme kaydı bulunamadı." });
        return;
      }
      next(error);
    }
  },
);

app.patch(
  "/api/admin/schools/:id",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (request, response, next) => {
    const schoolId = getRouteParamId(request.params.id);
    const parsed = schoolUpdateSchema.safeParse(request.body);
    if (!schoolId || !parsed.success) {
      response.status(400).json({ error: "Kurum bilgileri geçersiz." });
      return;
    }
    try {
      const current = await prisma.school.findUnique({ where: { id: schoolId } });
      if (!current) {
        response.status(404).json({ error: "Kurum bulunamadı." });
        return;
      }
      const name = parsed.data.name ?? current.name;
      const city = parsed.data.city === undefined ? current.city : parsed.data.city;
      const district = parsed.data.district === undefined ? current.district : parsed.data.district;
      if(parsed.data.city!==undefined||parsed.data.district!==undefined){const geo=resolveLocation(city,district);if(!geo){response.status(400).json({error:"Geçerli il ve ilçe seçin."});return;}parsed.data.city=geo.city;parsed.data.district=geo.district;}
      const identity = schoolIdentityKey(name, city, district);
      const identityChanged = identity !== schoolIdentityKey(current.name, current.city, current.district);
      if (identityChanged) {
        const schools = await prisma.school.findMany({
          where: { id: { not: schoolId } },
          select: { name: true, city: true, district: true },
        });
        if (schools.some((school) => schoolIdentityKey(school.name, school.city, school.district) === identity)) {
          response.status(409).json({ error: "Aynı il ve ilçede bu isimde başka bir kurum var." });
          return;
        }
      }

      const updated = await prisma.school.update({
        where: { id: schoolId },
        data: {
          ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
          ...(parsed.data.city !== undefined ? { city: parsed.data.city?.trim() || null } : {}),
          ...(parsed.data.district !== undefined ? { district: parsed.data.district?.trim() || null } : {}),
          ...(parsed.data.code !== undefined ? { code: parsed.data.code?.trim() || null } : {}),
          ...(parsed.data.active !== undefined ? { active: parsed.data.active } : {}),
          ...(identityChanged ? { duplicateKey: identity } : {}),
        },
        select: {
          id: true,
          name: true,
          code: true,
          city: true,
          district: true,
          active: true,
          createdAt: true,
          updatedAt: true,
          dealer: { select: { id: true, name: true } },
          createdBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
      });
      response.json(updated);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        response.status(409).json({ error: "Kurum kodu veya kurum bilgileri başka bir kayıt tarafından kullanılıyor." });
        return;
      }
      next(error);
    }
  },
);

app.get(
  "/api/exams",
  requireAuth,
  async (request: AuthenticatedRequest, response, next) => {
    if (![Role.SUPER_ADMIN, Role.DEALER, Role.SCHOOL_ADMIN].some((role) => role === request.user!.role)) {
      response.status(403).json({ error: "Sınav listesini görüntüleme yetkiniz yok." });
      return;
    }
    try {
      const where: Prisma.ExamWhereInput = request.user!.role === Role.SUPER_ADMIN
        ? {}
        : request.user!.role === Role.SCHOOL_ADMIN
          ? { schoolId: request.user!.schoolId ?? "" }
          : {
            school: tenantSchoolScope(request.user!),
          };
      const exams = await prisma.exam.findMany({
        where,
        include: {
          school: { select: { id: true, name: true, city: true, district: true } },
          publisher: { select: { id: true, name: true, logo: {select: {updatedAt: true}} } },
        },
        orderBy: { examDate: "desc" },
        take: 100,
      });
      response.json(exams);
    } catch (error) {
      next(error);
    }
  },
);

app.post(
  "/api/exams",
  requireAuth,
  async (request: AuthenticatedRequest, response, next) => {
    if (![Role.SUPER_ADMIN, Role.DEALER, Role.SCHOOL_ADMIN].some((role) => role === request.user!.role)) {
      response.status(403).json({ error: "Sınav oluşturma yetkiniz yok." });
      return;
    }
    const parsed = examSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: "Kurum, sınav adı ve sınav tarihi geçerli olmalıdır." });
      return;
    }
    try {
      const schoolScope: Prisma.SchoolWhereInput = request.user!.role === Role.SCHOOL_ADMIN
        ? { id: request.user!.schoolId ?? "" }
        : request.user!.role === Role.DEALER
          ? tenantSchoolScope(request.user!)
          : {};
      const schoolWhere: Prisma.SchoolWhereInput = {
        AND: [{ id: parsed.data.schoolId, active: true }, schoolScope],
      };
      const school = await prisma.school.findFirst({ where: schoolWhere, select: { id: true } });
      if (!school) {
        response.status(404).json({ error: "Aktif ve erişim yetkiniz olan kurum bulunamadı." });
        return;
      }
      if (parsed.data.publisherId) {
        const publisher = await prisma.publisher.findFirst({
          where: { id: parsed.data.publisherId, active: true },
          select: { id: true },
        });
        if (!publisher) {
          response.status(400).json({ error: "Seçilen yayınevi etkin değil veya bulunamadı." });
          return;
        }
      }
      const exam = await prisma.exam.create({
        data: {
          schoolId: school.id,
          publisherId: parsed.data.publisherId ?? null,
          name: parsed.data.name,
          examDate: parsed.data.examDate,
        },
        include: {
          school: { select: { id: true, name: true } },
          publisher: { select: { id: true, name: true, logo: {select: {updatedAt: true}} } },
        },
      });
      response.status(201).json(exam);
    } catch (error) {
      next(error);
    }
  },
);

// One lightweight snapshot avoids pagination gaps while the public index changes.
app.get('/api/answer-key-index',async(_request,response,next)=>{
 try{response.json(await prisma.publishedAnswerKey.findMany({where:{published:true,publishedAt:{lte:new Date()},publisher:{active:true}},select:{id:true,examName:true,grade:true,educationLevel:true,examType:true,gradeLevels:true,publishedAt:true,updatedAt:true,publisher:{select:{name:true}}},orderBy:[{publishedAt:'desc'},{id:'desc'}]}));}catch(error){next(error);}
});
app.get("/api/answer-keys/:id/thumbnail",async(request,response,next)=>{
  try{
    const item=await prisma.publishedAnswerKey.findFirst({where:{id:request.params.id,published:true,publishedAt:{lte:new Date()},publisher:{active:true}},select:{coverImage:true}});
    if(!item?.coverImage){response.sendStatus(404);return;}
    const bytes=Buffer.from(item.coverImage.split(",")[1],"base64");
    const thumbnail=await sharp(bytes).resize(144,180,{fit:"inside",withoutEnlargement:true}).webp({quality:74}).toBuffer();
    response.set("Cache-Control","no-store").type("image/webp").send(thumbnail);
  }catch(error){next(error);}
});
app.get("/api/answer-key-suggestions",async(request,response,next)=>{
 try{const search=typeof request.query.search==='string'?request.query.search.trim():'';
 if(search.length>200){response.status(400).json({error:'Arama en fazla 200 karakter olabilir.'});return;}
 response.setHeader('Cache-Control','no-store');response.json({items:await suggestCatalog(prisma,search)});
 }catch(error){next(error)}
});

app.get("/api/answer-keys", async (request, response, next) => {
  try {
    const publisherId = typeof request.query.publisherId === "string" ? request.query.publisherId : undefined;
    const grade = typeof request.query.grade === "string" ? Number(request.query.grade) : undefined;
    const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
    const fileType = typeof request.query.fileType === "string" ? request.query.fileType : undefined;
    const page = Number(request.query.page ?? 1);
    const limit = Number(request.query.limit ?? 12);
    if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 50) {
      response.status(400).json({ error: "Sayfa numarası veya sayfa boyutu geçersiz." });
      return;
    }
    if (grade !== undefined && (!Number.isInteger(grade) || grade < 1 || grade > 13)) {
      response.status(400).json({ error: "Sınıf filtresi 1 ile 12 veya Mezun (13) olmalıdır." });
      return;
    }
    if (fileType && !Object.values(AnswerKeyFileCategory).includes(fileType as AnswerKeyFileCategory)) {
      response.status(400).json({ error: "Dosya türü filtresi geçersiz." });
      return;
    }

    const dateFrom=typeof request.query.dateFrom==='string'?request.query.dateFrom:undefined,dateTo=typeof request.query.dateTo==='string'?request.query.dateTo:undefined,dates=examDateBounds({dateFrom,dateTo});
    const educationLevel=z.enum(['MIDDLE','HIGH']).optional().parse(request.query.educationLevel);
    const examType=z.enum(['LISE_GENEL','TYT','AYT','YDT']).optional().parse(request.query.examType);
    const scope:Prisma.PublishedAnswerKeyWhereInput={...(educationLevel?{educationLevel}:{}),...(examType?{educationLevel:'HIGH',examType}:{}),...(grade!==undefined?{OR:[{educationLevel:'MIDDLE',grade},{educationLevel:'HIGH',gradeLevels:{has:grade}}]}:{})};
    const ranked=search?await searchCatalog(prisma,{search,publisherId,grade,fileType,page,limit,educationLevel,examType,dateFrom,dateTo}):null;
    const where: Prisma.PublishedAnswerKeyWhereInput = {
      published: true,publishedAt:{lte:new Date()},publisher:{active:true},...scope,...(dates.from||dates.to?{examDate:{...(dates.from?{gte:dates.from}:{}),...(dates.to?{lt:dates.to}:{})}}:{}),
      ...(publisherId ? { publisherId } : {}),

      ...(ranked?{id:{in:ranked.ids}}:{}),
      ...(fileType ? { files: { some: { category: fileType as AnswerKeyFileCategory } } } : {}),
    };

    const [items, total] = await Promise.all([
      prisma.publishedAnswerKey.findMany({
        where,
        omit:{coverImage:true,highSchoolDigest:true},
        include: {
          opticalKey: { select: { id: true } },
          publisher: { select: { id: true, name: true, logo: {select: {updatedAt: true}} } },
          files: {
            orderBy: { createdAt: "desc" },
            select: { id: true, category: true, originalFileName: true, mimeType: true, size: true, createdAt: true,generated:true },
          },
        },
        orderBy: [{ publishedAt: "desc" },{id:'desc'}],
        skip: ranked?0:(page - 1) * limit,
        take: limit,
      }),
      ranked?Promise.resolve(ranked.total):prisma.publishedAnswerKey.count({ where }),
    ]);

    const [metadata,covers]=await Promise.all([keyMetadata(prisma,items.map(i=>i.opticalKey?.id!).filter(Boolean)),coverPresence(prisma,items.map(i=>i.id))]);
    if(ranked)items.sort((a,b)=>ranked.ids.indexOf(a.id)-ranked.ids.indexOf(b.id));
    const summaries=items.map(({opticalKey,highSchoolQuestions,...item})=>({
      ...item,...(item.educationLevel==='HIGH'?highSchoolSummary(highSchoolQuestions as any):publicKeySummary(metadata.get(opticalKey?.id!))??questionSummary((opticalKey as any)?.questions)),
      coverImage:covers.has(item.id) ? `/api/answer-keys/${item.id}/thumbnail` : null,
    }));
    response.json({ items:summaries, total, page, totalPages: Math.ceil(total / limit) || 1 });
  } catch (error) {
    next(error);
  }
});

app.get("/api/answer-keys/:id", async (request, response, next) => {
  try {
    const answerKeyId = getRouteParamId(request.params.id);
    const item = await prisma.publishedAnswerKey.findFirst({
      where: { id: answerKeyId, published: true,publishedAt:{lte:new Date()},publisher:{active:true} },
      include: {
        publisher: { select: { id: true, name: true, publicSlug:true, logo: {select: {updatedAt: true}} } },
        opticalKey: {select:{id:true}},
        files: {
          orderBy: { createdAt: "desc" },
          select: { id: true, category: true, originalFileName: true, mimeType: true, size: true, createdAt: true,generated:true },
        },
      },
    });
    if (!item) {
      response.status(404).json({ error: "Yayımlanmış cevap anahtarı bulunamadı." });
      return;
    }
    const {opticalKey,highSchoolQuestions,highSchoolDigest,...details}=item;
    const metadata=await keyMetadata(prisma,opticalKey?[opticalKey.id]:[]);
    response.json({...details,...(item.educationLevel==='HIGH'?highSchoolSummary(item.highSchoolQuestions as any):publicKeySummary(metadata.get(opticalKey?.id!))??questionSummary((opticalKey as any)?.questions))});
  } catch (error) {
    next(error);
  }
});

app.get(
  "/api/admin/answer-keys",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (_request: AuthenticatedRequest, response, next) => {
    try {
      const items = await prisma.publishedAnswerKey.findMany({
        where:{educationLevel:'MIDDLE'},
        include: {
          publisher: true,
          files: true,
          opticalKey: { select: { id: true, penalty: true, active: true } },
          createdBy: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { createdAt: "desc" },
      });
      response.json(items);
    } catch (error) {
      next(error);
    }
  },
);

app.get(
  "/api/admin/answer-key-files/:id",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (request, response, next) => {
    try {
      const fileId = getRouteParamId(request.params.id);
      const fileRecord = await prisma.answerKeyFile.findUnique({ where: { id: fileId }, include: { publishedAnswerKey: { include: { publisher: true } } } });
      if (!fileRecord) {
        response.status(404).json({ error: "Dosya bulunamadı." });
        return;
      }
      if (!fs.existsSync(fileRecord.storagePath)) {
        response.status(404).json({ error: "Dosya sunucuda bulunamadı." });
        return;
      }
      response.download(privateStoragePath(storageRoot,fileRecord.storagePath), answerKeyDownloadName(fileRecord), {
        headers: { "Content-Type": fileRecord.mimeType },
      });
    } catch (error) {
      next(error);
    }
  },
);

app.get("/api/answer-key-files/:id", async (request, response, next) => {
  try {
    const fileId = getRouteParamId(request.params.id);
    const fileRecord = await prisma.answerKeyFile.findFirst({
      where: { id: fileId, publishedAnswerKey: { published: true,publishedAt:{lte:new Date()},publisher:{active:true} } },
      include: { publishedAnswerKey: { include: { publisher: true } } },
    });
    if (!fileRecord) {
      response.status(404).json({ error: "Dosya bulunamadı." });
      return;
    }
    if (!fs.existsSync(fileRecord.storagePath)) {
      response.status(404).json({ error: "Dosya sunucuda bulunamadı." });
      return;
    }
    response.download(privateStoragePath(storageRoot,fileRecord.storagePath), answerKeyDownloadName(fileRecord), {
      headers: { "Content-Type": fileRecord.mimeType },
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/admin/outcome-preview",requireAuth,requireRole(Role.SUPER_ADMIN),upload.single("file"),async(request:AuthenticatedRequest,response,next)=>{
 try{if(!request.file){response.status(400).json({error:"Kazanım dosyasını seçin."});return;}const format=z.enum(["auto","standard","f","o"]).parse(request.body.evaluationFormat??"auto");
 await validateSupportedUpload(fs.readFileSync(request.file.path),request.file.originalname);
 if(!validateFileSignature(request.file.path,path.extname(request.file.originalname).slice(1).toLowerCase())){response.status(400).json({error:"Dosya içeriği uzantısıyla eşleşmiyor."});return;}
 const result=await inspectOutcomeFile(request.file.path,request.file.originalname,format,true);response.json({...result,checksum:crypto.createHash("sha256").update(fs.readFileSync(request.file.path)).digest("hex")});
 }catch(error){response.status(400).json({error:error instanceof Error?error.message:"Kazanım dosyası okunamadı."});}finally{if(request.file&&fs.existsSync(request.file.path))fs.unlinkSync(request.file.path);}
});

// Definition creation is explicit and contains no files or evaluation side effects.
app.post("/api/admin/exam-definitions",requireAuth,requireRole(Role.SUPER_ADMIN),async(request:AuthenticatedRequest,response,next)=>{
 const parsed=z.object({publisherId:z.string().min(1),grade:z.coerce.number().int().min(1).max(8),examName:z.string().trim().min(2).max(180)}).safeParse(request.body);
 if(!parsed.success){response.status(400).json({error:"Yayınevi, sınıf ve sınav adını kontrol edin."});return;}
 try{
  const data=parsed.data;
  if(!await prisma.publisher.findFirst({where:{id:data.publisherId,active:true},select:{id:true}})){response.status(404).json({error:"Etkin yayınevi bulunamadı."});return;}
  const record=await prisma.$transaction(async tx=>{
   // Serializes definitions for a publisher/grade across workers without a schema change.
   await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${data.publisherId+":"+data.grade}))`;
   if(await tx.publishedAnswerKey.findFirst({where:{publisherId:data.publisherId,grade:data.grade,examName:{equals:data.examName,mode:"insensitive"}}}))return null;
   return tx.publishedAnswerKey.create({data:{...data,published:false,showInEvaluation:false,createdByUserId:request.user!.id}});
  });
  if(!record){response.status(409).json({error:"Bu yayınevi ve sınıfta aynı adlı sınav zaten var. Mevcut sınavı seçin."});return;}
  response.status(201).json({id:record.id});
 }catch(e){next(e);}
});
const saveAnswerKey: express.RequestHandler[] = [
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  upload.fields([{ name: "answerKeyFile", maxCount: 1 }, { name: "learningOutcomesFile", maxCount: 1 }]),
  async (
    request: AuthenticatedRequest & { files?: { answerKeyFile?: Express.Multer.File[]; learningOutcomesFile?: Express.Multer.File[] } },
    response,
    next,
  ) => {
    const automatic = request.method === "POST";
    let answerKeyId = automatic ? "" : getRouteParamId(request.params.id);
    const parsed = answerKeyUploadBodySchema.safeParse(request.body);
    const uploadedFiles = [
      ...(request.files?.answerKeyFile ?? []),
      ...(request.files?.learningOutcomesFile ?? []),
    ];
    const movedUploads: string[] = [];
    let replacementCommitted = false;
    const removeTemporaryUploads = () => {
      for (const file of uploadedFiles) {
        if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
      }
    };
    if ((!automatic && !answerKeyId) || !parsed.success) {
      removeTemporaryUploads();
      response.status(400).json({ error: parsed.success ? "Sınav kaydını yeniden seçin." : "Kayıt alanlarını kontrol edin: " + parsed.error.issues.map(issue=>issue.path.join(".")+" ("+issue.message+")").join(", ") });
      return;
    }

    if(uploadedFiles.length&&!parsed.data.confirmPublication){removeTemporaryUploads();response.status(400).json({error:"Dosyaları ve önizlemeyi incelediğinizi açıkça onaylayın."});return;}
    const requestHash=crypto.createHash("sha256").update(JSON.stringify({method:request.method,target:request.params.id??null,body:parsed.data,files:uploadedFiles.map(f=>({field:f.fieldname,hash:crypto.createHash("sha256").update(fs.readFileSync(f.path)).digest("hex")}))})).digest("hex");
    try {
      if(parsed.data.importId){const receipt=await prisma.answerKeyImportReceipt.findUnique({where:{id:parsed.data.importId}});if(receipt){if(receipt.actorId!==request.user!.id||receipt.requestHash!==requestHash){response.status(409).json({error:"İşlem anahtarı farklı içerikle kullanılamaz."});return;}response.json({reused:true,answerKey:{id:receipt.publicationId},message:"Önceki kayıt doğrulandı; tekrar eklenmedi."});return;}}
      const include = { files: true, opticalKey: true, publisher: true } as const;
      const existing = automatic
        ? await prisma.publishedAnswerKey.findFirst({where:{publisherId:parsed.data.publisherId,grade:parsed.data.grade,examName:{equals:parsed.data.examName,mode:"insensitive"}},include})
        : await prisma.publishedAnswerKey.findUnique({where:{id:answerKeyId},include});
      if (!automatic && !existing) {
        removeTemporaryUploads();
        response.status(404).json({ error: "Cevap anahtarı bulunamadı." });
        return;
      }
      if(!automatic&&parsed.data.importId&&!parsed.data.confirmOverwrite){response.status(400).json({error:"Mevcut sınavın güncellenmesini onaylayın."});return;}
      if(automatic && existing && (parsed.data.importId || existing.opticalKey || existing.files.length)){
        response.status(409).json({error:"Bu sınavda cevap anahtarı veya dosya zaten var. Mevcut sınavı seçerek güncelleyin.",publicationId:existing.id});return;
      }
      const publisher=automatic?await prisma.publisher.findFirst({where:{id:parsed.data.publisherId,active:true}}):existing?.publisher;
      if(automatic&&!publisher){response.status(400).json({error:"Etkin yayınevi seçin."});return;}
      let coverImage:string|null|undefined;
      if(parsed.data.coverImage!==undefined){
        try{coverImage=await optimizedCover(parsed.data.coverImage || null);}
        catch{response.status(400).json({error:"Kapak görseli okunamadı. PNG, JPEG veya WebP seçin."});return;}
      }
      const isNew=!existing;
      answerKeyId=existing?.id??("exam"+crypto.randomBytes(16).toString("hex"));
      const current=existing??{id:answerKeyId,publisherId:publisher!.id,publisher,grade:parsed.data.grade,examName:parsed.data.examName,files:[],opticalKey:null,published:false,showInEvaluation:false};
      if(automatic&&!uploadedFiles.length){response.status(400).json({error:"Cevap anahtarı veya kazanım dosyası seçin."});return;}
      let pdfPublisherName=current.publisher?.name;
      if (parsed.data.publisherId !== current.publisherId) {
        response.status(409).json({error:"Yayınevi değişikliği için önizlemeli yayınevi değiştirme işlemini kullanın."});return;
      }


      for (const file of uploadedFiles) {
        await validateSupportedUpload(fs.readFileSync(file.path),file.originalname);
        const extension = path.extname(file.originalname).toLowerCase().replace(".", "");
        if (!allowedExtensions.has(extension) || !validateFileSignature(file.path, extension)) {
          removeTemporaryUploads();
          response.status(400).json({ error: `Dosya türü veya içeriği doğrulanamadı: ${file.originalname}` });
          return;
        }
      }

      if(((parsed.data.published??current.published)||(parsed.data.showInEvaluation??current.showInEvaluation))&&!parsed.data.confirmPublication){response.status(400).json({error:"Önizleme ve yayın seçeneklerini açıkça onaylayın."});return;}
      let reviewed;try{reviewed=await reviewImportedQuestions(uploadedFiles,parsed.data,{examName:parsed.data.examName,grade:parsed.data.grade,publisherName:pdfPublisherName});}catch(error){response.status(400).json({error:(error as Error).message});return;}
      const replacedFields = new Set(uploadedFiles.map(f=>f.fieldname==="answerKeyFile"?"ANSWER_KEY":"LEARNING_OUTCOMES"));
      const effectiveFiles = [...current.files.filter(f=>!replacedFields.has(f.category)),...uploadedFiles.map(f=>({category:f.fieldname==="answerKeyFile"?"ANSWER_KEY":"LEARNING_OUTCOMES",storagePath:f.path,originalFileName:f.originalname}))];
      let evaluation;
      const showInEvaluation=parsed.data.showInEvaluation??current.showInEvaluation, penalty=parsed.data.penalty??current.opticalKey?.penalty??3;
      try { evaluation=reviewed??prepareEvaluation(effectiveFiles,showInEvaluation,current.opticalKey?.questions,uploadedFiles.length>0,parsed.data.evaluationFormat); }
      catch(error){response.status(400).json({error:error instanceof Error?error.message:"Değerlendirme anahtarı okunamadı."});return;}
      if(evaluation)validateScoringScope(evaluation,parsed.data.grade);
      if(evaluation&&!current.opticalKey&&!parsed.data.skipDefaultProfile)evaluation=await configuredNewExamProfile(evaluation,pdfPublisherName??"",parsed.data.grade,parsed.data.examName);
      const replacementFiles = uploadedFiles.map((file) => {
        const extension = path.extname(file.originalname).toLowerCase().replace(".", "");
        const targetDirectory = path.join(storageRoot, "answer-keys", answerKeyId);
        fs.mkdirSync(targetDirectory, { recursive: true });
        const destinationFilePath = path.join(
          targetDirectory,
          `${Date.now()}-${crypto.randomUUID()}-${file.originalname.replace(/[^a-zA-Z0-9_.-]/g, "_")}`,
        );
        fs.renameSync(file.path, destinationFilePath);
        movedUploads.push(destinationFilePath);
        const category = file.fieldname === "answerKeyFile"
          ? AnswerKeyFileCategory.ANSWER_KEY
          : AnswerKeyFileCategory.LEARNING_OUTCOMES;
        return {
          answerKeyId,
          category,
          generated:file.filename?.endsWith(".generated-answer.pdf")??false,
          originalFileName: file.originalname,
          storedFileName: path.basename(destinationFilePath),
          mimeType: file.mimetype,
          size: file.size,
          storagePath: destinationFilePath,
        };
      });

      const replacedCategories = [...new Set(replacementFiles.map((file) => file.category))];
      const previousFiles = current.files.filter((file) => replacedCategories.includes(file.category));
      try {
        let replay=false;
        const updated = await prisma.$transaction(async (transaction) => {
          if(parsed.data.importId){await transaction.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"answer-import:"+parsed.data.importId}))`;const receipt=await transaction.answerKeyImportReceipt.findUnique({where:{id:parsed.data.importId}});if(receipt){if(receipt.actorId!==request.user!.id||receipt.requestHash!==requestHash)throw Object.assign(new Error("İşlem içeriği değişmiş."),{status:409});replay=true;return transaction.publishedAnswerKey.findUniqueOrThrow({where:{id:receipt.publicationId}});}}
          // Use the same lock/order as affiliation transfer: a stale multipart edit
          // must never write the old publisher back after a successful transfer.
          await transaction.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"publisher-transfer:"+answerKeyId}))`;
          if(existing){const latest=await transaction.publishedAnswerKey.findUnique({where:{id:answerKeyId},select:{publisherId:true,updatedAt:true}});if(!latest||latest.publisherId!==existing.publisherId||latest.updatedAt?.toISOString()!==existing.updatedAt?.toISOString())throw Object.assign(new Error("Sınav başka bir işlemde değişti. Güncel kaydı yeniden açın."),{status:409});}
          await assertExamGradeChange(transaction,current.opticalKey?.id,current.grade,parsed.data.grade);
          await transaction.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${parsed.data.publisherId+":"+parsed.data.grade}))`;
          const duplicate=await transaction.publishedAnswerKey.findFirst({where:{publisherId:parsed.data.publisherId,grade:parsed.data.grade,examName:{equals:parsed.data.examName,mode:"insensitive"},id:{not:answerKeyId}},select:{id:true}});
          if(duplicate)throw Object.assign(new Error("Aynı yayınevi ve sınıfta bu sınav zaten var. Mevcut sınavı seçin."),{status:409});
          // A second automatic request must never replace a key saved after its initial lookup.
          if(automatic&&!isNew){const latest=await transaction.publishedAnswerKey.findUnique({where:{id:answerKeyId},include:{opticalKey:true,files:true}});if(latest?.opticalKey||latest?.files.length)throw Object.assign(new Error("Sınava başka bir işlemde anahtar eklendi. Mevcut sınavı seçerek güncelleyin."),{status:409});}
          if(current.opticalKey&&evaluation){
            const latestKey=await transaction.opticalKey.findUnique({where:{id:current.opticalKey.id}});
            if(!latestKey||revisionFingerprint(latestKey.questions,latestKey.penalty)!==revisionFingerprint(current.opticalKey.questions,current.opticalKey.penalty))throw Object.assign(new Error('Anahtar değişti. Güncel kaydı yeniden açın.'),{status:409});
            if(keyFingerprint(evaluation,penalty)!==revisionFingerprint(latestKey.questions,latestKey.penalty)){
              if(await transaction.opticalResult.count({where:{keyId:latestKey.id}}))throw Object.assign(new Error('Değerlendirilmiş sınavın cevaplarını Sorular / kazanımlar editöründen değişiklik özeti ve ONAYLA ile güncelleyin.'),{status:409});
              await recordKeyRevision(transaction,latestKey,{questions:evaluation,penalty},request.user!.id,'Dosya önizlemesi onaylanarak güncellendi');
            }
          }
          const data = {
              publisherId: parsed.data.publisherId,
              grade: parsed.data.grade,
              ...(parsed.data.examDate?{examDate:new Date(parsed.data.examDate)}:{}),
              ...(coverImage!==undefined?{coverImage}:{}),
              examName: parsed.data.examName.trim(),
              published: parsed.data.published??current.published,
              showInEvaluation,
              ...(evaluation ? {opticalKey:{upsert:{create:{name:`${parsed.data.examName.trim()} · ${answerKeyId}`,questions:evaluation as Prisma.InputJsonValue,penalty,active:true},update:{questions:evaluation as Prisma.InputJsonValue,penalty,active:true}}}} : current.opticalKey ? {opticalKey:{update:{active:false}}} : {}),
              ...(parsed.data.publishedAt ? { publishedAt: parsed.data.publishedAt } : {}),
            };
          const record = isNew
            ? await transaction.publishedAnswerKey.create({data:{...data,id:answerKeyId,createdByUserId:request.user!.id,opticalKey:evaluation?{create:{name:`${parsed.data.examName.trim()} · ${answerKeyId}`,questions:evaluation as Prisma.InputJsonValue,penalty,active:true}}:undefined}})
            : await transaction.publishedAnswerKey.update({where:{id:answerKeyId},data});
          if (replacedCategories.length > 0) {
            await transaction.answerKeyFile.deleteMany({
              where: { answerKeyId, category: { in: replacedCategories } },
            });
            await transaction.answerKeyFile.createMany({ data: replacementFiles });
          }
          if(isNew||!current.published||!current.opticalKey?.active&&!current.files.some(f=>f.category==='ANSWER_KEY'))await announceAnswerKey(transaction, record.id);
          if(parsed.data.importId)await transaction.answerKeyImportReceipt.create({data:{id:parsed.data.importId,actorId:request.user!.id,requestHash,publicationId:record.id}});
          return record;
        });
        if(replay){response.json({reused:true,answerKey:updated,message:"Önceki kayıt doğrulandı."});return;}
        replacementCommitted = true;
        for (const file of previousFiles) {
          try { if (fs.existsSync(file.storagePath)) fs.unlinkSync(file.storagePath); }
          catch (error) { console.error("Eski dosya temizlenemedi"); }
        }
        response.status(isNew?201:200).json({ message:isNew?"Sınav ve cevap anahtarı kaydedildi.":"Mevcut sınavın cevap anahtarı güncellendi.", answerKey: updated });
      } catch (error) {
        throw error;
      }
    } catch (error) {
      if((error as {status?:number}).status===409)response.status(409).json({error:(error as Error).message});
      else next(error);
    } finally {
      for (const filePath of [...uploadedFiles.map((file) => file.path), ...(!replacementCommitted ? movedUploads : [])]) {
        try { if (fs.existsSync(filePath)) fs.unlinkSync(filePath); }
        catch (error) { console.error("Yükleme dosyası temizlenemedi"); }
      }
    }
  },
];
app.get("/api/admin/answer-key-imports/:id",requireAuth,requireRole(Role.SUPER_ADMIN),async(request:AuthenticatedRequest,response,next)=>{try{const row=await prisma.answerKeyImportReceipt.findFirst({where:{id:String(request.params.id),actorId:request.user!.id}});response.json({saved:!!row,publicationId:row?.publicationId});}catch(e){next(e);}});
app.post("/api/admin/answer-key-defaults",requireAuth,requireRole(Role.SUPER_ADMIN),async(request:AuthenticatedRequest,response,next)=>{try{const data=z.object({publisher:z.string(),grade:z.number().int().min(1).max(12),examName:z.string().max(180).default(''),questions:z.array(opticalQuestionSchema).min(1).max(300)}).parse(request.body);const {missingExamProfile}=await import('./scoring-profile');response.json({questions:opticalQuestionsSchema.parse(await missingExamProfile(data.questions,data.publisher,data.grade,data.examName))});}catch(e){if(e instanceof Error)response.status(400).json({error:e.message});else next(e);}});
app.use(examMetadataRouter);
app.use(examVisibilityRouter);
app.post("/api/admin/answer-keys",...saveAnswerKey);
app.patch("/api/admin/answer-keys/:id",...saveAnswerKey);

app.delete(
  "/api/admin/answer-keys/:id",
  requireAuth,
  requireRole(Role.SUPER_ADMIN),
  async (request: AuthenticatedRequest, response, next) => {
    try {
      const answerKeyId = getRouteParamId(request.params.id);
      const answerKey = await prisma.publishedAnswerKey.findUnique({
        where: { id: answerKeyId },
        include: { files: true },
      });
      if (!answerKey) {
        response.status(404).json({ error: "Cevap anahtarı bulunamadı." });
        return;
      }

      await prisma.publishedAnswerKey.delete({ where: { id: answerKey.id } });
      for (const file of answerKey.files) {
        try { if (fs.existsSync(file.storagePath)) fs.unlinkSync(file.storagePath); }
        catch (error) { console.error("Silinen kaydın dosyası temizlenemedi"); }
      }
      response.status(204).end();
    } catch (error) {
      next(error);
    }
  },
);

app.use("/api/zero-error-booklets",(_q,r)=>{r.status(404).json({error:"Sayfa bulunamadı."});});
app.use(memberActivityRouter);
app.use(searchHistoryRouter);
app.use(passwordRecoveryRouter);
app.use(memberRegistrationRouter);
app.use(emailPreferencesRouter);
app.use(securityRouter);
app.use(dealerRouter);
app.use(answerPdfRouter);
app.use(publisherLogoRouter);
app.use(systemRouter);
app.use(testCenterRouter);
app.use(contentRouter);
app.use(announcementRouter);
app.use(supportRouter);
app.use(googleRouter);
app.use(clientDiagnosticsRouter);
app.use(yksStudentRouter);
app.use(privacyRouter);
app.use("/api/admin/workspace",adminWorkspace);
app.use(panelNotificationsRouter);
app.use(temporaryRouter);
app.use(exportRouter);
app.use(auditMaintenanceRouter);
app.use(fmtShareRouter);
app.use('/api/yks',yksRouter);
app.use('/api/result-links',resultLinksRouter);
app.use('/api/roster-center',rosterCenterRouter);
app.use('/api/access-center',accessCenterRouter);
app.use('/api/student-study',studyNotesRouter);
app.use('/api/workspace-search',workspaceSearchRouter);
app.use('/api/report-workspace',reportWorkspaceRouter);
app.use("/api/optical", opticalRouter);
app.use("/api/public-results", publicResultsRouter);
app.use("/api", readerRouter);

app.use(
  (error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
    if(databaseUnavailable(error)){const requestId=diagnosticFailure(_request,response,error);response.setHeader('Retry-After','15');response.status(503).json({error:'Veritabanı hizmetine geçici olarak ulaşılamıyor. İşlem doğrulanamadı; yeniden denemeden önce kayıt durumunu kontrol edin.',code:'DATABASE_UNAVAILABLE',requestId});return;}
    if(error instanceof z.ZodError){response.status(400).json({error:"Gönderilen alanlar geçersiz. Formdaki seçimleri ve dosya biçimini kontrol edin.",code:"VALIDATION_ERROR"});return;}
    if(error instanceof SecurityError){response.status(error.status).json({error:error.message,code:error.code});return;}
    if(isTransactionConflict(error)){response.status(409).json({error:"Eşzamanlı işlem nedeniyle kayıt değişti. Önizlemeyi yenileyip tekrar deneyin."});return;}
    if(error instanceof Prisma.PrismaClientKnownRequestError&&error.code==="P2002"){response.status(409).json({error:"Bu kayıt zaten mevcut veya başka işlemle eşzamanlı oluşturuldu."});return;}
    if ((error as { type?: string })?.type === "entity.too.large") { response.status(413).json({ error: "İstek boyutu sınırı aşıldı. Daha küçük bir dosya veya kayıt grubu gönderin." }); return; }
    if (error instanceof multer.MulterError) {
      response.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({ error: error.code === "LIMIT_FILE_SIZE" ? "Dosya boyutu izin verilen sınırı aşıyor." : "Yüklenen dosya sayısını ve dosya alanlarını kontrol edin." });
      return;
    }
    response.locals.failureKind = error instanceof Prisma.PrismaClientKnownRequestError || error instanceof Prisma.PrismaClientInitializationError ? "DATABASE_ERROR" : /pdf/i.test(_request.route?.path ?? "") ? "PDF_ERROR" : "SERVER_ERROR";
    const requestId=diagnosticFailure(_request,response,error);
    response.status(500).json({ error: `İşlem sunucuda tamamlanamadı. Tekrar denemeden önce kayıt durumunu kontrol edin. Destek takip kodu: ${requestId}`,code:"INTERNAL_ERROR",requestId });
  },
);

const port = env.PORT ?? env.API_PORT;
if (require.main === module) {
  startDigitalExamExpiryWorker();
  app.listen(port, () => { console.info(`API ${port} portunda çalışıyor.`); });
}
