'use client';
import dynamic from 'next/dynamic';
import {useState} from 'react';
import Link from 'next/link';
const OpenEnded=dynamic(()=>import('./open-ended-demo'),{loading:()=> <p role="status">Örnek yükleniyor…</p>});
export default function HomeDetails(){const [open,setOpen]=useState(false),[time,setTime]=useState('later');return <div className="home-institution-details"><details onToggle={e=>setOpen(e.currentTarget.open)}><summary>Açık uçlu değerlendirme · Geliştirme aşamasında</summary>{open&&<OpenEnded/>}</details><details><summary>Zamanlanmış paylaşım</summary><p>Örnek yayın zamanını seç; kartın erişim durumunu incele. Gerçek duyuru oluşturulmaz.</p><label>Örnek yayın zamanı<select value={time} onChange={e=>setTime(e.target.value)}><option value="later">Yarın 09.00 · İstanbul</option><option value="now">Şimdi</option></select></label><article className="notice" role="status"><strong>{time==='now'?'Yayında':'Zamanlandı'}</strong><p>{time==='now'?'Örnek alıcı karneyi görebilir.':'Başlangıç gelene kadar örnek erişim kapalı.'}</p></article><Link href="/login">Kurum paneline git →</Link></details></div>}
