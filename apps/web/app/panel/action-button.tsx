"use client";
import {Children,isValidElement,forwardRef,useRef,type ReactNode,type ButtonHTMLAttributes} from 'react';
import UiIcon from '../ui-icon';
export type ActionIntent='evaluate'|'advanced'|'danger'|'save'|'manage'|'neutral'|'key'|'activate'|'refresh'|'pdf'|'excel'|'search'|'back'|'next'|'preview';
const icons:Record<ActionIntent,string>={evaluate:'check',advanced:'sliders',danger:'trash',save:'check',manage:'document',neutral:'document',key:'key',activate:'users',refresh:'convert',pdf:'download',excel:'grid',search:'search',back:'arrow-left',next:'arrow-right',preview:'search'};
type Props=ButtonHTMLAttributes<HTMLButtonElement>&{intent?:ActionIntent;loading?:boolean};
/** Presentation only: callers keep their handlers, disabled conditions and role checks. */
const ActionButton=forwardRef<HTMLButtonElement,Props>(function ActionButton({intent='neutral',loading=false,children,...props},ref){
 const lastPress=useRef(-Infinity);
 const resolved=intent==='neutral'?semanticIntent(children):intent;
 return <button data-help-id="panel-action-button-1" {...props} ref={ref} disabled={props.disabled||loading} data-intent={resolved} aria-busy={loading||undefined} onClick={event=>{if(['save','danger','key','activate','pdf'].includes(resolved)){const now=performance.now();if(now-lastPress.current<300){event.preventDefault();return;}lastPress.current=now;}props.onClick?.(event)}}>
  {loading?<span className="action-spinner" aria-hidden="true"/>:resolved!=='neutral'&&!hasIcon(children)?<UiIcon name={icons[resolved]}/>:null}{children}
 </button>;
});
function hasIcon(children:ReactNode):boolean{return Children.toArray(children).some(child=>isValidElement(child)&&(child.type===UiIcon||hasIcon((child.props as {children?:ReactNode}).children)));}
export default ActionButton;

function semanticIntent(children:ReactNode):ActionIntent{const text=Children.toArray(children).map(c=>typeof c==='string'?c:isValidElement(c)?Children.toArray((c.props as {children?:ReactNode}).children).filter(v=>typeof v==='string').join(' '):'').join(' ').toLocaleLowerCase('tr');return /sil|kaldır/.test(text)?'danger':/excel|xlsx/.test(text)?'excel':/pdf|indir/.test(text)?'pdf':/şifre|parola/.test(text)?'key':/kaydet|yayınla/.test(text)?'save':/önizle/.test(text)?'preview':/düzenle|yönet/.test(text)?'manage':/yenile|sıfırla/.test(text)?'refresh':/geri|önceki/.test(text)?'back':/sonraki|devam/.test(text)?'next':/ara$/.test(text)?'search':'neutral';}
