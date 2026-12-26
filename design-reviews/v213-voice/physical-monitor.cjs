'use strict';
// Local diagnostics of our separate Chrome only. No microphone opening/capture,
// transcript, audio, other browser/profile, or external service access.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../../test-results/v213-vosk');
(async()=>{const browser=await chromium.connectOverCDP('http://127.0.0.1:9235'),page=browser.contexts()[0].pages().find(p=>p.url()==='http://127.0.0.1:3223/');if(!page)throw Error('Dedicated voice review page missing');
if(process.argv.includes('--prepare-approved')){await page.locator('#prepare-vosk').click();await page.waitForFunction(()=>window.voiceLab.vosk().ready,{timeout:120000});await page.locator('#recognition-title').scrollIntoViewIfNeeded()}
const cdp=await browser.newBrowserCDPSession(),records=[];let previous=null;
const record={source:'dedicated local physical-test Chrome process CPU/RSS, sampled once per second',physicalSpeechAcceptance:false,rawAudioRecorded:false,transcriptsExcluded:true,records};
const output=path.join(out,'physical-browser-resources.json');
for(let i=0;i<1200;i++){
 const processes=(await cdp.send('SystemInfo.getProcessInfo')).processInfo;
 const snapshot={at:new Date().toISOString(),cpuMs:processes.reduce((n,p)=>n+p.cpuTime*1000,0),rssBytes:processes.reduce((n,p)=>{try{return n+Number(fs.readFileSync('/proc/'+p.id+'/status','utf8').match(/VmRSS:\s+(\d+)/)[1])*1024}catch{return n}},0),processes:processes.length};
 const current=await page.evaluate(()=>({state:window.voiceLab.state(),vosk:window.voiceLab.vosk(),resources:window.voiceLab.resources(),measurements:window.voiceLab.measurements(),physicalDeviceConfirmed:document.querySelector('#physical-confirm').checked}));
 records.push({...snapshot,...current,...(previous?{intervalCpuMs:snapshot.cpuMs-previous.cpuMs}:{} )});previous=snapshot;fs.writeFileSync(output,JSON.stringify(record,null,2),{mode:0o600});
 if(i===0)console.log('Dedicated physical test is ready; microphone remains controlled by the user.');
 await new Promise(resolve=>setTimeout(resolve,1000));
}
await cdp.detach();process.exit(0); // Disconnect diagnostics without closing the user's browser.
})().catch(e=>{console.error(e.message);process.exitCode=1});
