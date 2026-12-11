'use client';
import InstitutionFormats from "./institution-formats";
import InstitutionExams from "./institution-exams";
import InstitutionRoster from "./institution-roster";
import {useEffect,useState} from 'react';
import {API_URL} from '../../lib/api';
export default function InstitutionHome({token,navigate}:{token:string;navigate:(id:string,view?:string)=>void}){
 const [data,setData]=useState<any>(),[error,setError]=useState('');
 useEffect(()=>{const c=new AbortController();void fetch(API_URL+'/api/institution',{headers:{Authorization:'Bearer '+token},signal:c.signal}).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error);setData(d)}).catch(e=>{if(!c.signal.aborted)setError(e.message)});return()=>c.abort()},[token]);
 return <section className="management-panel"><h2>{data?.school.name??'Kurum Portalı'}</h2><p className="institution-privacy">Kişisel verilerin korunması kapsamında T.C. kimlik numaraları kurum portalında gizlenmektedir. Öğrenci tanımlama işlemlerinde öğrenci numarası kullanılır.</p>{error&&<p role="alert">{error}</p>}<div className="v174-grid">{[['exam','evaluate','Sınav değerlendir','TXT yükleyin, FMT seçin ve kurumunuzun sonuçlarını kaydedin.'],['results','viewResults','Öğrenciler ve sonuçlar','Yönetici, bayi veya kurum tarafından eklenen ortak sonuçları ve sınıf listelerini inceleyin.'],['pdf-tools','tools','PDF araçları','Dosyalarınızı tarayıcınızda düzenleyin.']].filter(([,key])=>data?.school.capabilityOverrides?.[key]!==false).map(([id,,title,text])=><article key={id}><h3>{title}</h3><p>{text}</p><button data-help-id="panel-institution-home-1" className="button button-navy" onClick={()=>navigate(id)}>Aç</button></article>)}</div>{data&&data.school.capabilityOverrides?.students!==false&&data.school.capabilityOverrides?.viewResults!==false&&<InstitutionRoster token={token}/>} {data&&data.school.capabilityOverrides?.addExam!==false&&<InstitutionExams token={token} onCreated={id=>navigate("exam",id)}/>}{data&&data.school.capabilityOverrides?.fmt!==false&&<InstitutionFormats token={token}/>}</section>;
}
