import {isYksOnlyLayout} from '../lib/yks-boundary';
import {inspectFmtCoordinates,verificationSchema,checkFmtProof} from './fmt-verification';
import { z } from "zod";
import { analyzeFmt,fmtFieldKey,normalizeFmtLabel } from "./fmt-analyze";
import { decodeOptical, opticalLayoutSchema } from "./optical-core";
import type { AuthenticatedRequest } from "./auth";
import { SecurityError } from "./security-errors";

export function fmtScope(user:NonNullable<AuthenticatedRequest["user"]>){
  if(user.role==="SUPER_ADMIN")return {};
  if(user.role==="SCHOOL_ADMIN")return {OR:[{ownerDealerId:null,ownerSchoolId:null},{ownerSchoolId:user.schoolId!}]};
  if(!user.dealerId)throw new SecurityError(403,"Bayi hesabı gerekli.");
  return {ownerSchoolId:null,OR:[{ownerDealerId:null},{ownerDealerId:user.dealerId}]};
}

export const sourceInput=z.object({kind:z.enum(["fmt","bldm"]),bytes:z.string().min(4).max(88000).regex(/^[A-Za-z0-9+/]+={0,2}$/)}).strict().refine(v=>Buffer.from(v.bytes,"base64").length<=65536,"FMT/BLDM en fazla 64 KB olabilir.");
export function inspectAuthoringSource(source:z.infer<typeof sourceInput>){
  const original=decodeOptical(Buffer.from(source.bytes,"base64"));
  const report=analyzeFmt(original);
  const candidates:Record<string,Array<{sourceLine:number;coordinates:string;name:string;start:number;length:number;values:string}>>={};
  const layout=structuredClone(report.layout), warnings:string[]=[];
  const lessons=report.mappings.flatMap(mapping=>{
    const key=mapping.target.startsWith("field:")?mapping.target.slice(6):mapping.target==="literal"?undefined:fmtFieldKey(mapping.sourceName);
    if(key){
      (candidates[key]??=[]).push({name:mapping.sourceName,start:mapping.start,length:mapping.length,values:mapping.values,sourceLine:mapping.sourceLine,coordinates:mapping.coordinates});
      return [];
    }
    if(mapping.target.startsWith("lesson:")){
      const verified=layout.lessons.find(row=>row.start===mapping.start);
      if(verified&&normalizeFmtLabel(verified.name)!==normalizeFmtLabel(mapping.sourceName))warnings.push(`${mapping.sourceName} · Mevcut okuyucu bu konumu ${verified.name} olarak yorumluyor. Ders adını ve TXT örneğini kontrol edin.`);
      const name=verified?.name??(/[ÝýÞþÐð]/.test(mapping.sourceName)?mapping.target.slice("lesson:".length):mapping.sourceName);
      return [{name,start:mapping.start,length:verified?.length??mapping.length}];
    }
    if(mapping.target==="ignore")warnings.push(`${mapping.sourceName} · Alan tanınamadı (TXT konumu ${mapping.start}).`);
    return [];
  });
  for(const [key,items] of Object.entries(candidates)){
    if(items.length>1)delete layout.fields[key as keyof typeof layout.fields];
  }
  layout.lessons=lessons;
  return {kind:source.kind,originalFmt:original,layout,candidates,warnings:[...warnings,...report.issues,...report.warnings]};
}

export const authoredInput=z.object({
  name:z.string().trim().min(2).max(110),grade:z.number().int().min(1).max(12).nullable(),layout:opticalLayoutSchema,
  source:sourceInput.nullable(),choices:z.record(z.string(),z.number().int().nonnegative()),confirmed:z.literal(true),verification:verificationSchema.optional(),
});
export function authoredMetadata(input:z.infer<typeof authoredInput>,userId?:string){
  if(isYksOnlyLayout(input.layout))throw new Error('Optik 129 yalnız YKS / Lise içindir.');
  const original=input.source?decodeOptical(Buffer.from(input.source.bytes,"base64")):"";
  if(input.verification&&(!userId||!checkFmtProof(userId,original,input.layout,input.verification)))throw new Error("TXT test kanıtı bu şablonla eşleşmiyor. Testi yeniden çalıştırın.");
  const tested={testedWithTxt:!!input.verification,...(input.verification?{testedAt:new Date().toISOString(),testProof:input.verification.token}: {})};
  if(!input.source)return {kind:"manual",userConfirmed:true,...tested};
  const coordinates=inspectFmtCoordinates(original,input.layout);if(!coordinates.valid)throw new Error(coordinates.errors.join(" "));
  const {candidates}=inspectAuthoringSource(input.source);
  for(const [key,options] of Object.entries(candidates)){
    if(options.length>1&&(!options[input.choices[key]]||!input.layout.fields[key as keyof typeof input.layout.fields]))
      throw new Error(`${options[0].name} için kaynak satırı seçin.`);
  }
  return {kind:input.source.kind,userConfirmed:true,...tested,choices:input.choices,bookletValues:candidates.booklet?.[input.choices.booklet??0]?.values??""};
}

export const fmtAvailable=(user:NonNullable<AuthenticatedRequest['user']>)=>user.role==='SCHOOL_ADMIN'?{AND:[fmtScope(user),{OR:[{ownerSchoolId:null,active:true},{ownerSchoolId:user.schoolId!,institutionEnabled:true}]}]}:{active:true,...fmtScope(user)};
export const presentFmt=<T extends {active:boolean;ownerSchoolId?:string|null;institutionEnabled?:boolean}>(row:T):T=>row.ownerSchoolId?{...row,active:!!row.institutionEnabled}:row;
