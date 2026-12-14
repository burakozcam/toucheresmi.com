'use client';
import {createContext,useContext,useId,useLayoutEffect,type ReactNode} from 'react';
import LoginSky from './login-sky';

// The login page owns the sky. Nested entry flows only report their visible stage.
export const LoginStageContext=createContext<((id:string,active:boolean)=>void)|null>(null);
export default function LoginSessionScreen({children,student=false}:{children:ReactNode;student?:boolean}){
 const stage=useContext(LoginStageContext),id=useId();
 useLayoutEffect(()=>{stage?.(id,true);return()=>stage?.(id,false)},[stage,id]);
 return <div className={`panel-session-screen login-session-screen${student?' student-entry-transition':''}`}>{!stage&&<LoginSky/>}{children}</div>;
}
