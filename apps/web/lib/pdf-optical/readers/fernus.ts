import {emptyStudent,finishStudent,lessonName,normalize,setName,verifyLesson,type PdfPage,type CardStudent} from '../model';
import {readOptionalIdentity,atRow,textIn} from '../geometry';
export function isFernus(p:PdfPage){const items=p.items;return items.some(i=>normalize(i.text)==='OGRENCI SINAV SONUC BELGESI')&&items.filter(i=>normalize(i.text)==='N').length>=1&&items.filter(i=>normalize(i.text)==='O').length>=1&&items.some(i=>/^Doğru:$/i.test(i.text));}
export function readFernus(p:PdfPage,file:string):CardStudent{
 if(!isFernus(p))throw Error('Fernus N / D / Ö soru tablosu yapısı doğrulanamadı.');
 const s=emptyStudent(p,'fernus',file),title=p.items.find(i=>normalize(i.text)==='OGRENCI SINAV SONUC BELGESI')!;
 s.examName=textIn(p,0,title.y+4,p.width*.6,title.y+18);
 const block=p.items.filter(i=>i.text.trim()&&i.x<p.width*.31&&i.y>title.y+25&&i.y<title.y+90).sort((a,b)=>a.y-b.y);
 const gradeRow=block.find(i=>/^\d{1,2}\s*\/\s*[^\s]*(?:\s*-\s*\d*)?$/.test(i.text));if(gradeRow){const parts=gradeRow.text.match(/^(\d{1,2})\s*\/\s*(\S*?)(?:\s*-\s*(\d*))?$/)!;s.grade=parts[1];s.branch=parts[2];s.studentNo=parts[3]??'';setName(s,block.filter(i=>i.y<gradeRow.y).at(-1)?.text??'',true);s.school=block.find(i=>i.y>gradeRow.y+4)?.text??'';}else s.errors.push('Öğrenci sınıf/şube/numara başlığı okunamadı.');
 const headers=p.items.filter(i=>normalize(i.text)==='N'&&i.x>p.width*.45).filter(i=>atRow(p,i.y).some(a=>normalize(a.text)==='D')&&atRow(p,i.y).some(a=>normalize(a.text)==='O')).sort((a,b)=>a.y-b.y);
 for(let h=0;h<headers.length;h++){const start=headers[h],row=atRow(p,start.y).filter(i=>i.x>=start.x-1),studentColumn=row.find(i=>normalize(i.text)==='O')!,keyColumn=row.find(i=>normalize(i.text)==='D')!;const course=row.find(i=>/\([ABCD]\)$/.test(i.text));if(!course)throw Error('Ders ve kitapçık başlığı yok.');const name=lessonName(course.text);if(!name)throw Error('7108 ile eşleşmeyen ders.');
  const value=(label:string)=>{const i=row.findIndex(v=>normalize(v.text)===label);return i>=0?Number(row[i+1]?.text.replace(',','.')):undefined;};const correct=value('DOGRU:'),wrong=value('YANLIS:'),blank=value('BOS:');// Numbered table rows define answer capacity; printed D/Y/B totals are advisory.
  const numbers=p.items.filter(i=>i.y>start.y+3&&i.y<(headers[h+1]?.y??p.height)&&Math.abs(i.x+i.width/2-(start.x+start.width/2))<5&&/^\d+$/.test(i.text));
  const n=Math.max(0,...numbers.map(i=>Number(i.text)));if(!Number.isInteger(n)||n<1||n>100)throw Error('Numaralı soru tablosu doğrulanamadı.');
  const answers=Array<string>(n).fill(''),key=Array<string>(n).fill(''),seen=new Set<number>();
  for(const number of numbers){const index=Number(number.text)-1;if(index<0||index>=n||seen.has(index))throw Error('Soru numaraları eksik, yinelenmiş veya tablo dışında.');seen.add(index);const cells=atRow(p,number.y,1.5),cell=(x:number)=>cells.filter(i=>Math.abs(i.x+i.width/2-x)<3);const a=cell(studentColumn.x+studentColumn.width/2),k=cell(keyColumn.x+keyColumn.width/2);if(a.length>1||k.length!==1)throw Error('Cevap sütunları çakışıyor.');if(!a.length&&cells.some(i=>i.x>keyColumn.x+6&&i.x<start.x+40&&/^[A-Da-d*]$/.test(i.text)))throw Error('Öğrenci cevap sütunu hizalanmıyor.');const answer=a[0]?.text??'';if(!/^[ABCDabcd*]?$/.test(answer))throw Error('Anlamı doğrulanmamış öğrenci işareti.');answers[index]=answer.toUpperCase();key[index]=k[0].text.toUpperCase();}
  if(seen.size!==n)throw Error('Eksik soru satırı; cevap kaydırılarak tamamlanmadı.');const lesson={name,answers,key,booklet:course.text.match(/\(([ABCD])\)$/)![1],correct,wrong,blank,net:value('NET:')};s.lessons.push(lesson);verifyLesson(s,lesson);
 }
 s.identity=readOptionalIdentity(p);
 return finishStudent(s);
}
