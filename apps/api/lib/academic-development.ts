import type {YksMetric,YksScoredRow} from './yks-core';
export type AcademicObservation={id:string;name:string;date:string;examType:string;language?:string|null;student:YksScoredRow};
/** Structural comparability is descriptive; it does not establish equal difficulty. */
export function academicSignature(student:YksScoredRow){return JSON.stringify([student.netPenalty??4,student.religion,...(['tests','lessons'] as const).map(group=>Object.entries(student[group]).map(([name,m])=>[name,m.capacity,m.cancelled]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))))]);}
export function academicDevelopment(input:AcademicObservation[],limit:3|5|10=5){
 const ordered=[...input].filter(e=>!e.student.held&&!e.student.issues.length).sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id)),latest=ordered[0];
 const exams=latest?ordered.filter(e=>e.examType===latest.examType&&(e.language??'')===(latest.language??'')&&(latest.examType!=='LISE_GENEL'||Number(e.student.grade)===Number(latest.student.grade))&&academicSignature(e.student)===academicSignature(latest.student)).slice(0,limit):[];
 const mean=(values:number[])=>values.length?values.reduce((a,b)=>a+b,0)/values.length:null;
 const lessons=latest?Object.entries(latest.student.lessons).map(([name,m])=>{const previous=exams[1]?.student.lessons[name],values=exams.map(e=>e.student.lessons[name]);return {name,latest:m,averageNet:mean(values.map(v=>v.net)),netChange:previous?m.net-previous.net:null,correctChange:previous?m.correct-previous.correct:null,wrongChange:previous?m.wrong-previous.wrong:null,blankChange:previous?m.blank-previous.blank:null,status:m.capacity<5?'insufficient':m.correct/Math.max(1,m.capacity-m.cancelled)>=.8?'strong':'practice'};}):[];
 return {exams,lessons,excluded:ordered.length-exams.length,limit,note:'Yalnız aynı sınav türü ve dil (genel lisede aynı sınıf), test/ders soru sayısı, iptal sayısı ve din/alternatif seçimi karşılaştırılır. Net farkları betimseldir; soru güçlüğünün eşitliği veya kesin akademik gelişim kanıtı değildir. Farklı kapsamdaki sonuçlar dışarıda tutulur.'};
}
export function metricMean(students:YksScoredRow[],group:'tests'|'lessons',name:string):YksMetric|null{
 const values=students.map(s=>s[group][name]).filter(Boolean);if(!values.length)return null;
 return Object.fromEntries((['capacity','correct','wrong','blank','cancelled','net'] as const).map(k=>[k,values.reduce((n,m)=>n+m[k],0)/values.length])) as YksMetric;
}
