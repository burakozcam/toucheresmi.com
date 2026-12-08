import test from 'node:test';
import assert from 'node:assert/strict';
import {NextRequest} from 'next/server';
import {verifyHuman,type HumanFailure} from '../apps/api/src/human-verification';
import {validToolSessionOrigin} from '../apps/web/lib/tool-session-origin';
import {POST,GET,DELETE} from '../apps/web/app/api/tool-session/route';

const config={enabled:true,secret:'test-secret',siteKey:'test-public',hostname:'example.test',provider:'recaptcha-v3' as const};
test('CAPTCHA rejects mismatched host, action, score, expired/replayed tokens with safe diagnostics',async()=>{
 let value:any={success:true,hostname:'example.test',action:'register',score:.9,challenge_ts:new Date().toISOString()};
 const provider=(async()=>({ok:true,json:async()=>value})) as typeof fetch;
 const failures:HumanFailure[]=[];
 assert.equal(await verifyHuman('fresh','register',config,provider),true);
 assert.equal(await verifyHuman('fresh','register',config,provider,f=>failures.push(f)),false);
 assert.equal(failures.at(-1)?.reason,'replay');
 for(const [reason,patch] of [['hostname',{hostname:'other.test'}],['action',{action:'login'}],['score',{score:.1}],['expired',{challenge_ts:new Date(Date.now()-121000).toISOString()}]] as const){
  const previous=value;value={...previous,...patch};
  assert.equal(await verifyHuman(reason,'register',config,provider,f=>failures.push(f)),false);
  assert.equal(failures.at(-1)?.reason,reason);value=previous;
 }
 value={success:false,'error-codes':['invalid-input-secret','arbitrary-secret-value']};
 await verifyHuman('invalid-key','register',config,provider,f=>failures.push(f));
 assert.deepEqual(failures.at(-1),{reason:'provider',providerCodes:['invalid-input-secret']});
 value={success:true,hostname:'example.test',action:'register',score:.9,challenge_ts:new Date().toISOString(),'error-codes':'malformed'};
 assert.equal(await verifyHuman('malformed-response','register',config,provider,f=>failures.push(f)),false);
 assert.equal(failures.at(-1)?.reason,'provider');
 await verifyHuman('offline','register',config,(async()=>{throw Error('secret must not be logged');}) as typeof fetch,f=>failures.push(f));
 assert.deepEqual(failures.at(-1),{reason:'transport'});
 assert(!JSON.stringify(failures).includes('test-secret'));
});

test('tool session trusts the configured external origin behind a proxy and rejects forged origins',()=>{
 const previous=process.env.WEB_ORIGIN;process.env.WEB_ORIGIN='https://example.test';
 try{
  assert(validToolSessionOrigin('https://example.test','http://localhost:3000'));
  for(const origin of [null,'null','http://localhost:3000','https://evil.test','https://example.test.evil.test'])assert(!validToolSessionOrigin(origin,'http://localhost:3000'));
 }finally{if(previous===undefined)delete process.env.WEB_ORIGIN;else process.env.WEB_ORIGIN=previous;}
});

test('tool cookie is issued only after upstream authorization, revalidated on GET, and origin guarded on DELETE',async()=>{
 const previousOrigin=process.env.WEB_ORIGIN,previousFetch=globalThis.fetch;
 process.env.WEB_ORIGIN='https://example.test';
 let calls=0,status=200;
 globalThis.fetch=(async(_url,options)=>{calls++;assert.equal((options?.headers as any).Authorization,'Bearer signed-token');return new Response(JSON.stringify(status===200?{allowed:['merge']}:{error:'Oturum geçersiz.'}),{status});}) as typeof fetch;
 const request=(method:string,origin='https://example.test')=>new NextRequest('http://localhost:3000/api/tool-session',{method,headers:{origin,authorization:'Bearer signed-token','x-forwarded-host':'evil.test'}});
 try{
  assert.equal((await POST(request('POST','https://evil.test'))).status,403);assert.equal(calls,0);
  const accepted=await POST(request('POST'));assert.equal(accepted.status,200);
  const cookie=accepted.headers.get('set-cookie')!;assert.match(cookie,/HttpOnly/i);assert.match(cookie,/Secure/i);assert.match(cookie,/SameSite=strict/i);assert.match(accepted.headers.get('cache-control')!,/no-store/);
  status=401;const denied=await POST(request('POST'));assert.equal(denied.status,401);assert.equal(denied.headers.get('set-cookie'),null);
  const get=new NextRequest('http://localhost:3000/api/tool-session?tool=merge',{headers:{cookie:'ks-tool-session=signed-token'}});
  assert.equal((await GET(get)).status,401);
  assert.equal((await DELETE(request('DELETE','https://evil.test'))).status,403);
  assert.match((await DELETE(request('DELETE'))).headers.get('set-cookie')!,/Max-Age=0/);
 }finally{globalThis.fetch=previousFetch;if(previousOrigin===undefined)delete process.env.WEB_ORIGIN;else process.env.WEB_ORIGIN=previousOrigin;}
});

test('CAPTCHA submit uses the API public key even when the web build key is stale',async()=>{
 const oldFetch=globalThis.fetch,oldWindow=(globalThis as any).window,oldKey=process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
 process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY='stale-build-key';
 globalThis.fetch=(async()=>new Response(JSON.stringify({enabled:true,provider:'recaptcha-v3',siteKey:'current-api-key'}))) as typeof fetch;
 let received:unknown;
 (globalThis as any).window={setTimeout,grecaptcha:{ready:(fn:()=>void)=>fn(),execute:async(key:string,options:unknown)=>{received={key,options};return 'fresh-submit-token';}}};
 try{
  const {getHumanToken}=await import('../apps/web/lib/human-token');
  assert.equal(await getHumanToken('register'),'fresh-submit-token');
  assert.deepEqual(received,{key:'current-api-key',options:{action:'register'}});
 }finally{globalThis.fetch=oldFetch;if(oldWindow===undefined)delete (globalThis as any).window;else (globalThis as any).window=oldWindow;if(oldKey===undefined)delete process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;else process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY=oldKey;}
});


test('raw PostgreSQL concurrency conflicts return a conflict without hiding other query failures',async()=>{
 const {Prisma}=await import('@prisma/client'),{isTransactionConflict}=await import('../apps/api/src/transaction-conflicts');
 const failure=(code:string,sqlstate?:string)=>new Prisma.PrismaClientKnownRequestError('test-only',{code,clientVersion:'test',meta:{code:sqlstate}});
 assert(isTransactionConflict(failure('P2034')));
 assert(isTransactionConflict(failure('P2010','40001')));
 assert(isTransactionConflict(failure('P2010','40P01')));
 assert(!isTransactionConflict(failure('P2010','0A000')));
 assert(!isTransactionConflict(failure('P2002')));
 assert(!isTransactionConflict(Error('40001')));
});
