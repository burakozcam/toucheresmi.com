import {resultGrade} from '../lib/result-grade';
/** Net means remain compatible; percentages use each evaluated student's own active count. */
export function reportBenchmarks(views:any[]){
 const indexed=views.map(v=>({...v,scores:new Map<string,any>(v.summary.map((r:any)=>[r.id,r]))}));
 const grades=[...new Set<string>(views.flatMap(v=>v.data.students.map((s:any)=>resultGrade(s.branch))))];
 const calculate=(grade?:string)=>{
  const rows=indexed.flatMap(v=>v.data.students.filter((s:any)=>!grade||resultGrade(s.branch)===grade).map((s:any)=>v.scores.get(s.id))).filter(Boolean),lessons=[...new Set<string>(rows.flatMap(r=>r.lessons.map((l:any)=>l.lesson)))];
  const values=(lesson:string)=>rows.flatMap(r=>r.lessons.filter((l:any)=>l.lesson===lesson&&!l.missing&&typeof l.net==='number'&&Number.isFinite(l.net)));
  const average=(items:number[])=>items.length?items.reduce((a,b)=>a+b,0)/items.length:null;
  return {count:rows.length,score:rows.length&&rows.every(r=>typeof r.score==='number'&&Number.isFinite(r.score))?rows.reduce((a,r)=>a+r.score,0)/rows.length:null,
   lessons:Object.fromEntries(lessons.map(lesson=>[lesson,average(values(lesson).map((l:any)=>l.net))])),
   percentages:Object.fromEntries(lessons.map(lesson=>[lesson,average(values(lesson).flatMap((l:any)=>{const count=l.correct+l.wrong+l.blank;return count>0?[100*l.net/count]:[]}))]))};
 };
 return {all:calculate(),grades:Object.fromEntries(grades.map(grade=>[grade,calculate(grade)]))};
}
