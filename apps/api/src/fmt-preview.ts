import { TXT_MAX_RECORDS, inspectTxt } from "./txt-limits";
import {recordLayout,readerFamily} from "./optical-readers";
import { opticalLayoutSchema, type OpticalLayout } from "./optical-core";
export function previewFmt(txt:string,input:OpticalLayout){
 inspectTxt(txt);
  const layout=opticalLayoutSchema.parse(input),lines=txt.replace(/^\uFEFF/,"").split(/\r\n|\n|\r/);while(lines.at(-1)==="")lines.pop();
  if(!lines.length||lines.length>TXT_MAX_RECORDS)throw new Error("Örnek TXT 1–5.000 satır içermeli.");
  const errors:string[]=[],warnings:string[]=[],lengths=new Map<number,number>(),seen=new Set<string>();let errorCount=0;
  const fail=(message:string)=>{errorCount++;if(errors.length<30)errors.push(message);};
  const read=(line:string,f?:{start:number;length:number})=>f?line.slice(f.start-1,f.start-1+f.length).trim():"";
  for(const[lineIndex,line]of lines.entries()){
    const variant=recordLayout(layout,line),rowLayout=variant?.layout??layout;
    lengths.set(line.length,(lengths.get(line.length)??0)+1);const label=`Satır ${lineIndex+1}`;
    if(line.length!==rowLayout.lineLength){fail(`${label}: ${line.length} karakter var, FMT ${rowLayout.lineLength} bekliyor.`);continue;}
    for(const literal of rowLayout.literals??[])if(line.slice(literal.start-1,literal.start-1+literal.text.length)!==literal.text)fail(`${label}: ${literal.start}. konumdaki sabit metin eşleşmiyor.`);
    if(!read(line,rowLayout.fields.name))fail(`${label}: ad alanı boş.`);
    if(!read(line,rowLayout.fields.id))warnings.push(`${label}: öğrenci numarası boş; akademik değerlendirme yapılabilir, kimlik eşleştirmesi ayrı inceleme gerektirir.`);
    const no=read(line,rowLayout.fields.id),session=read(line,rowLayout.fields.session),identity=no||read(line,rowLayout.fields.identity),key=identity+'\0'+session;
    if(seen.has(key))warnings.push(`${label}: aynı numara ve oturum yeniden görülüyor; kayıtları inceleyin.`);seen.add(key);
    for(const [field,labelText] of [['surname','soyad'],['schoolCode','kurum kodu'],['session','oturum']] as const)if(rowLayout.fields[field]&&!read(line,rowLayout.fields[field]))warnings.push(`${label}: ${labelText} alanı boş; eşleştirme bilgilerini kontrol edin.`);
    const booklet=read(line,rowLayout.fields.booklet).toUpperCase();
    if(!booklet)warnings.push(`${label}: boş kitapçık varsayılan A kabul edildi.`);
    else if(!/^[A-D]$/.test(booklet))fail(`${label}: kitapçık A, B, C veya D olmalı.`);
    for(const lesson of rowLayout.lessons)if(/[^ABCDE* .-]/i.test(line.slice(lesson.start-1,lesson.start-1+lesson.length)))fail(`${label} / ${lesson.name}: cevap alanında geçersiz karakter var.`);
  }
  if(!layout.fields.grade)warnings.push("Sınıf alanı tanımlı değil; sınıf uyuşmazlığı kontrolü sınırlı kalır.");
  if(!layout.fields.branch)warnings.push("Şube alanı tanımlı değil; şube listeleri ayrılamaz.");
  return {canSave:errorCount===0,lineCount:lines.length,errorCount,errors,warnings:warnings.slice(0,30),warningCount:warnings.length,lengths:[...lengths].map(([length,count])=>({length,count})),rows:lines.slice(0,5).map((line,i)=>{const rowLayout=recordLayout(layout,line)?.layout??layout;return {line:i+1,fields:Object.fromEntries(Object.entries(rowLayout.fields).filter(([,f])=>f).map(([name,f])=>[name,name==="identity"?(read(line,f)?"•••••• (gizlendi)":""):read(line,f)])),lessons:rowLayout.lessons.map(l=>({name:l.name,answers:line.slice(l.start-1,l.start-1+l.length).replace(/ /g,"·")}))};})};
}
