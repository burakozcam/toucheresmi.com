import {isYksOnlyLayout} from '../lib/yks-boundary';
import {mubaLayout} from "./muba-layout";
import { TXT_MAX_RECORDS, inspectTxt } from "./txt-limits";
import {readerFamily,recordLayout} from "./optical-readers";
import { opticalLayoutSchema, type OpticalLayout } from "./optical-core";
export type FmtCandidate={id:string;name:string;layout:unknown};
/** Content-only inference; never returns raw fields, filenames or student information. */
export function inferFmt(text:string,templates:FmtCandidate[]){
 const lines=text.replace(/^\uFEFF/,"").split(/\r\n|\n|\r/);while(lines.at(-1)==="")lines.pop();
 if(!lines.length||lines.length>TXT_MAX_RECORDS)return {confidence:"failed",message:"FMT tahmini başarısız. Lütfen şablonu manuel seçin.",candidates:[]};
 try{inspectTxt(text);}catch{return {confidence:"failed",message:"FMT tahmini başarısız. Lütfen şablonu manuel seçin.",candidates:[]};}
 const sample=lines; // At most 5,000 records: inspect every record, including the final one.
 const groups=new Map<string,{id:string;name:string;aliases:string[];layout:OpticalLayout}>();
 for(const t of templates){if(isYksOnlyLayout(t.layout))continue;const parsed=opticalLayoutSchema.safeParse(t.layout);if(!parsed.success)continue;const layout=parsed.data;
 const key=readerFamily(layout)?.id??JSON.stringify({width:layout.lineLength,
 fields:Object.entries(layout.fields).sort(([a],[b])=>a.localeCompare(b)).map(([name,f])=>[name,f!.start,f!.length]),
 lessons:[...layout.lessons].sort((a,b)=>a.start-b.start).map(l=>[l.name,l.start,l.length]),
 // "7108" and four adjacent one-character literals impose the same constraints.
 literals:(layout.literals??[]).flatMap(l=>l.text.split("").map((c,i)=>[l.start+i,c])).sort((a,b)=>Number(a[0])-Number(b[0])),
 });
 const existing=groups.get(key);if(existing){existing.aliases.push(t.id);
 // The three selectable Özdebir variants share one verified reader family. Do not
 // turn them into three competing, equally scored inference candidates.
 const exact=(l:OpticalLayout)=>!!l.literals?.length&&sample.every(line=>l.literals!.every(v=>line.slice(v.start-1,v.start-1+v.text.length)===v.text));
 if(readerFamily(layout)&&exact(layout)&&!exact(existing.layout)){existing.id=t.id;existing.name=t.name;existing.layout=layout;}
 }else groups.set(key,{...t,aliases:[t.id],layout});}
 const candidates=[...groups.values()].map(t=>{let valid=0,coverage=0,width=0,literals=0,structural=0,booklets=0;const family=readerFamily(t.layout);for(const line of sample){if(!line.trim())continue;if(line.length===t.layout.lineLength)width++;
 const record=recordLayout(t.layout,line,family??null),rowLayout=record?.layout??t.layout;
 const read=(f?:{start:number;length:number})=>f?line.slice(f.start-1,f.start-1+f.length).trim():"";
 const literalOk=(!family||!!record)&&(rowLayout.literals??[]).every(l=>line.slice(l.start-1,l.start-1+l.text.length)===l.text);if(literalOk)literals++;
 const f=rowLayout.fields,bookletOk=/^[A-D]$/i.test(read(f.booklet)||"A");if(bookletOk)booklets++;const muba=mubaLayout(rowLayout),mubaSignature=muba!=="206"||(/^[12]$/.test(read(f.session))&&/^[EK ]?$/i.test(read(f.gender))&&/^[AB]$/i.test(read(f.booklet))&&(!read(f.identity)||/^\d{11}$/.test(read(f.identity)))&&(!read(f.id)||/^\d{1,5}$/.test(read(f.id))));const structureOk=mubaSignature&&line.length===rowLayout.lineLength&&literalOk&&(!f.grade||!read(f.grade)||/^\d{1,2}$/.test(read(f.grade)))&&!/[\x00-\x1f\x7f\ufffd]/.test(line)&&read(f.name)&&(read(f.id)||read(f.identity)||(rowLayout.literals??[]).map(l=>l.text).join("")==="7108")&&rowLayout.lessons.every(l=>!/[^ABCDE* .-]/i.test(line.slice(l.start-1,l.start-1+l.length)));if(structureOk){structural++;if(bookletOk){valid++;coverage+=Math.min(line.length,rowLayout.lineLength)/Math.max(line.length,rowLayout.lineLength);}}}
 const score=coverage/sample.length;
 return {id:t.id,name:t.name,aliases:t.aliases,score,valid,structural,prefixCharacters:(t.layout.literals??[]).reduce((n,l)=>n+l.text.length,0),prefixEvidence:!!t.layout.literals?.length&&literals===sample.length&&structural===sample.length,sampled:sample.length,reasons:[`${sample.length} satırın tamamı incelendi; ${width} satır ${t.layout.lineLength} karakter uzunluğunda.`,`${valid} satırda ad, kimlik, kitapçık ve cevap konumları uyumlu.`,`${booklets} satırın kitapçık alanı geçerli; ${sample.length-booklets} satırda kitapçık kontrolü başarısız.`,...(t.layout.literals?.length?[`${literals} satırda FMT sabit kodu eşleşti.`]:[])]};}).sort((a,b)=>Number(b.prefixEvidence)-Number(a.prefixEvidence)||b.score-a.score);
 const best=candidates[0],uniquePrefix=!!best?.prefixEvidence&&!candidates.slice(1).some(c=>c.prefixEvidence),margin=(best?.score??0)-(candidates[1]?.score??0),confidence=best&&best.score===1&&(margin>=.15||(uniquePrefix&&best.prefixCharacters>=4))&&sample.length>=2?"strong":best&&((best.score>=.6&&margin>=.1)||uniquePrefix)?"possible":"failed";
 const label=best?(best.name.match(/(?:^|\D)(7108|8050)(?:\D|$)/)?.[1]??best.name):"";
 return {confidence,message:confidence==="strong"?`Tahmin edilen FMT: ${label}`:confidence==="possible"?`Olası FMT: ${label} — Lütfen kontrol edin.`:"FMT tahmini başarısız. Lütfen şablonu manuel seçin.",candidates:candidates.slice(0,3)};
}
