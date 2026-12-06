'use client';
import StudentReportView from './student-report-view';
export function sampleRow(answers:string[]=Array.from('ABCDABCDA '),key='ABCDABCDAB'){
 const lessons=['Türkçe','Matematik'].map((lesson,i)=>{const a=answers.slice(i*5,i*5+5),k=key.slice(i*5,i*5+5),correct=a.filter((v,n)=>v===k[n]).length,blank=a.filter(v=>!v.trim()).length,wrong=5-correct-blank;return{lesson,correct,wrong,blank,net:correct-wrong/3}});
 return{examName:'Temsili Deneme',createdAt:'2026-12-06T09:00:00+03:00',grade:8,report:{summary:[{score:null,net:lessons.reduce((n,l)=>n+l.net,0),lessons}],comparison:{lessonMeans:{Türkçe:3,Matematik:2}},outcomes:[]}};
}
export default function SampleReport({answers,keyText}:{answers?:string[];keyText?:string}){return <div className="sample-report"><p className="notice">Anonim örnek · 10 soru · net = doğru − yanlış / 3. Resmî sınav puanı hesaplanmaz.</p><StudentReportView row={sampleRow(answers,keyText)} history={[]}/></div>}
