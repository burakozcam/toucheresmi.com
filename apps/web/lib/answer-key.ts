import {displayExamName} from "./display-exam-name";
export function answerKeySlug(value: string) {
  return value
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function answerKeyPath(item: { id: string; publisher: { name: string }; examName: string; grade: number; educationLevel?:string;examType?:string|null;gradeLevels?:number[] }) {
  return `/cevap-anahtarlari/${answerKeySlug(`${item.educationLevel==='HIGH'?'lise-'+item.examType:item.grade+'-sinif'}-${item.publisher.name}-${item.examName}`)}-${item.id}`;
}

/** Clean repeated filename labels for display; never change the persisted URL. */
export function answerKeyTitle(item:{publisher:{name:string};examName:string;grade:number;educationLevel?:string;examType?:string|null;gradeLevels?:number[];examDate?:string|null}){
 const name=displayExamName(item.examName,{publisherName:item.publisher.name,grade:item.grade});
 const date=item.examDate&&Number.isFinite(Date.parse(item.examDate))?new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul'}).format(new Date(item.examDate)):null;
 return `${item.publisher.name} ${answerKeyLevel(item)} ${name} Cevap Anahtarı${date?' · '+date:''}`;
}

export function answerKeyLevel(item:{grade:number;educationLevel?:string;examType?:string|null;gradeLevels?:number[]}){
 return item.educationLevel==='HIGH'?`${item.examType==='LISE_GENEL'?'Lise genel':item.examType??'Lise'} · ${(item.gradeLevels??[]).map(n=>n===13?'Mezun':n+'. Sınıf').join(', ')}`:`${item.grade}. Sınıf`;
}
