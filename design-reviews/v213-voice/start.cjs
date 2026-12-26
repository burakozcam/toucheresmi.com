'use strict';
const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const directory=path.resolve(__dirname,'../../test-results/v213-voice-real'),python='/tmp/ks-v213-voice-venv/bin/python';
if(!fs.existsSync(python))throw Error('İzole Piper ortamı hazır değil. docs/v213-turkish-voice-review.md dosyasına bakın.');
function start(){const log=fs.openSync(path.join(directory,'server.log'),'a',0o600);
const child=spawn(python,[path.join(__dirname,'serve.py')],{cwd:__dirname,env:{PATH:process.env.PATH,PYTHONUNBUFFERED:'1',OMP_NUM_THREADS:'2',OPENBLAS_NUM_THREADS:'1'},detached:true,stdio:['ignore',log,log]});
child.unref();fs.closeSync(log);fs.writeFileSync(path.join(directory,'server.pid'),String(child.pid)+'\n');console.log('Local speech review process: '+child.pid)}
if(process.argv.includes('--restart')){
 const pid=Number(fs.readFileSync(path.join(directory,'server.pid'),'utf8').trim());
 const command=fs.readFileSync('/proc/'+pid+'/cmdline','utf8'),cwd=fs.realpathSync('/proc/'+pid+'/cwd');
 if(!Number.isSafeInteger(pid)||pid<=1||cwd!==__dirname||!command.includes('serve.py'))throw Error('Local speech process ownership could not be verified; nothing was stopped.');
 process.kill(pid,'SIGTERM');setTimeout(start,600);
}else{
const request=http.get('http://127.0.0.1:3223/health',response=>{let text='';response.on('data',chunk=>{if(text.length<10000)text+=chunk});response.on('end',()=>{try{const result=JSON.parse(text);if(response.statusCode===200&&result.engine?.startsWith('Piper 1.9.2')&&result.externalInference===false){console.log('Speech review already running: http://127.0.0.1:3223/');return}}catch{}console.error('Port 3223 is occupied by another service; no process was stopped.');process.exitCode=1})});
request.setTimeout(1500,()=>request.destroy(Error('Local health request timed out')));request.on('error',error=>{if(error.code==='ECONNREFUSED')start();else{console.error(error.message);process.exitCode=1}});
}
