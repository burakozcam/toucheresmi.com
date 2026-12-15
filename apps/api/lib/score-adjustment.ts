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
 return questions.map(q=>({...q,weight,scoreBase:base,scoreProfile:undefined}));
}

/** Fill only missing scored questions; existing coefficients and base are authoritative. */
export function fillMissing500<T extends Question>(questions:T[]):T[]{
 const scored=questions.filter(q=>q.answer!=="X");
 if(!scored.length)throw Error("Puanlanabilir soru yok. İptal soruları kontrol edin.");
 const bases=[...new Set(questions.flatMap(q=>q.scoreBase===undefined?[]:[q.scoreBase]))];
 if(bases.length>1)throw Error("Başlangıç puanları çelişiyor. Ayrıntılarda tek başlangıç puanı belirleyin.");
 const base=bases[0]??0;
 if(!Number.isFinite(base)||base<0||base>=500)throw Error("Başlangıç puanı 0–500 aralığında, 500’den küçük olmalı.");
 const missing=scored.filter(q=>q.weight===null);
 const existing=scored.filter(q=>q.weight!==null);
 if(existing.some(q=>!Number.isFinite(q.weight)||q.weight!<=0))throw Error("Mevcut katsayı geçersiz. Ayrıntılarda düzeltin.");
 if(!missing.length)return questions;
 const remaining=500-base-existing.reduce((sum,q)=>sum+q.weight!,0);
 const weight=remaining/missing.length;
 if(!Number.isFinite(weight)||weight<=0||weight>500)throw Error("500 puandan kalan pay geçerli katsayı üretmiyor. Başlangıç puanını ve mevcut katsayıları kontrol edin.");
 return questions.map(q=>({...q,weight:q.answer!=="X"&&q.weight===null?weight:q.weight,scoreBase:q.scoreBase??base}));
}
