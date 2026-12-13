/** Login identifiers, not provisioned mailboxes. Shared by the admin form/server. */
export const INSTITUTION_LOGIN_DOMAIN='kurumsalsinav.com';
export const INSTITUTION_PASSWORD_NOT_SET='!PASSWORD_NOT_SET';
export function institutionLoginStem(name:string){
 const ascii=name.replace(/[ıİşŞğĞüÜöÖçÇ]/g,c=>({'ı':'i','İ':'I','ş':'s','Ş':'S','ğ':'g','Ğ':'G','ü':'u','Ü':'U','ö':'o','Ö':'O','ç':'c','Ç':'C'}[c]!))
  .normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 return (ascii||'kurum').slice(0,64);
}
export function institutionLoginAddress(localPart:string){
 const local=localPart.trim().toLowerCase();
 if(!/^[a-z0-9](?:[a-z0-9._-]{0,62}[a-z0-9])?$/.test(local)||local.includes('..'))return null;
 return local+'@'+INSTITUTION_LOGIN_DOMAIN;
}
export function institutionLoginCandidates(name:string,stableSuffix:string){
 const stem=institutionLoginStem(name),locals=[stem];
 for(let n=2;n<=64;n++){const suffix=String(n);locals.push(stem.slice(0,64-suffix.length)+suffix);}
 const suffix='-'+(stableSuffix.replace(/[^a-z0-9]/gi,'').toLowerCase().slice(-12)||'hesap');
 locals.push(stem.slice(0,64-suffix.length)+suffix);
 return [...new Set(locals.map(local=>institutionLoginAddress(local)!))];
}
export const unusedInstitutionLogin=(candidates:string[],occupied:Set<string>)=>candidates.find(email=>!occupied.has(email.toLowerCase()));

/** Never transliterate or discard a foreign domain when signing in. Legacy full addresses
 * remain exact identifiers; new local identifiers use the same rules as account creation. */
export function institutionSignInAddress(value:string){
 const input=value.trim().toLowerCase();
 if(!input.includes('@'))return institutionLoginAddress(input);
 const parts=input.split('@');
 if(parts.length!==2||!parts[0]||!parts[1]||/\s/.test(input))return null;
 const full=/^[a-z0-9](?:[a-z0-9._%+'-]*[a-z0-9])?@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(input)&&!input.includes('..')&&input.length<=254;
 if(parts[1]===INSTITUTION_LOGIN_DOMAIN)return institutionLoginAddress(parts[0])??(full?input:null);
 return full?input:null;
}
/** Strip only the exact canonical suffix. Invalid pasted text is kept for validation. */
export function institutionSignInLocal(value:string){
 const trimmed=value.trim();
 return trimmed.toLowerCase().endsWith('@'+INSTITUTION_LOGIN_DOMAIN)&&trimmed.indexOf('@')===trimmed.lastIndexOf('@')?trimmed.slice(0,-INSTITUTION_LOGIN_DOMAIN.length-1):value;
}
