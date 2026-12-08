import crypto from 'node:crypto';
import type {Request,Response} from 'express';
import {verifyHuman,type HumanConfig,type HumanFailure} from './human-verification';

/** Fail closed, recording only safe categories and a reference, never tokens or keys. */
export async function requireHumanVerification(req:Request,res:Response,action:string,config:HumanConfig){
 let failure:HumanFailure|undefined;
 if(await verifyHuman(req.body?.humanToken,action,config,fetch,value=>{failure=value;}))return true;
 const requestId=crypto.randomUUID();
 const unavailable=failure?.reason==='configuration'||failure?.reason==='transport'||failure?.reason==='capacity'||failure?.providerCodes?.some(code=>['missing-input-secret','invalid-input-secret','internal-error'].includes(code));
 console.warn('Human verification rejected',{requestId,action,provider:config.provider??'turnstile',...failure});
 res.status(unavailable?503:403).json({
  error:(unavailable?'Güvenlik hizmeti şu anda kullanılamıyor. Lütfen daha sonra yeniden deneyin.':'Güvenlik doğrulaması tamamlanamadı. Formu yeniden doğrulayıp tekrar deneyin.')+` Destek takip kodu: ${requestId}`,
  code:unavailable?'HUMAN_SERVICE_UNAVAILABLE':'HUMAN_VERIFICATION_FAILED',requestId,
 });
 return false;
}
