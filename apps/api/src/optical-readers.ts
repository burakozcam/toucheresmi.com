import {lessonIdentity} from "../lib/evaluation-compatibility";
import type {OpticalLayout} from "./optical-core";
import {layoutOzdebirSingle,layoutOzdebirVerbal,layoutOzdebirNumeric} from "./ozdebir-layout";
/** Add verified publisher families here; discriminators have meaning only inside a family. */
export const readerFamilies=[{id:"ozdebir-middle",records:[
 {session:"single",label:"tek optik",layout:layoutOzdebirSingle},
 {session:"verbal",label:"sözel",layout:layoutOzdebirVerbal},
 {session:"numeric",label:"sayısal",layout:layoutOzdebirNumeric},
]}];
/** Labels, object order and alignment hints cannot disable a verified physical reader.
 * Identity/header positions, answer spans, subjects and discriminator must all agree. */
export function readerFamily(layout:OpticalLayout){
 const span=(f?:{start:number;length:number})=>f?`${f.start}:${f.length}`:'';
 return readerFamilies.find(f=>f.records.some(r=>{
  const expected=r.layout;
  if(layout.lineLength!==expected.lineLength)return false;
  if(Object.keys(expected.fields).some(k=>span(layout.fields[k as keyof typeof layout.fields])!==span(expected.fields[k as keyof typeof expected.fields])))return false;
  if(Object.keys(layout.fields).some(k=>span(layout.fields[k as keyof typeof layout.fields])!==span(expected.fields[k as keyof typeof expected.fields])))return false;
  if(layout.lessons.length!==expected.lessons.length||!expected.lessons.every(l=>layout.lessons.some(v=>v.start===l.start&&v.length<=l.length&&v.length>0&&lessonIdentity(v.name)===lessonIdentity(l.name))))return false;
  const chars=(l:OpticalLayout)=>(l.literals??[]).flatMap(v=>[...v.text].map((c,i)=>`${v.start+i}:${c}`)).sort().join('|');
  return chars(layout)===chars(expected);
 }));
}
export function recordLayout(layout:OpticalLayout,line:string,family:ReturnType<typeof readerFamily>|null=readerFamily(layout)){
 if(!family)return undefined;
 const marked=family.records.find(r=>(r.layout.literals??[]).every(l=>line.slice(l.start-1,l.start-1+l.text.length)===l.text));
 if(marked?.layout.lineLength===line.length)return marked;
 const byWidth=family.records.filter(r=>r.layout.lineLength===line.length&&reliableRecord(line,{...r.layout,literals:[]},"A"));
 if(byWidth.length===1)return {...byWidth[0],layout:{...byWidth[0].layout,literals:[]},warning:"Oturum belirteci satır uzunluğu ile çelişiyor; başlık ve cevap alanları doğrulanan kayıt düzeni kullanıldı."};
 return marked;
}
export function reliableRecord(line:string,layout:OpticalLayout,missingBooklet?:string){
 const read=(f?:{start:number;length:number})=>f?line.slice(f.start-1,f.start-1+f.length).trim():"";
 const f=layout.fields;
 return (layout.literals??[]).every(l=>line.slice(l.start-1,l.start-1+l.text.length)===l.text)&&
 !!read(f.name)&&!!(read(f.id)||read(f.identity))&&/^[A-D]$/i.test(read(f.booklet)||missingBooklet||"")&&
 (!f.grade||/^\d{1,2}$/.test(read(f.grade)))&&
 layout.lessons.some(l=>line.length>=l.start+l.length-1)&&
 layout.lessons.every(l=>!/[^ABCDE* .-]/i.test(line.slice(l.start-1,l.start-1+l.length)));
}
