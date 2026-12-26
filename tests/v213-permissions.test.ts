import test from 'node:test';import assert from 'node:assert/strict';import config from '../apps/web/next.config';
test('v213 microphone permission is scoped to assistant pages; other routes retain denial',async()=>{const headers=await config.headers!(),policy=(source:string)=>headers.find(h=>h.source===source)?.headers.find(h=>h.key==='Permissions-Policy')?.value;assert.match(policy('/:path*')!,/microphone=\(\)/);for(const source of ['/','/demo/ogrenci','/sonuclarim','/sonuclar'])assert.match(policy(source)!,/microphone=\(self\)/);assert.equal(headers.filter(h=>h.headers.some(h=>h.key==='Permissions-Policy'&&h.value.includes('microphone=(self)'))).length,4)});
test('Turkish package permission keeps the same four routes and the local helper is absent from production CSP',async()=>{
 const previous=process.env.NODE_ENV;
 try{process.env.NODE_ENV='production';const headers=await config.headers!();const root=headers.find(h=>h.source==='/:path*')!.headers;
  assert.match(root.find(h=>h.key==='Permissions-Policy')!.value,/on-device-speech-recognition=\(\)/);
  assert.equal(headers.filter(h=>h.headers.some(h=>h.key==='Permissions-Policy'&&h.value.includes('on-device-speech-recognition=(self)'))).length,4);
  assert(!root.find(h=>h.key==='Content-Security-Policy')!.value.includes('127.0.0.1:3223'));
  process.env.NODE_ENV='development';const dev=await config.headers!();assert(dev.find(h=>h.source==='/:path*')!.headers.find(h=>h.key==='Content-Security-Policy')!.value.includes('http://127.0.0.1:3223'));
 }finally{process.env.NODE_ENV=previous}
});
