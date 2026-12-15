"use client";
import ActionButton from "./action-button";
import { useRef,useState } from "react";
export default function AnswerArchiveFileInput({label,onChange,disabled=false}:{label:string;onChange:(stamp:string)=>void;disabled?:boolean}){
 const input=useRef<HTMLInputElement>(null),[selected,setSelected]=useState(false);
 return <div className="answer-archive-input"><label>{label}<input data-help-id="panel-answer-archive-file-input-1" ref={input} type="file" name="answerKeyFile" disabled={disabled} accept=".pdf,.xlsx,.xls,.png,.jpg,.jpeg,.webp" onChange={e=>{setSelected(!!e.target.files?.length);onChange(`${e.target.files?.[0]?.name}:${Date.now()}`);}}/></label>{selected&&<ActionButton data-help-id="panel-answer-archive-file-input-2" intent="neutral" type="button" className="button button-quiet" disabled={disabled} onClick={()=>{if(input.current)input.current.value="";setSelected(false);onChange(`removed:${Date.now()}`);}}>Ayrı cevap dosyasını kaldır</ActionButton>}</div>;
}
