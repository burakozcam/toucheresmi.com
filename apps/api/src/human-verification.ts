import crypto from "node:crypto";
export type HumanConfig={enabled:boolean;secret:string;siteKey:string;hostname:string;minScore?:number;provider?:"turnstile"|"recaptcha-v2"|"recaptcha-v3"};
export type HumanFailure={reason:"configuration"|"token"|"replay"|"capacity"|"transport"|"provider"|"hostname"|"expired"|"action"|"score";providerCodes?:string[]};
// Providers enforce one-use globally. This also rejects simultaneous/replayed requests
// in this process without storing raw tokens. Expired entries are bounded and removed.
const caches=new WeakMap<typeof fetch,Map<string,number>>();
const knownCodes=new Set(["missing-input-secret","invalid-input-secret","missing-input-response","invalid-input-response","bad-request","timeout-or-duplicate","internal-error"]);
export async function verifyHuman(token:unknown,action:string,config:HumanConfig,request:typeof fetch=fetch,onFailure?:(failure:HumanFailure)=>void){
 const fail=(reason:HumanFailure["reason"],providerCodes?:string[])=>{onFailure?.({reason,...(providerCodes?.length?{providerCodes}:{})});return false;};
 if(!config.enabled)return true;
 if(!config.secret||!config.siteKey||!config.hostname)return fail("configuration");
 if(typeof token!=="string"||!token.length||token.length>16384)return fail("token");
 let attempts=caches.get(request);if(!attempts){attempts=new Map();caches.set(request,attempts);}
 const now=Date.now(),provider=config.provider??"turnstile";
 for(const [key,expires] of attempts)if(expires<=now)attempts.delete(key);
 const digest=crypto.createHash("sha256").update(`${provider}:${config.siteKey}:${token}`).digest("hex");
 if(attempts.has(digest))return fail("replay");
 if(attempts.size>=10000)return fail("capacity");
 attempts.set(digest,now+300000);
 try{
  const url=provider.startsWith("recaptcha-")?"https://www.google.com/recaptcha/api/siteverify":"https://challenges.cloudflare.com/turnstile/v0/siteverify";
  const response=await request(url,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({secret:config.secret,response:token}),signal:AbortSignal.timeout(8000)});
  if(!response.ok)return fail("transport");
  const result=await response.json() as {success?:boolean;hostname?:string;action?:string;score?:number;challenge_ts?:string;"error-codes"?:unknown};
  const codes=Array.isArray(result?.["error-codes"])?result["error-codes"]:[];
  if(result?.success!==true||codes.length||result["error-codes"]!==undefined&&!Array.isArray(result["error-codes"]))return fail("provider",codes.filter((v):v is string=>typeof v==="string"&&knownCodes.has(v)));
  if(result.hostname!==config.hostname)return fail("hostname");
  if(provider==="recaptcha-v2"||provider==="recaptcha-v3"){
   const issued=Date.parse(result.challenge_ts??""),checkedAt=Date.now();
   if(!Number.isFinite(issued)||issued>checkedAt+30000||checkedAt-issued>120000)return fail("expired");
   if(provider==="recaptcha-v3"){
    if(result.action!==action)return fail("action");
    if(typeof result.score!=="number"||!Number.isFinite(result.score)||result.score<(config.minScore??0.5)||result.score>1)return fail("score");
   }
   return true;
  }
  return result.action===action||fail("action");
 }catch{return fail("transport");}
}
