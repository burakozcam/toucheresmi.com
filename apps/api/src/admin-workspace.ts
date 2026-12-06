import {istanbulPeriod} from "../lib/academic-year";
import express from "express";
import { z } from "zod";
import { prisma } from "./db";
import { requireAuth, requireRole, type AuthenticatedRequest } from "./auth";

export const adminWorkspace = express.Router();
adminWorkspace.use(requireAuth, requireRole("SUPER_ADMIN"));
const noteFields = {id:true, title:true, body:true, updatedAt:true} as const;
const noteInput = z.object({title:z.string().trim().min(1).max(160),body:z.string().trim().min(1).max(20000)}).strict();

adminWorkspace.get("/notes", async (req:AuthenticatedRequest,res)=>{
  res.json(await prisma.adminNote.findMany({where:{ownerId:req.user!.id},select:noteFields,orderBy:[{updatedAt:"desc"},{id:"asc"}]}));
});
adminWorkspace.post("/notes", async (req:AuthenticatedRequest,res)=>{
  const data=noteInput.safeParse(req.body);
  if(!data.success){res.status(400).json({error:"Başlık (1–160 karakter) ve not metni (1–20.000 karakter) girin."});return;}
  res.status(201).json(await prisma.adminNote.create({data:{...data.data,ownerId:req.user!.id},select:noteFields}));
});
adminWorkspace.patch("/notes/:id", async (req:AuthenticatedRequest,res)=>{
  const data=noteInput.safeParse(req.body);
  if(!data.success){res.status(400).json({error:"Başlık (1–160 karakter) ve not metni (1–20.000 karakter) girin."});return;}
  const result=await prisma.adminNote.updateMany({where:{id:String(req.params.id),ownerId:req.user!.id},data:data.data});
  if(!result.count){res.status(404).json({error:"Not bulunamadı."});return;}
  res.json({saved:true});
});
adminWorkspace.delete("/notes/:id", async (req:AuthenticatedRequest,res)=>{
  const result=await prisma.adminNote.deleteMany({where:{id:String(req.params.id),ownerId:req.user!.id}});
  if(!result.count){res.status(404).json({error:"Not bulunamadı."});return;}
  res.json({deleted:true});
});

adminWorkspace.get("/exams",async (_req,res)=>{
  res.json(await prisma.publishedAnswerKey.findMany({select:{id:true,examName:true,grade:true,publisher:{select:{name:true}},opticalKey:{select:{id:true,active:true}},showInEvaluation:true},orderBy:{createdAt:"desc"}}));
});

