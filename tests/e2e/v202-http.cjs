'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {tokens}=require('../../test-results/v202/fixture.json'),{protectedToolAssets:assets}=require('../../apps/web/scripts/protected-tool-assets.cjs');
const base='http://127.0.0.1:3202',api='http://127.0.0.1:4202',checks=[];
async function mode(mode){assert.equal((await fetch(api+'/__fixture/mode',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode})})).status,200)}
async function get(url,token,kind='account',method='GET'){return fetch(base+url,{method,redirect:'manual',headers:token?{cookie:`ks-tool-session=${token}; ks-tool-kind=${kind}`}:{}})}
(async()=>{try{
 for(const asset of Object.keys(assets)){
  for(const [id,kind,status]of [[null,'account',401],['forged','account',401],['expired','account',401],['revoked','account',401],['school-denied','account',403],['dealer-denied','account',403],['portal-expired','portal',401],['portal-revoked','portal',401],['school','portal',401],['portal','account',401]]){
   const r=await get('/araclar/'+asset,id?tokens[id]:null,kind);assert.equal(r.status,status,asset+' '+id+' '+kind);assert.match(r.headers.get('cache-control'),/private.*no-store/);assert.match(r.headers.get('x-robots-tag'),/noindex/);checks.push({asset,case:id??'anonymous',kind,status});
  }
  for(const [id,kind]of [['school','account'],['dealer','account'],['student','account'],['member','account'],['portal','portal']]){
   const r=await get('/araclar/'+asset+'?embedded=1&probe=a%2Bb',tokens[id],kind);assert.equal(r.status,200,asset+' '+id);assert.deepEqual(Buffer.from(await r.arrayBuffer()),fs.readFileSync('apps/web/server-assets/pdf-tools/'+asset));checks.push({asset,case:id,status:200});
  }
  const r=await get('/araclar/'+asset+'?tool=merge',tokens.restricted);assert.equal(r.status,assets[asset]?403:200);checks.push({asset,case:'restricted editor with forged query',status:r.status});
  assert.equal((await get('/araclar/'+asset,null,'account','HEAD')).status,401);
  assert.equal((await get('/araclar/'+asset,tokens.school,'account','HEAD')).status,200);
 }
 for(const m of ['offline','malformed','redirect']){await mode(m);for(const name of Object.keys(assets)){const r=await get('/araclar/'+name,tokens.school);assert.equal(r.status,503);checks.push({asset:name,case:'API '+m,status:503});}}
 await mode('normal');
 for(const asset of Object.keys(assets))for(const p of ['/public/araclar/'+asset,'/server-assets/pdf-tools/'+asset,'/araclar/'+asset+'.gz','/araclar/'+asset+'.br','/araclar/'+asset+'.bak','/'+asset,'/apps/web/public/araclar/'+asset,'/_next/static/'+asset]){const r=await get(p,tokens.school);assert([403,404].includes(r.status),p+' '+r.status);checks.push({path:p,status:r.status});}
 const post=await fetch(base+'/api/tool-session',{method:'POST',headers:{origin:base,authorization:'Bearer '+tokens.school}});assert.equal(post.status,200);assert.match(post.headers.get('set-cookie'),/HttpOnly/);assert.equal((await get('/api/tool-session')).status,401);
 console.log('PASS',checks.length,'production-build HTTP authorization and alternate-path checks');
 }finally{await mode('normal');fs.writeFileSync('test-results/v202/http.json',JSON.stringify({checks},null,2));}})().catch(e=>{console.error(e);process.exitCode=1});
