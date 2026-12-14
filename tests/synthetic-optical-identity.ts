import crypto from 'node:crypto';
/** Valid check digits are generated only in memory. No real or complete TC is stored. */
export function syntheticIdentity(seed:string){
 const n=900000000+crypto.createHash('sha256').update('optical-test-only:'+seed).digest().readUInt32BE(0)%100000000;
 const d=[...String(n)].map(Number);d.push((((d[0]+d[2]+d[4]+d[6]+d[8])*7-d[1]-d[3]-d[5]-d[7])%10+10)%10);d.push(d.reduce((a,b)=>a+b,0)%10);return d.join('');
}
/** Preserve every column, blank and EOL in the anonymous historical 7108 fixtures. */
export function synthetic7108Identities(text:string){
 return text.split(/(\r\n|\n|\r)/).map(line=>{
  if(!line.startsWith('7108')||line.length<48)return line;
  const token=line.slice(37,48).trim();
  return !token||/^(0+|\*+|-+)$/.test(token)?line:line.slice(0,37)+syntheticIdentity(token)+line.slice(48);
 }).join('');
}
