/** Presentation only. Never use this value to identify, merge or rename a record. */
export function displayExamName(name:string,context?:{publisherName?:string;grade?:number}){
 let clean=name.replace(/\.(pdf|xlsx?|csv|txt|fmt|png|jpe?g|webp)$/i,'').replace(/_+/g,' ').replace(/\s+/g,' ').trim();
 if(context){
  const escape=(value:string)=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const publisher=context.publisherName?.replace(/\s+(yayınları|yayıncılık|yayınevi)$/iu,'').trim();
  for(let i=0;i<3;i++){
   if(publisher)clean=clean.replace(new RegExp(`^${escape(publisher)}(?:\\s+(?:yayınları|yayıncılık|yayınevi))?(?=\\s|[.:—-]|$)[\\s.:—-]*`,'iu'),'');
   if(context.grade)clean=clean.replace(new RegExp(`^${context.grade}\\s*\\.?\\s*s[ıi]n[ıi]f[\\s.:—-]*`,'iu'),'');
  }
  const title=clean.replace(/\s+cevap\s+anahtar(?:ı|ları)\s*$/iu,'').trim();if(title)clean=title;
 }
 return clean||name.trim();
}
