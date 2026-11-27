import profile from "../lib/ozdebir-profile.json";
import {lessonIdentity} from "../lib/evaluation-compatibility";
import type {OpticalQuestion} from "./optical-core";
import {selectExamProfile,fillMissingProfile,type ScoringProfile} from '../lib/score-profile-selection';
/** Applied only while creating a key. Existing keys require an explicit editor action. */
export function newExamProfile(questions:OpticalQuestion[],publisher:string,grade:number,selected:{base:number;weights:Record<string,number>;multipleMark?:string}=profile){
 if(grade!==8||publisher.toLocaleUpperCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^A-Z]/g,"")!=="OZDEBIR")return questions;
 if(questions.some(q=>q.weight!==null||q.scoreBase!==undefined))return questions;
 const weights:Record<string,number>=selected.weights;
 if(questions.some(q=>weights[lessonIdentity(q.lesson)]===undefined))return questions;
 return questions.map(q=>({...q,weight:weights[lessonIdentity(q.lesson)],scoreBase:selected.base,multipleMark:selected.multipleMark==="blank"?"blank" as const:"wrong" as const}));
}

export async function configuredNewExamProfile(questions:OpticalQuestion[],publisher:string,grade:number,examName=''){
 if(!questions.some(q=>q.weight===null))return questions;
 const {prisma}=await import("./db");
 const rows=await prisma.scoreProfile.findMany({where:{grade,active:true},orderBy:{updatedAt:'desc'}});
 const selected=selectExamProfile([...rows.map(p=>({...p,weights:p.weights as Record<string,number>})),profile],publisher,grade,questions,examName);
 return selected?fillMissingProfile(questions,selected):questions;
}

/** Batch defaults fill gaps only; supplied lesson coefficients and base are authoritative. */
export async function missingExamProfile(questions:OpticalQuestion[],publisher:string,grade:number,examName=''){
 if(!questions.some(q=>q.weight===null))return questions;
 const {prisma}=await import('./db');
 const rows=await prisma.scoreProfile.findMany({where:{grade,active:true},orderBy:{updatedAt:'desc'}});
 const selected=selectExamProfile([...rows.map(p=>({...p,weights:p.weights as Record<string,number>})),profile],publisher,grade,questions,examName);
 if(!selected)throw new Error('Katsayı: sınıf ve sınav türüne uygun yayınevi veya genel profil bulunamadı.');
 return fillMissingProfile(questions,selected as ScoringProfile);
}
