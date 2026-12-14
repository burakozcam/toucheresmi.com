import type {PdfPage,ReaderChoice,System,CardStudent} from '../model';
import {isOkulizyon,readOkulizyon} from './okulizyon';
import {isFernus,readFernus} from './fernus';
import {isAkbim,readAkbim} from './akbim';
export const readers={okulizyon:{detect:isOkulizyon,read:readOkulizyon},fernus:{detect:isFernus,read:readFernus},akbim:{detect:isAkbim,read:readAkbim}};
export function detectSystem(page:PdfPage):System|null{const matches=(Object.keys(readers) as System[]).filter(id=>readers[id].detect(page));return matches.length===1?matches[0]:null;}
export function readCard(page:PdfPage,file:string,choice:ReaderChoice='auto'):CardStudent{if(!page.items.some(i=>i.text.trim()))throw Error('Metin katmanı yok. Güvenilir yerel okuma yapılamıyor; OCR ile TXT üretilmedi.');const system=choice==='auto'?detectSystem(page):choice;if(!system)throw Error('Karne sistemi kesin algılanamadı. Okuyucuyu seçin; farklı bir karne varyantı da olabilir.');return readers[system].read(page,file);}
/** Never merge by name. Equal strong identities require equal metadata and answers. */
export function duplicateWarnings(students:CardStudent[]):Map<string,string>{const map=new Map<string,string>(),groups=new Map<string,CardStudent[]>();for(const s of students){const identity=s.identity||s.studentNo;if(!identity)continue;const key=JSON.stringify([s.publisher,s.examName,s.examDate,s.grade,s.schoolCode||s.school,identity]);const group=groups.get(key)??[];group.push(s);groups.set(key,group);}for(const group of groups.values())if(group.length>1){const equal=group.every(s=>JSON.stringify(s.lessons.map(l=>[l.name,l.answers,l.booklet]))===JSON.stringify(group[0].lessons.map(l=>[l.name,l.answers,l.booklet])));for(const s of group)map.set(s.id,equal?'Mükerrer öğrenci: bir kaydı listeden çıkarın.':'Aynı öğrenci kimliğinde çelişen cevaplar: otomatik birleştirilmedi.');}return map;}
/** A continuation page may join only on a strong identity, identical headers and disjoint lessons.
 * Repeated full cards and any overlap/conflict stay separate for explicit review/removal. */
export function combineStudentPages(students:CardStudent[]):CardStudent[]{
 const output:CardStudent[]=[];
 for(const student of students){const identity=student.identity||student.studentNo;const candidates=identity?output.filter(s=>(s.identity||s.studentNo)===identity&&s.name===student.name&&s.grade===student.grade&&s.branch===student.branch&&s.examName===student.examName&&s.school===student.school&&s.schoolCode===student.schoolCode&&s.system===student.system&&s.sourceFile===student.sourceFile&&s.lessons.length<6&&!s.lessons.some(a=>student.lessons.some(b=>b.name===a.name))):[];
  if(candidates.length!==1){output.push(student);continue;}
  const previous=candidates[0];previous.sourcePages.push(...student.sourcePages);previous.lessons.push(...student.lessons);previous.warnings=[...new Set([...previous.warnings,...student.warnings])];previous.errors=[...new Set([...previous.errors,...student.errors])].filter(e=>e!=='Altı dersin cevap tablosu tam okunamadı.');if(previous.lessons.length!==6)previous.errors.push('Altı dersin cevap tablosu tam okunamadı.');const books=new Set(previous.lessons.map(l=>l.booklet));previous.booklet=books.size===1?[...books][0]:'';if(books.size>1)previous.errors.push('Ders kitapçıkları farklı; 7108 tek kitapçık alanına aktarılamıyor.');
 }
 return output;
}
