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
  const now=new Date(), days=req.query.period==="week"?7:1;
  const localDate=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Istanbul"}).format(now);
  const since=new Date(Date.parse(localDate+"T00:00:00+03:00")-(days-1)*86400000);
  const period={gte:since,lte:now};
  const hasKey={OR:[{opticalKey:{isNot:null}},{files:{some:{category:"ANSWER_KEY" as const}}}]};
  const publicKey={...hasKey,published:true};
  const actor={select:{firstName:true,lastName:true,dealer:{select:{name:true}}}};
  const [support,members,unpublished,failures,exams,publications,txt,students,publication,receipt,evaluation,note]=await Promise.all([
    prisma.supportTicket.count({where:{status:{not:"RESOLVED"}}}),
    prisma.registrationRequest.count({where:{status:"PENDING"}}),
    prisma.publishedAnswerKey.count({where:{...hasKey,published:false}}),
    prisma.systemEvent.count({where:{OR:[{kind:"FILE_OR_EXAM_ERROR"},{status:{gte:500}}],createdAt:{gte:new Date(+now-86400000)}}}),
    prisma.publishedAnswerKey.count({where:{createdAt:period}}),
    prisma.publishedAnswerKey.count({where:{...publicKey,publishedAt:period}}),
    prisma.opticalTxtFile.count({where:{createdAt:period}}),
    prisma.$queryRaw<{count:number}[]>`SELECT COALESCE(SUM(CASE WHEN jsonb_typeof(snapshot->'data'->'students')='array' THEN jsonb_array_length(snapshot->'data'->'students') ELSE 0 END),0)::int AS count FROM "OpticalResult" WHERE "createdAt" BETWEEN ${since} AND ${now} AND snapshot->>'deletedAt' IS NULL AND NOT EXISTS (SELECT 1 FROM "OpticalResult" newer WHERE newer."supersedesId"="OpticalResult".id)`,
    prisma.publishedAnswerKey.findFirst({where:{...publicKey,publishedAt:{lte:now}},orderBy:{publishedAt:"desc"},select:{examName:true,publishedAt:true}}),
    prisma.answerKeyImportReceipt.findFirst({orderBy:{createdAt:"desc"},select:{publicationId:true,actorId:true,createdAt:true}}),
    prisma.$queryRaw<{title:string;time:Date;actor:string}[]>`SELECT COALESCE(p."examName", k.name) AS title,r."createdAt" AS time,COALESCE(d.name,concat_ws(' ',u."firstName",u."lastName")) AS actor
      FROM "OpticalResult" r JOIN "OpticalKey" k ON k.id=r."keyId" LEFT JOIN "PublishedAnswerKey" p ON p.id=k."publicationId"
      JOIN "User" u ON u.id=r."createdById" LEFT JOIN "Dealer" d ON d.id=u."dealerId"
      WHERE r.snapshot->>'deletedAt' IS NULL ORDER BY r."createdAt" DESC LIMIT 1`,
    prisma.adminNote.findFirst({where:{ownerId:req.user!.id},orderBy:{updatedAt:"desc"},select:{title:true}})
  ]);
  const [importExam,importActor]=receipt?await Promise.all([
    prisma.publishedAnswerKey.findUnique({where:{id:receipt.publicationId},select:{examName:true}}),
    prisma.user.findUnique({where:{id:receipt.actorId},...actor})
  ]):[null,null];
  res.json({pending:{support,members,unpublished,failures},counts:{exams,publications,students:students[0].count,txt},
    recent:{publication:publication&&{title:publication.examName,time:publication.publishedAt},
      bulk:receipt&&{title:importExam?.examName??"Sınav kaydı",time:receipt.createdAt,actor:importActor?.dealer?.name??(importActor&&[importActor.firstName,importActor.lastName].join(" "))},
      evaluation:evaluation[0]??null},
    lastNote:note?.title??null});
});
