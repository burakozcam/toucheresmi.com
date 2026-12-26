'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {recognitionScore}=require('../../design-reviews/v213-voice/samples.ts');
const out=path.resolve('test-results/v213-voice-real'),profile='/tmp/ks-v213-voice-asr-synthetic';
const corpus=JSON.parse(fs.readFileSync(path.join(out,'asr-corpus.json')));
(async()=>{let context;try{
 context=await chromium.launchPersistentContext(profile,{executablePath:'/usr/bin/google-chrome',headless:true,ignoreDefaultArgs:['--disable-component-update','--disable-background-networking'],viewport:{width:1280,height:900},args:['--no-sandbox','--disable-audio-input','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+path.join(out,'asr-corpus-48000.wav')+'%noloop']});
 const page=context.pages()[0];await page.goto('http://127.0.0.1:3223/');
 let available=await page.evaluate(async()=>await (window.SpeechRecognition??window.webkitSpeechRecognition).available({langs:['tr-TR'],processLocally:true}));console.log('Copied on-device package status:',available);if(available!=='available'){assert(process.argv.includes('--install-approved'),'Explicit approval required for language package initialization');await page.locator('#check-pack').click();await page.locator('#install-pack').waitFor({state:'visible'});await page.locator('#install-pack').click();await page.waitForFunction(()=>document.querySelector('#pack-status').textContent==='Türkçe cihaz üstü tanıma hazır.',{timeout:120000});available=await page.evaluate(async()=>await (window.SpeechRecognition??window.webkitSpeechRecognition).available({langs:['tr-TR'],processLocally:true}))}assert.equal(available,'available');
 const result=await page.evaluate(async duration=>{
  const Recognition=window.SpeechRecognition??window.webkitSpeechRecognition,rec=new Recognition();rec.lang='tr-TR';rec.processLocally=true;rec.continuous=true;rec.interimResults=true;const parts=new Map(),events=[];let failure=null,done=false;const start=performance.now();
  return await new Promise(resolve=>{const finish=()=>{if(done)return;done=true;clearTimeout(stopTimer);clearTimeout(watchdog);rec.onresult=rec.onerror=rec.onend=null;rec.abort();resolve({transcript:[...parts.values()].join(' ').trim(),events,error:failure,totalMs:performance.now()-start})};
   const stopTimer=setTimeout(()=>rec.stop(),duration*1000-500),watchdog=setTimeout(()=>{failure='timeout';finish()},duration*1000+12000);
   rec.onstart=()=>events.push({type:'start',ms:performance.now()-start});rec.onspeechend=()=>events.push({type:'speech-end',ms:performance.now()-start});
   rec.onresult=e=>{for(let i=0;i<e.results.length;i++)if(e.results[i].isFinal){parts.set(i,e.results[i][0].transcript);events.push({type:'final',ms:performance.now()-start,index:i})}};rec.onerror=e=>{failure=e.error;finish()};rec.onend=finish;rec.start();
  });
 },corpus.durationSeconds);
 const expected=corpus.sentences.map(s=>s.spoken).join(' '),score=recognitionScore(expected,result.transcript);
 const report={source:'Real Chrome on-device tr-TR decoder through synthetic microphone device/file; actual recognition API and model',recognizerMock:false,inputDevice:'Chromium fake capture device fed only a locally synthesized WAV',physicalMicrophone:false,physicalSpeaker:false,rawMicrophoneAudioStored:false,available,...result,...score,reference:expected};
 fs.writeFileSync(path.join(out,'real-asr-synthetic-microphone.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({error:result.error,wer:score.wer,referenceWords:score.referenceWords,recognized:result.transcript,events:result.events.length}));
}catch(error){console.error(error);process.exitCode=1}finally{await context?.close()}})();
