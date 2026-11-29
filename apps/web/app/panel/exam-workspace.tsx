"use client";
import dynamic from 'next/dynamic';
const AnswerKeyManagement=dynamic(()=>import('./answer-key-management'),{loading:()=> <p role="status">Anahtarlar yükleniyor…</p>});
export default function ExamWorkspace({token,initialMode='',onEvaluate,initialPublicationId=''}:{token:string;initialMode?:string;onEvaluate?:(id:string)=>void;initialPublicationId?:string}){
 return <section className="exam-workspace"><p>Excel, PDF veya manuel cevap anahtarıyla sınavınızı oluşturun. Kazanım bilgisi isteğe bağlıdır.</p><AnswerKeyManagement initialMode={initialMode} onEvaluate={onEvaluate} token={token} initialPublicationId={initialPublicationId}/></section>;
}
