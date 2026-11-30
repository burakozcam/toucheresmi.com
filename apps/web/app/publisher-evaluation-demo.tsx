'use client';
import PublisherLogo from './publisher-logo';
import UiIcon from './ui-icon';
import {useHomeScene,SceneProgress} from './use-home-scene';
import type {PublisherPage} from '../lib/publisher-pages';
const steps=[['upload','Optik sonuçlar alınır'],['school','Kurum ve şube sonuçları karşılaştırılır'],['results','Türkiye geneli sıralama oluşur'],['document','Öğrenci karnesi hazırlanır']];
const points=[[114,106],[200,82],[280,130],[382,104],[468,98]];
/** Schematic outline and institution markers are illustrative, never participation data. */
export default function PublisherEvaluationDemo({publisher}:{publisher:PublisherPage}){
 const scene=useHomeScene(12000,3);
 return <section ref={scene.root} className="publisher-evaluation-demo" aria-label={`${publisher.name} Türkiye geneli değerlendirme demosu`}>
  <header className="publisher-demo-top"><PublisherLogo id={publisher.id} name={publisher.name} version={publisher.logoUpdatedAt} className="publisher-demo-logo"/><strong>{publisher.name}<small>Türkiye geneli değerlendirme</small></strong><UiIcon name="results"/></header>
  <div className="publisher-demo-label">Temsili değerlendirme</div>
  <svg className="publisher-turkey-map" viewBox="0 0 600 235" role="img" aria-label="Türkiye haritasında temsili kurum noktaları">
   <path className="turkey-outline" d="M46 53 68 46 80 26 103 24 119 41 108 56 100 67 124 73 143 63 156 60 180 63 207 52 233 49 259 56 280 58 305 53 332 56 357 49 381 55 402 61 425 50 446 48 463 39 485 43 498 56 520 64 534 83 553 90 559 108 551 119 569 130 556 141 540 139 532 154 514 157 496 151 480 156 460 149 444 153 429 149 409 155 389 147 370 151 351 143 328 146 316 154 304 153 295 166 284 166 279 184 269 189 264 176 270 164 257 161 239 165 222 175 206 173 190 161 175 158 167 170 154 173 145 164 127 158 119 146 100 150 90 141 73 146 66 132 80 124 64 121 69 109 54 108 62 94 49 87 57 76 40 68Z"/>
   <g className="publisher-map-lines">{points.slice(1).map(([x,y],i)=><path key={i} data-active={scene.step>0} d={`M${points[0][0]} ${points[0][1]} Q300 35 ${x} ${y}`}/>)}</g>
   {points.map(([x,y],i)=><g key={i} className="publisher-map-point" data-active={scene.step>=Math.min(3,i)}><circle cx={x} cy={y} r="12"/><circle cx={x} cy={y} r="4"/><text x={x} y={y+28} textAnchor="middle">Kurum {String.fromCharCode(65+i)}</text></g>)}
  </svg>
  <ol className="publisher-demo-steps">{steps.map(([icon,label],i)=><li key={label} data-active={scene.step>=i} aria-current={scene.step===i?'step':undefined}><UiIcon name={icon}/><span>{label}</span>{scene.step>i&&<UiIcon name="check"/>}</li>)}</ol>
  <p className="publisher-demo-note">Süreç örneğidir. Kurum noktaları ve gösterim gerçek katılım veya sıralama verisi değildir.</p>
  <SceneProgress/>{scene.controls}
 </section>;
}
