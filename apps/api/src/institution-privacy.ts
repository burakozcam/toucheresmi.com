/** Response boundary for institution users. Never changes stored snapshots or admin data. */
export function institutionPrivacy(value:any):any{
 if(typeof value==='string')return value.replace(/\d{11}/g,'[gizli]');
 if(Array.isArray(value))return value.map(institutionPrivacy);
 if(!value||typeof value!=='object'||value instanceof Date)return value;
 return Object.fromEntries(Object.entries(value).filter(([key])=>!['sourceRecordKeys','identityEncrypted','identityHash','tc','tcNo','nationalId','raw','rawLine','sourceLine','sourceText','passwordHash','setupTokenHash'].includes(key)).map(([key,val])=>[key,institutionPrivacy(val)]));
}
