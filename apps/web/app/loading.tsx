'use client';
import {usePathname} from 'next/navigation';
import {panelPreparationPending} from '../lib/panel-preparation';
import LoginSessionScreen from './login-session-screen';
import SessionGate from './panel/session-gate';
export default function Loading(){
 const path=usePathname();
 if(path==='/panel'||path?.startsWith('/panel/')||panelPreparationPending())return <LoginSessionScreen><SessionGate message="Oturum bilgileri kontrol ediliyor…"/></LoginSessionScreen>;
 return <main className="ks-route-skeleton" aria-busy="true" aria-label="Sayfa yükleniyor"><div/><div/><div/><span className="sr-only">Sayfa hazırlanıyor…</span></main>;
}
