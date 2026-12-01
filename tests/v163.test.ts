import test from 'node:test';
import assert from 'node:assert/strict';
import {assistantReply,recognize} from '../apps/api/src/student-assistant';
import {studentAssistantQuestionCategories,studentAssistantQuestions,studentAssistantExamples} from '../apps/api/src/student-assistant-questions';
import {studentInsights,type StudentExam} from '../apps/api/src/student-insights';
import {respondToStudent} from '../apps/api/src/student-services';

const exam=(id:string,date:string,score:number|null=420,outcome='Çarpanlar ve Katlar'):StudentExam=>({
 id,name:id,date,scale:'same-content',net:7,score,correct:7,wrong:2,blank:1,questionCount:10,
 lessons:[{lesson:'MATEMATİK',net:7,correct:7,wrong:2,blank:1,cancelled:0,weighted:score}],
 wrongQuestions:[
  {lesson:'MATEMATİK',number:12,outcome,code:'M.1',grade:8,searchUrl:'https://www.youtube.com/results?search_query=math'},
  {lesson:'TÜRKÇE',number:5,outcome:'Ana düşünce',code:'T.1',grade:8,searchUrl:'https://www.youtube.com/results?search_query=turkish'}
 ],
 outcomes:[{lesson:'MATEMATİK',code:'M.1',name:outcome,correct:2,wrong:2,blank:0,questions:4}]
});

test('v1.6.3 tüm 100 hazır soruyu tek tabloda doğru niyetle eşleştirir',()=>{
 assert.equal(studentAssistantQuestionCategories.flatMap(group=>group.questions).length,100);
 assert.equal(studentAssistantQuestions.length,100);
 for(const question of studentAssistantQuestions){
  const context=question.followUp?{intent:question.intent,examId:'exam',lesson:'MATEMATİK'}:undefined;
  assert.equal(recognize(question.text,['MATEMATİK','TÜRKÇE','FEN BİLİMLERİ','İNGİLİZCE'],context).intent,question.intent,question.text);
 }
 assert.equal(recognize('Peki matematikte?',['MATEMATİK']).needsContext,true);
});

test('v1.6.3 öneri, son puan ve yardım örnekleri yalnız yayımlanmış sınav verisini kullanır',()=>{
 const latest=exam('Son deneme','2026-12-01',null),insights=studentInsights([latest]);
 const score=assistantReply('Son notum ne?',insights);
 assert.match(score.text,/Puan hesaplanmadı/);
 assert.match(score.text,/Son deneme/);
 const study=assistantReply('Bugün ne çalışayım?',insights);
 assert.match(study.text,/Çarpanlar ve Katlar/);
 assert.match(study.text,/2 yanlış/);
 const outcomes=assistantReply('Hangi konuları tekrar etmeliyim?',insights);
 assert.match(outcomes.text,/Çarpanlar ve Katlar/);
 const noOutcomes=studentInsights([{...latest,outcomes:[]}]);
 assert.match(assistantReply('Hangi konuları tekrar etmeliyim?',noOutcomes).text,/yanlış kazanım kaydı yok/);
 const help=assistantReply('Sana ne sorabilirim?',insights);
 assert.deepEqual(help.suggestions,studentAssistantExamples);
});

test('v1.6.3 bağlamlı ders takibi önceki ölçme karşılaştırmasını korur',()=>{
 const previous=exam('Önceki','2026-11-20',400);previous.net=4;previous.lessons[0].net=4;
 const insights=studentInsights([exam('Yeni','2026-12-01'),previous]);
 const first=assistantReply('Önceki sınavla karşılaştır',insights);
 const next=assistantReply('Peki matematikte?',insights,first.context);
 assert.equal(next.context.intent,'compare');
 assert.equal(next.context.lesson,'MATEMATİK');
 assert.match(next.table.at(-1)!.value,/3 net/);
});

test('v1.6.3 videosu ve yanlış soru numarası seçilen sınavla sınırlandırılır',async()=>{
 const insights=studentInsights([exam('Yeni','2026-12-01'),exam('Önceki','2026-11-20')]);
 const reply=await respondToStudent({message:'Bir önceki denemedeki yanlışlarım için video var mı.'},insights,[]);
 assert.equal(reply.context.examId,'Önceki');
 assert.deepEqual(reply.wrongQuestions.map((question:any)=>question.number),[12,5]);
 const exact=await respondToStudent({message:'Matematikte yanlış yaptığım 12. sorunun konusu ne?'},insights,[],{});
 assert.equal(exact.wrongQuestions.length,1);
 assert.equal(exact.wrongQuestions[0].number,12);
});

test('v1.6.3 hava tahmini konumsuz oturumda sorar, bugün ve yarını Türkiye saatine göre ayırır',async()=>{
 let calls:string[]=[];
 const originalFetch=globalThis.fetch;
 try{
  const missing=await respondToStudent({message:'Hava nasıl?'},studentInsights([]),[]);
  assert.match(missing.text,/Hangi il ve ilçedesin/);
  globalThis.fetch=(async(input:URL|string|Request)=>{
   const url=new URL(String(input));calls.push(url.toString());
   if(url.hostname==='geocoding-api.open-meteo.com')return new Response(JSON.stringify({results:[{name:'Kadıköy',admin1:'İstanbul',country_code:'TR',latitude:40.99,longitude:29.03}]}),{status:200});
   const now=new Date(),format=(date:Date)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
   const tomorrow=new Date(`${format(now)}T12:00:00+03:00`);tomorrow.setDate(tomorrow.getDate()+1);
   return new Response(JSON.stringify({daily:{time:[format(now),format(tomorrow)],weather_code:[0,3],temperature_2m_min:[10,8],temperature_2m_max:[18,15],precipitation_probability_max:[0,15]}}),{status:200});
  }) as typeof fetch;
  const reply=await respondToStudent({message:'Yarın hava nasıl olacak?'},studentInsights([]),[],{location:{city:'İstanbul',district:'Kadıköy'}});
  assert.match(reply.text,/yarın/);
  assert.match(reply.text,/8–15 °C/);
  assert.equal(calls.length,2);
  const forecast=new URL(calls[1]);
  assert.deepEqual([...forecast.searchParams.keys()].sort(),['daily','forecast_days','latitude','longitude','timezone'].sort());
  assert.equal(forecast.searchParams.get('latitude'),'40.99');
 }finally{globalThis.fetch=originalFetch;}
});
