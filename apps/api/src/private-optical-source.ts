import type {AuthenticatedRequest} from './auth';
import {prisma} from './db';
import {fmtAvailable} from './fmt-authoring';
import {systemEvaluationTemplates,systemEvaluationTemplate} from './evaluation-templates';
import {readerFamily} from './optical-readers';
import {redactOpticalBytes,type PrivacyLayout} from '../lib/optical-privacy';
import {SecurityError} from './security-errors';
export async function minimizeOpticalSource(bytes:Buffer,user:NonNullable<AuthenticatedRequest['user']>,templateId?:string){
 let layouts:PrivacyLayout[];
 if(templateId){
  const system=systemEvaluationTemplate(templateId);
  const saved=await prisma.opticalTemplate.findFirst({where:{id:templateId,...fmtAvailable(user)},select:{layout:true}});
  const layout=system?.layout??saved?.layout;
  if(!layout)throw new SecurityError(403,'FMT erişimi doğrulanamadı; dosya kaydedilmedi.');
  layouts=readerFamily(layout as any)?.records.map(r=>r.layout)??[layout as unknown as PrivacyLayout];
 }else layouts=systemEvaluationTemplates().map(t=>t.layout);
 try{return Buffer.from(redactOpticalBytes(bytes,layouts).bytes);}catch{throw new SecurityError(422,'Dosyanın gizlilik alanı güvenilir biçimde belirlenemedi. Doğru FMT seçin; kaynak dosya kaydedilmedi.');}
}
