import test from 'node:test';
import assert from 'node:assert/strict';
import {assistantReply,recognize} from '../apps/api/src/student-assistant';
import {respondToStudent} from '../apps/api/src/student-services';
import {studentInsights,type StudentExam} from '../apps/api/src/student-insights';
const exam=(id:string,topic:string):StudentExam=>({id,name:id,date:'2026-12-01',scale:id,net:7,score:400,correct:8,wrong:2,blank:0,questionCount:10,lessons:[{lesson:'MATEMATİK',net:7,correct:8,wrong:2,blank:0,cancelled:0,weighted:400}],outcomes:[{lesson:'MATEMATİK',code:id,name:topic,correct:8,wrong:2,blank:0,questions:10}],wrongQuestions:[{lesson:'MATEMATİK',number:12,outcome:topic,code:id,grade:8,searchUrl:'https://www.youtube.com/results?search_query=math',videoId:'abcdefghijk',videoEmbedded:true}]});
test('v164 üç çalışma sorusu aynı öneriye gider, ders bir kez ve soru numarasıyla görünür',()=>{
 const insights=studentInsights([exam('Yeni','Çarpanlar ve katlar')]);
 for(const text of ['Bugün ne çalışayım?','Hangi konuları tekrar etmeliyim?','Hangi konudan başlamalıyım?','Çalışma önerisi al']){
  assert.equal(recognize(text,['MATEMATİK']).intent,'study');const reply=assistantReply(text,insights);
  assert.equal(reply.text.match(/MATEMATİK/g)?.length,1);assert.match(reply.text,/12\. soru/);assert.match(reply.text,/İlk adım/);
  assert.deepEqual(reply.suggestions,['Yanlışlarımın videolarını göster']);
 }
});
test('v164 çalışma önerisi ve video devamı seçilen sınavı korur, erişilemeyen sınav reddedilir',async()=>{
 const insights=studentInsights([exam('Yeni','Yeni konu'),exam('Önceki','Önceki konu')]);
 const reply=assistantReply('Hangi konudan başlamalıyım?',insights,{examId:'Önceki'});
 assert.match(reply.text,/Önceki konu/);assert.doesNotMatch(reply.text,/Yeni konu/);
 const video=await respondToStudent({message:'Yanlışlarımın videolarını göster',context:reply.context},insights,[]);
 assert.equal(video.context!.examId,'Önceki');assert.equal((video as any).wrongQuestions[0].code,'Önceki');assert.equal((video as any).wrongQuestions[0].videoId,'abcdefghijk');
 await assert.rejects(respondToStudent({message:'Çalışma önerisi al',context:{examId:'Başka öğrenci'}},insights,[]),/erişim yok/);
});
test('v164 yanlış veya sonuç olmadığında çalışma konusu uydurulmaz',()=>{
 assert.match(assistantReply('Çalışma önerisi al',studentInsights([])).text,/yayımlanmış sonuç gerekli/);
 const clean=exam('Temiz','Konu');clean.outcomes[0].wrong=0;clean.wrongQuestions=[];
 const reply=assistantReply('Çalışma önerisi al',studentInsights([clean]));assert.match(reply.text,/yanlış kazanım kaydı yok/);assert.equal(reply.suggestions.length,0);
});
