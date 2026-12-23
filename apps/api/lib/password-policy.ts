/** Shared browser/server rules. Never records or transmits a password. */
export const passwordMinimum=(role?:string)=>role==='SUPER_ADMIN'?15:['SCHOOL_ADMIN','TEACHER'].includes(role??'')?8:6;
const common=new Set(['password','passwordpassword','password123456789','123456','1234567','12345678','123456789','123456789012345','1234567890123456','qwertyuiopasdfgh','kurumsalsinav123','sifre1234567890','administrator123','iloveyouiloveyou','000000000000000','abc123','654321','123123','111111','asdasd']);
export function passwordIssue(value:string,minimum=6){
 const length=Array.from(value).length;
 if(length<minimum)return `En az ${minimum} karakter kullanın. Kelimeler ve boşluklar kullanabilirsiniz.`;
 if(length>128)return 'En fazla 128 karakter kullanın.';
 const compact=value.toLocaleLowerCase('tr-TR').replace(/\s/g,'');
 if(compact.length<minimum||common.has(compact)||new Set(compact).size<3||/^(.{1,4})\1{2,}$/u.test(compact)||/^(?:password|parola|sifre|şifre|kurumsalsinav|qwerty|admin|administrator|welcome|letmein|iloveyou)[0-9!@#.*_-]*$/i.test(compact)||'abcdefghijklmnopqrstuvwxyz'.includes(compact)||'123456789012345678901234567890'.includes(compact))return 'Bu şifre çok yaygın veya kolay tahmin ediliyor. Farklı bir parola cümlesi seçin.';
 return null;
}
export function passwordStrength(value:string,minimum=6){
 if(passwordIssue(value,minimum))return {level:0,label:'Güvenli değil'} as const;
 const length=Array.from(value).length,groups=[/[a-zçğıöşü]/u,/[A-ZÇĞİÖŞÜ]/u,/\d/,/[^\p{L}\p{N}]/u].filter(r=>r.test(value)).length;
 return length>=14&&new Set(value.toLocaleLowerCase('tr-TR')).size>=7||length>=10&&groups>=3?{level:2,label:'Güçlü şifre'} as const:{level:1,label:'Az güvenli — daha uzun ve farklı kelimeler kullanın'} as const;
}
