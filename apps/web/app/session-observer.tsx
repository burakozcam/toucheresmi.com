'use client';
import {useEffect} from 'react';
import {API_URL} from '../lib/api';
import {sessionRedirectRequired} from '../lib/session-public-policy';
import {clearSessionViews} from '../lib/session-view-cache';
export default function SessionObserver(){
 useEffect(()=>{
  const original=window.fetch;let disposed=false,leaving=false,lastCheck=Date.now();
  const end=(code:string,message:string)=>{if(leaving||code!=='SESSION_REPLACED')return;leaving=true;try{clearSessionViews();sessionStorage.removeItem('kurumsal-auth-token');sessionStorage.removeItem('kurumsal-auth-user');sessionStorage.removeItem('kurumsal-admin-session');sessionStorage.setItem('ks-session-notice',message);}catch{}if(!sessionRedirectRequired(location.pathname)){leaving=false;return;}location.replace('/login?reason=session-replaced');};
  const wrapped:typeof fetch=async(input,init)=>{const sent=new Headers(init?.headers??(input instanceof Request?input.headers:undefined)).get('authorization');const response=await original(input,init);const url=typeof input==='string'?input:input instanceof URL?input.href:input.url;
   if(!disposed&&response.status===401&&(url.startsWith(API_URL+'/api/')||url.startsWith('/api/tool-session')||url.startsWith(location.origin+'/api/tool-session'))){void response.clone().json().then(d=>{if(!disposed){if(sent?.startsWith('Bearer ')){try{if(sessionStorage.getItem('kurumsal-auth-token')!==sent.slice(7))return;}catch{return;}}end(d.code,d.error);}}).catch(()=>{});}return response;
  };window.fetch=wrapped;
  const check=()=>{let token:string|null;try{token=sessionStorage.getItem('kurumsal-auth-token');}catch{return;}if(document.hidden||!token||Date.now()-lastCheck<120000)return;lastCheck=Date.now();void window.fetch(API_URL+'/api/account?session=1',{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(10000)}).then(async r=>{if(r.ok){const account=await r.json();window.dispatchEvent(new CustomEvent('ks-account-refreshed',{detail:account}));}}).catch(()=>{});};
  const message=(event:MessageEvent)=>{if(event.origin===location.origin&&event.source!==window&&event.data?.type==='kurumsal-session-replaced')end('SESSION_REPLACED','Bu hesabınızla başka bir cihazdan giriş yapıldığı için mevcut oturumunuz güvenliğiniz amacıyla sonlandırılmıştır. Tekrar giriş yapabilirsiniz.');};window.addEventListener('message',message);
  const timer=setInterval(check,120000);window.addEventListener('focus',check);document.addEventListener('visibilitychange',check);
  return()=>{disposed=true;window.removeEventListener('message',message);clearInterval(timer);if(window.fetch===wrapped)window.fetch=original;window.removeEventListener('focus',check);document.removeEventListener('visibilitychange',check);};
 },[]);return null;
}
