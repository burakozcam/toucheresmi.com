import type {ReactNode} from 'react';
import KMascot from './k-mascot';
/** Shared visual shell for the real assistant and the explicitly illustrative home story. */
export default function AssistantSurface({children,name,demo=false}:{children:ReactNode;name?:string;demo?:boolean}){return <div className={`assistant-surface${demo?' assistant-surface-demo':''}`}><header className="assistant-surface-heading"><KMascot/><div><span className="assistant-eyebrow">{demo?'ÖRNEK GÖRÜNÜM':'SONUÇLARINDAN SONRAKİ ADIM'}</span><h3>Öğrenci Asistanın</h3><p>{name?`Merhaba, ${name.trim().split(/\s+/)[0]}. Bugün hangi sonucuna bakalım?`:'Merhaba. Bugün hangi sonucuna bakalım?'}</p></div></header>{children}</div>}
