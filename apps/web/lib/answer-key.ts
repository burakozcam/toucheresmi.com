export function answerKeySlug(value: string) {
  return value
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function answerKeyPath(item: { id: string; publisher: { name: string }; examName: string; grade: number }) {
  return `/cevap-anahtarlari/${answerKeySlug(`${item.grade}-sinif-${item.publisher.name}-${item.examName}`)}-${item.id}`;
}

/** Clean repeated filename labels for display; never change the persisted URL. */
export function answerKeyTitle(item:{publisher:{name:string};examName:string;grade:number}){
 const escape=(value:string)=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const publisher=item.publisher.name.replace(/\s+(yayınları|yayıncılık|yayınevi)$/iu,'').trim();
 let name=item.examName.trim();
 for(let i=0;i<2;i++){
  name=name.replace(new RegExp(`^${escape(publisher)}(?:\\s+(?:yayınları|yayıncılık|yayınevi))?(?=\\s|[.:—-]|$)[\\s.:—-]*`,'iu'),'');
  name=name.replace(new RegExp(`^${item.grade}\\s*\\.?\\s*s[ıi]n[ıi]f[\\s.:—-]*`,'iu'),'');
 }
 return `${item.publisher.name} ${item.grade}. Sınıf ${name||item.examName} Cevap Anahtarı`;
}
