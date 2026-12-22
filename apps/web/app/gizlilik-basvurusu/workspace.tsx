'use client';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {API_URL} from '../../lib/api';
import PrivacyCenter from '../panel/privacy-center';
export default function RequestWorkspace(){
 const [account,setAccount]=useState<{token:string;role:string}|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{const controller=new AbortController();const token=sessionStorage.getItem('kurumsal-auth-token');if(!token){setLoading(false);return;}void fetch(API_URL+'/api/account',{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(15000)])}).then(async r=>{if(!r.ok)throw Error('Oturum doğrulanamadı. Yeniden giriş yapın.');const value=await r.json();if(!controller.signal.aborted)setAccount({token,role:value.role});}).catch(e=>{if(!controller.signal.aborted)setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[]);
 if(loading)return <p role="status">Hesap doğrulanıyor…</p>;
 if(!account)return <><p role="alert">{error||'Başvuru oluşturmak veya mevcut başvurularınızı görmek için hesabınıza giriş yapın.'}</p><Link href="/login" className="button button-navy">Giriş yap</Link></>;
 return <PrivacyCenter token={account.token} role={account.role} onNavigate={section=>{location.href='/panel?section='+encodeURIComponent(section);}}/>;
}
