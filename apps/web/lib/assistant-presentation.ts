import {istanbulGreeting} from './session-greeting';

export function assistantPresentation(name?:string,role='STUDENT',now?:Date){
 const first=name?.trim().split(/\s+/)[0];
 const safeName=first&&!first.includes('@')?first:'';
 const staff=['SUPER_ADMIN','DEALER','SCHOOL_ADMIN'].includes(role);
 return {
  greeting:`${now?istanbulGreeting(now):'Merhaba'}${safeName?`, ${safeName}`:''}!`,
  prompt:staff?'Bugün hangi sınavı birlikte inceleyelim?':role==='PARENT'?'Bugün hangi sonucu birlikte inceleyelim?':'Bugün birlikte hangi konuya çalışalım?',
  placeholder:staff?'Sınav ve değerlendirme hakkında sor…':'Sonuçların veya tekrar edeceğin konular hakkında sor…',
 };
}
