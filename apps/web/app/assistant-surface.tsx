import type {ReactNode} from 'react';
import BrandMark from './brand-mark';

/** One identity and toolbar, shared by the live conversation and labelled home example. */
export default function AssistantSurface({children,demo=false,conversation=false,actions}:{children:ReactNode;name?:string;role?:string;demo?:boolean;conversation?:boolean;actions?:ReactNode}){
 return <div className={`assistant-surface assistant-v172${demo?' assistant-surface-demo':''}`} data-conversation={conversation}>
  <header className="assistant-surface-heading"><span className="assistant-logo"><BrandMark/></span><div><h3>Öğrenci Asistanı</h3>{demo&&<span className="assistant-eyebrow">Örnek görünüm · canlı sohbet değildir</span>}</div>{actions&&<div className="assistant-toolbar">{actions}</div>}</header>{children}
 </div>;
}
