'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{spawn,execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'test-results/v214');fs.mkdirSync(out,{recursive:true});
const metadata=path.join(out,'stage.json'),reuse=process.argv.includes('--reuse')||(process.argv.includes('--sync')||process.argv.includes('--sync-dev')),production=process.argv.includes('--production');
if(process.argv.includes('--detached')){const fd=fs.openSync(path.join(out,'preview-detached.log'),'a'),child=spawn(process.execPath,[__filename,...process.argv.slice(2).filter(a=>a!=='--detached')],{cwd:root,env:{PATH:process.env.PATH,HOME:process.env.HOME,LANG:'C.UTF-8'},detached:true,stdio:['ignore',fd,fd]});child.unref();fs.closeSync(fd);console.log('Detached KAI preview process '+child.pid);process.exit(0)}
if(process.argv.includes('--stop')){const file=path.join(out,'preview-'+(production?3255:3251)+'.json');if(fs.existsSync(file)){const record=JSON.parse(fs.readFileSync(file));let args,processDir;try{args=fs.readFileSync('/proc/'+record.pid+'/cmdline','utf8').split('\0');processDir=fs.readlinkSync('/proc/'+record.pid+'/cwd')}catch(error){if(error.code==='ENOENT'){console.log('KAI preview already stopped');process.exit(0)}throw error}if(path.resolve(processDir,args[1]??'')!==__filename||args.includes('--production')!==production)throw Error('PID is not this KAI preview; no process stopped');process.kill(record.pid,'SIGTERM');console.log('Stopped KAI preview '+record.pid)}process.exit(0)}
let stage;
if(reuse){stage=JSON.parse(fs.readFileSync((process.argv.includes('--sync-dev')||process.argv.includes('--dev-existing'))?path.join(out,'preview-3251.json'):metadata)).stage}else{
 stage=fs.mkdtempSync('/tmp/ks-v214-');
 const files=execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{cwd:root}).toString().split('\0');
 for(const file of new Set(files)){
  if(!file||!(/^(apps\/|scripts\/|package(?:-lock)?\.json$)/.test(file)||/^design-reviews\/v213-ai\/(light-form\.(?:js|d\.ts)|render-budget\.js)$/.test(file))||file.split('/').some(p=>p.startsWith('.env')||['storage','backups','node_modules','.next','dist'].includes(p)))continue;
  const src=path.join(root,file);if(!fs.existsSync(src)||!fs.lstatSync(src).isFile())continue;const dest=path.join(stage,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(src,dest);
 }
 for(const relative of ['node_modules','apps/api/node_modules','apps/web/node_modules']){const src=path.join(root,relative),dest=path.join(stage,relative);if(fs.existsSync(src)&&!fs.existsSync(dest))fs.symlinkSync(src,dest,'dir')}
 fs.writeFileSync(metadata,JSON.stringify({stage,secretsCopied:false,modelWeightsCopied:false}));
}
const baseEnv={PATH:process.env.PATH,HOME:process.env.HOME,LANG:'C.UTF-8',NODE_ENV:production?'production':'development',NEXT_PUBLIC_API_URL:'http://127.0.0.1:4216',NEXT_TELEMETRY_DISABLED:'1',KS_LOW_RESOURCE_BUILD:'1',UV_THREADPOOL_SIZE:'1',RAYON_NUM_THREADS:'1'};
if(process.argv.includes('--sync')||process.argv.includes('--sync-dev')){
 const files=execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{cwd:root}).toString().split('\0');let count=0;
 for(const f of new Set(files)){if(!/^(apps\/|scripts\/|package(?:-lock)?\.json$)/.test(f)||f.split('/').some(p=>p.startsWith('.env')||['storage','backups','node_modules','.next','dist'].includes(p)))continue;const src=path.join(root,f),dest=path.join(stage,f);if(!fs.existsSync(src)||!fs.lstatSync(src).isFile())continue;const bytes=fs.readFileSync(src);if(!fs.existsSync(dest)||!fs.readFileSync(dest).equals(bytes)){fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,bytes);count++}}
 console.log(count+' updated preview sources');process.exit(0)
}
if(process.argv.includes('--prepare-only')){console.log(stage);process.exit(0)}
if(process.argv.includes('--build')){
 function run(label,args,cwd,heap){const start=Date.now(),fd=fs.openSync(path.join(out,label+'.log'),'w');const p=spawn(process.execPath,args,{cwd,env:{...baseEnv,NODE_ENV:'production',NODE_OPTIONS:'--max-old-space-size='+heap},stdio:['ignore',fd,fd]});return new Promise((resolve,reject)=>{p.on('error',reject);p.on('exit',code=>{fs.closeSync(fd);console.log(label,code,Date.now()-start);if(code)reject(Error(label+' failed'));else resolve()})})}
 (async()=>{if(!process.argv.includes('--web-only')){await run('api-build',[path.join(root,'node_modules/typescript/bin/tsc'),'-p','tsconfig.json'],path.join(stage,'apps/api'),1536);await run('api-assets',['scripts/copy-assets.cjs'],path.join(stage,'apps/api'),1536)}await run('web-assets',['scripts/prepare-ocr.cjs'],path.join(stage,'apps/web'),1024);await run('web-build',[path.join(root,'node_modules/next/dist/bin/next'),'build'],path.join(stage,'apps/web'),1024)})().catch(e=>{console.error(e.message);process.exitCode=1});
}else{
 const nextPort=production?3256:3252,port=production?3255:3251,fd=fs.openSync(path.join(out,'next-'+nextPort+'.log'),'a');
 const child=spawn(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),production?'start':'dev','--hostname','127.0.0.1','--port',String(nextPort)],{cwd:path.join(stage,'apps/web'),env:{...baseEnv,NODE_OPTIONS:'--max-old-space-size=1024'},stdio:['ignore',fd,fd]});
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'apps/web/public/voice-engine/seda-assets.js'),'utf8').replace(/^export default /,'').replace(/;\s*$/,''));
 const assets=new Map([...manifest.files,...manifest.runtime].map(f=>[f.path,path.join(root,'test-results/v213-final/device-assets',f.path.replace('/voice-assets/seda/model/','model/').replace('/voice-assets/seda/ort/','ort/dist/'))]));
 const vosk=JSON.parse(fs.readFileSync(path.join(root,'apps/web/lib/vosk-client-assets.ts'),'utf8').match(/export const voskClientAssets=(.*) as const;/)[1]);
 for(const file of [vosk.scriptPath,vosk.modelPath])assets.set(file,path.join(root,'apps/web/public',file));
 const clips=JSON.parse(fs.readFileSync(path.join(root,'apps/web/lib/kai-recordings.json')));for(const file of Object.values(clips.files))assets.set(file.path,path.join(root,'apps/web/public',file.path));
 // The only additional route is a fixed synthetic fixture used by the automated ASR test.
 if(process.argv.includes('--with-fixtures'))assets.set('/v214-synthetic.wav',path.join(root,'test-results/v213-vosk/corpus/fahrettin-trial-0.wav'));
 const server=http.createServer((req,res)=>{
  if(!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host)){res.writeHead(403).end();return}
  const url=new URL(req.url,'http://127.0.0.1:'+port),file=assets.get(url.pathname);
  if(file){if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return}const size=fs.statSync(file).size;res.writeHead(200,{'Content-Type':/\.m?js$/.test(file)?'text/javascript':file.endsWith('.wasm')?'application/wasm':file.endsWith('.json')?'application/json':file.endsWith('.wav')?'audio/wav':file.endsWith('.mp3')?'audio/mpeg':'application/octet-stream','Content-Length':size,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);return}
  const proxy=http.request({hostname:'127.0.0.1',port:nextPort,path:req.url,method:req.method,headers:{...req.headers,host:'127.0.0.1:'+nextPort}},up=>{res.writeHead(up.statusCode,up.headers);up.pipe(res)});proxy.on('error',()=>{if(!res.headersSent)res.writeHead(503,{'Content-Type':'text/html; charset=utf-8','Retry-After':'1'});res.end('<!doctype html><meta http-equiv=refresh content=1><p>Yerel önizleme hazırlanıyor…</p>')});req.pipe(proxy);
 });
 const shutdown=()=>{server.close();child.kill('SIGTERM')};process.on('SIGTERM',shutdown);process.on('SIGINT',shutdown);child.on('exit',()=>server.close());
 server.listen(port,'127.0.0.1',()=>{fs.writeFileSync(path.join(out,'preview-'+port+'.json'),JSON.stringify({pid:process.pid,nextPid:child.pid,port,nextPort,stage}));console.log('KAI preview http://127.0.0.1:'+port+'/demo/ogrenci')});
}
