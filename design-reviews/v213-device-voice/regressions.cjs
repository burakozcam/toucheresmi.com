'use strict';
// Run preserved browser assertions against the isolated final production build.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'test-results/v213-final'),evidence=path.join(out,'regressions'),stage=JSON.parse(fs.readFileSync(path.join(out,'build-results.json'))).stage;
fs.mkdirSync(evidence,{recursive:true});
const env={PATH:process.env.PATH,HOME:process.env.HOME,NODE_ENV:'production',NEXT_PUBLIC_API_URL:'http://127.0.0.1:4216',NEXT_TELEMETRY_DISABLED:'1',NODE_OPTIONS:'--max-old-space-size=1024',KS_KAI_TEST_BASE:'http://127.0.0.1:3235',KS_KAI_TEST_EVIDENCE:evidence};
const fd=fs.openSync(path.join(out,'production-server.log'),'w'),server=spawn(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'start','--hostname','127.0.0.1','--port','3235'],{cwd:path.join(stage,'apps/web'),env,stdio:['ignore',fd,fd]});
async function run(name,source){const file=path.join(evidence,name+'.cjs'),log=fs.openSync(path.join(evidence,name+'.log'),'w');source=source.replaceAll('http://127.0.0.1:3215','http://127.0.0.1:3235').replaceAll('http://127.0.0.1:3232','http://127.0.0.1:3235').replaceAll("'test-results/v213'",JSON.stringify(evidence)).replaceAll("'test-results/v213-kai-premium'",JSON.stringify(evidence));
fs.writeFileSync(file,source);const wrapper=`const Module=require('node:module'),fs=require('node:fs'),path=require('node:path');const target=${JSON.stringify(path.join(root,'tests/e2e',name+'.cjs'))};const m=new Module(target,module);m.filename=target;m.paths=Module._nodeModulePaths(path.dirname(target));m._compile(fs.readFileSync(${JSON.stringify(file)},'utf8'),target);`;
const code=await new Promise((resolve,reject)=>{const child=spawn(process.execPath,['--import',path.join(root,'node_modules/tsx/dist/loader.mjs'),'-e',wrapper],{cwd:root,env,stdio:['ignore',log,log]});child.once('error',reject);child.once('exit',resolve)});fs.closeSync(log);console.log(name,code);if(code!==0)throw Error(name+' failed')}
(async()=>{for(let i=0;i<60;i++){try{const response=await fetch('http://127.0.0.1:3235/demo/ogrenci');if(response.ok)break}catch{}await new Promise(r=>setTimeout(r,500))}
for(const name of ['v213-pdf-browser','v213-bulk-browser','v213-other-tools-browser','v213-kai-character-ui','v213-premium-production'])await run(name,fs.readFileSync(path.join(root,'tests/e2e',name+'.cjs'),'utf8'));
})().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>{server.kill('SIGTERM');fs.closeSync(fd)});