adminWorkspace.get("/summary",async (req:AuthenticatedRequest,res)=>{
  const now=new Date(),period=istanbulPeriod(String(req.query.period),now),since=period.gte;
  const hasKey={OR:[{opticalKey:{isNot:null}},{files:{some:{category:"ANSWER_KEY" as const}}}]};
  const publicKey={...hasKey,published:true};
  const actor={select:{firstName:true,lastName:true,dealer:{select:{name:true}}}};
  const [support,members,unpublished,failures,exams,publications,txt,students,publication,receipt,evaluation,note,supportPeriod,membersPeriod,unpublishedPeriod,failuresTotal,examsTotal,publicationsTotal,txtTotal,unpublishedUnknown]=await Promise.all([
    prisma.supportTicket.count({where:{status:{not:"RESOLVED"}}}),
    prisma.registrationRequest.count({where:{status:"PENDING"}}),
    prisma.publishedAnswerKey.count({where:{...hasKey,published:false}}),
    prisma.systemEvent.count({where:{OR:[{kind:"FILE_OR_EXAM_ERROR"},{status:{gte:500}}],createdAt:period}}),
    prisma.publishedAnswerKey.count({where:{createdAt:period}}),
    prisma.publishedAnswerKey.count({where:{...publicKey,publishedAt:period}}),
    prisma.opticalTxtFile.count({where:{createdAt:period}}),
    prisma.$queryRaw<{count:number;total:number}[]>`SELECT
      COALESCE(SUM(n) FILTER (WHERE "createdAt" BETWEEN ${since} AND ${now}),0)::int AS count,
      COALESCE(SUM(n),0)::int AS total FROM (
       SELECT r."createdAt",CASE WHEN jsonb_typeof(doc->'data'->'students')='array' THEN jsonb_array_length(doc->'data'->'students') ELSE 0 END AS n
       FROM "OpticalResult" r CROSS JOIN LATERAL (SELECT CASE WHEN jsonb_typeof(r.snapshot)='string' AND pg_input_is_valid(r.snapshot #>> '{}','jsonb') THEN (r.snapshot #>> '{}')::jsonb ELSE r.snapshot END AS doc) d
       WHERE doc->>'deletedAt' IS NULL AND NOT EXISTS(SELECT 1 FROM "OpticalResult" n WHERE n."supersedesId"=r.id)
      ) counts`,
    prisma.publishedAnswerKey.findFirst({where:{...publicKey,publishedAt:{lte:now}},orderBy:{publishedAt:"desc"},select:{examName:true,publishedAt:true}}),
    prisma.answerKeyImportReceipt.findFirst({orderBy:{createdAt:"desc"},select:{publicationId:true,actorId:true,createdAt:true}}),
    prisma.$queryRaw<{title:string;time:Date;actor:string;school:string;resultId:string}[]>`SELECT COALESCE(p."examName", k.name) AS title,r."createdAt" AS time,s.name AS school,r.id AS "resultId",COALESCE(d.name,concat_ws(' ',u."firstName",u."lastName")) AS actor
      FROM "OpticalResult" r JOIN "School" s ON s.id=r."schoolId" JOIN "OpticalKey" k ON k.id=r."keyId" LEFT JOIN "PublishedAnswerKey" p ON p.id=k."publicationId"
      JOIN "User" u ON u.id=r."createdById" LEFT JOIN "Dealer" d ON d.id=u."dealerId"
      WHERE r.snapshot->>'deletedAt' IS NULL ORDER BY r."createdAt" DESC LIMIT 1`,
    prisma.adminNote.findFirst({where:{ownerId:req.user!.id},orderBy:{updatedAt:"desc"},select:{title:true}}),
    prisma.supportTicket.count({where:{status:{not:"RESOLVED"},pendingSince:period}}),
    prisma.registrationRequest.count({where:{status:"PENDING",pendingSince:period}}),
    prisma.publishedAnswerKey.count({where:{...hasKey,published:false,pendingSince:period}}),
    prisma.systemEvent.count({where:{OR:[{kind:"FILE_OR_EXAM_ERROR"},{status:{gte:500}}]}}),
    prisma.publishedAnswerKey.count(),
    prisma.publishedAnswerKey.count({where:publicKey}),
    prisma.opticalTxtFile.count(),
    prisma.publishedAnswerKey.count({where:{...hasKey,published:false,pendingSince:null}})
  ]);
  const [importExam,importActor]=receipt?await Promise.all([
    prisma.publishedAnswerKey.findUnique({where:{id:receipt.publicationId},select:{examName:true}}),
    prisma.user.findUnique({where:{id:receipt.actorId},...actor})
  ]):[null,null];
  const [inboxUnread,inboxTotal,matchIssues,lastRoster]=await Promise.all([prisma.contactMessage.count({where:{readAt:null}}),prisma.contactMessage.count(),prisma.portalMatchIssue.count(),prisma.auditLog.findFirst({where:{action:"STUDENT_ROSTER_IMPORT"},orderBy:{createdAt:"desc"},select:{summary:true,createdAt:true,targetId:true}})]);
  res.json({inbox:{unread:inboxUnread,total:inboxTotal},matchIssues,lastRoster,metrics:{
    support:{period:supportPeriod,total:support},members:{period:membersPeriod,total:members},unpublished:{period:unpublishedUnknown?null:unpublishedPeriod,total:unpublished},
    failures:{period:failures,total:failuresTotal},exams:{period:exams,total:examsTotal},publications:{period:publications,total:publicationsTotal},
    students:{period:students[0].count,total:students[0].total},txt:{period:txt,total:txtTotal}
  },pending:{support,members,unpublished,failures},counts:{exams,publications,students:students[0].count,txt},
    recent:{publication:publication&&{title:publication.examName,time:publication.publishedAt},
      bulk:receipt&&{title:importExam?.examName??"Sınav kaydı",time:receipt.createdAt,actor:importActor?.dealer?.name??(importActor&&[importActor.firstName,importActor.lastName].join(" "))},
      evaluation:evaluation[0]??null},
    lastNote:note?.title??null});
});
