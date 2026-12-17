import {scoreSpecSchema,scoreMethods,type YksScoreSpec} from './yks-scoring-schema';
import type {YksScoredRow} from './yks-core';
import type {HighSchoolQuestion} from './high-school-key';

const SCALE=1_000_000_000n;
function fixed(v:string){const negative=v.startsWith('-'),[a,b='']=(negative?v.slice(1):v).split('.');return (negative?-1n:1n)*(BigInt(a)*SCALE+BigInt(b.padEnd(9,'0')));}
function decimal(n:bigint,scale=18){const neg=n<0n;if(neg)n=-n;const s=n.toString().padStart(scale+1,'0'),r=s.slice(0,-scale)+'.'+s.slice(-scale);return (neg?'-':'')+r.replace(/\.?0+$/,'');}
function rounded(n:bigint,precision:number,mode:YksScoreSpec['rounding']){
 const neg=n<0n,a=neg?-n:n,d=10n**BigInt(18-precision);let q=a/d;const r=a%d;
 if(mode!=='TRUNCATE'&&(r*2n>d||r*2n===d&&(mode==='HALF_UP'||q%2n===1n)))q++;
 const s=q.toString().padStart(precision+1,'0');return (neg&&q!==0n?'-':'')+(precision?s.slice(0,-precision)+'.'+s.slice(-precision):s);
}
export type ScoreProfileVersion={id:string;profileId:string;revision:number;spec:YksScoreSpec};
export function validateScoreCoverage(spec:YksScoreSpec,questions:HighSchoolQuestion[],religion:'religion'|'alternative'){
 const selected=questions.filter(q=>religion==='alternative'?q.lesson!=='Din Kültürü':!q.alternative);
 const matches=(q:HighSchoolQuestion,t:YksScoreSpec['terms'][number])=>q.test===t.test&&(!t.lesson||q.lesson===t.lesson)&&(!t.subLesson||q.subLesson===t.subLesson);
 if(selected.some(q=>spec.terms.filter(t=>matches(q,t)).length!==1))return 'Katsayılar seçilen kitapçığın aktif sorularını tam ve yalnız bir kez kapsamalı.';
 if(spec.terms.some(t=>!selected.some(q=>matches(q,t))))return 'Katsayıdaki ders/alt ders seçilen aktif cevap anahtarında yok.';
 if(spec.terms.some(t=>t.subLesson&&selected.some(q=>q.test===t.test&&q.subLesson===t.subLesson&&q.lesson!==t.lesson)))return 'Aynı alt ders adı birden fazla derste kullanılmış; ayrı net güvenilir belirlenemiyor.';
 return null;
}
export type LinkedTyt={id:string;snapshot:{students:YksScoredRow[]};questions:HighSchoolQuestion[]};
export function scoreYksStudent(student:YksScoredRow,profile:ScoreProfileVersion|null,questions:HighSchoolQuestion[],linkedTyt?:LinkedTyt|null){
 const missing=(reason:string)=>({score:null as string|null,rawScore:null as string|null,reason});
 if(!profile)return missing('Puanlama profili seçilmedi; puan hesaplanmadı.');
 const spec=scoreSpecSchema.parse(profile.spec);
 if(student.held||student.issues.length)return missing('Kaynak satırı değerlendirmeye hazır değil.');
 if(spec.status!=='ACTIVE'||spec.scoreType==='DİL')return missing('Seçilen profil etkin bir desteklenen puan profili değil.');
 const combined=spec.scoreType!=='TYT',matches=student.studentId?linkedTyt?.snapshot.students.filter(s=>s.studentId===student.studentId&&!s.held&&!s.issues.length)??[]:[],tyt=combined?matches.length===1?matches[0]:null:student;
 if(combined&&(!linkedTyt||!tyt))return missing('Açıkça seçilmiş güncel TYT sonucunda aynı kurum öğrenci ID’sine ait tekil kayıt gerekir.');
 if(spec.conditions.requireTurkishOrMathHalfNet&&Math.max(tyt?.tests['Türkçe']?.net??-Infinity,tyt?.tests['Temel Matematik']?.net??-Infinity)<.5)return missing('Profil koşulu: Türkçe veya Temel Matematik neti en az 0,5 olmalı.');
 for(const kind of (combined?['TYT','AYT']:['TYT']) as ('TYT'|'AYT')[]){const terms=spec.terms.filter(t=>(t.examType??'TYT')===kind),s=kind==='TYT'?tyt!:student,qs=kind==='TYT'&&combined?linkedTyt!.questions:questions,selected=qs.filter(q=>q.booklet===s.booklet&&terms.some(t=>t.test===q.test));const problem=validateScoreCoverage({...spec,terms},selected,s.religion);if(problem)return missing(problem);}
 let total=fixed(spec.base)*SCALE;
 for(const t of spec.terms){
  const s=combined&&(t.examType??'TYT')==='TYT'?tyt!:student,metric=t.subLesson?s.subLessons[t.test+' / '+t.subLesson]:t.lesson?s.lessons[t.lesson]:s.tests[t.test];
  if(!metric||!Number.isFinite(metric.net)||Math.abs(metric.net)>120)return missing('Gerekli ders veya alt ders neti geçerli kapasitede bulunamadı.');
  // Net engine values are quarter points; sample nets allow at most nine decimals.
  // toFixed avoids Number's exponent notation for a valid tiny sample such as 0.000000001.
  total+=fixed(metric.net.toFixed(9))*fixed(t.coefficient);
 }
 return {score:rounded(total,spec.precision,spec.rounding),rawScore:decimal(total),reason:null};
}
export function applyYksScoring<T extends {students:YksScoredRow[]}>(snapshot:T,profile:ScoreProfileVersion|null,questions:HighSchoolQuestion[],linkedTyt?:LinkedTyt|null){
 return {...snapshot,scoring:profile?{engineVersion:'yks-linear-decimal-v1',profileId:profile.profileId,revision:profile.revision,revisionId:profile.id,spec:profile.spec,label:scoreMethods[profile.spec.method]}:null,
 linkedTytEvaluationId:linkedTyt?.id??null,students:snapshot.students.map(s=>({...s,scoring:scoreYksStudent(s,profile,questions,linkedTyt)}))};
}
