import {standardHighSchool,type HighSchoolQuestion} from '../../api/lib/high-school-key';
import {systemYksFormats,academicRulesSchema} from '../../api/lib/yks-formats';
import {decodeAcademic,evaluateAcademic} from '../../api/lib/yks-academic';
import type {AcademicObservation} from '../../api/lib/academic-development';
/** Entirely generated examples. No production source, account or student record. */
export function demoYks(examType:'TYT'|'AYT'='TYT',attempt=10){
 const format=systemYksFormats[examType==='TYT'?0:1],questions:HighSchoolQuestion[]=[];
 for(const [test,lessons]of Object.entries(standardHighSchool[examType])){let testNumber=0;for(const [lesson,count]of Object.entries(lessons))for(let number=1;number<=count;number++)questions.push({booklet:'A',test,lesson,subLesson:'',number,testNumber:++testNumber,answer:'ABCDE'[(testNumber-1)%5] as HighSchoolQuestion['answer'],topic:'Sentetik örnek konu',outcomeCode:'DEMO.'+lesson+'.'+Math.ceil(number/5),outcomeName:'Sentetik örnek kazanım '+Math.ceil(number/5),alternative:false});}
 const binding=format.spec.profiles.find(p=>p.examType===examType)!;
 const rows=Array.from({length:24},(_,index)=>{
  const chars=Array(format.spec.width).fill(' '),put=(span:{start:number;length:number}|undefined,value:string)=>{if(span)chars.splice(span.start-1,span.length,...value.padEnd(span.length).slice(0,span.length));};
  for(const literal of format.spec.literals)put({start:literal.start,length:literal.text.length},literal.text);
  put(format.spec.fields.studentNo,String(index+1).padStart(5,'0'));put(format.spec.fields.name,'Demo Öğrenci '+String(index+1).padStart(2,'0'));put(format.spec.fields.grade,'12');put(format.spec.fields.branch,index<12?'A':'B');put(format.spec.fields.booklet,'A');put(format.spec.fields.session,binding.sessionValues[0]??'1');
  for(const q of questions){const test=binding.tests.find(t=>t.test===q.test)!;const blank=(q.testNumber+index)%13===0,wrong=(q.testNumber+index+attempt)%(5+Math.floor(attempt/3))===0;chars[format.spec.blocks[test.block].start+q.testNumber-2]=blank?' ':wrong?'ABCDE'[('ABCDE'.indexOf(q.answer)+1)%5]:q.answer;}
  return chars.join('');
 });
 const source=decodeAcademic(new TextEncoder().encode(rows.join('\r\n')),format,'utf-8'),key:any={metadata:{publisherName:'Demo Yayınları (sentetik)',examName:`${examType} Sentetik Deneme ${attempt}`,examType,gradeLevels:[12],examDate:`2026-12-${String(attempt+1).padStart(2,'0')}`,language:null},questions};
 const snapshot=evaluateAcademic(source,format,key,academicRulesSchema.parse({religion:'religion',multipleMark:'wrong',ackWarnings:true}));
 snapshot.students.forEach((s,i)=>{s.studentId='demo-student-'+i;});
 return {format,source,key,snapshot};
}
export function demoHistory(examType:'TYT'|'AYT'):AcademicObservation[]{return Array.from({length:10},(_,i)=>{const v=demoYks(examType,i+1);return {id:'demo-'+(i+1),name:v.key.metadata.examName,date:v.key.metadata.examDate,examType,student:v.snapshot.students[0]};});}
export const demoLgs=[['Türkçe',20],['Matematik',20],['Fen Bilimleri',20],['T.C. İnkılap Tarihi',10],['Din Kültürü',10],['İngilizce',10]].map(([name,count],i)=>{const capacity=Number(count),wrong=i%3+1,blank=i%2;return {name:String(name),capacity,correct:capacity-wrong-blank,wrong,blank,net:capacity-wrong-blank-wrong/3};});
