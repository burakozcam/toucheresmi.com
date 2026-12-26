import test from 'node:test';
import assert from 'node:assert/strict';
import {RenderBudget,initialRenderTier,renderProfiles} from '../design-reviews/v213-ai/render-budget.js';
import {VoiceConversation,type Recognition,type VoiceEnvironment} from '../apps/web/lib/voice-conversation';

test('Software renderers, data saving and small devices begin within a bounded render budget',()=>{
 for(const renderer of ['SwiftShader Device','llvmpipe','Software Rasterizer'])assert.equal(initialRenderTier({renderer}),3);
 assert.equal(initialRenderTier({saveData:true}),2);assert.equal(initialRenderTier({cores:2}),3);assert.equal(initialRenderTier({memory:2}),3);
 assert.equal(initialRenderTier({mobile:true}),1);assert.equal(initialRenderTier({cores:4}),1);assert.equal(initialRenderTier({renderer:'AMD Radeon',cores:8,memory:16}),0);
 assert.deepEqual(renderProfiles.map((p:any)=>p.fps),[30,24,18,12]);assert(renderProfiles.every((p:any)=>p.cap<=640&&p.layers<=3));
});
test('Render overload lowers quality with hysteresis and never oscillates upwards during a call',()=>{
 const budget=new RenderBudget(0);let changes=0;
 for(let i=1;i<=250;i++)if(budget.observe(100,null,i*100))changes++;
 assert.equal(changes,3);assert.equal(budget.profile().name,'minimal');
 for(let i=251;i<=400;i++)assert.equal(budget.observe(10,1,i*100),false);
 assert.equal(budget.tier,3);
});
test('GPU draw pressure lowers quality even when main thread cadence appears healthy',()=>{
 const budget=new RenderBudget(0);for(let i=1;i<=23;i++)assert.equal(budget.observe(33.34,31,i*100),false);
 assert.equal(budget.observe(33.34,31,2400),true);assert.equal(budget.tier,1);
});
test('A transient slow frame and absent GPU timing do not degrade healthy rendering',()=>{
 const budget=new RenderBudget(0);for(let i=1;i<=200;i++)assert.equal(budget.observe(i===20?150:33.34,null,i*34),false);
 assert.equal(budget.tier,0);
});

function greetingFixture(){
 let endSpeech=()=>{},speechStart=()=>{},media=0,greeted=0,cancelled=0;
 const spoken:string[]=[],questions:string[]=[],states:string[]=[];
 class Rec implements Recognition{lang='';continuous=false;interimResults=false;onstart:Recognition['onstart']=null;onend:Recognition['onend']=null;onerror:Recognition['onerror']=null;onresult:Recognition['onresult']=null;static async available(){return 'available'}start(){this.onstart?.()}stop(){}abort(){}}
 const env:VoiceEnvironment={Recognition:Rec,getMedia:async()=>{media++;return {getTracks:()=>[{stop(){},onended:null}]} as unknown as MediaStream},voices:()=>[{lang:'tr-TR',localService:true} as SpeechSynthesisVoice],speak:(text,_voice,end,_error,start)=>{spoken.push(text);endSpeech=end;speechStart=()=>start?.();return()=>{cancelled++}}};
 const engine=new VoiceConversation(env,{ask:async text=>{questions.push(text);return 'Yanıt'},state:s=>states.push(s),caption(){},greeted:()=>greeted++});
 return {engine,spoken,questions,states,endSpeech:()=>endSpeech(),speechStart:()=>speechStart(),get media(){return media},get greeted(){return greeted},get cancelled(){return cancelled}};
}
test('A short first greeting bypasses academic requests and opens capture only after speech ends',async()=>{
 const f=greetingFixture();try{await f.engine.start('Merhaba Ezgi, ben KAI. Bugün sana nasıl yardımcı olabilirim?');assert.equal(f.media,0);assert.deepEqual(f.questions,[]);assert.match(f.spoken[0],/ben Kayı/);assert.equal(f.greeted,0);f.speechStart();assert.equal(f.greeted,1);f.endSpeech();await new Promise(r=>setTimeout(r,380));assert.equal(f.media,1);assert.equal(f.states.at(-1),'listening')}finally{f.engine.end()}
});
test('Ending a greeting cancels playback and stale callbacks cannot open a microphone or mark it heard',async()=>{
 const f=greetingFixture();await f.engine.start('Merhaba, ben KAI.');f.engine.end();f.speechStart();f.endSpeech();await new Promise(r=>setTimeout(r,380));assert.equal(f.greeted,0);assert.equal(f.media,0);assert.equal(f.cancelled,1);assert.equal(f.states.at(-1),'ended');
});
test('Subsequent conversations without a greeting listen directly and never repeat an introduction',async()=>{
 const f=greetingFixture();try{await f.engine.start();assert.equal(f.media,1);assert.deepEqual(f.spoken,[]);assert.equal(f.greeted,0);assert.deepEqual(f.questions,[])}finally{f.engine.end()}
});
