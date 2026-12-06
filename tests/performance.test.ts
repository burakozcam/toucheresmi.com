import test from "node:test";
import assert from "node:assert/strict";
import {startVisiblePolling} from "../apps/web/lib/visible-polling";

const flush=async()=>{for(let i=0;i<5;i++)await Promise.resolve();};
function browser(t:any){
  const win=new EventTarget(),doc=Object.assign(new EventTarget(),{visibilityState:"visible"});
  const originals=["window","document"].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)] as const);
  Object.defineProperty(globalThis,"window",{configurable:true,value:win});
  Object.defineProperty(globalThis,"document",{configurable:true,value:doc});
  t.mock.timers.enable({apis:["setTimeout"]});
  t.after(()=>{for(const [key,descriptor]of originals){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);}});
  return {win,doc,visibility:(state:string)=>{doc.visibilityState=state;doc.dispatchEvent(new Event("visibilitychange"));}};
}
test("polling pauses hidden tabs and refreshes once on return",async t=>{
  const b=browser(t);let calls=0;
  const stop=startVisiblePolling(async()=>{calls++;},{intervalMs:15000});
  await flush();assert.equal(calls,1);
  b.visibility("hidden");t.mock.timers.tick(60000);await flush();assert.equal(calls,1);
  b.visibility("visible");b.win.dispatchEvent(new Event("focus"));await flush();assert.equal(calls,2);
  t.mock.timers.tick(15000);await flush();assert.equal(calls,3);stop();
});
test("polling serializes requests and coalesces mutation refreshes",async t=>{
  const b=browser(t);let calls=0,release:()=>void=()=>{};
  const stop=startVisiblePolling(async()=>{calls++;await new Promise<void>(resolve=>{release=resolve;});},{intervalMs:15000,events:["changed"]});
  b.win.dispatchEvent(new Event("focus"));b.win.dispatchEvent(new Event("changed"));b.win.dispatchEvent(new Event("changed"));
  assert.equal(calls,1);release();await flush();assert.equal(calls,2);release();await flush();stop();
});
test("polling cancels in-flight work and removes event handlers on cleanup",async t=>{
  const b=browser(t);let calls=0,signal:AbortSignal|undefined;
  const stop=startVisiblePolling(async value=>{calls++;signal=value;await new Promise<void>(resolve=>value.addEventListener("abort",()=>resolve(),{once:true}));},{intervalMs:15000,events:["changed"]});
  stop();assert.equal(signal?.aborted,true);await flush();
  b.win.dispatchEvent(new Event("changed"));b.win.dispatchEvent(new Event("focus"));b.visibility("visible");t.mock.timers.tick(60000);await flush();assert.equal(calls,1);
});
test("polling aborts stalled requests and retries without overlap",async t=>{
  browser(t);let calls=0,signal:AbortSignal|undefined;
  const stop=startVisiblePolling(async value=>{calls++;signal=value;await new Promise<void>(resolve=>value.addEventListener("abort",()=>resolve(),{once:true}));},{intervalMs:15000});
  t.mock.timers.tick(12000);await flush();assert.equal(signal?.aborted,true);
  t.mock.timers.tick(15000);assert.equal(calls,2);stop();await flush();
});
test("server-loaded policy waits for the next interval and still supports manual refresh",async t=>{
  const b=browser(t);let calls=0;
  const stop=startVisiblePolling(async()=>{calls++;},{intervalMs:15000,immediate:false,events:["changed"]});
  assert.equal(calls,0);b.win.dispatchEvent(new Event("changed"));await flush();assert.equal(calls,1);
  t.mock.timers.tick(15000);await flush();assert.equal(calls,2);stop();
});

async function resultFixture(){
  process.env.DATABASE_URL??="postgresql://test:test@127.0.0.1:1/test";
  process.env.JWT_SECRET??="performance-test-secret-at-least-32-characters";
  const {prisma}=await import("../apps/api/src/db");
  const {examView}=await import("../apps/api/src/result-routes");
  const {keyFingerprint}=await import("../apps/api/src/optical-review");
  const {opticalSummary}=await import("../apps/api/src/optical-core");
  const questions=[{lesson:"TÜRKÇE",number:1,answer:"A",weight:1,positions:{A:1}}];
  const snapshots=new Map<string,any>(),requested:string[][]=[];
  const rows:Array<any>=[];
  function add(id:string,schoolId:string,academicYear:string|null,published=true,answer="A"){
    const data:any={questions,students:[{id,studentNo:id,name:id,school:schoolId,branch:"8-A",answers:[answer],booklets:{TÜRKÇE:"A"},sourceLines:[1]}],warnings:[],lineCount:1};
    snapshots.set(id,{data,summary:opticalSummary(data,3),penalty:3,keyName:"Sentetik sınav",schoolName:schoolId,keyFingerprint:keyFingerprint(questions,3)});
    rows.push({id,schoolId,academicYear,studentPublished:published,createdAt:new Date(rows.length+1)});
  }
  const undo:Array<()=>void>=[];
  const stub=(target:any,key:string,fn:any)=>{const original=target[key];target[key]=fn;undo.push(()=>target[key]=original);};
  stub(prisma.opticalResult,"findMany",async()=>rows);
  stub(prisma,"$queryRaw",async(sql:any)=>{const ids=sql.values as string[];requested.push(ids);return ids.map(id=>({id,json:JSON.stringify(snapshots.get(id))}));});
  stub(prisma.school,"findMany",async()=>[...new Set(rows.map(r=>r.schoolId))].map(id=>({id,city:null,district:null})));
  stub(prisma.opticalKey,"findUnique",async()=>({questions,penalty:3}));
  return {examView,add,requested,restore:()=>{for(const fn of undo.reverse())fn();}};
}
test("exam reports skip unrelated-year snapshots while preserving current cohort ranks",async t=>{
  const {examView,add,requested,restore}=await resultFixture();try{
  add("own","school","2026-2027");add("peer","other","2026-2027",true,"B");add("old-peer","other","2025-2026");
  const view=await examView("school","key");
  assert.deepEqual(requested,[["own"],["peer"]]);
  assert.equal(view?.generalCount,2);assert.equal(view?.rankings.r1.generalRank,1);
  assert.equal(view?.data.students.length,1);assert.equal(view?.answerKeyStatus.stale,false);
  assert.doesNotMatch(JSON.stringify(view),/old-peer|"name":"peer"/);
  }finally{restore();}
});
test("missing own reports never load other institutions' student snapshots",async t=>{
  const {examView,add,requested,restore}=await resultFixture();try{add("peer","other","2026-2027");
  assert.equal(await examView("school","key"),null);assert.deepEqual(requested,[]);
  }finally{restore();}
});
test("published and allowed-result filters preserve comparison cohorts, including legacy null years",async t=>{
  const {examView,add,requested,restore}=await resultFixture();try{
  add("allowed","school",null);add("private","school",null,false,"B");add("peer","other",null);
  const view=await examView("school","key",true,undefined,new Set(["allowed"]));
  assert.deepEqual(requested,[["allowed"],["private","peer"]]);
  assert.equal(view?.data.students.length,1);assert.equal(view?.generalCount,3);
  assert.deepEqual(view?.sourceResultIds,["allowed"]);
  }finally{restore();}
});
