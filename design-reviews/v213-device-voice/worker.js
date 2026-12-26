// Local-only Seda v0.1 candidate. Source algorithm: atasoglu/seda (Apache-2.0).
import * as ort from '/device-assets/ort/dist/ort.wasm.min.mjs';
import manifest from './assets.js';
import {normalizeVoiceText,wordPieces,sentencePieces} from './text.js';
ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.wasm.wasmPaths='/device-assets/ort/dist/';
let config,tokenizer,bert,encoder,decoder,busy=false;
async function asset(file){
 const url=new URL(file.path,location.origin).href,cache=await caches.open('ks-seda-'+manifest.revision);let response=await cache.match(url),cached=!!response;
 if(!response)response=await fetch(url,{credentials:'omit',cache:'no-store'});
 if(!response.ok||Number(response.headers.get('Content-Length')||file.bytes)>file.bytes)throw Error('Asset response');
 const reader=response.body?.getReader();if(!reader)throw Error('Streaming fetch unsupported');
 const bytes=new Uint8Array(file.bytes);let offset=0;while(true){const {done,value}=await reader.read();if(done)break;if(offset+value.length>file.bytes){await reader.cancel();if(cached)await cache.delete(url);throw Error('Asset limit')}bytes.set(value,offset);offset+=value.length}
 const data=bytes.buffer;if(offset!==file.bytes){if(cached)await cache.delete(url);throw Error('Asset size')}
 const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!==file.sha256){if(cached)await cache.delete(url);throw Error('Asset integrity')}
 if(!cached)await cache.put(url,new Response(data,{headers:{'Content-Type':file.path.endsWith('.json')?'application/json':'application/octet-stream'}}));
 return data;
}
function tensor(type,data,dims){return new ort.Tensor(type,type==='int64'?BigInt64Array.from(data,BigInt):Float32Array.from(data),dims)}
function normals(n){const out=new Float32Array(n);for(let i=0;i<n;i+=2){const r=Math.sqrt(-2*Math.log(Math.max(1e-8,Math.random()))),a=2*Math.PI*Math.random();out[i]=r*Math.cos(a);if(i+1<n)out[i+1]=r*Math.sin(a)}return out}
const halfBuffer=new ArrayBuffer(4),halfFloat=new Float32Array(halfBuffer),halfBits=new Uint32Array(halfBuffer);
function halfRound(v){halfFloat[0]=v;const bits=halfBits[0],sign=bits>>>31?-1:1,exp=((bits>>>23)&255)-127;if(exp<-24)return sign*0;if(exp>15)return sign*Infinity;const step=2**Math.max(-24,exp-10);return Math.round(v/step)*step}
async function synthesize(text,rate){
 const parts=[],symbols=config.symbols,idsMap=new Map(symbols.map((s,i)=>[s,i]));let total=0;
 for(const raw of sentencePieces(text)){
  const norm=normalizeVoiceText(raw,symbols);if(!norm)continue;const tokens=wordPieces(norm,tokenizer),n=tokens.ids.length;
  const bout=await bert.run({input_ids:tensor('int64',tokens.ids,[1,n]),attention_mask:tensor('int64',Array(n).fill(1),[1,n]),token_type_ids:tensor('int64',Array(n).fill(0),[1,n])});
  const features=Object.values(bout)[0],length=norm.length*2+1,x=Array(length).fill(0),feats=new Float32Array(length*512);
  for(let i=0;i<length;i++){const char=Math.min(norm.length-1,Math.floor(i/2)),token=tokens.alignment[char];if(i%2)x[i]=idsMap.get(norm[char]);for(let d=0;d<512;d++)feats[i*512+d]=halfRound(features.data[token*512+d])}
  const noise=normals(2*length);for(let i=0;i<noise.length;i++)noise[i]*=.2;
  const encoded=await encoder.run({x:tensor('int64',x,[1,length]),x_lengths:tensor('int64',[length],[1]),bert:new ort.Tensor('float32',feats,[1,length,512]),sdp_noise:new ort.Tensor('float32',noise,[1,2,length]),length_scale:tensor('float32',[1/rate],[1]),sid:tensor('int64',[3],[1]),eid:tensor('int64',[8],[1]),stid:tensor('int64',[0],[1])});
  const [mean,logs,g]=Object.values(encoded),frames=mean.dims[2],channels=mean.dims[1];if(frames>1400)throw Error('Frame limit');const zp=normals(mean.data.length);for(let i=0;i<zp.length;i++)zp[i]=mean.data[i]+zp[i]*Math.exp(logs.data[i])*.2;
  for(let start=0;start<frames;){const end=Math.min(frames,start+(start?48:24)),lo=Math.max(0,start-24),hi=Math.min(frames,end+24),window=new Float32Array(channels*(hi-lo));for(let c=0;c<channels;c++)window.set(zp.subarray(c*frames+lo,c*frames+hi),c*(hi-lo));const output=await decoder.run({z_p:new ort.Tensor('float32',window,[1,channels,hi-lo]),g});const pcm=Object.values(output)[0].data.slice((start-lo)*256,(end-lo)*256);total+=pcm.length;if(total>22050*30)throw Error('Output limit');parts.push(pcm);start=end;Object.values(output).forEach(t=>t.dispose())}
  if(/[.!?;:]$/.test(raw)){const pause=new Float32Array(2205);parts.push(pause);total+=pause.length}
  features.dispose();Object.values(encoded).forEach(t=>t.dispose());
 }
 const pcm=new Float32Array(total);let offset=0;for(const p of parts){pcm.set(p,offset);offset+=p.length}return pcm;
}
self.onmessage=async({data})=>{const {id,kind}=data;if(busy){postMessage({id,error:'busy'});return}busy=true;try{if(kind==='prepare'){
  for(const name of ['config.json','tokenizer.json']){const value=JSON.parse(new TextDecoder().decode(await asset(manifest.files.find(f=>f.path.endsWith('/'+name)))));if(name==='config.json')config=value;else tokenizer=value}
  for(const name of ['bert','encoder','decoder']){const value=await asset(manifest.files.find(f=>f.path.endsWith('/'+name+'.onnx'))),session=await ort.InferenceSession.create(value,{executionProviders:['wasm'],graphOptimizationLevel:'all'});if(name==='bert')bert=session;else if(name==='encoder')encoder=session;else decoder=session}
  postMessage({id,kind:'ready'});
 }else if(kind==='synthesize'){
  if(!decoder||typeof data.text!=='string'||data.text.length>800||!Number.isFinite(data.rate)||data.rate<.85||data.rate>1.1)throw Error('Invalid request');const started=performance.now(),pcm=await synthesize(data.text,data.rate);postMessage({id,pcm:pcm.buffer,durationMs:performance.now()-started},[pcm.buffer]);
 }else throw Error('Unknown request');}catch{postMessage({id,error:'device-tts-failed'})}finally{busy=false}};
