import {emptyStudent,finishStudent,lessonName,normalize,setName,verifyLesson,type PdfPage,type CardStudent} from '../model';
import {readOptionalIdentity,atRow,textIn,under,readSlots} from '../geometry';
export function isOkulizyon(p:PdfPage){const texts=p.items.map(i=>normalize(i.text));return texts.includes('SONUC BELGESI')&&texts.includes('SORU NO')&&texts.filter(t=>t==='CEVAP ANH.').length>=1;}
export function readOkulizyon(p:PdfPage,file:string):CardStudent{
 if(!isOkulizyon(p))throw Error('Okulizyon cevap tablosu yapısı doğrulanamadı.');
 const s=emptyStudent(p,'okulizyon',file),find=(value:string)=>p.items.find(i=>normalize(i.text)===value);
 const nameLabel=find('OGRENCI'),numberLabel=find('NUMARA'),gradeLabel=find('SINIF');if(!nameLabel||!numberLabel||!gradeLabel)throw Error('Öğrenci başlıkları eksik.');
 setName(s,under(p,nameLabel));s.studentNo=under(p,numberLabel);const header=under(p,gradeLabel).match(/^(\d{1,2})\s*[-/]\s*(.*)$/);if(header){s.grade=header[1];s.branch=header[2];}
 s.school=textIn(p,0,nameLabel.y-24,gradeLabel.x,nameLabel.y-5);s.examName=textIn(p,p.width*.49,15,p.width,46);
 const ruler=find('SORU NO')!,digits=atRow(p,ruler.y).find(i=>/^1234567890/.test(i.text));if(!digits)throw Error('Soru konum cetveli bulunamadı.');const pitch=digits.width/digits.text.length,start=digits.x;
 const keys=p.items.filter(i=>normalize(i.text)==='CEVAP ANH.').sort((a,b)=>a.y-b.y);
 for(const keyLabel of keys){const labels=p.items.filter(i=>i.x<start&&i.y<keyLabel.y-3&&i.y>keyLabel.y-20&&/Sözel|Sayısal/i.test(i.text));if(labels.length!==1)throw Error('Öğrenci cevap satırı ayrıştırılamadı.');const label=labels[0],name=lessonName(label.text.match(/\((.+)\)/)?.[1]??label.text);if(!name)throw Error('Desteklenmeyen ders.');
  const keyItems=atRow(p,keyLabel.y).filter(i=>i.x>=start-1&&i.x< p.width*.49&&/^[A-Da-dTt0-9* ]+$/.test(i.text));if(!keyItems.length)throw Error('Anahtar hücreleri bulunamadı.');const count=Math.round(Math.max(...keyItems.map(i=>i.x+i.width))-start)/pitch;const n=Math.round(count);if(Math.abs(n-count)>.2||n<1||n>100)throw Error('Soru kapasitesi belirlenemedi.');const booklet=atRow(p,keyLabel.y).find(i=>i.x>keyLabel.x+keyLabel.width&&i.x<start&&/^[ABCD]$/.test(i.text))?.text??'';
  const lesson={name,answers:readSlots(p,label.y,start,pitch,n),key:readSlots(p,keyLabel.y,start,pitch,n),booklet};
  const summary=p.items.find(i=>i.x<100&&i.y<ruler.y&&lessonName(i.text)===name);if(summary){const numbers=atRow(p,summary.y).filter(i=>i.x>90&&i.x<p.width*.49&&/^\d+(?:[,.]\d+)?$/.test(i.text)).map(i=>Number(i.text.replace(',','.')));if(numbers.length>=3)Object.assign(lesson,{correct:numbers[1],wrong:numbers[2],blank:numbers[0]-numbers[1]-numbers[2]});}
  s.lessons.push(lesson);verifyLesson(s,lesson);
 }
 s.identity=readOptionalIdentity(p);
 return finishStudent(s);
}
