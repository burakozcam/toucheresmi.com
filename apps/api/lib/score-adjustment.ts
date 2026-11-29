import reference from "./ozdebir-profile.json";
import {lessonIdentity} from "./evaluation-compatibility";
type Question={lesson:string;answer:string;weight:number|null;scoreBase?:number};
export function applyLgsProfile<T extends Question>(questions:T[]):T[]{
 if(!questions.length)throw Error("Önce sınavın sorularını yükleyin.");
 const weights:Record<string,number>=reference.weights;
 const unknown=[...new Set(questions.filter(q=>!weights[lessonIdentity(q.lesson)]).map(q=>q.lesson))];
 if(unknown.length)throw Error("LGS profiliyle eşleşmeyen dersler: "+unknown.join(", "));
 return questions.map(q=>({...q,weight:weights[lessonIdentity(q.lesson)],scoreBase:reference.base}));
}
export function calculate500<T extends Question>(questions:T[]):T[]{
 const count=questions.filter(q=>q.answer!=="X").length;
 if(!count)throw Error("Puanlanabilir soru yok. İptal sorular hesaba katılmaz.");
 const base=questions.find(q=>q.scoreBase!==undefined)?.scoreBase??0;
 if(!Number.isFinite(base)||base<0||base>=500)throw Error("Bu hesap için başlangıç puanı 0 ile 500 arasında olmalı ve 500’den küçük olmalı.");
 const weight=(500-base)/count;
 return questions.map(q=>({...q,weight,scoreBase:base}));
}
