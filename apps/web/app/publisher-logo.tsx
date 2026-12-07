"use client";
import {useEffect,useRef,useState} from "react";
import {API_URL} from "../lib/api";
/** Reserve a stable logo box; unavailable images never leave a broken browser icon. */
export default function PublisherLogo({id,name,className="publisher-answer-logo",version,onUnavailable}:{id:string;name:string;className?:string;version?:string|null;onUnavailable?:()=>void}){
 const [failed,setFailed]=useState(false);
 const missing=version===null;
 const imageRef=useRef<HTMLImageElement>(null);
 useEffect(()=>{const image=imageRef.current;const missing=!!image?.complete&&!image.naturalWidth;setFailed(missing);if(missing)onUnavailable?.();},[id,version,onUnavailable]);
 const initials=name.trim().split(/\s+/).slice(0,2).map(word=>word[0]).join("").toLocaleUpperCase("tr-TR")||"Y";
 return <div className={`${className} publisher-logo-box${failed?" publisher-logo-missing":""}`} role="img" aria-label={missing?`${name}: kayıtlı logo yok`:failed?`${name}: logo görüntülenemedi`:`${name} logosu`}>
 {failed||missing?<span className="publisher-logo-fallback" aria-hidden="true"><b>{initials}</b><small>Logo yok</small></span>:<img ref={imageRef} className="publisher-logo-image" src={`${API_URL}/api/publishers/${encodeURIComponent(id)}/logo${version?`?v=${encodeURIComponent(version)}`:""}`} alt={`${name} logosu`} loading="lazy" onError={()=>{setFailed(true);onUnavailable?.();}}/>}
 </div>;
}
