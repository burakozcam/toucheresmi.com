'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),esbuild=require('esbuild');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'test-results/v213-kai-premium');
const env={PATH:process.env.PATH,HOME:process.env.HOME,NODE_OPTIONS:'--max-old-space-size=1024',KS_KAI_TEST_EVIDENCE:out,KS_KAI_TEST_BASE:'http://127.0.0.1:3231'};
esbuild.buildSync({entryPoints:[path.join(root,'design-reviews/v213-voice/lab.ts')],bundle:true,format:'esm',platform:'browser',outfile:path.join(root,'test-results/v213-voice-real/lab.js')});
async function run(name,args){const fd=fs.openSync(path.join(out,name+'.log'),'w');const code=await new Promise((resolve,reject)=>{const child=spawn(process.execPath,args,{cwd:root,env,stdio:['ignore',fd,fd]});child.once('error',reject);child.once('exit',resolve)});fs.closeSync(fd);console.log(name,code);if(code!==0)throw Error(name+' failed; see evidence log')}
(async()=>{await run('lab-types',['node_modules/typescript/bin/tsc','-p','design-reviews/v213-voice/tsconfig.json','--noEmit']);for(const name of ['v213-kai-character-ui','v213-kai-voice-ui','v213-kai-audio','v213-premium-states','v213-premium-motion'])await run(name,['tests/e2e/'+name+'.cjs'])})().catch(e=>{console.error(e.message);process.exitCode=1});
