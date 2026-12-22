/** Matching values only. Never remove leading zeroes or infer a missing identifier. */
export const exactStudentNumber=(value:string|undefined|null)=>(value??'').normalize('NFC').trim();
export function studentNameKey(value:string|undefined|null){
 return (value??'').normalize('NFKC').trim().toLocaleUpperCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'I').replace(/\s+/g,' ');
}
export function sameStudentIdentity(a:{studentNo?:string|null;name?:string|null},b:{studentNo?:string|null;name?:string|null}){
 const number=exactStudentNumber(a.studentNo),name=studentNameKey(a.name);
 return !!number&&!!name&&number===exactStudentNumber(b.studentNo)&&name===studentNameKey(b.name);
}
