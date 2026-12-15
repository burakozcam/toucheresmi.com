import {generalMiddleProfile} from '../lib/score-profile-selection';
import type {Snapshot} from './optical-review';
/** Read the historical snapshot, never the current key. Refuse details if its stored summary disagrees. */
export function scoreDetails(snapshot:Snapshot,studentId:string,revision:number|null){
 const student=snapshot.data.students.find(s=>s.id===studentId),stored=snapshot.summary.find(s=>s.id===studentId);
 if(!student||!stored)throw Error('Öğrenci sonucu bulunamadı.');
 if(!snapshot.data.questions?.length)return {available:false,reason:'Eski revizyonda kullanılan soru ve katsayı bilgisi yok.',revision};
 const questions=generalMiddleProfile(snapshot.data.questions,snapshot.data.generalScoreGrade??0);
 const lessons=stored.lessons.map(row=>{
  const rows=questions.map((q,i)=>({q,i})).filter(({q})=>q.lesson===row.lesson);
  const contributions=rows.map(({q,i})=>{const missing=student.missingLessons?.includes(q.lesson),cancelled=q.answer==='X',answer=student.answers[i];
   const value=missing||cancelled?null:q.answer==='H'||answer===q.answer?1:!answer||answer==='*'&&q.multipleMark==='blank'?0:snapshot.penalty?-1/snapshot.penalty:0;
   return {number:q.number,weight:q.weight,cancelled,missing:!!missing,contribution:value===null||q.weight===null?null:value*q.weight};});
  return {...row,coefficients:[...new Set(rows.map(({q})=>q.weight))],contributions};
 });
 const agrees=lessons.every(row=>row.weighted===null||Math.abs(row.contributions.reduce((n,q)=>n+(q.contribution??0),0)-row.weighted)<1e-7);
 if(!agrees)return {available:false,reason:'Eski revizyonun katsayılarıyla kayıtlı katkılar uyuşmuyor. Güncel katsayılar geçmişe uygulanmadı.',revision};
 const base=questions[0]?.scoreBase,weighted=lessons.reduce((n,r)=>n+(r.weighted??0),0),maximum=questions.reduce((n,q)=>n+(q.answer==='X'?0:q.weight??0),0);
 const raw=student.missingLessons?.length||questions.some(q=>q.answer!=='X'&&q.weight===null)?null:base!==undefined?base+weighted:maximum?weighted/maximum*500:null;
 const final=raw===null?null:Math.abs(raw-500)<1e-6?500:Math.max(0,Math.min(500,raw));
 if((final===null)!==(stored.score===null)||final!==null&&stored.score!==null&&Math.abs(final-stored.score)>1e-7)return {available:false,reason:'Kayıtlı nihai puan ile hesap ayrıntıları uyuşmuyor; eski revizyon kontrol edilmeli.',revision};
 return {available:true,revision,studentId,lessons,base:base??null,penalty:snapshot.penalty,rawScore:raw,finalScore:stored.score,maximumContribution:maximum,method:base===undefined?'Katsayılı toplam / azami katkı × 500':'Başlangıç puanı + katsayılı katkılar',profile:questions[0]?.scoreProfile?.name??'Bu sonuç revizyonuna kaydedilen katsayılar; profil adı eski kayıtta tutulmamış.',limit:'0–500; 500’e 0,000001’den yakın değer 500 kabul edilir. Diğer hassasiyet saklanır; rapor görünümü ayrıca yuvarlar.'};
}
