import test from "node:test";
import assert from "node:assert/strict";
import {calculate500,applyLgsProfile} from "../apps/api/lib/score-adjustment";
import {opticalQuestionsSchema,opticalSummary,type OpticalData} from "../apps/api/src/optical-core";
test("v154 73 soruda başlangıç puanı korunur, iptaller dışlanır ve tam doğru sonuç 500 olur",()=>{
 for(const base of [undefined,0,125]){
  const questions=calculate500(Array.from({length:74},(_,i)=>({lesson:"MATEMATİK",number:i+1,positions:{A:i+1},answer:i===73?"X":"A",weight:null,scoreBase:base})));
  assert.equal(questions[0].weight,(500-(base??0))/73);
  const data={questions,students:[{id:"15515",name:"Sentetik",school:"Kurum",branch:"8-A",booklets:{},sourceLines:[1],answers:questions.map(q=>q.answer)}],warnings:[],lineCount:1} as OpticalData;
  assert.equal(opticalSummary(data,3)[0].score,500);
  assert.equal(opticalSummary(data,4)[0].lessons[0].cancelled,1);
 }
 assert.throws(()=>calculate500([{lesson:"Matematik",answer:"X",weight:null}]),/Puanlanabilir/);
});
test("v154 referans LGS ders eşleştirmesi kaydedilebilir katsayıları ve başlangıcı üretir",()=>{
 const rows=applyLgsProfile(["Türkçe","Matematik","Fen","İnkılap Tarihi","Din","İngilizce"].map(lesson=>({lesson,answer:"A",weight:1})));
 assert.deepEqual(rows.map(q=>q.weight),[4.112247,4.450104,3.776382,1.829886,1.768433,1.418961]);
 assert(rows.every(q=>q.scoreBase===203.05256));
});

test("v154 az sorulu sınavlarda 500 puan katsayısı kaydedilebilir aralıkta kalır",()=>{
 for(const count of [1,2,4]){
  const questions=calculate500(Array.from({length:count},(_,i)=>({lesson:"MATEMATİK",number:i+1,positions:{A:i+1},answer:"A",weight:null})));
  assert.equal(questions[0].weight,500/count);
  assert.equal(opticalQuestionsSchema.parse(questions).length,count);
 }
});
