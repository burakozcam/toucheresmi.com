import test from 'node:test';
import assert from 'node:assert/strict';
import {currentAcademicYear,istanbulPeriod} from '../apps/api/lib/academic-year';
import {fillMissing500} from '../apps/api/lib/score-adjustment';
import {completeBulkCoefficients} from '../apps/api/lib/bulk-coefficients';
import {opticalSummary,opticalQuestionsSchema} from '../apps/api/src/optical-core';
import {scaledScore} from '../apps/web/lib/evaluation';
const questions=(count=73)=>Array.from({length:count},(_,i)=>({lesson:'MATEMATİK',number:i+1,positions:{A:i+1},answer:'A',weight:null as number|null}));
test('v155 akademik yıl ve dönem İstanbul gece yarısı sınırlarını izler',()=>{
 assert.equal(currentAcademicYear(new Date('2026-08-31T20:59:59Z')),'2025-2026');
 assert.equal(currentAcademicYear(new Date('2026-08-31T21:00:00Z')),'2026-2027');
 assert.equal(currentAcademicYear(new Date('2027-02-01T12:00:00Z')),'2026-2027');
 assert.equal(istanbulPeriod('today',new Date('2026-11-30T21:00:01Z')).gte.toISOString(),'2026-11-30T21:00:00.000Z');
 assert.equal(istanbulPeriod('week',new Date('2026-11-30T21:00:01Z')).gte.toISOString(),'2026-11-24T21:00:00.000Z');
});
test('v155 karışık LGS ve 73 soruluk 500 tamamlama mevcut değerleri korur',()=>{
 const options={profile:'lgs',fallback500:true,grade:8,name:'LGS Deneme',publisher:'Test',profiles:[]};
 const lgs=completeBulkCoefficients(questions(20),options);assert.equal(lgs.method,'lgs');assert.equal(lgs.questions[0].weight,4.450104);
 const input=questions();input[0].weight=4;
 const result=completeBulkCoefficients(input,{...options,grade:7,name:'7. Sınıf'});assert.equal(result.method,'500');assert.equal(result.questions[0].weight,4);assert.equal(result.questions[1].weight,496/72);
 const saved=opticalQuestionsSchema.parse(result.questions),student={id:'s',name:'Test',school:'Kurum',branch:'7-A',answers:questions().map(()=>'A'),booklets:{},sourceLines:[1]};
 assert.equal(opticalSummary({questions:saved.map(q=>({...q,column:''})),students:[student],warnings:[],lineCount:1},3)[0].score,500);
 assert.equal(scaledScore(saved as any,student,3,{},500),500);
 assert.equal(input[1].weight,null);
 assert.throws(()=>completeBulkCoefficients(questions(),{...options,grade:7,fallback500:false}),/LGS profili.*500 Puana/);
});
test('v155 eksik soru payı başlangıç ve mevcut katsayıları düşer; X dışarıda H içeride',()=>{
 const input=[{...questions(3)[0],scoreBase:100,weight:10},{...questions(3)[1],scoreBase:100,answer:'H'},{...questions(3)[2],scoreBase:100,answer:'X'}];
 const result=fillMissing500(input);assert.equal(result[0].weight,10);assert.equal(result[1].weight,390);assert.equal(result[2].weight,null);
 const student={id:'s',name:'Test',school:'Kurum',branch:'8-A',answers:['A','',''],booklets:{},sourceLines:[1]};
 const data={questions:result.map(q=>({...q,column:''})),students:[student],warnings:[],lineCount:1};
 assert.equal(opticalSummary(data,3)[0].score,500);assert.equal(scaledScore(result as any,student,3,{},500),500);
 student.answers[0]='B';assert.ok(Math.abs(opticalSummary(data,4)[0].score!-487.5)<1e-9);
});
test('v155 geçersiz kalan puan ve çelişen başlangıçlar dosya düzeltme nedeni verir',()=>{
 assert.throws(()=>fillMissing500([{...questions(2)[0],weight:490,scoreBase:20},questions(2)[1]]),/kalan pay/);
 assert.throws(()=>fillMissing500([{...questions(2)[0],scoreBase:20},{...questions(2)[1],scoreBase:30}]),/çelişiyor/);
 assert.throws(()=>fillMissing500(questions().map(q=>({...q,answer:'X'}))),/Puanlanabilir/);
});
