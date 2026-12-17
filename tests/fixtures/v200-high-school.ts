import {highSchoolKeySchema,standardHighSchool,type HighSchoolKey,type HighSchoolQuestion} from '../../apps/api/lib/high-school-key';
/** Synthetic data only. No publisher's real answers or outcomes. */
export function syntheticHighSchool(kind:string,sequence=1):HighSchoolKey{
 const grade=Number(kind),examType=Number.isInteger(grade)?'LISE_GENEL':kind;
 const structure=standardHighSchool[examType]??{'Genel Deneme':{'Türk Dili ve Edebiyatı':grade+1,'Matematik':grade,'Fizik':3}};
 const questions:HighSchoolQuestion[]=[];
 for(const booklet of ['A','B'])for(const [test,lessons]of Object.entries(structure)){
  let testNumber=0;
  for(const [lesson,count]of Object.entries(lessons))for(let number=1;number<=count;number++)questions.push({booklet,test,lesson,subLesson:lesson==='Matematik'?(number>27?'Geometri':'Matematik'):lesson==='Felsefe Grubu'?(number<=4?'Psikoloji':number<=8?'Sosyoloji':'Mantık'):'',number,testNumber:++testNumber,answer:sequence===-1?'E':['E','X','H','A','B','C','D'][(number+(booklet==='B'?3:0))%7] as any,topic:`Sentetik konu ${booklet}`,outcomeCode:`S.${booklet}.${number}`,outcomeName:`Sentetik ${booklet} kazanımı ${booklet==='B'?count-number+1:number}`,alternative:false});
  const alternative=lessons['Din Kültürü']??0;
  for(let number=1;number<=alternative;number++)questions.push({booklet,test,lesson:'Alternatif Felsefe',subLesson:'',number,testNumber:++testNumber,answer:'E',topic:'Sentetik alternatif konu',outcomeCode:`ALT.${booklet}.${number}`,outcomeName:'Sentetik alternatif kazanım',alternative:true});
 }
 return highSchoolKeySchema.parse({metadata:{publisherName:'Sentetik Yayınları',examName:`Sentetik ${kind} Deneme ${sequence}`,examType,gradeLevels:examType==='LISE_GENEL'?[grade]:[11,12,13],examDate:'2026-12-17',language:examType==='YDT'?'İngilizce':null},questions});
}
