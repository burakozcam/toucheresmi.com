import {acquireCpuLease} from './resource-admission';
import {monochromeReportPdf} from "./result-monochrome-pdf";
import {drawBrandLogo} from "./brand-logo";
const scoreText=(v:unknown)=>typeof v==="number"&&Number.isFinite(v)?v.toLocaleString("tr-TR",{minimumFractionDigits:3,maximumFractionDigits:3}):"Hesaplanmadı";
import {referenceReportPdf} from "./result-reference-pdf";
import {professionalReportPdf} from "./result-professional-pdf";
import { reportTemplate } from "../lib/report-templates";
import { designedReportPdf } from "./result-designed-pdf";
import { resultGrade } from "../lib/result-grade";
import path from "node:path";
import type { OpticalStudent } from "./optical-core";
const PDFDocument=require("pdfkit");
export type ReportView=any;
export type ReportOptions={kind:"cards"|"school"|"classes";order:"score"|"name";hideIdentity:boolean;branch?:string;grade?:string;templateId?:string;studentId?:string;studentIds?:string[];showGeneralParticipation?:boolean;showSchoolParticipation?:boolean;showSchoolComparison?:boolean;showSiteAddress?:boolean};
export function selectedStudents(view:ReportView,options:ReportOptions):OpticalStudent[]{
 if(options.studentId&&view.reportResources?.students){const s=view.reportResources.students.get(options.studentId);return s&&(!options.grade||resultGrade(s.branch)===options.grade)&&(!options.branch||s.branch===options.branch)?[s]:[];}
 const selected=options.studentIds?new Set(options.studentIds):null;
 const scores=new Map<string,number|null>(view.summary.map((row:any)=>[row.id,row.score]));
 return view.data.students.filter((s:OpticalStudent)=>(!options.grade||resultGrade(s.branch)===options.grade)&&(!options.branch||s.branch===options.branch)&&(!options.studentId||s.id===options.studentId)&&(!selected||selected.has(s.id))).sort((a:OpticalStudent,b:OpticalStudent)=>options.order==="name"?a.name.localeCompare(b.name,"tr"):((scores.get(b.id)??0)-(scores.get(a.id)??0)||a.name.localeCompare(b.name,"tr")));
}
const displayNo=(s:OpticalStudent,hide:boolean)=>hide&&/^\d{11}$/.test(s.studentNo??s.id)?"***********":(s.studentNo??s.id).startsWith("tc-")?"—":s.studentNo??s.id;
const n=(value:number|null)=>value===null?"Hesaplanmadı":new Intl.NumberFormat("tr-TR",{maximumFractionDigits:2}).format(value);
export async function reportPdf(view:ReportView,options:ReportOptions,admission?:{leaseHeld:boolean}):Promise<Buffer>{const release=admission?.leaseHeld?null:acquireCpuLease(view.schoolId??view.data.students[0]?.institutionId);try{return await renderReportPdf(view,options)}finally{release?.();}}
function renderReportPdf(view:ReportView,options:ReportOptions):Promise<Buffer>{
 const template=reportTemplate(options.kind,options.templateId);
 if(options.kind==="cards"&&template.id==="monochrome-table")return monochromeReportPdf(view,options);
 if(options.kind==="cards")return referenceReportPdf(view,{...options,templateId:template.id});
 if(["school-table"].includes(template.id))return professionalReportPdf(view,{...options,templateId:template.id});
 if(!template.id.startsWith("classic-"))return designedReportPdf(view,{...options,templateId:template.id});
 return new Promise((resolve,reject)=>{
 const doc=new PDFDocument({size:"A4",margin:36,autoFirstPage:false,info:{Title:view.keyName,Author:"Kurumsal Sınav"}}),chunks:Buffer[]=[];doc.on("data",(chunk:Buffer)=>chunks.push(chunk));doc.on("end",()=>resolve(Buffer.concat(chunks)));doc.on("error",reject);
 doc.registerFont("R",path.join(__dirname,"../assets/fonts/LiberationSans-Regular.ttf"));doc.registerFont("B",path.join(__dirname,"../assets/fonts/LiberationSans-Bold.ttf"));let y=0,pageTitle="";
 function page(title:string){pageTitle=title;doc.addPage();doc.rect(0,0,596,92).fill("#172b4d");drawBrandLogo(doc,36,18,28);doc.fillColor("#fff").font("B").fontSize(16).text("KURUMSAL SINAV",74,22);doc.font("R").fontSize(11).text(view.keyName,36,50,{width:520,height:30});doc.fillColor("#172b4d").font("B").fontSize(13).text(title,36,110,{width:520});y=110+doc.heightOfString(title,{width:520})+18;}
 function line(text:string,bold=false){doc.font(bold?"B":"R").fontSize(9);const h=doc.heightOfString(text,{width:520})+9;if(y+h>770){page(`${pageTitle.replace(/ · devam$/,"")} · devam`);doc.font(bold?"B":"R").fontSize(9);}doc.text(text,36,y,{width:520});y+=h;}
 const students=selectedStudents(view,options),summaries=new Map(view.summary.map((row:any)=>[row.id,row]));
 if(options.kind==="cards")for(const student of students){const result=summaries.get(student.id) as any,rank=view.rankings[student.id];page(student.name);line(`${view.schoolName} · ${student.branch} · Öğrenci No: ${displayNo(student,options.hideIdentity)}`);
   line(`Puan: ${scoreText(result.score)} / 500     Toplam net: ${n(result.net)}`,true);
   line(`Genel katılım: ${rank.generalCount} öğrenci · Genel sıra: ${rank.generalRank??"—"}`,true);line(`Kurum sırası: ${rank.schoolRank??"—"} / ${rank.schoolCount} · Sınıf sırası: ${rank.classRank??"—"} / ${rank.classCount}`);
   y+=6;line("DERS SONUÇLARI",true);for(const lesson of result.lessons)line(lesson.missing?`${lesson.lesson}: Oturum yok / değerlendirilmedi.`:`${lesson.lesson}    Doğru: ${lesson.correct}    Yanlış: ${lesson.wrong}    Boş: ${lesson.blank}    Net: ${n(lesson.net)}`);
   y+=8;line("KAZANIM ANALİZİ",true);const outcomes=new Map<string,{name:string;correct:number;wrong:number;blank:number;count:number}>();
   view.data.questions.forEach((q:any,i:number)=>{if(student.missingLessons?.includes(q.lesson)||q.answer==="X"||(!q.outcomeName&&!q.outcomeCode))return;const id=`${q.lesson}:${q.outcomeCode}:${q.outcomeName}`,o=outcomes.get(id)??{name:`${q.lesson} · ${q.outcomeCode??""} ${q.outcomeName??""}`,correct:0,wrong:0,blank:0,count:0};o.count++;if(q.answer==="H"||student.answers[i]===q.answer)o.correct++;else if(!student.answers[i]||student.answers[i]==="*"&&q.multipleMark==="blank")o.blank++;else o.wrong++;outcomes.set(id,o);});
   if(!outcomes.size)line("Bu sınavın cevap anahtarında kazanım bilgisi bulunmuyor.");for(const outcome of outcomes.values())line(`${outcome.name}\n${outcome.count} soru · ${outcome.correct} D / ${outcome.wrong} Y / ${outcome.blank} B · Başarı %${n(outcome.correct/outcome.count*100)}`);
   line("SORU CEVAPLARI (A kitapçığı sırası)",true);for(const lesson of result.lessons){if(lesson.missing){line(`${lesson.lesson}: Oturum yok / değerlendirilmedi.`);continue;}const answers=view.data.questions.flatMap((q:any,i:number)=>q.lesson===lesson.lesson?[`${q.number}: ${student.answers[i]||"-"}/${q.answer}`]:[]);line(`${lesson.lesson}  ${answers.join("  ")}`);}line("Genel sıralama, sistemde aynı sınav ve cevap anahtarıyla kaydedilmiş güncel sonuçları kapsar. Puan yerel deneme puanıdır; resmî LGS/YKS puanı değildir.");
 }else{
  const groups=options.kind==="classes"?[...new Set(students.map(s=>s.branch))].sort():[""];
  for(const group of groups){page(group?`${view.schoolName} · ${group} sınıf listesi`:`${view.schoolName} · Okul puan listesi`);line(`Genel katılım: ${view.generalCount} öğrenci · Kurum katılımı: ${view.data.students.length} öğrenci`);
   for(const student of students.filter(s=>!group||s.branch===group)){const r=summaries.get(student.id) as any,rank=view.rankings[student.id];line(`${student.name} · No ${displayNo(student,options.hideIdentity)} · ${student.branch}`,true);line(`Genel/Kurum/Sınıf: ${rank.generalRank??"—"}/${rank.schoolRank??"—"}/${rank.classRank??"—"} · Puan ${scoreText(r.score)} · Net ${n(r.net)}`);line(r.lessons.map((l:any)=>l.missing?`${l.lesson}: Oturum yok / değerlendirilmedi.`:`${l.lesson}: ${l.correct}D ${l.wrong}Y ${l.blank}B / ${n(l.net)} net`).join(" · "));}
  }
 }
 doc.end();
 });}
