'use client';
import {useEffect,useRef,useSyncExternalStore} from 'react';
import {bindOperationAccount,operationSnapshot,serverOperationSnapshot,subscribeOperations} from '../lib/operation-center';
import styles from './command-palette.module.css';
const labels={processing:'İşleniyor',review:'Kullanıcı kontrolü bekliyor',completed:'Tamamlandı',ready:'İndirmeye hazır',failed:'Başarısız',cancelled:'İptal edildi'};
export default function OperationCenter({token}:{token:string}){
 const dialog=useRef<HTMLDialogElement>(null),operations=useSyncExternalStore(subscribeOperations,operationSnapshot,serverOperationSnapshot),pending=operations.filter(row=>['processing','review'].includes(row.phase));
 useEffect(()=>bindOperationAccount(token),[token]);
 useEffect(()=>{const open=()=>dialog.current?.showModal();window.addEventListener('ks-open-operations',open);return()=>window.removeEventListener('ks-open-operations',open)},[]);
 return <><button className={styles.trigger} onClick={()=>dialog.current?.showModal()} aria-label="İşlem merkezi">İşlemler{pending.length?' · '+pending.length:''}</button><dialog className={styles.dialog} ref={dialog} aria-labelledby="operation-center-title"><header><h2 id="operation-center-title" style={{fontSize:18}}>İşlem Merkezi</h2><button aria-label="İşlem merkezini kapat" onClick={()=>dialog.current?.close()}>Kapat</button></header><div style={{padding:20,maxHeight:'50vh',overflowY:'auto'}}>{!operations.length&&<p>Bu tarayıcı oturumunda izlenen işlem yok.</p>}{operations.map(row=><article key={row.id} style={{padding:'12px 0',borderBottom:'1px solid var(--line)'}}><strong>{row.name}</strong><p>{labels[row.phase]} · {new Date(row.startedAt).toLocaleTimeString('tr-TR')}</p>{row.total!==undefined&&row.processed!==undefined&&<><progress max={row.total||1} value={row.processed} aria-label="İşlenen kayıt"/><p>{row.processed}/{row.total} işlendi{row.failed?' · '+row.failed+' başarısız':''}</p></>}{row.detail&&<small>{row.detail}</small>}</article>)}</div><footer>Bu oturumdaki gerçek istek ve cihaz işlemleri gösterilir. Kalıcı sunucu kuyruğu değildir. İndirilen dosyaları cihazınızda kontrol edin.</footer></dialog></>;
}
