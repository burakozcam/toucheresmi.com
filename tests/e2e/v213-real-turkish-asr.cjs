'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {speechSamples,recognitionScore}=require('../../design-reviews/v213-voice/samples.ts');
const {turkishSpeechText}=require('../../apps/web/lib/turkish-speech.ts');
const out='test-results/v213-voice-real';
(async()=>{let browser,page;try{
 console.log('ASR: connecting');browser=await chromium.connectOverCDP('http://127.0.0.1:9234');console.log('ASR: browser connected');const ctx=browser.contexts()[0];page=await ctx.newPage();page.setDefaultTimeout(15000);page.on('console',m=>{if(m.text().startsWith('ASR stage:'))console.log(m.text())});await page.goto('http://127.0.0.1:3223/');console.log('ASR: page loaded');await page.evaluate(()=>{const note=document.createElement('p');note.textContent='Otomatik gerçek ASR incelemesi: yalnız sentetik ses izi; fiziksel mikrofon açılmaz.';document.querySelector('main').prepend(note)});
 console.log('ASR: checking installed package');const status=await page.evaluate(async()=>{const R=window.SpeechRecognition??window.webkitSpeechRecognition;return await R.available({langs:['tr-TR'],processLocally:true})});assert.equal(status,'available');await page.locator('#check-pack').click();
 const results=[];const cases=[];for(const voice of ['fahrettin','ilkiz'])for(const sample of speechSamples)cases.push({voice,text:sample.text,file:`/samples/${voice}-${sample.index}.wav`});
 for(const text of ['Son sınavım kaç puan?','Peki matematik?','Öncekiyle kıyasla.','Sınav, net, puan, ders ve kazanım.'])cases.push({voice:'fahrettin',text,spoken:turkishSpeechText(text)});
 for(const item of cases){console.log('ASR input:',item.voice,item.text);
  const result=await Promise.race([page.evaluate(async item=>{
   console.log('ASR stage: fetching local waveform');const bytes=item.file?await fetch(item.file).then(r=>r.arrayBuffer()):await fetch('/synthesize',{method:'POST',headers:{'Content-Type':'application/json','X-KS-Voice':'1'},body:JSON.stringify({voice:item.voice,text:item.spoken,rate:1})}).then(r=>{if(!r.ok)throw Error('TTS failed');return r.arrayBuffer()});
   console.log('ASR stage: waveform fetched');const context=new AudioContext();console.log('ASR stage: context '+context.state);const buffer=await context.decodeAudioData(bytes);console.log('ASR stage: decoded');await Promise.race([context.resume(),new Promise((_,reject)=>setTimeout(()=>reject(Error('AudioContext resume timeout')),5000))]);console.log('ASR stage: context resumed');const source=context.createBufferSource(),destination=context.createMediaStreamDestination();const padded=context.createBuffer(buffer.numberOfChannels,buffer.length+buffer.sampleRate,buffer.sampleRate);for(let channel=0;channel<buffer.numberOfChannels;channel++)padded.copyToChannel(buffer.getChannelData(channel),channel,buffer.sampleRate);source.buffer=padded;source.connect(destination);const track=destination.stream.getAudioTracks()[0];
   // Audio never connects to the speaker or microphone. The real recognizer receives this live track.
   const R=window.SpeechRecognition??window.webkitSpeechRecognition,rec=new R();rec.lang='tr-TR';rec.processLocally=true;rec.continuous=false;rec.interimResults=true;
   const finals=new Map();let error=null,speechEnd=null,firstResult=null,started=null,finished=false;const before=performance.now();
   return await new Promise(resolve=>{const finish=async()=>{if(finished)return;finished=true;clearTimeout(timeout);rec.onstart=rec.onresult=rec.onspeechend=rec.onerror=rec.onend=null;try{rec.abort()}catch{}source.disconnect();try{source.stop()}catch{}track.stop();destination.disconnect();await Promise.race([context.close(),new Promise(r=>setTimeout(r,1500))]);resolve({transcript:[...finals.values()].join(' ').trim(),error,audioSeconds:buffer.duration,totalMs:performance.now()-before,recognizerReadyMs:started===null?null:started-before,firstResultMs:firstResult===null?null:firstResult-before,endpointMs:speechEnd===null?null:performance.now()-speechEnd,trackEnded:track.readyState==='ended'})};
    const timeout=setTimeout(()=>{error='timeout';void finish()},20000);
    rec.onstart=()=>{console.log('ASR stage: recognizer started');started=performance.now()};rec.onresult=e=>{firstResult??=performance.now();for(let i=0;i<e.results.length;i++)if(e.results[i].isFinal)finals.set(i,e.results[i][0].transcript)};rec.onspeechend=()=>speechEnd=performance.now();rec.onerror=e=>{error=e.error;void finish()};rec.onend=()=>void finish();
    try{source.start();rec.start(track)}catch(e){error=e.name+': '+e.message;void finish()}
   });
  },item),new Promise((_,reject)=>setTimeout(()=>reject(Error('Synthetic audio-track recognition exceeded 35 seconds')),35000))]);
  const score=recognitionScore(item.text,result.transcript);results.push({...item,...result,...score});console.log(JSON.stringify({voice:item.voice,text:item.text,result:result.transcript,error:result.error,wer:score.wer}));
  fs.writeFileSync(out+'/real-asr-synthetic-track.json',JSON.stringify({source:'Real Chrome on-device tr-TR recognizer; real locally synthesized AudioContext MediaStreamTrack',mockRecognition:false,physicalMicrophone:false,physicalSpeaker:false,rawMicrophoneAudioStored:false,results},null,2));
  if(result.error)break;
 }
 console.log('Actual recognition results recorded; synthetic input is not physical microphone acceptance.');
}catch(e){console.error(e);process.exitCode=1}finally{await page?.close();await browser?.close()}})();
