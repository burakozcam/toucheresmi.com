import {kaiText} from './kai-dialogue';
export type KaiToolCommand={kind:'timer-start';minutes:number}|{kind:'timer-pause'}|{kind:'note-draft';title:string;body:string;subject:string}|{kind:'open';target:'wrong'|'analysis'|'plan'|'notes'|'timer'};
export type StudyToolCommand={id:string;command:KaiToolCommand};
export function validKaiToolCommand(value:unknown):value is KaiToolCommand{const v=value as KaiToolCommand;if(!v||typeof v!=='object')return false;if(v.kind==='timer-pause')return true;if(v.kind==='timer-start')return Number.isInteger(v.minutes)&&v.minutes>=1&&v.minutes<=300;if(v.kind==='open')return ['wrong','analysis','plan','notes','timer'].includes(v.target);return v.kind==='note-draft'&&typeof v.title==='string'&&v.title.length>0&&v.title.length<=160&&typeof v.body==='string'&&v.body.length<=20000&&typeof v.subject==='string'&&v.subject.length<=80;}
export function parseKaiTool(message:string,now=new Date()):{command?:KaiToolCommand;clarification?:string}|null{
 const text=kaiText(message),requestsTimer=/(?:sayac|kronometre|sure|dakika|dakikalik).*\b(?:baslat|kur|ac)(?:ir|abilir)?\b/.test(text);
 if(/\b(?:baslatma|acma|durdurma|etme|alma|olusturma|silme)\b/.test(text))return {clarification:'İşlem yapmadım. Hangi işlemi istediğini açıkça söyleyebilir misin?'};
 if(requestsTimer&&/(?:[-−]\s*\d+|\d+[.,]\d+)\s*(?:dakika|dk)/i.test(message))return {clarification:'Sayacı tam dakika olarak, bir ile üç yüz dakika arasında başlatabilirim. Süreyi netleştirir misin?'};
 if(/(?:sayac|kronometre)/.test(text)&&/\b(?:sonra|yarin|saatinde)\b/.test(text))return {clarification:'Zamanlanmış sayaç başlatamıyorum. Şimdi başlayacak bir süre söyleyebilirsin.'};
 if(/\b(sil|siliver|temizle|iptal et)\b/.test(text)&&/not|plan|kayit/.test(text))return {clarification:'Silme işlemi yapmadım. İlgili kaydı mevcut araçta açıp kontrol ederek onaylayabilirsin.'};
 if(/(?:sayac|kronometre).*\b(?:durdur|duraklat)(?:ur|abilir)?\b|\b(?:durdur|duraklat)(?:ur|abilir)?\b.*(?:sayac|kronometre)/.test(text))return {command:{kind:'timer-pause'}};
 if(requestsTimer){
  const raw=text.match(/\b(\d{1,3}|yirmi bes|yirmibes|yirmi|otuz|kirk bes|on bes|on|altmis) (?:dakika|dakikalik|dk)/)?.[1];
  if(!raw)return /baslat|kur/.test(text)?{clarification:'Sayacı kaç dakika için başlatayım?'}:{command:{kind:'open',target:'timer'}};
  const minutes=/^\d+$/.test(raw)?Number(raw):({'yirmi bes':25,yirmibes:25,yirmi:20,otuz:30,'kirk bes':45,'on bes':15,on:10,altmis:60} as Record<string,number>)[raw];
  return minutes>=1&&minutes<=300?{command:{kind:'timer-start',minutes}}:{clarification:'Bir ile üç yüz dakika arasında bir süre söyleyebilir misin?'};
 }
 if(/\bnot (?:et|al|olustur)$/.test(text)){
  const body=message.replace(/\s+not\s+(?:et|al|oluştur)[.!?]*$/iu,'').trim();if(body.length<4)return {clarification:'Notuna ne yazayım?'};
  const subject=/matematik/.test(text)?'Matematik':/turkce/.test(text)?'Türkçe':/fen/.test(text)?'Fen bilimleri':'';
  let content=body;if(/^yarin\b/.test(text)){const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now),part=(type:string)=>Number(parts.find(p=>p.type===type)?.value);const tomorrow=new Date(Date.UTC(part('year'),part('month')-1,part('day')+1)).toISOString().slice(0,10);content=body+'\nPlanlanan gün: '+tomorrow;}
  return {command:{kind:'note-draft',title:body.slice(0,160),body:content.slice(0,20000),subject}};
 }
 if(/yanlis defterimi ac/.test(text))return {command:{kind:'open',target:'wrong'}};
 if(/^(?:bir |yeni )?not olustur$/.test(text))return {clarification:'Notuna ne yazayım? İçeriği yazıp “not et” diyebilirsin; kaydetmeden önce onayını beklerim.'};
 if(/^yarim kalan calismama don$/.test(text))return {command:{kind:'open',target:'timer'}};
 if(/(?:son sinavimin analizini|analizimi) (?:ac|goster)/.test(text))return {command:{kind:'open',target:'analysis'}};
 if(/calisma planimi ac/.test(text))return {command:{kind:'open',target:'plan'}};
 if(/^calisma plani(?:mi)? (?:hazirla|olustur)$/.test(text))return {command:{kind:'open',target:'plan'}};
 if(/^birlikte ders calisalim$/.test(text))return {command:{kind:'open',target:'timer'}};
 if(/not defterimi ac/.test(text))return {command:{kind:'open',target:'notes'}};
 return null;
}
