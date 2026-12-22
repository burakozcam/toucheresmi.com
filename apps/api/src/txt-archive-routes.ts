import express from "express";
import {inspectTxt} from "./txt-limits";
import {decodeOptical} from "./optical-core";
import multer from "multer";
import fs from "node:fs";
import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import type { AuthenticatedRequest } from "./auth";
import { RequestLimiter } from "./rate-limit";
import { archiveScope,archiveDto,archiveChecksum,archiveDirectory,archivePath,sealTxt,archiveName } from "./txt-archive";
import {originalTxtName,openTxt} from './txt-archive';
import {schoolScope,dealerPermission} from './dealer-policy';
import {minimizeOpticalSource} from './private-optical-source';
export const txtArchiveRouter=express.Router();
const ownerSelect={role:true,firstName:true,lastName:true,dealer:{select:{name:true}}} as const;
const wrap=(fn:(req:AuthenticatedRequest,res:express.Response)=>Promise<void>):express.RequestHandler=>async(req,res,next)=>{try{await fn(req as AuthenticatedRequest,res);}catch(error){if(error instanceof Prisma.PrismaClientKnownRequestError&&["P2021","P2022"].includes(error.code)){res.status(503).json({error:"TXT arşivi veritabanı güncellemesi eksik: 20261111010000_optical_txt_archive migration’ını uygulayın."});return;}next(error);}};
const upload=multer({storage:multer.memoryStorage(),limits:{files:10,fileSize:2*1024*1024,fields:1,fieldSize:100}});
txtArchiveRouter.get("/txt-files",wrap(async(req,res)=>{
 const paged=req.query.page==="1", after=req.query.before, id=req.query.beforeId;
 let boundary:Prisma.OpticalTxtFileWhereInput={};
 if(after!==undefined||id!==undefined){
   if(!paged||typeof after!=="string"||!Number.isFinite(Date.parse(after))||typeof id!=="string"||!id.length||id.length>100){res.status(400).json({error:"TXT sayfa konumu geçersiz."});return;}
   const createdAt=new Date(after);
   boundary={OR:[{createdAt:{lt:createdAt}},{createdAt,id:{lt:id}}]};
 }
 const rows=await prisma.opticalTxtFile.findMany({
   where:{deletedAt:null,...archiveScope(req.user!),...boundary},orderBy:[{createdAt:"desc"},{id:"desc"}],
   ...(paged?{take:11}:{}),select:{id:true,name:true,size:true,createdAt:true,evaluatedAt:true,resultId:true,storedName:true,createdBy:{select:ownerSelect}}
 });
 if(!paged){res.json(rows.map(archiveDto));return;}
 const items=rows.slice(0,10).map(row=>{let sourceAvailable=false;try{sourceAvailable=!!row.storedName&&fs.existsSync(archivePath(row.storedName));}catch{}return {...archiveDto(row),sourceAvailable};});
 res.json({items,next:rows.length>10?{before:rows[9].createdAt,beforeId:rows[9].id}:null});
}));
txtArchiveRouter.get('/txt-files/:id/download',wrap(async(req,res)=>{
 const row=await prisma.opticalTxtFile.findFirst({where:{id:String(req.params.id),deletedAt:null,...archiveScope(req.user!),AND:[{OR:[{resultId:null},{result:{school:schoolScope(req.user!)}}]},{uses:{every:{result:{school:schoolScope(req.user!)}}}}]}});
 if(!row){res.status(404).json({error:'TXT dosyası bulunamadı veya kurum erişiminiz yok.'});return;}
 await dealerPermission(req.user!,'canExport');
 let bytes:Buffer;
 try{bytes=openTxt(fs.readFileSync(archivePath(row.storedName)));if(bytes.length!==row.size||archiveChecksum(bytes)!==row.checksum)throw Error('integrity');}
 catch{res.status(410).json({error:'Bu kaydın özgün TXT kaynağı bulunamıyor veya bütünlüğü doğrulanamıyor. Ayrıştırılmış sonuçlardan dosya oluşturulmadı.'});return;}
 res.setHeader('Cache-Control','private, no-store');res.setHeader('Referrer-Policy','no-referrer');
 bytes=await minimizeOpticalSource(bytes,req.user!,typeof req.query.templateId==='string'?req.query.templateId:undefined);
 res.attachment(row.name).type('application/octet-stream').send(bytes);
}));
txtArchiveRouter.post("/txt-files",new RequestLimiter(30,10*60_000).middleware(),upload.array("files",10),wrap(async(req,res)=>{
 const files=(req.files??[]) as Express.Multer.File[];if(!files.length||files.some(f=>!f.buffer.length||!/\.txt$/i.test(f.originalname))){res.status(400).json({error:"1–10 adet, boş olmayan TXT dosyası seçin. Her dosya en fazla 2 MB olabilir."});return;}
 const templateId=typeof req.body?.templateId==='string'?req.body.templateId:undefined;
 for(const file of files){inspectTxt(decodeOptical(file.buffer));file.buffer=await minimizeOpticalSource(file.buffer,req.user!,templateId);file.size=file.buffer.length;}
 const paths:string[]=[];let committed=false;
 try{fs.mkdirSync(archiveDirectory(),{recursive:true,mode:0o700});
 const saved=await prisma.$transaction(async tx=>{await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"txt-upload:"+req.user!.id}))`;const rows=[];for(const file of files){const checksum=archiveChecksum(file.buffer);const previous=await tx.opticalTxtFile.findFirst({where:{createdById:req.user!.id,checksum,deletedAt:null},include:{createdBy:{select:ownerSelect}}});if(previous){rows.push(previous);continue;}const storedName=`${crypto.randomUUID()}.txt.enc`,target=archivePath(storedName);fs.writeFileSync(target,sealTxt(file.buffer),{mode:0o600,flag:"wx"});paths.push(target);rows.push(await tx.opticalTxtFile.create({data:{name:originalTxtName(file.originalname),storedName,size:file.buffer.length,checksum,createdById:req.user!.id},include:{createdBy:{select:ownerSelect}}}));}return rows;});committed=true;res.status(201).json(saved.map(archiveDto));
 }finally{if(!committed)for(const target of paths)fs.rmSync(target,{force:true});}
}));

txtArchiveRouter.delete("/txt-files/:id",wrap(async(req,res)=>{
 const removed=await prisma.opticalTxtFile.updateMany({where:{id:String(req.params.id),deletedAt:null,...archiveScope(req.user!)},data:{deletedAt:new Date()}});
 if(!removed.count){res.status(404).json({error:"TXT dosyası bulunamadı."});return;}
 res.json({deleted:true});
}));
