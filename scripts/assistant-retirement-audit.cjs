'use strict';
// Read-only inventory. No unlink, rename, chmod, process execution, environment or config-content output.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const HOME='/home/kurums22';
const SOURCE=HOME+'/github-deploy',API=HOME+'/api',WEB=HOME+'/web',PILOT=HOME+'/kai-pilot';
const smallHashLimit=4*1024*1024,maxFiles=30000,maxTimeMs=25000;
const started=Date.now(),uid=process.getuid?.(),report={format:1,readOnly:true,inferenceRun:false,at:new Date().toISOString(),roots:[],files:[],pilot:[],protected:['.env','storage','uploads','optical-txt','prisma/migrations','release-backups','.manual-deploy','.quick-deploy-route-cache'],warnings:[]};
let count=0;
function identity(file){
 if(++count>maxFiles||Date.now()-started>maxTimeMs)throw Error('Inventory budget exceeded; no files changed.');
 const s=fs.lstatSync(file),entry={path:file,bytes:s.size,uid:s.uid,owned:s.uid===uid,type:s.isSymbolicLink()?'symlink':s.isFile()?'file':s.isDirectory()?'directory':'special'};
 if(s.isFile()&&s.size<=smallHashLimit&&s.nlink===1)entry.sha256=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
 else if(s.isFile())entry.sha256Status=s.nlink>1?'hardlink-review-required':'large-file-not-rehashed';
 return entry;
}
function canonical(file){for(let p=file;;p=path.dirname(p)){const s=fs.lstatSync(p);if(s.isSymbolicLink())throw Error('Symlink path requires review: '+p);if(path.dirname(p)===p)break;}}
function inspect(file,output){try{canonical(file);output.push(identity(file));}catch(e){if(e.code!=='ENOENT')report.warnings.push(e.message);}}
function tree(root){
 try{canonical(root);const info=identity(root);if(info.type!=='directory'||!info.owned){report.roots.push({...info,reviewRequired:true});return;}
 const summary={path:root,owned:true,files:0,bytes:0,symlinks:0,largeFiles:[],smallContentHash:null};const h=crypto.createHash('sha256');
 const walk=dir=>{for(const name of fs.readdirSync(dir).sort()){const file=path.join(dir,name),entry=identity(file);if(entry.type==='directory')walk(file);else{summary.files++;summary.bytes+=entry.bytes;if(entry.type==='symlink')summary.symlinks++;if(entry.sha256)h.update(path.relative(root,file)+'\0'+entry.sha256+'\n');else if(summary.largeFiles.length<16)summary.largeFiles.push(entry);}}};walk(root);summary.smallContentHash=h.digest('hex');report.roots.push(summary);
 }catch(e){if(e.code!=='ENOENT')report.warnings.push(e.message);}
}
const sourceRel=["apps/api/lib/kai-activities.ts", "apps/api/lib/kai-dialogue.ts", "apps/api/lib/kai-internet.ts", "apps/api/lib/kai-text-context.ts", "apps/api/lib/qwen-bash-limits.cjs", "apps/api/lib/qwen-experimental.cjs", "apps/api/lib/qwen-resource-monitor.cjs", "apps/api/src/kai-demo.ts", "apps/api/src/qwen-assistant.ts", "apps/web/app/kai-internet-card.tsx", "apps/web/app/kai-ses-tanilama/diagnostics.tsx", "apps/web/app/kai-ses-tanilama/page.tsx", "apps/web/app/kai-voice-dock.tsx", "apps/web/app/voice-conversation.css", "apps/web/app/voice-conversation.tsx", "apps/web/app/voice-visual-preview.tsx", "apps/web/config/kai-features.json", "apps/web/lib/device-tts.ts", "apps/web/lib/kai-features.ts", "apps/web/lib/kai-preferences.ts", "apps/web/lib/kai-recording-texts.ts", "apps/web/lib/kai-recordings.json", "apps/web/lib/kai-voice-output.ts", "apps/web/lib/turkish-speech.ts", "apps/web/lib/voice-audio.ts", "apps/web/lib/voice-browser.ts", "apps/web/lib/voice-conversation.ts", "apps/web/lib/voice-understanding.ts", "apps/web/lib/vosk-client-assets.ts", "apps/web/lib/vosk-client.ts", "apps/web/public/voice-pcm-worklet.js", "scripts/kai-feature-policy.cjs", "scripts/kai-source-reconcile.cjs", "scripts/kai-text-build-release.cjs", "scripts/kai-text-control.cjs", "scripts/prepare-v214-voice.cjs", "scripts/qwen-bash-limits.cjs", "scripts/qwen-build-controlled-pilot.cjs", "scripts/qwen-build-experimental.cjs", "scripts/qwen-experimental-control.cjs", "scripts/qwen-experimental-patches.json", "scripts/qwen-host-preflight.cjs", "scripts/qwen-native-check.cjs", "scripts/qwen-native-ulimit-check.cjs", "scripts/qwen-one-shot-pilot.cjs", "scripts/qwen-pilot-gate.cjs", "scripts/qwen-verify-model-upload.sh"];
const webRel=["app/kai-internet-card.tsx", "app/kai-ses-tanilama/diagnostics.tsx", "app/kai-ses-tanilama/page.tsx", "app/kai-voice-dock.tsx", "app/voice-conversation.css", "app/voice-conversation.tsx", "app/voice-visual-preview.tsx", "config/kai-features.json", "lib/device-tts.ts", "lib/kai-features.ts", "lib/kai-preferences.ts", "lib/kai-recording-texts.ts", "lib/kai-recordings.json", "lib/kai-voice-output.ts", "lib/turkish-speech.ts", "lib/voice-audio.ts", "lib/voice-browser.ts", "lib/voice-conversation.ts", "lib/voice-understanding.ts", "lib/vosk-client-assets.ts", "lib/vosk-client.ts", "public/voice-pcm-worklet.js", ".next/server/app/kai-ses-tanilama/page.js", ".next/server/app/kai-ses-tanilama.html", ".next/server/app/kai-ses-tanilama.rsc"];
const apiRel=["dist/lib/kai-activities.js", "dist/lib/kai-activities.ts", "dist/lib/kai-dialogue.js", "dist/lib/kai-dialogue.ts", "dist/lib/kai-internet.js", "dist/lib/kai-internet.ts", "dist/lib/kai-text-context.js", "dist/lib/kai-text-context.ts", "dist/lib/qwen-bash-limits.cjs", "dist/lib/qwen-experimental.cjs", "dist/lib/qwen-resource-monitor.cjs", "dist/src/kai-demo.js", "dist/src/kai-demo.ts", "dist/src/qwen-assistant.js", "dist/src/qwen-assistant.ts", "lib/kai-activities.ts", "lib/kai-dialogue.ts", "lib/kai-internet.ts", "lib/kai-text-context.ts", "lib/qwen-bash-limits.cjs", "lib/qwen-experimental.cjs", "lib/qwen-resource-monitor.cjs", "src/kai-demo.ts", "src/qwen-assistant.ts"];
for(const [root,files]of [[SOURCE,sourceRel],[WEB,webRel],[API,apiRel]])for(const file of files)inspect(path.join(root,file),report.files);
for(const root of [SOURCE+'/apps/web/public',WEB+'/public'])for(const name of ['voice-assets','voice-engine'])tree(path.join(root,name));
for(const root of [SOURCE+'/apps/web/public',WEB+'/public'])inspect(path.join(root,'voice-pcm-worklet.js'),report.files);
try{canonical(PILOT);for(const name of fs.readdirSync(PILOT).sort()){
 const file=path.join(PILOT,name),entry=identity(file);
 entry.review='retain-until-reviewed';
 if(/^(?:written-[a-f0-9]{12}|runtime-b13368-[A-Za-z0-9]+|models)$/.test(name)){entry.review='experimental-candidate';tree(file)}
 if(/backup|source|preflight|snapshot|rollback/.test(name))entry.review='preserve-recovery-evidence';
 report.pilot.push(entry);
}}catch(e){if(e.code!=='ENOENT')report.warnings.push(e.message);}
report.optionalSharedResources=[];
inspect(HOME+'/.ollama',report.optionalSharedResources);
for(const entry of report.optionalSharedResources)entry.review='shared-resource-ownership-not-established-do-not-delete';
if(!report.roots.length&&!report.files.length&&!report.pilot.length)report.warnings.push('Expected hosting paths were not found; this is not a live inventory.');
report.elapsedMs=Date.now()-started;report.filesInspected=count;
console.log(JSON.stringify(report,null,2));
