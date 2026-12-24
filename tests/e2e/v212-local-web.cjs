'use strict';
const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
module.exports=async function(){
 fs.mkdirSync('test-results/v212',{recursive:true});const log=fs.openSync('test-results/v212/local-web.log','w'),child=spawn(process.execPath,[require.resolve('next/dist/bin/next'),process.env.KS_V212_PRODUCTION==='true'?'start':'dev','--hostname','127.0.0.1','--port','3213'],{cwd:path.resolve('apps/web'),env:{...process.env,NODE_ENV:process.env.KS_V212_PRODUCTION==='true'?'production':'development',NEXT_PUBLIC_API_URL:'http://127.0.0.1:4214',KS_LOW_RESOURCE_BUILD:'1',NODE_OPTIONS:'--max-old-space-size=768'},stdio:['ignore',log,log]});fs.closeSync(log);
 const stop=async()=>{if(child.exitCode===null)await new Promise(resolve=>{child.once('exit',resolve);child.kill('SIGTERM')})};
 try{for(let i=0;i<150;i++){if(child.exitCode!==null)throw Error('Local Web stopped');try{if((await fetch('http://127.0.0.1:3213/login',{signal:AbortSignal.timeout(1000)})).ok)return stop}catch{}await new Promise(r=>setTimeout(r,200));}throw Error('Local Web startup timeout')}catch(e){await stop();throw e}
};
