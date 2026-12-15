'use client';
import {useEffect,useState} from 'react';
import {opticalRequest} from '../../lib/optical-api';
import type {OpticalQuestion} from '../../lib/optical';
import ScoringSettings from './scoring-settings';
export type ScoringDraft={questions:OpticalQuestion[];penalty:0|3|4};
export default function ReevaluationScoring({token,keyId,onChange,onCancel,disabled=false}:{disabled?:boolean;token:string;keyId:string;onChange:(draft:ScoringDraft)=>void;onCancel:()=>void}){
 const [key,setKey]=useState<any>(null),[questions,setQuestions]=useState<OpticalQuestion[]>([]),[penalty,setPenalty]=useState<0|3|4>(3),[error,setError]=useState('');
 useEffect(()=>{const controller=new AbortController();void opticalRequest(token,`/keys/${keyId}`,{signal:controller.signal}).then(key=>{setKey(key);setQuestions(key.questions);setPenalty(key.penalty)}).catch(e=>{if(!controller.signal.aborted)setError(e.message)});return()=>controller.abort()},[token,keyId]);
 return <section className="reevaluation-scoring"><h3>Yeni puanlama taslağı</h3><p>Bu bölüm önizleme hazırlığıdır. Anahtar, cevap PDF’si ve sonuç revizyonları açık onaydan sonra birlikte kaydedilir. Genel sınav katsayıları değiştiği için bütün kurumlar kapsanır.</p>{error&&<p role="alert">{error}</p>}{key&&<><label>Yanlış cevap kuralı<select data-help-id="panel-reevaluation-scoring-1" value={penalty} onChange={e=>{const penalty=Number(e.target.value) as 0|3|4;setPenalty(penalty);onChange({questions,penalty})}}><option value={0}>Yanlış cezası yok</option><option value={3}>3 yanlış 1 doğru</option><option value={4}>4 yanlış 1 doğru</option></select></label><ScoringSettings disabled={disabled} questions={questions} grade={key.publication?.grade??0} publisher={key.publication?.publisher?.name??''} onApply={questions=>{setQuestions(questions);onChange({questions,penalty})}}/></>}<button data-help-id="panel-reevaluation-scoring-2" className="button button-quiet" type="button" onClick={onCancel}>Puanlama değişikliğini iptal et</button></section>;
}
