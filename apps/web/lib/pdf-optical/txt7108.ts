import {duplicateWarnings} from './readers';
import layout from '../../../api/lib/layout-7108.json';
import {normalize,type CardStudent} from './model';
export const outputLayout=layout;
// Only the converter uses this projection. Source metadata and answer positions stay intact.
const cleanText=(value:string)=>value.normalize('NFC').replace(/[^\x20-\x7eÇĞİÖŞÜçğıöşüÂâÎîÛû]/g,' ').replace(/\s+/g,' ').trim();
export function outputFields(s:CardStudent){
 const f=layout.fields;
 const digits=(value:string,length:number)=>new RegExp(`^\\d{1,${length}}$`).test(value)?value:'';
 return {
  txtName:cleanText(s.txtName).slice(0,f.name.length).trimEnd(),
  txtSurname:cleanText(s.txtSurname).slice(0,f.surname.length).trimEnd(),
  schoolCode:s.schoolCode.length<=f.schoolCode.length&&cleanText(s.schoolCode)===s.schoolCode?s.schoolCode:'',studentNo:digits(s.studentNo,f.id.length),
  branch:cleanText(s.branch).length===1?cleanText(s.branch):'',
  identity:/^\d{11}$/.test(s.identity)?s.identity:'',gender:/^[EK]$/.test(s.gender)?s.gender:'',
 };
}
export function outputWarnings(s:CardStudent):string[]{
 const fields=outputFields(s),warnings=[...s.warnings];
 for(const [key,label]of [['txtName','TXT adı'],['txtSurname','TXT soyadı']] as const)if(fields[key]!==s[key])warnings.push(`${label}: 10 karaktere uygun kısaltılmış değer kullanılır; tam ad önizlemede korunur.`);
 for(const [key,label]of [['schoolCode','Kurum kodu'],['studentNo','Öğrenci no'],['branch','Şube'],['identity','TC'],['gender','Cinsiyet']] as const)if(s[key]&&!fields[key])warnings.push(`${label}: 7108 alanına uygun değil; kesilmeden boş bırakılır.`);
 return [...new Set(warnings)];
}
export function outputIssues(s:CardStudent):string[]{
 const errors=[...s.errors],fields=outputFields(s);
 if(!/^[5-8]$/.test(s.grade))errors.push('7108 ortaokul çıktısı için 5–8 sınıf seviyesi girin.');
 if(!/^[AB]$/.test(s.booklet))errors.push('A veya B kitapçığını doğrulayın.');
 if(!fields.txtName&&!fields.txtSurname&&!fields.studentNo&&!fields.identity)errors.push('Öğrenci bilgileri boş.');
 if(!s.examName.trim())errors.push('Sınav adı girin; farklı sınavlar birleştirilmedi.');
 const names=new Set<string>();
 for(const lesson of s.lessons){const field=layout.lessons.find(l=>l.name===lesson.name);if(!field||names.has(lesson.name)){errors.push('Dersler 7108 alanlarıyla benzersiz eşleşmiyor.');continue;}names.add(lesson.name);if(lesson.answers.length>field.length)errors.push(`${lesson.name}: ${lesson.answers.length} soru, 7108 kapasitesi ${field.length}; cevaplar kesilmedi.`);if(!lesson.answers.length)errors.push(`${lesson.name}: soru tablosu yok.`);if(lesson.answers.some(a=>!/^([ABCD*])?$/.test(a)))errors.push(`${lesson.name}: geçersiz cevap.`);if(lesson.booklet&&lesson.booklet!==s.booklet)errors.push(`${lesson.name}: kaynak kitapçık ile çıktı kitapçığı farklı.`);}
 if(names.size!==6)errors.push('7108 için altı dersin soru konumlarını doğrulayın.');return [...new Set(errors)];
}
export function groupKey(s:CardStudent){return JSON.stringify([s.exportGroup??s.sourceBatch??s.sourceFile,normalize(s.publisher),normalize(s.examName),s.grade,s.examDate,s.lessons.map(l=>[l.name,l.answers.length]).sort((a,b)=>String(a[0]).localeCompare(String(b[0])))]);}
export function student7108(s:CardStudent):string{const errors=outputIssues(s);if(errors.length)throw Error(errors.join(' '));const chars=Array<string>(layout.lineLength).fill(' ');const put=(f:{start:number;length:number},value:string)=>{if(value.length>f.length)throw Error('7108 alanı taştı.');chars.splice(f.start-1,f.length,...value.padEnd(f.length));};for(const l of layout.literals)put({start:l.start,length:l.text.length},l.text);const f=layout.fields,fields=outputFields(s);put(f.schoolCode,fields.schoolCode);put(f.id,fields.studentNo);put(f.name,fields.txtName);put(f.surname,fields.txtSurname);put(f.grade,s.grade);put(f.branch,fields.branch);put(f.identity,fields.identity);put(f.gender,fields.gender);put(f.booklet,s.booklet);for(const lesson of s.lessons)put(layout.lessons.find(l=>l.name===lesson.name)!,lesson.answers.map(a=>a||' ').join(''));const result=chars.join('');if(result.length!==171)throw Error('171 karakter doğrulaması başarısız.');return result;}
export function export7108(students:CardStudent[]):string{if(!students.length||students.length>5000)throw Error('Çıktı 1–5.000 öğrenci içermeli.');if(duplicateWarnings(students).size)throw Error('Mükerrer veya çelişen öğrenci kayıtlarını inceleyip listeden çıkarın.');if(new Set(students.map(groupKey)).size!==1)throw Error('Farklı sınav, sınıf, tarih veya soru yapıları tek TXT içinde birleştirilemez.');return students.map(student7108).join('\r\n')+'\r\n';}
