import data from './reference-anonymous.json';
import {highSchoolKeySchema,type HighSchoolQuestion} from '../../../apps/api/lib/high-school-key';
export function referenceTytKey(){
 const questions:HighSchoolQuestion[]=[];
 for(const booklet of ['A','B'] as const)for(const [block,answers]of Object.entries(data.keys[booklet])){
  const b=Number(block),test=['Türkçe','Sosyal Bilimler','Temel Matematik','Fen Bilimleri'][b];
  for(const [index,answer]of [...answers].entries()){
   const lesson=b===0?'Türkçe':b===1?['Tarih','Coğrafya','Felsefe','Din Kültürü'][Math.floor(index/5)]:b===2?'Matematik':index<7?'Fizik':index<14?'Kimya':'Biyoloji';
   const number=b===1?index%5+1:b===3?index-(index<7?0:index<14?7:14)+1:index+1;
   questions.push({booklet,test,lesson,subLesson:b===2?(index<30?'Matematik-1':'Geometri'):'',number,testNumber:index+1,answer:answer as any,topic:'',outcomeCode:'',outcomeName:'',alternative:false});
  }
 }
 return highSchoolKeySchema.parse({metadata:{publisherName:'Sentetik Referans',examName:'Anonim TYT Referans',examType:'TYT',gradeLevels:[12],examDate:null,language:null},questions});
}
