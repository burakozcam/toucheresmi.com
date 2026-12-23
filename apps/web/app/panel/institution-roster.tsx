'use client';
import {useEffect,useState} from 'react';
import {API_URL} from '../../lib/api';
import StudentYearCenter from './student-year-center';
export default function InstitutionRoster({token}:{token:string}){const [schoolId,setSchool]=useState(''),[error,setError]=useState('');useEffect(()=>{const controller=new AbortController();void fetch(API_URL+'/api/institution',{headers:{Authorization:'Bearer '+token},signal:controller.signal}).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error);setSchool(d.school.id)}).catch(e=>{if(e.name!=='AbortError')setError(e.message)});return()=>controller.abort()},[token]);return <>{error&&<p role="alert">{error}</p>}{schoolId?<StudentYearCenter key={schoolId} token={token} schoolId={schoolId}/>:!error&&<p role="status">Kurum öğrenci listesi yükleniyor…</p>}</>;}
