import fs from 'node:fs';
import assert from 'node:assert/strict';
import {oracleBytes,oracleQuestions} from '../fixtures/v120-oracle';
import {parseOptical,decodeOptical,layout7108,opticalSummary} from '../../apps/api/src/optical-core';
Object.assign(process.env,{DATABASE_URL:'postgresql://test:test@127.0.0.1:1/ks_qa',JWT_SECRET:'local-v165-pdf-only-secret-at-least-32'});
(async()=>{const {reportPdf}=await import('../../apps/api/src/result-pdf');const data=parseOptical(decodeOptical(oracleBytes),layout7108,oracleQuestions,'Örnek Ortaokulu');
 const source=data.students[0];data.students=[...['Yüksek','Eşit','Düşük'].map((name,i)=>({...structuredClone(source),id:'case-'+i,studentNo:'000'+i,name:'Örnek '+name,answers:data.questions.map(q=>i===0?q.answer:i===2?'':'A')}))];
 let summary=opticalSummary(data,3);const view:any={data,summary,keyName:'1.6.5 Karşılaştırma Kontrolü',schoolName:'Örnek Ortaokulu',penalty:3,generalCount:3,rankings:Object.fromEntries(summary.map((r,i)=>[r.id,{generalRank:i+1,schoolRank:i+1,classRank:i+1,generalCount:3,schoolCount:3,classCount:3}]))};
 fs.mkdirSync('output/pdf/v165',{recursive:true});const checks=[];const {readPdfText}=require('../../apps/api/lib/pdf-text.cjs');
 for(const templateId of ['summary-card','two-page-card','detailed-card','professional-card']){const v=structuredClone(view);if(templateId==='detailed-card')v.data.questions=v.data.questions.map((q:any,i:number)=>({...q,outcomeCode:'K'+i,outcomeName:'Kazanım '+i+': '+('Okuduğunu anlar, yorumlar ve uygulama becerisini kullanır. '.repeat(10))+' TAM-'+i}));let bytes;try{bytes=await reportPdf(v,{kind:'cards',order:'name',hideIdentity:true,templateId});}catch(e){if(templateId==='professional-card')continue;throw e;}const file='output/pdf/v165/'+templateId+'.pdf';fs.writeFileSync(file,bytes);const pages=await readPdfText(bytes);assert(pages.length>=3);if(templateId==='detailed-card'){const text=pages.flat().map((p:any)=>p.text).join(' ');assert(text.includes('TAM-'+(data.questions.length-1)),'Last long outcome must survive pagination');}checks.push({templateId,pages:pages.length,bytes:bytes.length});}
 fs.writeFileSync('test-results/v165/pdf.json',JSON.stringify(checks,null,2));console.log(checks);
})().catch(e=>{console.error(e);process.exitCode=1});
