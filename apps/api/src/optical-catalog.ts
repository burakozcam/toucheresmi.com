import type {KeyMetadata} from './optical-metadata';
import {safeWorkbookRead} from "./upload-security";
import fs from "node:fs";
import path from "node:path";
import { Prisma } from "@prisma/client";
import { opticalQuestionsSchema, type OpticalQuestion } from "./optical-core";

export const evaluationPublicationWhere: Prisma.PublishedAnswerKeyWhereInput = {
  educationLevel:'MIDDLE',
  showInEvaluation:true,
  files: { some: { category: "ANSWER_KEY" } },
};
export function evaluationQuestions(value: unknown): OpticalQuestion[] {
  const questions = opticalQuestionsSchema.parse(value);
  return questions;
}
// API production dependency; works without any web app directory.
const xlsx = () => require("xlsx") as {
  read(bytes: Buffer, options: object): {SheetNames: string[]; Sheets: Record<string, unknown>};
  utils: { sheet_to_json(sheet: unknown, options: object): unknown[][] };
};
export type ImportFormat="auto"|"f"|"o"|"standard";
export function inspectEvaluationExcel(filePath:string,format:ImportFormat="auto",allowInvalid=false){
  const lib=xlsx(),book=safeWorkbookRead(fs.readFileSync(filePath),{type:"buffer"});
  const {parseWorkbook}=require("../lib/optical-import");
  const sheets=book.SheetNames.map((name:string)=>({name,rows:lib.utils.sheet_to_json(book.Sheets[name],{header:1,defval:""})}));
  return parseWorkbook(sheets,format,{allowInvalid}) as {questions:OpticalQuestion[];format:string;issues:string[]};
}
export function readEvaluationExcel(filePath:string,format:ImportFormat="auto"):OpticalQuestion[]{return evaluationQuestions(inspectEvaluationExcel(filePath,format).questions);}
type FileInfo={category:string;storagePath:string;originalFileName:string};
export function prepareEvaluation(files:FileInfo[],enabled:boolean,previous:unknown,filesChanged:boolean,format:ImportFormat="auto"):OpticalQuestion[]|null {
  if(enabled && !files.some(f=>f.category==="ANSWER_KEY"))throw new Error("Ölçme değerlendirmede göstermek için cevap anahtarı dosyası gereklidir.");
  const candidates=[...files].sort((a,b)=>Number(b.category==="LEARNING_OUTCOMES")-Number(a.category==="LEARNING_OUTCOMES")).filter(f=>/\.(xlsx|xls)$/i.test(path.extname(f.originalFileName)));
  let problem:unknown;
  if(!filesChanged && previous){try{return evaluationQuestions(previous);}catch(e){problem=e;}}
  for(const file of candidates){try{return readEvaluationExcel(file.storagePath,format);}catch(e){problem=e;}}
  if(enabled||format==="f"||format==="o")throw new Error(problem instanceof Error?problem.message:"Ölçme değerlendirme için cevapları, A/B soru eşleştirmelerini ve kazanımları içeren Excel dosyasını kazanım alanına yükleyin.");
  return null;
}

/** Evaluation consent is independent of the public answer-key listing. */
export function evaluationExamChoice(publication:{id:string;examName:string;grade:number;publisher:{id:string;name:string};createdAt:Date;opticalKey:{id:string;questions?:unknown;penalty:number}|null},metadata?:KeyMetadata) {
  let questions:OpticalQuestion[]=[];
  if(!metadata)try{questions=evaluationQuestions(publication.opticalKey?.questions);}catch{}
  const count=metadata?(metadata.evaluationReady?metadata.questionCount:0):questions.length;
  return {id:publication.opticalKey?.id??`publication:${publication.id}`,publicationId:publication.id,
    name:publication.examName,publisher:publication.publisher,grade:publication.grade,createdAt:publication.createdAt,
    active:true,penalty:publication.opticalKey?.penalty??3,evaluationReady:count>0,
    evaluationIssue:count?null:"Bu sınavın cevap dosyası var; hesaplama için soru cevapları ve kitapçık eşleştirmesi henüz okunmamış. Cevap Anahtarları bölümünden anahtarı tamamlayın.",
    questionCount:count,lessonCounts:metadata?.lessonCounts??Object.fromEntries([...new Set(questions.map(q=>q.lesson))].map(name=>[name,questions.filter(q=>q.lesson===name).length])),
    booklets:metadata?.booklets??[...new Set(questions.flatMap(q=>Object.keys(q.positions)))].sort()};
}

/** Caller must authorize the selected institution first. No name-based scope. */
export const evaluationKeyWhere=(schoolId:string):Prisma.OpticalKeyWhereInput=>({OR:[{schoolId:null,publication:evaluationPublicationWhere},{schoolId,active:true,publicationId:null}]});
export function privateExamChoice(key:any,metadata?:KeyMetadata){const questions=metadata?[]:evaluationQuestions(key.questions);return {id:key.id,name:key.institutionTitle??key.name,grade:key.institutionGrade,publisher:null,penalty:key.penalty,active:key.active,createdAt:key.createdAt,questionCount:metadata?.questionCount??questions.length,evaluationReady:metadata?!!metadata.evaluationReady:true,lessonCounts:metadata?.lessonCounts??Object.fromEntries([...new Set(questions.map(q=>q.lesson))].map(lesson=>[lesson,questions.filter(q=>q.lesson===lesson).length])),booklets:metadata?.booklets??[...new Set(questions.flatMap(q=>Object.keys(q.positions)))].sort()};}
