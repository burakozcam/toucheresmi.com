import crypto from 'node:crypto';import jwt from 'jsonwebtoken';
import {SecurityError} from './security-errors';
export const googleDigest=(value:string)=>crypto.createHash('sha256').update(value).digest('hex');
export function googleConfiguration(){
 if(process.env.GOOGLE_OAUTH_ENABLED!=='true'||!process.env.GOOGLE_CLIENT_ID?.trim()||!process.env.GOOGLE_CLIENT_SECRET?.trim()||!process.env.GOOGLE_OAUTH_REDIRECT_URI)return null;
 try{const callback=new URL(process.env.GOOGLE_OAUTH_REDIRECT_URI),web=new URL(process.env.WEB_ORIGIN??'');for(const u of [callback,web])if(u.protocol!=='https:'&&!(process.env.NODE_ENV==='test'&&u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname)))return null;if(callback.pathname!=='/api/auth/google/callback'||callback.search||callback.hash||callback.username||callback.password||web.username||web.password)return null;return {clientId:process.env.GOOGLE_CLIENT_ID.trim(),clientSecret:process.env.GOOGLE_CLIENT_SECRET,callback:callback.href,webOrigin:web.origin};}catch{return null;}
}
let cached:{expires:number;keys:any[]}|null=null;
export async function verifyGoogleIdentity(token:string,input:{clientId:string;nonceHash:string;startedAt:Date;fetcher?:typeof fetch}){
 try{if(token.length>16384)throw Error();const decoded=jwt.decode(token,{complete:true});if(!decoded||decoded.header.alg!=='RS256'||typeof decoded.header.kid!=='string'||decoded.header.kid.length>200||(decoded.header as any).crit)throw Error();
 const fetcher=input.fetcher??fetch;async function keys(){const r=await fetcher('https://www.googleapis.com/oauth2/v3/certs',{signal:AbortSignal.timeout(8000),redirect:'error'});if(!r.ok)throw Error();const bytes=await r.text();if(bytes.length>65536)throw Error();const body=JSON.parse(bytes);if(!Array.isArray(body.keys)||body.keys.length>10)throw Error();cached={expires:Date.now()+3600000,keys:body.keys};return body.keys as any[];}
 let available=cached&&cached.expires>Date.now()?cached.keys:await keys(),jwk=available.find(k=>k.kid===decoded.header.kid&&k.kty==='RSA'&&(!k.use||k.use==='sig')&&(!k.alg||k.alg==='RS256'));if(!jwk){available=await keys();jwk=available.find(k=>k.kid===decoded.header.kid&&k.kty==='RSA'&&(!k.use||k.use==='sig')&&(!k.alg||k.alg==='RS256'));}if(!jwk)throw Error();
 const publicKey=crypto.createPublicKey({key:jwk,format:'jwk'}),claims=jwt.verify(token,publicKey,{algorithms:['RS256'],issuer:['https://accounts.google.com','accounts.google.com'],audience:input.clientId,clockTolerance:30}) as jwt.JwtPayload;
 if(typeof claims.sub!=='string'||!claims.sub||claims.sub.length>255||typeof claims.email!=='string'||!/^\S+@\S+\.\S+$/.test(claims.email)||claims.email.length>320||claims.email_verified!==true||typeof claims.nonce!=='string'||googleDigest(claims.nonce)!==input.nonceHash||typeof claims.iat!=='number'||claims.iat> Date.now()/1000+30||claims.iat<+input.startedAt/1000-60||typeof claims.exp!=='number'||claims.exp<=Date.now()/1000||claims.aud!==input.clientId||claims.azp&&claims.azp!==input.clientId)throw Error();
 return {subject:claims.sub};
 }catch{throw new SecurityError(401,'Google kimliği doğrulanamadı. Giriş işlemini yeniden başlatın.');}
}
