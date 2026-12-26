'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'test-results/v213-voice-real');
const voskProfile=process.argv.includes('--vosk-profile');
if(process.argv.includes('--background')){
 const pidFile=path.join(out,voskProfile?'vosk-physical-browser.pid':'interactive-browser.pid');if(fs.existsSync(pidFile)){const pid=Number(fs.readFileSync(pidFile,'utf8'));try{const command=fs.readFileSync('/proc/'+pid+'/cmdline');if(command.includes(Buffer.from(__filename))&&command.includes(Buffer.from('--vosk-profile'))===voskProfile){process.kill(pid,0);console.log('Dedicated speech review window is already open.');process.exit(0)}}catch{}}
 const log=fs.openSync(path.join(out,'interactive-browser.log'),'a',0o600),env={PATH:process.env.PATH,LANG:'C.UTF-8'};
 for(const key of ['DISPLAY','XAUTHORITY','XDG_RUNTIME_DIR','PULSE_SERVER'])if(process.env[key])env[key]=process.env[key];
 const args=[__filename,...(process.argv.includes('--install-approved')?['--install-approved']:[]),...(process.argv.includes('--diagnostics')?['--diagnostics']:[]),...(voskProfile?['--vosk-profile']:[])];
 const child=spawn(process.execPath,args,{cwd:root,env,detached:true,stdio:['ignore',log,log]});child.unref();fs.closeSync(log);fs.writeFileSync(pidFile,String(child.pid)+'\n');console.log('Dedicated local browser: '+child.pid);process.exit(0);
}
const {chromium}=require('/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const profile=voskProfile?'/tmp/ks-v213-vosk-physical-chrome':'/tmp/ks-v213-voice-chrome';
 const context=await chromium.launchPersistentContext(profile,{executablePath:'/usr/bin/google-chrome',headless:false,locale:'tr-TR',viewport:{width:1440,height:1050},ignoreDefaultArgs:['--disable-component-update','--disable-background-networking'],args:['--no-sandbox','--no-first-run','--disable-sync','--disable-features=PreemptiveSodaDownload',...(process.argv.includes('--diagnostics')?['--remote-debugging-port='+(voskProfile?'9235':'9234'),'--remote-debugging-address=127.0.0.1']:[])]});
 context.on('close',()=>process.exit(0));
 process.on('SIGTERM',()=>void context.close());
 const page=context.pages()[0]??await context.newPage();await page.goto('http://127.0.0.1:3223/');await page.evaluate(vosk=>{document.title=(vosk?'KAI · Vosk':'KAI · Chrome SODA')+' · Türkçe fiziksel ses denemesi'},voskProfile);if(!voskProfile)await page.locator('#recognition-engine').selectOption('soda');
 const record={profile,microphoneRequested:false,physicalSpeechAccepted:false,installationRequestedInThisLaunch:process.argv.includes('--install-approved'),...(process.argv.includes('--install-approved')?{userApprovedInstallation:true}:{}),browser:context.browser()?.version(),before:null,after:null,installation:null};
 const reportFile=path.join(out,voskProfile?'vosk-physical-browser-ready.json':record.installationRequestedInThisLaunch?'language-installation.json':'physical-browser-ready.json');
 const inspect=()=>page.evaluate(async()=>{const R=window.SpeechRecognition??window.webkitSpeechRecognition;let status='unsupported';try{if(R?.available)status=await R.available({langs:['tr-TR'],processLocally:true})}catch(e){status=e.name}return {recognition:!!R,install:!!R?.install,available:status,localTurkishVoices:(window.speechSynthesis?.getVoices()??[]).filter(v=>/^tr(?:-|$)/i.test(v.lang)&&v.localService).length}});
 record.before=await inspect();fs.writeFileSync(reportFile,JSON.stringify(record,null,2));
 await page.getByText('Chrome SODA paketini ayrıca incele',{exact:true}).click();await page.locator('#check-pack').click();
 if(record.installationRequestedInThisLaunch&&['downloadable','downloading'].includes(record.before.available)){
  await page.locator('#install-pack').waitFor({state:'visible'});await page.locator('#install-pack').click();console.log('Approved local Turkish pack installation requested; microphone remains untouched.');
  try{await page.waitForFunction(()=>!document.querySelector('#install-pack').disabled,{timeout:120000});record.installation=await page.locator('#pack-status').innerText()}catch{record.installation='Installation is still pending after 120 seconds; no success claimed.'}
 }
 record.after=await inspect();fs.writeFileSync(reportFile,JSON.stringify(record,null,2));console.log(JSON.stringify(record));if(voskProfile)await page.locator('#conversation-title').scrollIntoViewIfNeeded();
 if(record.after.available==='downloading'){
  for(let attempt=0;attempt<60;attempt++){
   await new Promise(resolve=>setTimeout(resolve,10000));record.after=await inspect();record.lastCheckedAt=new Date().toISOString();if(record.after.available==='available')record.installation='Turkish on-device package installed and available.';
   fs.writeFileSync(reportFile,JSON.stringify(record,null,2));
   if(record.after.available!=='downloading'){console.log('Updated package status: '+record.after.available);break}
  }
 }
 // Leave this exact profile open for the user's physical test. No fake media flags.
})().catch(error=>{console.error(error);process.exitCode=1});
