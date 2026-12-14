'use client';
import {useEffect,useRef,useState} from 'react';
import BrandMark from './brand-mark';
import {API_URL} from '../lib/api';
export type SchoolLogoData={revision:string;width:number;height:number}|null;
export type SchoolBranding={id:string;name:string;logo:SchoolLogoData};
type ImageRequest={refs:number;controller:AbortController;promise:Promise<string|undefined>;url?:string};
// Same session + school + revision shares one private image while it is mounted.
// No persistent cache, polling, cross-session sharing or unbounded retained blobs.
const requests=new Map<string,ImageRequest>();
function acquire(key:string,path:string,token:string){
 let entry=requests.get(key);
 if(!entry){const controller=new AbortController();entry={refs:0,controller,promise:Promise.resolve(undefined)};const current=entry;
  current.promise=fetch(API_URL+path,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:controller.signal}).then(async r=>{if(!r.ok||!r.headers.get('content-type')?.startsWith('image/png'))return;const blob=await r.blob();if(controller.signal.aborted||!current.refs)return;return current.url=URL.createObjectURL(blob);}).catch(()=>undefined);requests.set(key,current);
 }entry.refs++;const current=entry;
 return {promise:current.promise,release:()=>{if(--current.refs===0){if(requests.get(key)===current)requests.delete(key);current.controller.abort();if(current.url)URL.revokeObjectURL(current.url)}}};
}
/** Private bytes use the existing bearer session, never a token in an image URL. */
export default function SchoolLogo({school,token,portal=false,className='',fallback='brand'}:{school:SchoolBranding;token:string;portal?:boolean;className?:string;fallback?:'brand'|'none'}){
 const [image,setImage]=useState<{key:string;url:string}>(),key=[token,portal,school.id,school.logo?.revision].join(':');
 const host=useRef<HTMLSpanElement>(null);
 useEffect(()=>{if(!token||!school.logo)return;let active=true;
  const path=portal?'/api/student-portal/school-logo':'/api/schools/'+encodeURIComponent(school.id)+'/logo';
  const revision=school.logo.revision;let image:ReturnType<typeof acquire>|undefined;
  const load=()=>{if(image||!active)return;image=acquire(key,path+'?v='+encodeURIComponent(revision),token);void image.promise.then(url=>{if(active&&url)setImage({key,url})})};
  const observer=typeof IntersectionObserver==='undefined'?undefined:new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer?.disconnect();load()}},{rootMargin:'160px'});
  if(observer&&host.current)observer.observe(host.current);else load();
  return()=>{active=false;observer?.disconnect();image?.release()};
 },[key,token,portal,school.id,school.logo?.revision]);
 return <span ref={host} className={'school-logo '+className} data-school-logo={image?.key===key?'loaded':'fallback'} data-logo-fallback={fallback}>{image?.key===key?<img src={image.url} alt={school.name+' logosu'} onError={()=>setImage(undefined)}/>:fallback==='brand'?<span role="img" aria-label="KurumsalSınav varsayılan logosu"><BrandMark/></span>:null}</span>;
}
