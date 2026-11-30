import test from 'node:test';
import assert from 'node:assert/strict';
import {completeBulkCoefficients} from '../apps/api/lib/bulk-coefficients';
import {fillMissing500} from '../apps/api/lib/score-adjustment';
import {opticalSummary} from '../apps/api/src/optical-core';
const questions=(count:number,lesson='MATEMATİK')=>Array.from({length:count},(_,i)=>({lesson,number:i+1,positions:{A:i+1},answer:'A',weight:null as number|null,scoreBase:undefined as number|undefined}));
const options={profile:'lgs',fallback500:false,grade:8,name:'LGS Deneme',publisher:'Test',profiles:[]};
test('v157 LGS adımı sınıfı ve gerçek dersleri doğrular; diğer dosyalarda 500 hesabı başlatmaz',()=>{
 const lgs=questions(20);lgs[0].weight=7;lgs[0].scoreBase=100;
 const completed=completeBulkCoefficients(lgs,options);
 assert.equal(completed.questions[0].weight,7);assert.equal(completed.questions[1].weight,4.450104);assert.equal(completed.questions[1].scoreBase,100);
 const seven=questions(73),fakeLgs=questions(10,'FİZİK');
 assert.throws(()=>completeBulkCoefficients(seven,{...options,grade:7}),/LGS profili/);
 assert.throws(()=>completeBulkCoefficients(fakeLgs,options),/eşleşmeyen dersler/);
 assert(seven.every(q=>q.weight===null));assert(fakeLgs.every(q=>q.weight===null));
 assert.deepEqual(fillMissing500(completed.questions),completed.questions);
});
test('v157 500 adımı her dosyanın sayısını kullanır; X hariç H ve T puanlanır',()=>{
 for(const count of [73,40,55]){
  const completed=fillMissing500(questions(count));assert.equal(completed[0].weight,500/count);
  const student={id:'s',name:'Test',school:'Kurum',branch:'7-A',answers:Array(count).fill('A'),booklets:{},sourceLines:[1]};
  assert.equal(opticalSummary({questions:completed.map(q=>({...q,column:''})),students:[student],warnings:[],lineCount:1},3)[0].score,500);
 }
 const input=questions(5);input[0].weight=25;input[0].scoreBase=100;input[1].answer='H';input[2].answer='T';input[4].answer='X';
 const output=fillMissing500(input);assert.equal(output[0].weight,25);assert.equal(output[1].weight,125);assert.equal(output[2].weight,125);assert.equal(output[3].weight,125);assert.equal(output[4].weight,null);
 assert.equal(input[1].weight,null);assert.deepEqual(fillMissing500(output),output);
});
