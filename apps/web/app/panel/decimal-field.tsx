'use client';
import {useEffect,useState} from 'react';
import {decimalValue} from '../../../api/lib/scoring-selection';
export default function DecimalField({value,onChange,label,positive=false,disabled=false,helpId}:{value:number|null|undefined;onChange:(n:number|undefined)=>void;label:string;positive?:boolean;disabled?:boolean;helpId?:string}){
 const [text,setText]=useState(value==null?'':String(value)),[error,setError]=useState('');
 useEffect(()=>{setText(value==null?'':String(value));setError('')},[value]);
 return <span className="decimal-field" data-scoring-invalid={!!error}><input data-help-id="panel-decimal-field-1" aria-label={label} inputMode="decimal" type="text" disabled={disabled} value={text} aria-invalid={!!error} onChange={e=>{const text=e.target.value;setText(text);try{const n=text.trim()===''?undefined:decimalValue(text);if(positive&&n!==undefined&&n<=0)throw Error('Katsayı sıfırdan büyük olmalı.');setError('');onChange(n)}catch(e){setError((e as Error).message)}}}/>{error&&<small role="alert">{error}</small>}</span>;
}