export function reportExcelRows(view:ReportView,options:ReportOptions){const summaries=new Map<string,any>(view.summary.map((row:any)=>[row.id,row]));reportTemplate(options.kind,options.templateId);return [["Kurum","Sınav","Öğrenci No","Ad Soyad","Sınıf",...(options.showGeneralParticipation!==false?["Genel Sıra","Genel Katılım","İl Sıra","İl Katılım","İlçe Sıra","İlçe Katılım"]:[]),...(options.showSchoolParticipation!==false?["Kurum Sıra","Kurum Katılım","Sınıf Sıra","Sınıf Katılım"]:[]),"Net","Puan",...view.data.questions.filter((q:any,i:number,a:any[])=>a.findIndex(x=>x.lesson===q.lesson)===i).flatMap((q:any)=>[`${q.lesson} D`,`${q.lesson} Y`,`${q.lesson} B`,`${q.lesson} Net`])],...selectedStudents(view,options).map(s=>{const r=summaries.get(s.id),rank=view.rankings[s.id];return[view.schoolName,view.keyName,displayNo(s,options.hideIdentity),s.name,s.branch,...(options.showGeneralParticipation!==false?[rank.generalRank,rank.generalCount,rank.cityRank??null,rank.cityCount??null,rank.districtRank??null,rank.districtCount??null]:[]),...(options.showSchoolParticipation!==false?[rank.schoolRank,rank.schoolCount,rank.classRank,rank.classCount]:[]),r.net,r.score,...r.lessons.flatMap((l:any)=>l.missing?[null,null,null,null]:[l.correct,l.wrong,l.blank,l.net])];})];}
