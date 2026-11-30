import test from 'node:test';
import assert from 'node:assert/strict';
import {assistantReply,recognize} from '../apps/api/src/student-assistant';
import {studentInsights,type StudentExam} from '../apps/api/src/student-insights';
import {assertPortalScope} from '../apps/api/src/portal-scope';
const exam=(id:string,date:string,net:number,score:number|null=400):StudentExam=>({id,name:id,date,net,score,scale:'same-content',correct:net,wrong:10-net,blank:0,questionCount:10,lessons:[{lesson:'MATEMATİK',net,correct:net,wrong:10-net,blank:0,cancelled:0,weighted:score}],outcomes:[{lesson:'MATEMATİK',code:'M.1',name:'Üslü ifadeler',correct:net,wrong:10-net,blank:0,questions:10}]});
const insights=studentInsights([exam('Yeni deneme','2026-12-01',7),exam('Önceki deneme','2026-11-20',4)]);
test('v158 son sınavın farklı Türkçe ifadeleri aynı yetkili sonucu ve karne bağlantısını verir',()=>{
 for(const message of ['Son sınavımı göster','son sınavım kaç geldi','en son denemede ne yaptım','son sonucumu göster']){
  const reply=assistantReply(message,insights,{examId:'Önceki deneme',lesson:'MATEMATİK',intent:'wrong'});
  assert.equal(reply.context.examId,'Yeni deneme',message);assert.match(reply.text,/7 net.*400 puan/);assert.equal(reply.actions[0].id,'Yeni deneme');
 }
});
test('v158 karşılaştırmadan kısa ders takibine geçişte önceki niyet korunur',()=>{
 const a=assistantReply('Önceki sınavla karşılaştır',insights),b=assistantReply('Peki matematikte?',insights,a.context);
 assert.equal(a.context.intent,'compare');assert.equal(b.context.intent,'compare');assert.equal(b.context.lesson,'MATEMATİK');assert.match(b.table.at(-1)!.value,/3 net/);
});
test('v158 ders bazında katsayı katkısı toplam puan diye sunulmaz',()=>{
 const reply=assistantReply('Matematik puanım kaç?',insights);assert.match(reply.text,/400 katsayılı puan katkısı/);
});
test('v158 gelişen ders yalnız eşdeğer ölçme içeriğinde belirlenir',()=>{
 assert.match(assistantReply('En çok gelişen ders hangisi?',insights).text,/MATEMATİK.*3 net/);
 const unlike=studentInsights([insights.exams[0],{...insights.exams[1],scale:'other'}]);
 assert.equal(assistantReply('En çok gelişen ders hangisi?',unlike).table.length,0);assert.match(assistantReply('En çok gelişen ders hangisi?',unlike).text,/Farklı sınavlar/);
});
test('v158 konu ve çalışma başlangıcı soruları ilgili takip önerileri üretir',()=>{
 assert.equal(recognize('Konu eksiklerimi göster',['MATEMATİK']).intent,'outcomes');
 assert.equal(recognize('Hangi konudan başlamalıyım?',['MATEMATİK']).intent,'study');
 assert.match(assistantReply('Konu eksiklerimi göster',insights).text,/Üslü ifadeler/);
 assert(assistantReply('Konu eksiklerimi göster',insights).suggestions.includes('Hangi konudan başlamalıyım?'));
});
test('v158 eksik sonuç, katsayı, karşılaştırma ve kazanım uydurulmaz',()=>{
 const empty=studentInsights([]);assert.match(assistantReply('Son sınavımı göster',empty).text,/verisi yok/);
 const one=studentInsights([exam('Katsayısız','2026-12-01',3,null)]);assert.match(assistantReply('Son sınavımı göster',one).text,/Puan hesaplanmadı/);
 assert.match(assistantReply('Önceki sınavla karşılaştır',one).text,/iki yayımlanmış/);
});
test('v158 kodun kurum, öğrenci ve yıl kapsamı eşleşmeden yükseltme yapılamaz',()=>{
 const p={schoolId:'s',studentNo:'0012',academicYear:'2026-2027'};
 assert.doesNotThrow(()=>assertPortalScope(p,{schoolId:'s',studentNo:'12',academicYear:'2026-2027'}));
 for(const scope of [{schoolId:'other',studentNo:'12'},{schoolId:'s',studentNo:'13'},{schoolId:'s',studentNo:'12',academicYear:'2025-2026'}])assert.throws(()=>assertPortalScope(p,scope),/eşleşmiyor/);
});

import {signedNetBar} from '../apps/web/lib/student-chart';
test('v158 net grafiği negatif ve pozitifi aynı ölçekte sıfır çizgisinin ayrı taraflarında gösterir',()=>{
 assert.equal(signedNetBar(10,20).height,'25%');assert.equal(signedNetBar(-10,20).height,'25%');
 assert.equal(signedNetBar(10,20).bottom,'50%');assert.equal(signedNetBar(-10,20).top,'50%');
 assert.equal(signedNetBar(0,20).height,'0%');assert.equal(signedNetBar(0,0).height,'0%');
});
