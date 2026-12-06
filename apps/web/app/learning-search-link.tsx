'use client';
import {useState} from 'react';
import {learningSearch} from '../../api/lib/learning-search';
export default function LearningSearchLink({grade,lesson,outcome}:{grade?:number|null;lesson:string;outcome:string}){
 const [blocked,setBlocked]=useState(false),href=learningSearch(grade,lesson,outcome);
 return <span className="learning-search-action"><a className="button button-quiet" href={href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" onClick={event=>{
  event.preventDefault();const popup=window.open('about:blank','_blank','popup,width=1080,height=760');
  if(!popup){setBlocked(true);return;}try{popup.opener=null;const link=popup.document.createElement('a');link.href=href;link.rel='noreferrer noopener';link.referrerPolicy='no-referrer';popup.document.body.appendChild(link);link.click();setBlocked(false);}catch{popup.close();setBlocked(true);}
 }}>YouTube’da ara ve izle ↗</a>{blocked&&<span role="status">Açılır pencere engellendi. <a href={href} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Aramayı yeni sekmede aç</a></span>}</span>;
}
