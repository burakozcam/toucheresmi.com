'use client';
/** Navigation context only; passwords/codes and pending request bodies are never saved. */
export default function FreshMfaPrompt({message,returnTo}:{message:string;returnTo?:string}){
 if(!/iki aşamalı|2FA|güncel.*doğrulama/i.test(message))return null;
 const target=returnTo??(typeof location!=='undefined'?location.pathname+location.search:'/panel?section=school-add');
 return <a data-help-id="panel-fresh-mfa-prompt-1" className="ks-mfa-link" href={'/panel?section=account&returnTo='+encodeURIComponent(target)}>Kritik işlem için yeniden doğrula →</a>;
}
