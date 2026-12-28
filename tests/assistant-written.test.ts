import './test-environment';
import test from 'node:test';
import assert from 'node:assert/strict';
import {queueDemoTool,takeDemoTool} from '../apps/web/lib/demo-tool-transfer';
import {commandStudyTimer,initialStudyTimer} from '../apps/web/lib/study-timer';
import {RenderBudget,initialRenderTier,renderProfiles} from '../apps/web/lib/assistant-orb/render-budget.js';
test('KAI timer commands respect elapsed time, repeat safety, replacement confirmation and active exam restrictions',()=>{
 const start=commandStudyTimer(initialStudyTimer,{kind:'timer-start',minutes:25},1000);assert.equal(start.status,'applied');assert.equal(start.state.durationMs,1500000);assert.equal(start.state.startedAt,1000);
 assert.equal(commandStudyTimer(start.state,{kind:'timer-start',minutes:25},5000).status,'unchanged');assert.equal(commandStudyTimer(start.state,{kind:'timer-start',minutes:30},5000).status,'confirm');assert.equal(commandStudyTimer(start.state,{kind:'timer-start',minutes:30},5000,true).state.durationMs,1800000);
 const pause=commandStudyTimer(start.state,{kind:'timer-pause'},11000);assert.equal(pause.state.elapsedMs,10000);assert.equal(pause.state.startedAt,null);assert.equal(commandStudyTimer(pause.state,{kind:'timer-start',minutes:25},12000).status,'confirm');
 for(const cmd of [{kind:'timer-pause'},{kind:'timer-start',minutes:25}] as const)assert.equal(commandStudyTimer({...start.state,exam:true},cmd,12000,true).status,'blocked');
});
test('Homepage fictional demo handoff is in-memory, one-shot, bounded and expires without executing a stale command',()=>{
 const request={id:'synthetic-transfer',command:{kind:'timer-start' as const,minutes:25}};queueDemoTool('timer',request,1000);assert.deepEqual(takeDemoTool(2000),{tool:'timer',request});assert.equal(takeDemoTool(2001),undefined);
 queueDemoTool('timer',request,1000);assert.equal(takeDemoTool(16000),undefined);queueDemoTool('timer',request,1000);assert.equal(takeDemoTool(999),undefined);
 queueDemoTool('timer',request,1000);queueDemoTool('notes',undefined,1100);assert.equal(takeDemoTool(1200),undefined);
 queueDemoTool('timer',{id:'invalid',command:{kind:'timer-start',minutes:-5}},1000);assert.equal(takeDemoTool(1200),undefined);
});
test('Software renderers, data saving and small devices begin within a bounded render budget',()=>{
 for(const renderer of ['SwiftShader Device','llvmpipe','Software Rasterizer'])assert.equal(initialRenderTier({renderer}),3);
 assert.equal(initialRenderTier({saveData:true}),2);assert.equal(initialRenderTier({cores:2}),3);assert.equal(initialRenderTier({memory:2}),3);
 assert.equal(initialRenderTier({mobile:true}),1);assert.equal(initialRenderTier({cores:4}),1);assert.equal(initialRenderTier({renderer:'AMD Radeon',cores:8,memory:16}),0);
 assert.deepEqual(renderProfiles.map((p:any)=>p.fps),[30,24,18,12]);assert(renderProfiles.every((p:any)=>p.cap<=640&&p.layers<=3));
});

import {respondToStudent,assistantInput} from '../apps/api/src/student-services';
import {assistantReply} from '../apps/api/src/student-assistant';
import {studentInsights} from '../apps/api/src/student-insights';
import {withAssistantRequest} from '../apps/api/src/student-assistant-request';
import fixture from '../apps/web/lib/student-demo.json';
const insights=fixture.insights as unknown as ReturnType<typeof studentInsights>;
test('Written replies use only authorized academic evidence and retain the JSON follow-up contract',async()=>{
 const source=JSON.stringify(insights);
 const first=await respondToStudent({message:'Son sınavımda matematik netim kaç?'},insights,[]);
 assert.equal(first.context?.examId,insights.exams[0].id);assert.equal(first.context?.lesson,'MATEMATİK');
 const next=await respondToStudent({message:'Peki Türkçe?',context:first.context},insights,[]);
 assert.equal(next.context?.examId,first.context?.examId);assert.equal(next.context?.lesson,'TÜRKÇE');
 const report=await respondToStudent({message:'Son karnemi aç',context:next.context},insights,[]);
 assert.equal(report.actions?.[0].id,insights.exams[0].id);
 for(const r of [first,next,report])for(const key of ['spokenText','engine','qwenStatus','audio','conversation'])assert(!(key in r),key);
 assert.equal(JSON.stringify(insights),source);
 assert.match(assistantReply('Son karnemi aç',studentInsights([])).text,/verisi yok/);
});
test('All written branches enforce the foreign exam boundary and reject retired model/activity payloads',async()=>{
 for(const message of ['Merhaba','Sana ne sorabilirim?','Notumu özetle: Sentetik not','Son karnemi aç','İnternette ara'])await assert.rejects(respondToStudent({message,context:{examId:'another-student-exam'}},insights,[]),/erişim yok/);
 for(const extra of [{conversation:{id:'55b13cf7-9d3a-4a56-aacb-7675a18d8f57',turns:[]}},{engine:'qwen'},{context:{activity:{kind:'math',step:0}}},{context:{studentId:'other'}},{context:{lastIntent:'help'}}])assert(!assistantInput.safeParse({message:'Merhaba',...extra}).success);
 assert(!assistantInput.safeParse({message:'x'.repeat(501)}).success);
});
test('A written reply waits for final authorization; revoked and disconnected requests never return data',async()=>{
 const calls:string[]=[],q:any={aborted:false},r:any={destroyed:false};
 assert.deepEqual(await withAssistantRequest(q,r,async()=>{calls.push('authorize')},async()=>{calls.push('work');return {text:'sentetik'}}),{text:'sentetik'});
 assert.deepEqual(calls,['work','authorize']);
 await assert.rejects(withAssistantRequest(q,r,async()=>{throw Error('revoked')},async()=>({text:'private'})),/revoked/);
 await assert.rejects(withAssistantRequest(q,r,async()=>{r.destroyed=true},async()=>({text:'private'})),/iptal/);
 let worked=false;
 await assert.rejects(withAssistantRequest({aborted:true} as any,{destroyed:false} as any,async()=>{},async()=>{worked=true}),/iptal/);
 assert.equal(worked,false);
});
