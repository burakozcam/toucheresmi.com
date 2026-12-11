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
