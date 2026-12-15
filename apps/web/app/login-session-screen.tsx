'use client';
import {createContext,useContext,useId,useLayoutEffect,type ReactNode} from 'react';
import {useSkyStage} from './shared-sky';

// The login page owns the sky. Nested entry flows only report their visible stage.
export const LoginStageContext=createContext<((id:string,active:boolean)=>void)|null>(null);
export default function LoginSessionScreen({children,student=false}:{children:ReactNode;student?:boolean}){
 const stage=useContext(LoginStageContext),sky=useSkyStage(),id=useId();
 useLayoutEffect(()=>{stage?.(id,true);sky?.(id,true);return()=>{stage?.(id,false);sky?.(id,false)}},[stage,sky,id]);
 return <div className={`panel-session-screen login-session-screen${student?' student-entry-transition':''}`}>{children}</div>;
}
