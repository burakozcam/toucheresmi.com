import {canonicalJson} from "./canonical-json";
import {legacyOzdebirSingle} from "./ozdebir-layout";
import {previewFmt} from './fmt-preview';
import {TXT_MAX_RECORDS} from './txt-limits';
import type {OpticalData,OpticalLayout} from './optical-core';
export type UploadReview={acceptedRecords:number;rejectedRecords:number;files:Array<{index:number;name:string;accepted:number;rejected:Array<{line:number;reasons:string[]}>}>};
/** One chosen reader. Invalid rows are excluded only from the reviewed candidate, never switched. */
export function reviewOpticalUpload(files:Array<{name:string;text:string}>,layout:OpticalLayout){
 const review:UploadReview={acceptedRecords:0,rejectedRecords:0,files:[]},accepted:string[]=[],sourceLines:number[]=[],origins:Array<{file:string;fileIndex:number;line:number}>=[],rejected:Array<{line:number;file:string;fileIndex:number;fileLine:number;reason:string}>=[];
 let lineCount=0;
 for(const [fileIndex,file]of files.entries()){
  const lines=file.text.replace(/^\uFEFF/,'').split(/\r\n|\n|\r/);while(lines.at(-1)==='')lines.pop();
  const report={index:fileIndex,name:file.name,accepted:0,rejected:[] as UploadReview['files'][number]['rejected']};
  for(const [index,line]of lines.entries()){
   let row:{canSave:boolean;errors:string[]};
   try{row=previewFmt(line,layout);}catch(error){row={canSave:false,errors:[error instanceof Error?error.message:'TXT satırı okunamadı.']};}
   const old7108=layout.literals?.some(l=>l.start===1&&l.text==='7108')&&layout.fields.booklet.start!==51;
   if(old7108||canonicalJson(layout)===canonicalJson(legacyOzdebirSingle))row={canSave:false,errors:['Seçilen eski FMT yerleşimi doğrulanmış kitapçık/ders konumlarıyla uyumsuz. Doğru sistem FMT’sini açıkça seçip yeniden önizleyin.']};
   if(!row.canSave){const reasons=row.errors.map(message=>message.replace(/^Satır 1: /,''));report.rejected.push({line:index+1,reasons});rejected.push({line:lineCount+index+1,file:file.name,fileIndex,fileLine:index+1,reason:reasons.join(' ')});review.rejectedRecords++;}
   else{accepted.push(line);origins.push({file:file.name,fileIndex,line:index+1});sourceLines.push(lineCount+index+1);report.accepted++;review.acceptedRecords++;}
  }
  lineCount+=lines.length;review.files.push(report);
 }
 if(lineCount>TXT_MAX_RECORDS)throw Error('Bir yükleme grubunda en fazla 5.000 kayıt satırı desteklenir.');
 return {text:accepted.join('\n'),review,sourceLines,origins,lineCount,rejected};
}
export function restoreUploadSources(data:OpticalData,plan:ReturnType<typeof reviewOpticalUpload>){
 const original=(line:number)=>plan.sourceLines[line-1]??line;
 for(const student of data.students){student.sourceLines=student.sourceLines.map(original);for(const record of Object.values(student.sessions??{}))record.sourceLine=original(record.sourceLine);}
 if(data.diagnostics)data.diagnostics.rejectedLines=data.diagnostics.rejectedLines.map(row=>{
  const origin=plan.origins[row.line-1];if(origin){const file=plan.review.files.find(f=>f.index===origin.fileIndex)!;file.accepted--;file.rejected.push({line:origin.line,reasons:[row.reason]});plan.review.acceptedRecords--;plan.review.rejectedRecords++;}
  return {...row,line:original(row.line),file:origin?.file??'',fileIndex:origin?.fileIndex??-1,fileLine:origin?.line??row.line};
 }).concat(plan.rejected);
 data.warnings=data.warnings.map(message=>message.replace(/TXT satır (\d+)/g,(_,line)=>{const origin=plan.origins[Number(line)-1];return origin?`${origin.file} / satır ${origin.line}`:`TXT satır ${line}`;}));
 data.lineCount=plan.lineCount;
 data.warnings.push(...plan.rejected.map(row=>`${row.file} / satır ${row.fileLine}: ${row.reason}`));
 if(plan.review.rejectedRecords)data.status='completed_with_warnings';
 return data;
}
