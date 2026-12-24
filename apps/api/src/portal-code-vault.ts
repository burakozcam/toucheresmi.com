import crypto from 'node:crypto';
import {env} from './config';
import {SecurityError} from './security-errors';
import {portalHash} from './automatic-portals';

type CodeScope={schoolId:string;academicYear:string;studentNo:string};
function key(){
 if(!env.MFA_ENCRYPTION_KEY)throw new SecurityError(503,'Kodların güvenli saklanması için sunucu şifreleme anahtarı yapılandırılmalıdır.','CODE_VAULT_UNCONFIGURED');
 return crypto.createHmac('sha256',Buffer.from(env.MFA_ENCRYPTION_KEY,'hex')).update('kurumsal-student-code-vault-v1').digest();
}
const aad=(scope:CodeScope)=>Buffer.from(JSON.stringify([scope.schoolId,scope.academicYear,scope.studentNo]));
/** Separate derived key and authenticated institution/year/person binding. Never log envelopes or codes. */
export function sealPortalCode(code:string,scope:CodeScope){
 const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key(),iv);cipher.setAAD(aad(scope));
 return 'v1.'+Buffer.concat([iv,cipher.update(code,'utf8'),cipher.final(),cipher.getAuthTag()]).toString('base64url');
}
export function openPortalCode(portal:CodeScope&{codeCiphertext?:string|null;codeHash:string|null}){
 if(!portal.codeCiphertext||!portal.codeHash)return null;
 try{
  if(!portal.codeCiphertext.startsWith('v1.'))throw Error();
  const bytes=Buffer.from(portal.codeCiphertext.slice(3),'base64url');if(bytes.length!==52)throw Error();
  const cipher=crypto.createDecipheriv('aes-256-gcm',key(),bytes.subarray(0,12));cipher.setAAD(aad(portal));cipher.setAuthTag(bytes.subarray(-16));
  const code=Buffer.concat([cipher.update(bytes.subarray(12,-16)),cipher.final()]).toString('utf8');
  if(!/^[A-Za-z0-9_-]{24}$/.test(code)||portalHash(code)!==portal.codeHash)throw Error();
  return code;
 }catch(e){if(e instanceof SecurityError)throw e;throw new SecurityError(503,'Saklanan erişim kodu doğrulanamadı. Mevcut kod yenilenmedi.','CODE_VAULT_UNREADABLE');}
}
