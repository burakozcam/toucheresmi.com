export type StudentNotice={id:string;title:string;summary:string;kind:'RESULT'|'ANSWER_KEY'|'EXAM'|'GENERAL';date:string;updatedAt?:string;reportId?:string;answerKey?:{id:string;examName:string;grade:number;publisher:{name:string}}};
/** Inputs are already authorized. Never accept peer results or raw class rows. */
export function studentNotices(announcements:any[],results:{grantId:string;examName:string;createdAt:Date|string}[]):StudentNotice[]{
 const now=Date.now(),notices:StudentNotice[]=announcements.map(a=>{
  const p=a.publication,publicKey=p?.published&&+new Date(p.publishedAt)<=now&&p.publisher?.active&&(p.opticalKey?.active||p._count?.files>0);
  const kind=a.sourceEvent?.startsWith('exam:')?'EXAM':a.category==='ANSWER_KEY'||a.source==='ANSWER_KEY'?'ANSWER_KEY':a.category==='EXAM'?'EXAM':'GENERAL';
  return{id:a.id,title:a.title,summary:a.summary,kind,date:a.source==='RELEASE'&&!a.releaseDate&&+new Date(a.startsAt)<86400000?'':new Date(a.startsAt).toISOString(),...(a.updatedAt&&+new Date(a.updatedAt)>+new Date(a.createdAt??a.startsAt)+1000?{updatedAt:new Date(a.updatedAt).toISOString()}:{}),...(publicKey?{answerKey:{id:p.id,examName:p.examName,grade:p.grade,publisher:{name:p.publisher.name}}}:{})};
 });
 for(const row of results)notices.push({id:'result:'+row.grantId,title:row.examName,summary:'Sınav sonucun hazır.',kind:'RESULT',date:new Date(row.createdAt).toISOString(),reportId:row.grantId});
 return notices.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id)).slice(0,100);
}
export function permittedFirstName(names:(string|null|undefined)[]){
 const available=names.filter((name):name is string=>!!name?.trim()).map(name=>name.trim().replace(/\s+/g,' '));
 if(!available.length||new Set(available.map(name=>name.toLocaleUpperCase('tr-TR'))).size!==1)return undefined;
 return available[0].split(' ')[0];
}
