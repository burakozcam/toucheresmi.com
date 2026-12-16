import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {CountdownStore,initialCountdown,emptyCountdown} from '../apps/api/src/countdown-settings';
import {countdownRemaining} from '../apps/web/lib/countdown';
test('v189 initial manual date uses Istanbul 09:30, persists edits and an explicit off record',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'v189-countdown-'));
 try{let store=new CountdownStore(root);const initial=await store.read();assert.deepEqual(initial.data,initialCountdown);assert.equal(initial.data.official,false);assert.equal(Date.parse(`${initial.data.date}T${initial.data.time}:00+03:00`),Date.parse('2027-06-13T06:30:00Z'));
 const saved=await store.write({...initial.data,date:'2027-06-20',time:'10:45',source:''},initial.revision);
 store=new CountdownStore(root);assert.deepEqual(await store.read(),saved);
 const off=await store.write({...saved.data,enabled:false},saved.revision);assert.deepEqual((await new CountdownStore(root).read()).data,off.data);
 await fs.writeFile(store.file,'broken');assert.deepEqual((await store.read()).data,emptyCountdown);
 }finally{await fs.rm(root,{recursive:true,force:true})}
});
test('v189 countdown counts exact units, advances each second and stops at zero',()=>{
 const target=Date.parse('2027-06-13T06:30:00Z');
 assert.deepEqual(countdownRemaining('2027-06-13','09:30',target-90061000),{days:1,hours:1,minutes:1,seconds:1,finished:false});
 assert.deepEqual(countdownRemaining('2027-06-13','09:30',target-90060000),{days:1,hours:1,minutes:1,seconds:0,finished:false});
 assert.deepEqual(countdownRemaining('2027-06-13','09:30',target+1000),{days:0,hours:0,minutes:0,seconds:0,finished:true});
});
