/** Response boundary for institution users. Never changes stored snapshots or admin data. */
export function institutionPrivacy(value:any,field=''):any{
 // Signed review/digest protocol values are fixed-size hex, not identity text.
 // Masking a coincidental digit run corrupts the capability nondeterministically.
 if(typeof value==='string'){const digest=['token','signature','digest','fingerprint','sourceFingerprint','contextHash','expectedDigest','keyFingerprint','resultFingerprint','workspaceDigest','expectedWorkspaceDigest'].includes(field)&&/^[a-f0-9]{64}$/.test(value),opaqueId=(field==='id'||field.endsWith('Id')||field==='sourceVersion')&&(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value)||/^c[a-z0-9]{24,32}$/.test(value));const accessCode=['code','accessCode'].includes(field)&&(/^[A-Za-z0-9_-]{24}$/.test(value)||/^[a-f0-9]{16}$/i.test(value));return digest||opaqueId||accessCode?value:value.replace(/\d{11}/g,'[gizli]');}
 if(Array.isArray(value))return value.map(item=>institutionPrivacy(item));
 if(!value||typeof value!=='object'||value instanceof Date)return value;
 return Object.fromEntries(Object.entries(value).filter(([key])=>!['sourceRecordKeys','identityEncrypted','identityHash','tc','tcNo','nationalId','raw','rawLine','sourceLine','sourceText','passwordHash','setupTokenHash'].includes(key)).map(([key,val])=>[key,institutionPrivacy(val,key)]));
}
