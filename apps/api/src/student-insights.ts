import {opticalSummary, type OpticalData} from './optical-core';
import {learningVideo} from './learning-videos';
import {createHash} from 'node:crypto';
import type {Snapshot} from './optical-review';

export type StudentExam={grade?:number|null;id:string;name:string;date:string;scale:string;net:number;score:number|null;correct:number;wrong:number;blank:number;questionCount:number;lessons:ReturnType<typeof opticalSummary>[number]['lessons'];wrongQuestions?:{lesson:string;number:number;outcome:string;code:string;grade:number|null;searchUrl:string;videoId?:string;videoEmbedded?:boolean;studentAnswer?:string;correctAnswer?:string}[];outcomes:{lesson:string;code:string;name:string;correct:number;wrong:number;blank:number;questions:number}[]};
/** The caller must resolve an explicit, published grant before calling. No peer data leaves this boundary. */
export function studentExam(snapshot:Snapshot,studentId:string,id:string,date:Date|string):StudentExam{
 const matches=snapshot.data.students.filter(s=>s.id===studentId);if(matches.length!==1)throw Error('Öğrenci sonucu tekil değil.');
 const student=matches[0],data:OpticalData={...snapshot.data,students:[student]},row=opticalSummary(data,snapshot.penalty)[0];
 const wrongQuestions:NonNullable<StudentExam['wrongQuestions']>=[];
 snapshot.data.questions.forEach((q,i)=>{const a=student.answers[i];if(!/^[ABCDE]$/.test(q.answer)||student.missingLessons?.includes(q.lesson)||!a||a==='-'||a==='*'&&q.multipleMark==='blank'||a===q.answer)return;const grade=snapshot.expectedGrade??null;wrongQuestions.push({lesson:q.lesson,studentAnswer:a,correctAnswer:q.answer,number:q.positions?.[student.booklets?.[q.lesson]??'A']??q.number,outcome:q.outcomeName||'Kazanım bilgisi yok',code:q.outcomeCode||'',grade,...learningVideo(grade,q.lesson,q.outcomeName||'',q.outcomeCode||'')});});
 wrongQuestions.sort((a,b)=>a.lesson.localeCompare(b.lesson,'tr')||a.number-b.number);
 const outcomes=new Map<string,StudentExam['outcomes'][number]>();
 snapshot.data.questions.forEach((q,i)=>{if(!/^[ABCDE]$/.test(q.answer)||student.missingLessons?.includes(q.lesson)||!(q.outcomeCode||q.outcomeName))return;
 const key=JSON.stringify([q.lesson,q.outcomeCode||'',q.outcomeName||'']),o=outcomes.get(key)??{lesson:q.lesson,code:q.outcomeCode||'',name:q.outcomeName||q.outcomeCode!,correct:0,wrong:0,blank:0,questions:0};
 const a=student.answers[i];o.questions++;if(a===q.answer)o.correct++;else if(!a||a==='-'||a==='*'&&q.multipleMark==='blank')o.blank++;else o.wrong++;outcomes.set(key,o);});
 const totals=row.lessons.reduce((a,l)=>({correct:a.correct+l.correct,wrong:a.wrong+l.wrong,blank:a.blank+l.blank}),{correct:0,wrong:0,blank:0});
 // Equal length alone cannot establish equal difficulty. Only identical measured content/rules permits a numerical comparison.
 const scale=createHash('sha256').update(JSON.stringify({penalty:snapshot.penalty,grade:snapshot.expectedGrade??null,questions:snapshot.data.questions.map(q=>[q.lesson,q.number,q.answer,q.weight,q.scoreBase,q.multipleMark,q.outcomeCode,q.outcomeName,q.optionCount])})).digest('hex');
 return{id,grade:snapshot.expectedGrade??null,name:snapshot.keyName,date:new Date(date).toISOString(),scale,net:row.net,score:row.score,...totals,questionCount:totals.correct+totals.wrong+totals.blank,lessons:row.lessons,wrongQuestions,outcomes:[...outcomes.values()]};
}
export {studentInsights,welcomeHighlights} from '../lib/student-observations';
export type {Insights} from '../lib/student-observations';
