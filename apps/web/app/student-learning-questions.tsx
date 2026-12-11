'use client';
import type {StudentExam} from '../../api/src/student-insights';
import LearningSearchLink from './learning-search-link';
type Question=NonNullable<StudentExam['wrongQuestions']>[number];
export default function StudentLearningQuestions({questions,staged=false}:{questions:Question[];staged?:boolean}){
 if(!questions.length)return <p className="learning-video-missing">Bu yayımlanmış sınavda gösterilebilir yanlış soru veya kazanım kaydı yok.</p>;
 const groups=[...new Map(questions.map(q=>[`${q.lesson}\0${q.code}\0${q.outcome}`,{...q,numbers:questions.filter(other=>other.lesson===q.lesson&&other.code===q.code&&other.outcome===q.outcome).map(other=>other.number)}])).values()];
 return <div className="learning-questions">{[...new Set(questions.map(q=>q.lesson))].map(lesson=><section data-reply-stage={staged||undefined} key={lesson}><h4>{lesson}</h4><ul>{groups.filter(q=>q.lesson===lesson).map(q=><li key={`${q.code}-${q.outcome}`}><span>{q.numbers.join(', ')}. soru{q.numbers.length===1?'':'lar'} · {q.outcome}</span><LearningSearchLink grade={q.grade} lesson={q.lesson} outcome={q.outcome}/></li>)}</ul></section>)}</div>;
}
