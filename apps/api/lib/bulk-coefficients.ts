import {applyLgsProfile,fillMissing500} from './score-adjustment';
import {examTypeFor,fillMissingProfile,selectExamProfile,type ScoringProfile} from './score-profile-selection';
type Question={lesson:string;answer:string;weight:number|null;scoreBase?:number;multipleMark?:'blank'|'wrong'};
export function completeBulkCoefficients<T extends Question>(questions:T[],options:{profile:string;fallback500:boolean;grade:number;name:string;publisher:string;profiles:ScoringProfile[]}){
 if(!questions.some(q=>q.answer!=='X'&&q.weight===null))return {questions,method:'existing' as const};
 let profileError='Uygun katsayı profili bulunamadı.';
 try{
  if(options.profile==='lgs'){
   if(options.grade!==8||examTypeFor(options.name,options.grade,questions)!=='LGS')throw Error('LGS profili bu sınıf veya sınav türüne uygun değil.');
   const lgs=applyLgsProfile(questions);
   const base=questions.find(q=>q.scoreBase!==undefined)?.scoreBase??lgs[0].scoreBase;
   return {questions:questions.map((q,i)=>({...q,weight:q.weight??lgs[i].weight,scoreBase:q.scoreBase??base})),method:'lgs' as const};
  }
  const profile=selectExamProfile(options.profiles,options.publisher,options.grade,questions,options.name);
  if(profile)return {questions:fillMissingProfile(questions,profile),method:'profile' as const};
 }catch(error){profileError=(error as Error).message;}
 if(options.fallback500)return {questions:fillMissing500(questions),method:'500' as const};
 throw Error(profileError+' Ayrıntılardan profil/katsayı seçin veya 500 Puana Göre Katsayı Hesapla işlemini kullanın.');
}
