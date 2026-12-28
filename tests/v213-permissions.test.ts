import test from 'node:test';
import assert from 'node:assert/strict';
import config from '../apps/web/next.config';
test('Written assistant pages deny microphone and device recognition while preserving camera and location scopes',async()=>{
 const rows=await config.headers!();
 for(const row of rows)for(const header of row.headers)if(header.key==='Permissions-Policy'){
  assert.match(header.value,/microphone=\(\)/,row.source);
  assert.match(header.value,/on-device-speech-recognition=\(\)/,row.source);
 }
 const general=rows.find(row=>row.source==='/:path*')!.headers.find(h=>h.key==='Permissions-Policy')!.value;
 assert.match(general,/camera=\(self\)/);assert.match(general,/geolocation=\(\)/);
 assert.match(rows.find(row=>row.source==='/sonuclar')!.headers.find(h=>h.key==='Permissions-Policy')!.value,/geolocation=\(self\)/);
 assert(!rows.some(row=>row.source.startsWith('/voice-engine/')));
});
test('No local speech service is allowed by development or production CSP; PDF/OCR and private headers remain',async()=>{
 const previous=process.env.NODE_ENV;
 try{for(const environment of ['production','development']){
  process.env.NODE_ENV=environment;const rows=await config.headers!();
  const csp=rows.find(row=>row.source==='/:path*')!.headers.find(h=>h.key==='Content-Security-Policy')!.value;
  assert(!csp.includes('3223'));assert.match(csp,/worker-src 'self' blob:/);assert.match(csp,/wasm-unsafe-eval/);
  for(const route of ['/eposta-tercihleri','/gizlilik-basvurusu','/google-ile-giris'])assert.match(rows.find(row=>row.source===route)!.headers.find(h=>h.key==='Cache-Control')!.value,/no-store/);
 }}finally{process.env.NODE_ENV=previous}
});

test('The standard staging wrapper retires voice permissions from an installed legacy config without changing camera, location or redirects',()=>{
 const {releaseHeaders}=require('../apps/web/scripts/release-headers.cjs');
 const rows=[{source:'/:path*',headers:[{key:'Permissions-Policy',value:'camera=(self), microphone=(), geolocation=()'},{key:'Content-Security-Policy',value:"default-src 'self'; worker-src 'self' blob:"}]},
 ...['/','/demo/ogrenci','/sonuclarim','/sonuclar'].map(source=>({source,headers:[{key:'Permissions-Policy',value:'camera=(self), microphone=(self), on-device-speech-recognition=(self), geolocation=(self)'}]})),
 {source:'/voice-engine/seda-worker.js',headers:[{key:'Content-Security-Policy',value:"script-src blob:"}]},
 {source:'/voice-assets/:path*',headers:[{key:'Cache-Control',value:'public'}]},
 {source:'/camera-only',headers:[{key:'Permissions-Policy',value:'camera=(self)'}]}];
 const original=JSON.stringify(rows),result=releaseHeaders(rows);
 assert.equal(JSON.stringify(rows),original,'Installed settings must not be mutated');
 for(const row of result)for(const h of row.headers)if(h.key==='Permissions-Policy'){
  assert.match(h.value,/microphone=\(\)/);assert.match(h.value,/on-device-speech-recognition=\(\)/);assert.match(h.value,/camera=\(self\)/);
 }
 assert.match(result.find((r:any)=>r.source==='/sonuclar').headers[0].value,/geolocation=\(self\)/);
 assert(!result.some((r:any)=>r.source.startsWith('/voice-')));
 const csp=result.find((r:any)=>r.source==='/:path*').headers.find((h:any)=>h.key==='Content-Security-Policy').value;
 assert.match(csp,/worker-src 'self' blob:/);assert.match(csp,/default-src 'self'/);
});
