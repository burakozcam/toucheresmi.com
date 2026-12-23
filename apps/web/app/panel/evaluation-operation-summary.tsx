'use client';
import {useEffect,useState} from 'react';
import {API_URL} from '../../lib/api';

export default function EvaluationOperationSummary({token,kind,sourceId}:{token:string;kind:'YKS'|'LGS';sourceId:string}){
 const [data,setData]=useState<any>(null),[error,setError]=useState('');
 useEffect(()=>{const controller=new AbortController();setData(null);setError('');void fetch(API_URL+'/api/result-links/summary?'+new URLSearchParams({kind,sourceId}),{headers:{Authorization:'Bearer '+token},signal:controller.signal}).then(async response=>{const body=await response.json();if(!response.ok)throw Error(body.error??'Özet yüklenemedi.');setData(body);}).catch(error=>{if(!controller.signal.aborted)setError(error.message);});return()=>controller.abort();},[token,kind,sourceId]);
 const labels:Record<string,string>={read:'Okunan optik kaydı',evaluated:'Değerlendirilen öğrenci',academicErrors:'Değerlendirme dışında kalan / hatalı',held:'Açıkça bekletilen',matchedExisting:'Mevcut profille ilk eşleşme',newProfiles:'Bu kaynakta oluşturulan profil',pendingIdentity:'Kimlik incelemesi bekleyen',duplicateSuspects:'Mükerrer kimlik şüphesi',missingNumber:'Geçerli numarası bulunmayan',missingCodes:'Bağlı profillerde eksik / kapalı kod',readyCards:'Hazır karne'};
 return <section aria-label="Yükleme sonrası operasyon özeti"><h3>Değerlendirme ve erişim özeti</h3>{error?<p role="status">Sonuç kaydedildi. Özet alınamadı: {error}</p>:!data?<p role="status">Güncel kimlik ve erişim özeti yükleniyor…</p>:<><dl className="report-settings">{Object.entries(labels).map(([key,label])=><div key={key}><dt>{label}</dt><dd>{data.counts[key]===null?'Kayıt anında ayrıştırılmadı':Number(data.counts[key]).toLocaleString('tr-TR')}</dd></div>)}</dl><p>Kimlik incelemesi ve kod işlemleri karne almayı engellemez. Önce karne veya kurum raporunu alabilir, ardından eşleştirme ve erişim merkezlerini kullanabilirsiniz. Kod sayısı yalnız bağlı aktif profilleri kapsar.</p></>}</section>;
}
