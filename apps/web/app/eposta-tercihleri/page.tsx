'use client';
import {Illustration} from '../experience';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {API_URL} from '../../lib/api';
export default function Unsubscribe(){
 const [token,setToken]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{setToken(location.hash.slice(1));history.replaceState(null,'',location.pathname);},[]);
 return <main className="auth-page"><section className="studio-card"><div className="ks-route-intro"><div><h1>Tanıtım e-postalarından çık</h1></div><Illustration name="assistant"/></div><p>Bu tercih hesabını, doğrulama kodlarını ve güvenlik bildirimlerini etkilemez.</p><button data-help-id="marketing-unsubscribe" className="button button-navy" disabled={busy||!token} onClick={async()=>{setBusy(true);try{const r=await fetch(API_URL+'/api/email-preferences/unsubscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token}),signal:AbortSignal.timeout(10000)}),d=await r.json();if(!r.ok)throw Error(d.error??'İşlem tamamlanamadı.');setNotice(d.message);setToken('');}catch(e){setNotice(e instanceof Error?e.message:'Yeniden deneyin.');}finally{setBusy(false);}}}>{busy?'Kaydediliyor…':'Tanıtım e-postalarını kapat'}</button><p role="status">{notice||(!token?'E-postadaki bağlantıyı kullanın veya Hesabım bölümünden tercihinizi değiştirin.':'Giriş yapmanız gerekmez.')}</p><Link href="/contact#contact-form">Destek</Link></section></main>;
}
