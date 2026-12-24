import type {ReactNode} from 'react';
import BrandMark from './brand-mark';
import AssistantAvatar from './assistant-avatar';

/** One identity and toolbar, shared by the live conversation and labelled home example. */
export default function AssistantSurface({children,demo=false,conversation=false,actions}:{children:ReactNode;name?:string;role?:string;demo?:boolean;conversation?:boolean;actions?:ReactNode}){
 return <div className={`assistant-surface assistant-v172${demo?' assistant-surface-demo':''}`} data-conversation={conversation}>
  <header className="assistant-surface-heading"><span className="assistant-logo">{demo?<BrandMark/>:<AssistantAvatar/>}</span><div><h3>Öğrenci Asistanı</h3>{demo&&<span className="assistant-eyebrow">Kurgusal örnekler · Gerçek öğrenci verisi içermez</span>}</div>{actions&&<div className="assistant-toolbar">{actions}</div>}</header>{children}
 </div>;
}
