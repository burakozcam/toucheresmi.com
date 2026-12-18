import test from 'node:test';
import assert from 'node:assert/strict';
import {matchPublisher} from '../apps/api/lib/publisher-match';
import {runUploadQueue,uploadRequest,UploadRequestError} from '../apps/web/lib/bounded-upload';
import {highSchoolRows,parseHighSchoolRows} from '../apps/api/lib/high-school-key';
import {syntheticHighSchool} from './fixtures/v200-high-school';
const catalog=['Hız ve Renk','Çap Yayınları','Yayın Denizi','Aktif Yayınları'].map((name,i)=>({id:String(i),name,active:true}));
test('v210 publisher variants resolve uniquely against active records; collisions require review',()=>{
 for(const [i,name] of ['HIZ VE RENK','ÇAP','YAYIN DENİZİ','AKTİF'].entries())assert.equal(matchPublisher(name,catalog),String(i));
 assert.equal(matchPublisher(' Hız - ve Renk! ',catalog),'0');
 assert.equal(matchPublisher('Aktif',[...catalog,{id:'collision',name:'Aktif Yayıncılık',active:true}]),null);
 assert.equal(matchPublisher('Çap',catalog.map(p=>({...p,active:false}))),null);
 assert.equal(matchPublisher('Deniz',catalog),null);assert.equal(matchPublisher('Yayınları',catalog),null);
});
test('v210 explicit spreadsheet metadata supports Turkish type case and mezun; no filename inference',()=>{
 for(const kind of ['9','10','11','12','TYT','AYT','YDT']){
  const source=syntheticHighSchool(kind),rows=highSchoolRows(source);
  for(const row of rows.slice(1)){row[2]=String(row[2]).toLocaleLowerCase('tr-TR');row[3]=String(row[3]).replace('Mezun','MEZUN');}
  assert.deepEqual(parseHighSchoolRows(rows),source);
 }
});
for(const size of [58,102,250])test(`v210 ${size} files: bounded concurrency, failed jobs settle, successful files not retried`,async()=>{
 const states=Array.from({length:size},()=> 'pending');let active=0,peak=0,done=0;
 const results=await runUploadQueue(states.map((_,i)=>i),async i=>{
  active++;peak=Math.max(active,peak);await new Promise(r=>setTimeout(r,i%3));active--;
  if(i%19===0){states[i]='error';throw Error('synthetic disconnect');}states[i]='success';
 },()=>done++);
 assert.equal(done,size);assert.equal(peak,2);assert.equal(active,0);assert.equal(results.length,size);
 const successful=states.flatMap((state,i)=>state==='success'?[i]:[]),retry:number[]=[];
 await runUploadQueue(states.flatMap((state,i)=>state==='error'?[i]:[]),async i=>{retry.push(i);states[i]='success';});
 assert(retry.every(i=>!successful.includes(i)));assert(states.every(s=>s==='success'));
});
test('v210 deadline bounds a hanging response body, and the following file runs',async()=>{
 const original=globalThis.fetch;let requests=0,done=0;
 globalThis.fetch=async()=>{const request=++requests;return {status:200,ok:true,json:()=>request===1?new Promise(()=>{}):Promise.resolve({ok:true})} as Response;};
 try{
  const results=await runUploadQueue([1,2,3],async()=>{await uploadRequest('http://localhost/test',{},20);},()=>done++);
  assert.equal(done,3);assert.equal(results[0].status,'rejected');
  if(results[0].status==='rejected'){assert(results[0].reason instanceof UploadRequestError);assert.equal(results[0].reason.uncertain,true);}
  assert.equal(results[2].status,'fulfilled');
 }finally{globalThis.fetch=original;}
});
