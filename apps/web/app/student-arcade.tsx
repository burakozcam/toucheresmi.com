"use client";
import {useEffect,useState} from "react";
import dynamic from "next/dynamic";
import {API_URL} from "../lib/api";
const BreakGame=dynamic(()=>import("./panel/break-game"),{ssr:false});
const BlockGame=dynamic(()=>import("./panel/block-game"),{ssr:false});
export default function StudentArcade({token,account=false,scope}:{token:string;account?:boolean;scope?:{schoolId:string;academicYear?:string}}){
 const [games,setGames]=useState<string[]>([]),[mode,setMode]=useState(""),[error,setError]=useState("");
 useEffect(()=>{const c=new AbortController();const check=async()=>{try{const r=await fetch(API_URL+(scope?"/api/student-portal/games/availability?"+new URLSearchParams({schoolId:scope.schoolId,...(scope.academicYear?{academicYear:scope.academicYear}:{})}):account?"/api/student-games":"/api/student-portal/games"),{headers:scope?{}:{Authorization:"Bearer "+token},signal:c.signal,cache:"no-store"});if(!r.ok)throw Error("Oyun erişimi kapalı.");const result=await r.json();setGames(result.games);setError("");}catch(e){if(!c.signal.aborted){setGames([]);setError((e as Error).message);}}};void check();const timer=setInterval(check,15000);return()=>{c.abort();clearInterval(timer);};},[token,account,scope?.schoolId,scope?.academicYear]);
 return <section><h2>Oyunlar</h2>{error&&<p role="alert">{error}</p>}<div className="studio-actions">{[["bird","Kule Rotası"],["snake","İz Takibi"],["blocks","Blok Atölyesi"]].filter(([id])=>games.includes(id)).map(([id,label])=><button key={id} className="button button-quiet" aria-pressed={mode===id} onClick={()=>setMode(id)}>{label}</button>)}</div>{games.includes(mode)&&(mode==="blocks"?<BlockGame/>:<BreakGame key={mode} initialMode={mode as "bird"|"snake"} hideHeading/>)}</section>;
}
