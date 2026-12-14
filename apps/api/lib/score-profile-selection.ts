import {lessonIdentity} from './evaluation-compatibility';
import {locationKey} from './turkey-locations';
type Question={answer?:string;lesson:string;weight:number|null;scoreBase?:number;multipleMark?:'blank'|'wrong'};
export type ScoringProfile={name:string;publisher:string;grade:number;examType?:string;active?:boolean;examCode?:string;base:number;weights:Record<string,number>;multipleMark?:string};
const publisherKey=(value:string)=>locationKey(value).replace(/YAYINLARI|YAYINCILIK|YAYINEVI/g,'').trim();
export function examTypeFor(name:string,grade:number,questions:Question[]){
 const key=locationKey(name);
 for(const type of ['TYT','AYT','LGS','YDT','KPSS'])if(new RegExp(`\\b${type}\\b`).test(key))return type;
 const lessons=new Set(questions.map(q=>lessonIdentity(q.lesson)));
 if(grade===8&&lessons.size&&[...lessons].every(l=>['TURKCE','MATEMATIK','FEN','SOSYAL','DIN','INGILIZCE'].includes(l)))return 'LGS';
 return grade<=8?'MUFREDAT':'';
}
/** A general profile must explicitly identify a compatible exam type. */
export function selectExamProfile(profiles:ScoringProfile[],publisher:string,grade:number,questions:Question[],examName=''){
 const type=examTypeFor(examName,grade,questions),key=publisherKey(publisher);
 const known=new Set(questions.filter(q=>q.weight!==null).map(q=>lessonIdentity(q.lesson)));
 const missing=[...new Set(questions.filter(q=>q.weight===null).map(q=>lessonIdentity(q.lesson)))].filter(l=>!known.has(l));
 const eligible=profiles.filter(p=>p.active!==false&&(!(p.examCode??p.name.match(/\bO8126\b/i)?.[0])||new RegExp(`(?:^|[^A-Z0-9])${p.examCode??'O8126'}(?:$|[^A-Z0-9])`,'i').test(examName))&&p.grade===grade&&(!p.examType||p.examType===type)&&missing.every(l=>p.weights[l]>0));
 return eligible.find(p=>publisherKey(p.publisher)===key&&key!=='')??eligible.find(p=>{
  const identity=publisherKey(p.publisher),general=['','GENEL','GENERAL','TUM YAYINEVLERI',type].includes(identity);
  const declared=p.examType||(['LGS','TYT','AYT','YDT','KPSS','MUFREDAT'].find(t=>new RegExp(`\\b${t}\\b`).test(locationKey(p.name+' '+p.publisher)))??'');
  return general&&!!type&&declared===type;
 })??null;
}
export function fillMissingProfile<T extends Question>(questions:T[],selected:ScoringProfile):T[]{
 const base=questions.find(q=>q.scoreBase!==undefined)?.scoreBase??selected.base;
 const supplied=new Map<string,number>();
 for(const q of questions){const lesson=lessonIdentity(q.lesson);if(q.weight!==null&&!supplied.has(lesson))supplied.set(lesson,q.weight);}
 return questions.map(q=>{
  const own=supplied.get(lessonIdentity(q.lesson));
  const weight=q.weight??own??selected.weights[lessonIdentity(q.lesson)];
  if(!(weight>0))throw Error(`${q.lesson}: uygun katsayı yok; seçim gerekli.`);
  return {...q,weight,scoreBase:q.scoreBase??base,multipleMark:q.multipleMark??(selected.multipleMark==='blank'?'blank':'wrong')};
 });
}

/** General estimate for newly configured middle-school keys, never an official LGS score.
 * The denominator follows this exam's question count and grade coefficients. */
export function generalMiddleProfile<T extends Question>(questions:T[],grade:number):T[]{
 if(grade<5||grade>8)return questions;
 const coefficients=(q:T)=>grade===8&&['TURKCE','MATEMATIK','FEN'].includes(lessonIdentity(q.lesson))?4:1;
 const total=questions.reduce((n,q)=>n+(q.answer==='X'?0:coefficients(q)),0);
 if(!total)return questions;
 // Existing explicit weights/base are authoritative; fill only absent coefficients.
 if(questions.some(q=>q.weight!==null||q.scoreBase!==undefined))return questions;
 return questions.map(q=>({...q,weight:coefficients(q)*400/total,scoreBase:100}));
}
