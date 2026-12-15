'use client';
import {createContext,useContext} from 'react';
export const ExamStepContext=createContext<number|null>(null);
export const useExamStep=()=>useContext(ExamStepContext);
export const examSteps=['Sınav bilgileri','Anahtar ve kitapçıklar','Puanlama','Kazanımlar','Son kontrol'];
export default function ExamSteps({step,onChange}:{step:number;onChange:(n:number)=>void}){return <nav className="exam-step-nav" aria-label="Sınav oluşturma aşamaları">{examSteps.map((label,i)=><button data-help-id="panel-exam-steps-1" type="button" key={label} aria-current={step===i?'step':undefined} onClick={()=>onChange(i)}><span>{i+1}</span>{label}</button>)}</nav>}
