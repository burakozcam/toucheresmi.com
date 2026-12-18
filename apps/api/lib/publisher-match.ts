// Same Turkish transliteration and publisher suffix vocabulary as the LGS file matcher.
export function normalizePublisher(value:string){
 return value.toLocaleUpperCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/İ/g,'I').replace(/[^A-Z0-9]+/g,' ').trim();
}
export function publisherIdentity(value:string){
 return normalizePublisher(value).replace(/\b(YAYINLARI|YAYINCILIK|YAYIN|YAYINEVI)\b/g,'').replace(/\s+/g,' ').trim();
}
export function matchPublisher(name:string,publishers:{id:string;name:string;active?:boolean}[]){
 const identity=publisherIdentity(name);
 if(!identity)return null;
 const matches=publishers.filter(p=>p.active!==false&&publisherIdentity(p.name)===identity);
 return matches.length===1?matches[0].id:null;
}
