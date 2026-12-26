'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const production=process.argv.includes('--production'),port=production?'3232':'3231';
const root=path.resolve(__dirname,'../..'),out=path.join(root,'test-results/v213-kai-premium'),stage=JSON.parse(fs.readFileSync(path.join(out,production?'build-stage.json':'dev-stage.json'))).stage;
if(!production)for(const f of ['voice-conversation.tsx','voice-conversation.css','voice-visual-preview.tsx'])fs.copyFileSync(path.join(root,'apps/web/app',f),path.join(stage,'apps/web/app',f));
const log=fs.openSync(path.join(out,'server-'+port+'.log'),'a');
const child=spawn(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),production?'start':'dev','--hostname','127.0.0.1','--port',port],{cwd:path.join(stage,'apps/web'),env:{PATH:process.env.PATH,HOME:process.env.HOME,NODE_ENV:production?'production':'development',NEXT_PUBLIC_API_URL:'http://127.0.0.1:4216',NEXT_TELEMETRY_DISABLED:'1',NODE_OPTIONS:'--max-old-space-size=1024'},detached:true,stdio:['ignore',log,log]});child.unref();console.log('Isolated KAI review: http://127.0.0.1:'+port+'/demo/ogrenci; PID '+child.pid);
