"use client";

import {useEffect,useRef} from 'react';
import {studentAssistantQuestionCategories,availableAssistantQuestion} from '../../api/src/student-assistant-questions';

export default function StudentAssistantQuestionPicker({onSelect,examCount=0}:{onSelect:(question:string)=>void;examCount?:number}){
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),selected=useRef(false);
 const focusFrame=useRef(0);useEffect(()=>()=>cancelAnimationFrame(focusFrame.current),[]);
 function close(){dialog.current?.close();}
 function choose(question:string){
  selected.current=true;onSelect(question);close();
  cancelAnimationFrame(focusFrame.current);focusFrame.current=requestAnimationFrame(()=>trigger.current?.closest('.assistant-surface')?.querySelector<HTMLTextAreaElement>('.assistant-form textarea')?.focus());
 }
 return <>
  <button ref={trigger} type="button" className="student-question-picker-trigger" onClick={()=>{selected.current=false;dialog.current?.showModal();}}>
   Tüm soru örneklerini gör
  </button>
  <dialog ref={dialog} className="student-question-picker" aria-labelledby="student-question-picker-title" onClose={()=>{if(!selected.current)trigger.current?.focus({preventScroll:true});}}>
   <header><h2 id="student-question-picker-title">Asistana sorabileceğin sorular</h2><button type="button" className="button button-quiet" onClick={close} autoFocus>Kapat</button></header>
   <div className="student-question-picker-list">
    {studentAssistantQuestionCategories.map(group=>({...group,questions:group.questions.filter(q=>availableAssistantQuestion(q.text,examCount))})).filter(group=>group.questions.length).map((group,index)=><section key={`${group.title}-${index}`}>
     <h3>{group.title}{index===studentAssistantQuestionCategories.length-1&&<small>Önce ilgili konuyu sorduysan</small>}</h3>
     <ul>{group.questions.map(question=><li key={question.text}><button type="button" onClick={()=>choose(question.text)}>{question.text}</button></li>)}</ul>
    </section>)}
   </div>
  </dialog>
 </>;
}
