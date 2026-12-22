'use client';
import {useEffect} from 'react';
import Link from 'next/link';
export default function PageError({reset}:{error:Error&{digest?:string};reset:()=>void}){useEffect(()=>{window.dispatchEvent(new Event('ks-page-render-failed'));},[]);return <main className="public-answer-page"><section className="answer-detail" role="alert"><h1>Sayfa yüklenemedi</h1><p>Uygulama veya bağlantı hatası oluştu. İşleminiz kayıt içeriyorsa tekrar göndermeden önce durumunu kontrol edin.</p><button type="button" className="button button-navy" onClick={reset}>Yeniden dene</button> <Link href="/">Ana sayfa</Link></section></main>;}
