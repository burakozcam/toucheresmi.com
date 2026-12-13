'use client';
import {useState} from 'react';
import dynamic from 'next/dynamic';
import InstitutionAccounts from './institution-accounts';
const SchoolManagement=dynamic(()=>import('./school-management'),{loading:()=> <p className="panel-loading" role="status">Kurum bilgileri hazırlanıyor…</p>});
export default function InstitutionManagement({token,initialId='',role}:{token:string;initialId?:string;role:'SUPER_ADMIN'|'DEALER'}){
 const [view,setView]=useState<'directory'|'create'|'reviews'>('directory');
 function change(next:typeof view){if(window.dispatchEvent(new Event('ks-panel-before-navigate',{cancelable:true})))setView(next)}
 if(role==='DEALER')return <SchoolManagement token={token} role={role} initialId={initialId}/>;
 return <div className="ks-institution-management"><nav className="ks-toolbar" aria-label="Kurum yönetimi işlemleri"><button data-help-id="panel-institution-management-1" className="button button-quiet" aria-pressed={view==='directory'} onClick={()=>change('directory')}>Kurumlar</button><button data-help-id="panel-institution-management-2" className="button button-navy" aria-pressed={view==='create'} onClick={()=>change('create')}>Yeni kurum ekle</button><button data-help-id="panel-institution-management-3" className="button button-quiet" aria-pressed={view==='reviews'} onClick={()=>change('reviews')}>Mükerrer kayıtları incele</button></nav>{view==='directory'?<InstitutionAccounts key={initialId||'directory'} token={token} initialId={initialId} renderGeneral={school=><SchoolManagement token={token} role="SUPER_ADMIN" initialId={school.id} displayMode="detail"/>}/>:<SchoolManagement token={token} role="SUPER_ADMIN" displayMode={view}/>}</div>
}
