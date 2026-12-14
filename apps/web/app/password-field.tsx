"use client";
import React,{useEffect,useId,useState,type InputHTMLAttributes} from "react";
import {passwordStrength,passwordMinimum} from '../../api/lib/password-policy';
type Props=Omit<InputHTMLAttributes<HTMLInputElement>,"type">&{name:string;pending?:boolean;newPassword?:boolean;policyRole?:string};
export default function PasswordField({name,pending=false,newPassword=false,policyRole,required=true,value,defaultValue,onChange,...props}:Props){
 const [show,setShow]=useState(false),[draft,setDraft]=useState(String(defaultValue??"")),id=useId();const current=String(value??draft),minimum=props.minLength??passwordMinimum(policyRole),strength=passwordStrength(current,minimum);
 const [symbols,setSymbols]=useState("");
 useEffect(()=>{
   if(!pending)return;
   setShow(false);
   if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
   let frame=0;
   const tick=()=>setSymbols(Array.from({length:8},()=>"✦✧◆◇●"[Math.floor(Math.random()*5)]).join(""));
   tick();
   const timer=window.setInterval(()=>{if(++frame<5)tick();else{setSymbols("");clearInterval(timer);}},80);
   return ()=>{clearInterval(timer);setSymbols("");};
 },[pending]);
 return <div className="password-field"><div className="password-input-wrap"><input data-help-id="password-field-1" {...props} id={props.id??id} name={name} readOnly={pending||props.readOnly} type={show&&!pending?"text":"password"} value={current} onChange={e=>{setDraft(e.target.value);onChange?.(e);}} autoComplete={props.autoComplete??(newPassword?"new-password":"current-password")} minLength={newPassword?minimum:props.minLength} maxLength={128} required={required}/>{pending&&<span aria-hidden="true" className="login-mask"><span>{symbols||"••••••••"}</span> 🔒</span>}<button hidden={pending} data-help-id="password-field-2" type="button" className="password-toggle" aria-label={show?"Şifreyi gizle":"Şifreyi göster"} aria-pressed={show} aria-controls={props.id??id} onClick={()=>setShow(v=>!v)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>{show&&<path d="m3 3 18 18"/>}</svg></button></div>{newPassword&&<div className="password-strength" data-level={strength.level} aria-live="polite"><span className="password-strength-track" aria-hidden="true"><i/></span><small>{current?strength.label:`En az ${minimum} karakter kullanın.`} · En fazla 128 karakter. Minimum uzunluk güçlü şifre anlamına gelmez.</small></div>}</div>;
}
