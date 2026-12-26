'use strict';
// Reviewed narrow fork of the pinned vosk-browser 0.0.8/ks2 asset.
// Adds bounded verified downloads and progress, while preserving upstream notices.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'apps/web/public/voice-assets');
const original=fs.readFileSync(path.join(dir,'vosk-0.0.8-ks2-3654b4394438.js'),'utf8');
if(crypto.createHash('sha256').update(original).digest('hex')!=='3654b4394438ef8cfce8ff93236aa61042ba4997dbfd985b5886d56f8711299a')throw Error('Pinned Vosk source changed');
const match=original.match(/var WorkerFactory = createBase64WorkerFactory\('([^']+)'/);
let worker=Buffer.from(match[1],'base64').toString();
const before='const modelPath = storagePath + "/" + modelUrl.replace(/[\\W]/g, "_");';
if(!worker.includes(before))throw Error('Vosk model path marker missing');
worker=worker.replace(before,before.replace('modelUrl.replace','"ks3_" + modelUrl.replace'));
const download='return this.Vosk.downloadAndExtract(fullModelUrl.toString(), modelPath);';
if(!worker.includes(download))throw Error('Vosk download marker missing');
async function verifiedArchive(url){
 const bytes=36847598,sha='d166cca42b55eaa088b3745804bf11b6a5ae6cd6a7c50cc56c0d08079b392d54';
 const cache=await caches.open('ks-kai-vosk-verified-v1');let response=await cache.match(url),cached=!!response;
 if(!response)response=await fetch(url,{cache:'no-store',credentials:'omit',redirect:'error'});
 if(!response.ok||Number(response.headers.get('Content-Length')||bytes)>bytes)throw Error('Model response size');
 const reader=response.body.getReader(),buffer=new Uint8Array(bytes);let offset=0,last=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;if(offset+value.length>bytes)throw Error('Model size limit');buffer.set(value,offset);offset+=value.length;if(!cached&&performance.now()-last>100){last=performance.now();postMessage({event:'progress',phase:'download',loaded:offset,total:bytes})}}}catch(e){await reader.cancel();throw e}
 postMessage({event:'progress',phase:'verify',loaded:offset,total:bytes,cached});
 const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))].map(b=>b.toString(16).padStart(2,'0')).join('');
 if(offset!==bytes||digest!==sha){await cache.delete(url);throw Error('Model integrity');}
 if(!cached)await cache.put(url,new Response(buffer));
 postMessage({event:'progress',phase:'prepare',loaded:bytes,total:bytes,cached});
 return URL.createObjectURL(new Blob([buffer],{type:'application/gzip'}));
}
worker=worker.replace(download,'return (async () => { const archiveUrl = await ('+verifiedArchive.toString()+')(fullModelUrl.toString()); try { return await this.Vosk.downloadAndExtract(archiveUrl, modelPath); } finally { URL.revokeObjectURL(archiveUrl); } })();');
const engineDir=path.join(root,'apps/web/public/voice-engine');fs.mkdirSync(engineDir,{recursive:true});
const coreHash=crypto.createHash('sha256').update(worker).digest('hex'),coreName='vosk-core-'+coreHash.slice(0,12)+'.js';
fs.writeFileSync(path.join(engineDir,coreName),worker);
const wrapper=`// Pinned Vosk worker bootstrap. Verification and decompression never run on the UI thread.
let queued=[];self.onmessage=e=>queued.push(e);
(async()=>{const url=new URL('/voice-engine/${coreName}',location.origin).href,cache=await caches.open('ks-kai-vosk-verified-v1');let r=await cache.match(url),cached=!!r;if(!r)r=await fetch(url,{credentials:'omit',cache:'no-store',redirect:'error'});if(!r.ok||Number(r.headers.get('Content-Length')||${Buffer.byteLength(worker)})>${Buffer.byteLength(worker)})throw Error('Vosk core response');const reader=r.body.getReader(),bytes=new Uint8Array(${Buffer.byteLength(worker)});let n=0;while(true){const {done,value}=await reader.read();if(done)break;if(n+value.length>bytes.length){await reader.cancel();throw Error('Vosk core limit')}bytes.set(value,n);n+=value.length}const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');if(n!==bytes.length||digest!=='${coreHash}'){await cache.delete(url);throw Error('Vosk core integrity')}if(!cached)await cache.put(url,new Response(bytes));const blob=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));try{importScripts(blob)}finally{URL.revokeObjectURL(blob)}self.onmessage=null;const events=queued;queued=[];for(const event of events)self.dispatchEvent(new MessageEvent('message',{data:event.data}))})().catch(()=>postMessage({event:'error',error:'Türkçe çalışma dosyası hazırlanamadı.'}));
`;
fs.writeFileSync(path.join(engineDir,'vosk-worker.js'),wrapper);
const patched=original.replace(/var WorkerFactory = createBase64WorkerFactory\('[^']+'[^;]*\);/,"var WorkerFactory = function(){ return new Worker('/voice-engine/vosk-worker.js'); };");
if(patched.length>100000)throw Error('Worker extraction failed');
const hash=crypto.createHash('sha256').update(patched).digest('hex'),name='vosk-client.js';fs.writeFileSync(path.join(engineDir,name),patched);
const data={version:'vosk-browser-0.0.8-ks3',scriptPath:'/voice-engine/'+name,modelPath:'/voice-assets/vosk-tr-0.3-d166cca42b55.tar.gz',scriptIntegrity:'sha384-'+crypto.createHash('sha384').update(patched).digest('base64'),modelBytes:36847598,scriptBytes:Buffer.byteLength(patched),workerBytes:Buffer.byteLength(worker)+Buffer.byteLength(wrapper),modelSha256:'d166cca42b55eaa088b3745804bf11b6a5ae6cd6a7c50cc56c0d08079b392d54',scriptSha256:hash};
fs.writeFileSync(path.join(root,'apps/web/lib/vosk-client-assets.ts'),'// Pinned local Vosk fork: bounded SHA256 cache, true download progress.\nexport const voskClientAssets='+JSON.stringify(data)+' as const;\n');
console.log(JSON.stringify({name,scriptBytes:data.scriptBytes,workerBytes:data.workerBytes}));
