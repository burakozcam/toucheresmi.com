import { z } from "zod";
import { analyzeFmt,fmtFieldKey } from "./fmt-analyze";
import { decodeOptical, opticalLayoutSchema } from "./optical-core";
import type { AuthenticatedRequest } from "./auth";
import { SecurityError } from "./security-errors";

export function fmtScope(user:NonNullable<AuthenticatedRequest["user"]>){
  if(user.role==="SUPER_ADMIN")return {};
  if(!user.dealerId)throw new SecurityError(403,"Bayi hesabı gerekli.");
  return {OR:[{ownerDealerId:null},{ownerDealerId:user.dealerId}]};
}

export const sourceInput=z.object({kind:z.enum(["fmt","bldm"]),bytes:z.string().min(4).max(88000).regex(/^[A-Za-z0-9+/]+={0,2}$/)});
const normalize=(label:string)=>label.toLocaleUpperCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^A-Z0-9]/g,"");
export function inspectAuthoringSource(source:z.infer<typeof sourceInput>){
  const original=decodeOptical(Buffer.from(source.bytes,"base64"));
  const report=analyzeFmt(original), lines=original.trim().split(/\r\n|\r|\n/).filter(line=>line.trim()).slice(1);
  const candidates:Record<string,Array<{name:string;start:number;length:number;values:string}>>={};
  const layout=structuredClone(report.layout), warnings:string[]=[];
  const lessons=report.mappings.flatMap((mapping,index)=>{
    const parts=lines[index].split("="), key=fmtFieldKey(mapping.sourceName);
    if(key){
      (candidates[key]??=[]).push({name:mapping.sourceName,start:mapping.start,length:mapping.length,values:parts[6].trim()});
      return [];
    }
    if(mapping.target.startsWith("lesson:")){
      const verified=layout.lessons.find(row=>row.start===mapping.start);
      if(verified&&normalize(verified.name)!==normalize(mapping.sourceName))warnings.push(`${mapping.sourceName} · Mevcut okuyucu bu konumu ${verified.name} olarak yorumluyor. Ders adını ve TXT örneğini kontrol edin.`);
      return [{name:mapping.sourceName,start:mapping.start,length:verified?.length??mapping.length}];
    }
    if(mapping.target==="ignore")warnings.push(`${mapping.sourceName} · Alan tanınamadı (TXT konumu ${mapping.start}).`);
    return [];
  });
  for(const [key,items] of Object.entries(candidates)){
    if(items.length>1)delete layout.fields[key as keyof typeof layout.fields];
  }
  layout.lessons=lessons;
  return {kind:source.kind,layout,candidates,warnings:[...warnings,...report.issues]};
}

export const authoredInput=z.object({
  name:z.string().trim().min(2).max(110),grade:z.number().int().min(1).max(12).nullable(),layout:opticalLayoutSchema,
  source:sourceInput.nullable(),choices:z.record(z.string(),z.number().int().nonnegative()),confirmed:z.literal(true),
});
export function authoredMetadata(input:z.infer<typeof authoredInput>){
  if(!input.source)return {kind:"manual",userConfirmed:true};
  const {candidates}=inspectAuthoringSource(input.source);
  for(const [key,options] of Object.entries(candidates)){
    if(options.length>1&&(!options[input.choices[key]]||!input.layout.fields[key as keyof typeof input.layout.fields]))
      throw new Error(`${options[0].name} için kaynak satırı seçin.`);
  }
  return {kind:input.source.kind,userConfirmed:true,choices:input.choices,bookletValues:candidates.booklet?.[input.choices.booklet??0]?.values??""};
}
