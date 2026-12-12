'use client';
import {useEffect,useRef,useState} from 'react';
import UiIcon from './ui-icon';
import {matchBrowserLocation} from '../lib/browser-location';
/** Coordinates exist only inside the explicit browser request; never sent to our API or storage. */
export default function UseMyLocation({onChange,disabled=false,selectionKey=''}:{onChange:(city:string,district:string)=>void;disabled?:boolean;selectionKey?:string}){
 const [disclose,setDisclose]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const generation=useRef(0),lock=useRef(false),request=useRef<AbortController|null>(null),change=useRef(onChange);change.current=onChange;
 useEffect(()=>{generation.current++;request.current?.abort();lock.current=false;setBusy(false);return()=>{generation.current++;request.current?.abort();lock.current=false}},[selectionKey,disabled]);
 async function locate(){if(lock.current||disabled)return;
  if(!window.isSecureContext||!navigator.geolocation){setMessage('Tarayıcınız konum almayı desteklemiyor. İl ve ilçeyi elle seçebilirsiniz.');return;}
  lock.current=true;setBusy(true);setMessage('Konum izniniz bekleniyor…');const version=++generation.current,c=new AbortController();request.current=c;
  try{const p=await new Promise<GeolocationPosition>((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:false,timeout:12000,maximumAge:0}));if(version!==generation.current||c.signal.aborted)return;
   setMessage('İl ve ilçe eşleştiriliyor…');
   const params=new URLSearchParams({latitude:String(p.coords.latitude),longitude:String(p.coords.longitude),localityLanguage:'tr'});
   const r=await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?'+params,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.any([c.signal,AbortSignal.timeout(10000)])});if(!r.ok)throw Error('service');
   const data=await r.json();if(version!==generation.current||c.signal.aborted)return;
   const location=matchBrowserLocation(data,p.coords.accuracy);if(!location){setMessage('Konum güvenilir şekilde eşleştirilemedi. İl ve ilçeyi elle seçin.');return;}
   change.current(location.city,location.district);setMessage(location.district?`${location.city} / ${location.district} seçildi. Seçimi değiştirebilirsiniz.`:`${location.city} seçildi. İlçe kesin bulunamadı; ilçeyi elle seçin.`);setDisclose(false);
  }catch(e){if(version!==generation.current||c.signal.aborted)return;const code=(e as GeolocationPositionError).code;setMessage(code===1?'Konum izni verilmedi. İl ve ilçeyi elle seçebilirsiniz.':code===3?'Konum isteği zaman aşımına uğradı. Yeniden deneyin veya elle seçin.':code===2?'Cihaz konumu alınamadı. İl ve ilçeyi elle seçebilirsiniz.':'Konum servisine ulaşılamadı. İl ve ilçeyi elle seçebilirsiniz.');}
  finally{if(version===generation.current){lock.current=false;setBusy(false)}}
 }
 return <div className="ks-location-control"><button data-help-id="use-my-location-1" type="button" className="button button-quiet" disabled={disabled||busy} aria-expanded={disclose} onClick={()=>setDisclose(v=>!v)}><UiIcon name="location"/>{busy?'Konum alınıyor…':'Konumumu Kullan'}</button>{disclose&&<div><p>Devam ettiğinizde tarayıcınız konum izni ister. Koordinatlarınız ve IP adresiniz il/ilçe eşleştirmesi için <a data-help-id="use-my-location-2" href="https://www.bigdatacloud.com/privacy" target="_blank" rel="noreferrer">BigDataCloud</a> ile paylaşılır; servis bu eşleştirmeyi anonim konum verisini iyileştirmek için kullanır. Koordinatlar uygulamamızda saklanmaz. İl ve ilçeyi elle seçebilirsiniz.</p><button data-help-id="use-my-location-3" type="button" className="button button-navy" disabled={disabled||busy} onClick={()=>void locate()}>Konum paylaşımına izin ver ve seç</button></div>}{message&&<p role="status">{message}</p>}</div>;
}
