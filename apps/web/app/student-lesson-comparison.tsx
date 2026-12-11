'use client';
const number=(v:number)=>v.toLocaleString('tr-TR',{maximumFractionDigits:1});
export default function StudentLessonComparison({lessons,means,percentages}:{lessons:any[];means?:Record<string,number|null>;percentages?:Record<string,number|null>}){
 return <section className="student-lesson-comparison"><h3>Öğrenci ve kurum karşılaştırması</h3><div className="comparison-legend"><span><i className="comparison-student"/>Öğrenci</span><span><i className="comparison-school"/>Kurum ortalaması</span></div><p className="field-help">Her dersin neti, o dersteki değerlendirilen soru sayısına bölünür. Kurum ortalaması aynı sınıf düzeyindeki mevcut sonuçlardan gelir.</p><div className="comparison-lessons">{lessons.map(l=>{
 const count=l.correct+l.wrong+l.blank,own=l.missing||!count?null:100*l.net/count,mean=percentages?percentages[l.lesson]??null:l.missing||!count||means?.[l.lesson]==null?null:100*means[l.lesson]!/count;
 const delta=own!==null&&mean!==null&&Math.abs(own-mean)>1e-6?own-mean:0;
 return <article key={l.lesson}><h4>{l.lesson}</h4><div className="comparison-columns" role="img" aria-label={`${l.lesson}: öğrenci ${own===null?'oturum yok':number(own)+' yüzde'}, kurum ${mean===null?'veri yok':number(mean)+' yüzde'}`}><div><b>{own===null?'Oturum yok':'%'+number(own)}</b>{own!==null&&<span className="comparison-student" style={{height:Math.max(0,Math.min(100,own))+'%'}}/>}</div><div><b>{mean===null?'Veri yok':'%'+number(mean)}</b>{mean!==null&&<span className="comparison-school" style={{height:Math.max(0,Math.min(100,mean))+'%'}}/>}</div></div>{own!==null&&mean!==null&&<small>{delta>0?'+':''}{number(delta)} yüzde puan</small>}</article>;
 })}</div></section>;
}
