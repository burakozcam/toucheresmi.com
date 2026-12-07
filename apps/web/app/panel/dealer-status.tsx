"use client";
import ActionButton from "./action-button";
export type DealerPolicy={capabilityOverrides?:Record<string,boolean>|null;dailyUsed:number;dailyStudentLimit:number|null;dailyRemaining:number|null;restrictedRegions:boolean};
export default function DealerStatus({data,error,onRefresh}:{data:DealerPolicy|null;error:string;onRefresh:()=>void}){
 return <aside className="dealer-status">{error?<span role="alert">{error}</span>:data?<span><strong>Bugünkü öğrenci kotan: {data.dailyUsed} / {data.dailyStudentLimit??"Sınırsız"}</strong> · Kalan: {data.dailyRemaining??"Sınırsız"} · Bölge: {data.restrictedRegions?"Sınırlandırılmış":"Serbest"}</span>:<span>Kota bilgileri yükleniyor…</span>}<ActionButton data-help-id="panel-dealer-status-1" intent="manage" className="button button-quiet" onClick={onRefresh}>Kotayı yenile</ActionButton></aside>;
}
