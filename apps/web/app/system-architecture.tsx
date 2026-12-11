"use client";
import BrandMark from './brand-mark';
import {useState,type CSSProperties} from 'react';
import UiIcon from './ui-icon';
import {useHomeScene,SceneProgress} from './use-home-scene';

// User workflows, not processes or services. PDF workspaces form one area.
export const platformModules=[
 ['upload','Optik değerlendirme'],['sliders','FMT tanıma'],['search','Sınav önerisi'],['results','Puan ve sıralama'],
 ['activity','Kazanım analizi'],['document','Rapor ve belge araçları'],['users','Öğrenci ve kurum'],['folder','Veri yönetimi'],
 ['key','Güvenlik ve yetki'],['list','Duyuru merkezi'],['book','Kullanım rehberi'],['share','Zamanlanmış paylaşım'],
];
const positions=[[0,0],[1,0],[2,0],[3,0],[3,1],[3,2],[3,3],[2,3],[1,3],[0,3],[0,2],[0,1]];
// Preparation → evaluation → results → reports; publication → announcements.
const flows=[[7,1],[1,2],[2,0],[0,3],[3,4],[4,5],[3,6],[5,11],[7,9],[9,6],[10,0],[8,6]];
export default function SystemArchitecture(){
 const {root,step,select,restart}=useHomeScene(3800,platformModules.length-1,true);
 const [selected,setSelected]=useState<number|null>(null),[flowPaused,setFlowPaused]=useState(false),[revision,setRevision]=useState(0);
 const choose=(i:number)=>{select(i);setSelected(i);setFlowPaused(false);setRevision(r=>r+1)};
 const replay=()=>{setSelected(null);setFlowPaused(false);setRevision(r=>r+1);restart()};
 return <section ref={root} className="system-architecture" data-flow-manual={selected!==null} data-flow-paused={flowPaused} aria-label="Platformun işlevsel alanlarının temsili akışı">
  <div className="architecture-heading"><UiIcon name="activity"/><span>{platformModules.length} işlevsel alan. Tek platform.</span><small>Kullanıcı iş akışlarının temsili gösterimi</small></div>
  <div className="architecture-map"><svg key={revision} viewBox="0 0 480 480" preserveAspectRatio="none" aria-hidden="true">{flows.map(([from,to],i)=>{
   const [a,b]=positions[from],[c,d]=positions[to],path=`M${a*120+60} ${b*120+60} L${c*120+60} ${d*120+60}`;
   return <g key={i} data-connected={from===step||to===step}><path d={path}/><path className="architecture-flow" pathLength="100" style={{'--flow-offset':i/flows.length} as CSSProperties} d={path}/></g>;
  })}</svg><div className="architecture-core" aria-hidden="true"><BrandMark/></div>
  {platformModules.map(([icon,name],i)=><button style={{gridColumn:positions[i][0]+1,gridRow:positions[i][1]+1}} type="button" onClick={()=>choose(i)} aria-pressed={step===i} className="architecture-module" data-area={i===8?"security":undefined} data-active={step===i} key={name}><UiIcon name={icon}/><span>{name}</span><i aria-hidden="true"/></button>)}</div>
  <p className="architecture-description" role="status"><strong>{platformModules[step][1]}</strong> · {step===0?"TXT ve seçili anahtar değerlendirmeye gider; sonuç puan ve sıralamaya aktarılır.":step===5?"Hesaplanan sonuç rapora dönüşür; paylaşım için yayın ve alıcı izinleri gerekir.":step===8?"Kurum ve oturum denetimi, öğrencinin izin verilen sonuçlara erişimini sınırlar.":step===11?"Rapor, seçili alıcılara tanımlanan zaman aralığında açılır.":`${platformModules[step][1]} ile ilişkili akış çizgileri vurgulanıyor. Kaynak ve hedef modülleri birlikte incele.`}</p><button className="button button-quiet" onClick={replay}>Seçimi temizle</button><SceneProgress/><div className="studio-actions scene-controls"><button className="button button-quiet" onClick={()=>{if(selected===null){select(step);setSelected(step);setFlowPaused(true)}else setFlowPaused(v=>!v)}}>{flowPaused?'Oynat':'Durdur'}</button><button className="button button-quiet" onClick={()=>{if(selected===null)replay();else{setFlowPaused(false);setRevision(r=>r+1)}}}>Yeniden oynat</button><button className="button button-quiet" onClick={replay}>Otomatik tanıtıma dön</button></div>
 </section>;
}
