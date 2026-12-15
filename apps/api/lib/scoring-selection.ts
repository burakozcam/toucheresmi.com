import {lessonIdentity} from './evaluation-compatibility';
import {examTypeFor,type ScoringProfile} from './score-profile-selection';
export function decimalValue(value:string,min=0,max=500){
 const normalized=value.trim().replace(',','.');
 if(!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized))throw Error('Geçerli bir sayı girin; ondalık ayracı virgül veya nokta olabilir.');
 const number=Number(normalized);if(!Number.isFinite(number)||number<min||number>max)throw Error(`${min}–${max} aralığında bir sayı girin.`);return number;
}
/** Explicit selection checks grade/type/lesson coverage. Exam-code matching is for automatic defaults only. */
export function applySelectedProfile<T extends {lesson:string;weight:number|null;scoreBase?:number;multipleMark?:'blank'|'wrong'}>(questions:T[],profile:ScoringProfile&{id?:string},grade:number,name=''):T[]{
 if(!questions.length)throw Error('Önce soruları ekleyin.');
 if(grade&&profile.grade!==grade)throw Error(`Bu profil ${profile.grade}. sınıfa aittir.`);
 if(profile.examType&&profile.examType!==examTypeFor(name,grade,questions))throw Error('Profil sınav türüyle uyumlu değil.');
 if(!Number.isFinite(profile.base)||profile.base<0||profile.base>500)throw Error('Başlangıç puanı geçersiz.');
 return questions.map(q=>{const weight=profile.weights[lessonIdentity(q.lesson)];if(!Number.isFinite(weight)||weight<=0||weight>500)throw Error(`${q.lesson}: profilde geçerli katsayı bulunmuyor.`);return {...q,weight,scoreProfile:{id:profile.id??profile.name,name:profile.name,grade:profile.grade,source:profile.examCode?`${profile.publisher} / ${profile.examCode} referansı; açık seçim`:profile.publisher+' / açık kullanıcı seçimi'},scoreBase:profile.base,multipleMark:profile.multipleMark==='blank'?'blank':'wrong'};});
}
export function scoringOverview(questions:Array<{lesson:string;answer:string;weight:number|null;scoreBase?:number}>){
 const scored=questions.filter(q=>q.answer!=='X'),base=questions[0]?.scoreBase;
 const maximum=scored.some(q=>q.weight===null)?null:scored.reduce((n,q)=>n+q.weight!,0);
 return {base,maximum,fullScore:maximum===null?null:base!==undefined?Math.max(0,Math.min(500,base+maximum)):maximum>0?500:null,cancelled:questions.length-scored.length,lessons:[...new Set(questions.map(q=>q.lesson))]};
}

export function validateScoringScope(questions:Array<{scoreProfile?:{grade:number}}>,grade:number){if(questions.some(q=>q.scoreProfile&&q.scoreProfile.grade!==grade))throw Error('Seçilmiş katsayı profili sınavın sınıfıyla uyumlu değil. Profili yeniden seçin veya manuel katsayıları açıkça tanımlayın.');}
