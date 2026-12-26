'use strict';
const {test}=require('node:test'),A=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const d=require('../scripts/voice-distribution.cjs');
const {releaseHeaders}=require('../apps/web/scripts/release-headers.cjs');
const source=path.resolve(__dirname,'..'),pack=process.env.KS_VOICE_ASSET_ROOT;
function temp(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ks-voice-distribution-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir;}
test('voice pack: missing approval-independent operator input fails before model staging',t=>{
 const stage=temp(t);A.throws(()=>d.stageAssets(source,stage),/KS_VOICE_ASSET_ROOT/);A.deepEqual(fs.readdirSync(stage),[]);
});
test('voice pack: exact size and checksum, traversal and ancestor symlinks fail closed',t=>{
 const dir=temp(t),file=d.manifest.packFiles[0];fs.mkdirSync(path.dirname(path.join(dir,file.path)),{recursive:true});fs.writeFileSync(path.join(dir,file.path),'invalid');
 A.throws(()=>d.verifyFiles(dir,[file]),/checksum\/size/);A.throws(()=>d.safeFile(dir,'../private'),/Invalid/);
 fs.symlinkSync(dir,dir+'-link');t.after(()=>fs.unlinkSync(dir+'-link'));A.throws(()=>d.safeFile(dir+'-link',file.path),/symlink/);
 fs.unlinkSync(path.join(dir,file.path));fs.symlinkSync(__filename,path.join(dir,file.path));A.throws(()=>d.verifyFiles(dir,[file]),/symlink/);
});
test('voice pack: accepted pinned binaries stage with all source notices and without unrelated review files',t=>{
 A.ok(pack,'Set KS_VOICE_ASSET_ROOT to the reviewed offline pack');const stage=temp(t);
 fs.mkdirSync(path.join(stage,'apps/web'),{recursive:true});fs.cpSync(path.join(source,'apps/web/public'),path.join(stage,'apps/web/public'),{recursive:true});
 const result=d.stageAssets(source,stage,pack);A.equal(result.files,9);A.equal(result.bytes,243953356);
 A.equal(d.verifyPublic(path.join(stage,'apps/web/public')),54);A.equal(fs.existsSync(path.join(stage,'design-reviews/v213-device-voice')),false);
 const broken=temp(t);A.throws(()=>d.stageAssets(source,broken,path.join(pack,'missing')));A.deepEqual(fs.readdirSync(broken),[]);
});
test('voice CSP survives installed config, keeps document policy and worker-only blob execution',()=>{
 const old="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; connect-src 'self'; object-src 'none'";
 const rows=releaseHeaders([{source:'/:path*',headers:[{key:'Content-Security-Policy',value:old},{key:'X-Test-Preserved',value:'yes'}]}]);
 const global=rows.find(r=>r.source==='/:path*');A.equal(global.headers[1].value,'yes');A.ok(global.headers[0].value.startsWith(old));A.doesNotMatch(global.headers[0].value,/script-src[^;]*blob:|'unsafe-eval'/);
 for(const name of ['seda','vosk']){const worker=rows.filter(r=>r.source===`/voice-engine/${name}-worker.js`).flatMap(r=>r.headers).find(h=>h.key==='Content-Security-Policy').value;A.match(worker,/script-src 'self' blob: 'wasm-unsafe-eval'/);A.doesNotMatch(worker,/'unsafe-eval'|https?:/);}
 for(const source of ['/voice-assets/:path*','/voice-engine/:path*'])A.ok(rows.find(r=>r.source===source).headers.some(h=>h.key==='Cache-Control'&&h.value.includes('must-revalidate')));
 A.ok(rows.find(r=>r.source==='/demo/ogrenci').headers.some(h=>h.key==='Permissions-Policy'&&h.value.includes('microphone=(self)')));
});
test('voice HTTP verification rejects unsafe origins and redirects without reading a body',async t=>{
 const original=global.fetch;t.after(()=>{global.fetch=original;});let calls=0;
 global.fetch=async(_url,options)=>{calls++;A.equal(options.redirect,'error');A.equal(options.credentials,'omit');throw Error('redirect-blocked');};
 for(const url of ['http://example.test','https://example.test/path','https://user:pass@example.test','https://example.test/?q=1'])await A.rejects(d.verifyHttp(url),/HTTPS origin/);
 A.equal(calls,0);await A.rejects(d.verifyHttp('https://example.test'),/redirect-blocked/);A.equal(calls,1);
});
test('voice HTTP verification rejects wrong hashes and cancels oversized streams',async t=>{
 const original=global.fetch;t.after(()=>{global.fetch=original;});
 global.fetch=async()=>new Response('tampered',{headers:{'X-Content-Type-Options':'nosniff'}});
 await A.rejects(d.verifyHttp('https://example.test'),/checksum/);
 let cancelled=false;global.fetch=async()=>({ok:true,headers:new Headers({'X-Content-Type-Options':'nosniff'}),body:{getReader:()=>({read:async()=>({done:false,value:new Uint8Array(d.manifest.packFiles[0].bytes+1)}),cancel:async()=>{cancelled=true;}})}});
 await A.rejects(d.verifyHttp('https://example.test'),/size limit/);A.equal(cancelled,true);
 global.fetch=async()=>new Response('x');await A.rejects(d.verifyHttp('https://example.test'),/nosniff/);
});
