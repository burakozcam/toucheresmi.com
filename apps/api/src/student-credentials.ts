import crypto from 'node:crypto';
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function temporaryStudentPassword(){
 let password='';
 do{password=Array.from({length:9},()=>alphabet[crypto.randomInt(alphabet.length)]).join('');}while(!/[A-Z]/.test(password)||!/[0-9]/.test(password));
 return password;
}
// 60 random bits; User.email's unique constraint is authoritative.
export const studentLoginEmail=()=>`${Array.from({length:12},()=>alphabet[crypto.randomInt(alphabet.length)].toLowerCase()).join('')}@ogr.kurumsalsinav.com`;
