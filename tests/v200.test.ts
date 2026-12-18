import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {highSchoolHeaders,highSchoolKeySchema,highSchoolRows,parseHighSchoolRows,highSchoolSummary} from '../apps/api/lib/high-school-key';
import {syntheticHighSchool} from './fixtures/v200-high-school';
import {matchHighSchoolPublisher,highSchoolDigest} from '../apps/api/src/high-school-routes';
import {evaluationPublicationWhere} from '../apps/api/src/optical-catalog';
import {canOpenSection} from '../apps/web/lib/panel-navigation';
test('v200: TYT 120 / AYT 160 / YDT 80; alternatif kapasitesi aktif toplama eklenmez',()=>{
 for(const [kind,count,stored]of [['TYT',120,125],['AYT',160,166],['YDT',80,80]] as const){const key=syntheticHighSchool(kind),s=highSchoolSummary(key.questions);assert.equal(s.questionCount,count);assert.equal(s.storedQuestionCount,stored);assert.deepEqual(s.booklets,['A','B']);assert.deepEqual(parseHighSchoolRows(highSchoolRows(key)),key);}
});
test('v200: sınıf ve tür bağımsız; 11. sınıf TYT, çoklu sınıf ve mezun; beş dil',()=>{
 const key=syntheticHighSchool('TYT');for(const gradeLevels of [[11],[9,10,11,12,13]])assert(highSchoolKeySchema.safeParse({...key,metadata:{...key.metadata,gradeLevels}}).success);
 for(const language of ['İngilizce','Almanca','Fransızca','Arapça','Rusça'])assert(highSchoolKeySchema.safeParse({...syntheticHighSchool('YDT'),metadata:{...syntheticHighSchool('YDT').metadata,language}}).success);
 assert(!highSchoolKeySchema.safeParse({...key,metadata:{...key.metadata,gradeLevels:[8]}}).success);
});
test('v200: esnek genel lise, matematik/geometri ve felsefe alt dersleri; bağımsız A/B kazanımları',()=>{
 for(const grade of ['9','10','11','12'])assert(syntheticHighSchool(grade).questions.length>0);
 const key=syntheticHighSchool('AYT');assert(key.questions.some(q=>q.subLesson==='Geometri'));assert(key.questions.some(q=>q.subLesson==='Mantık'));
 assert.notEqual(key.questions.find(q=>q.booklet==='A')!.outcomeName,key.questions.find(q=>q.booklet==='B')!.outcomeName);
 const b=syntheticHighSchool('TYT');b.questions=b.questions.map(q=>({...q,booklet:q.booklet==='B'?'G':q.booklet}));assert(highSchoolKeySchema.safeParse(b).success);
});
test('v200: eksik cevap, tekrarlı numara, eksik kitapçık dersi, yanlış alternatif ve standart kapasite reddedilir',()=>{
 const key=syntheticHighSchool('TYT');
 for(const mutate of [(v:any)=>v.questions[0].answer='',(v:any)=>v.questions[1].testNumber=1,(v:any)=>v.questions.pop(),(v:any)=>v.questions.find((q:any)=>q.alternative).alternative=false,(v:any)=>v.questions[0].lesson='Bilinmeyen']){const v=structuredClone(key);mutate(v);assert(!highSchoolKeySchema.safeParse(v).success);}
 const rows=highSchoolRows(key);rows[2][1]='Farklı sınav';assert.throws(()=>parseHighSchoolRows(rows),/tutarlı/);
 assert.throws(()=>parseHighSchoolRows([['Ders'],['Türkçe']]),/sütun/);assert.equal(highSchoolHeaders.length,17);
});
test('v200: yayınevi kesin eşleşir, benzer adlar birleştirilmez; digest satır sırasından bağımsız',()=>{
 const publishers=[{id:'p',name:'Sentetik Yayınları'},{id:'other',name:'Sentetik Akademi'}];
 assert.equal(matchHighSchoolPublisher(' Sentetik Yayınları ',publishers),'p');assert.equal(matchHighSchoolPublisher('Sentetik',publishers),'p');assert.equal(matchHighSchoolPublisher('Sentetik Yayınları',[...publishers,publishers[0]]),null);
 assert.equal(matchHighSchoolPublisher('Sentetik',[...publishers,{id:'ambiguous',name:'Sentetik Yayıncılık'}]),null);
 const key=syntheticHighSchool('TYT');assert.equal(highSchoolDigest(key,'p'),highSchoolDigest({...key,questions:[...key.questions].reverse()},'p'));assert.notEqual(highSchoolDigest(key,'p'),highSchoolDigest({...key,metadata:{...key.metadata,examName:key.metadata.examName+' 2'}},'p'));
 assert.equal(evaluationPublicationWhere.educationLevel,'MIDDLE');assert(canOpenSection('high-school-keys','SUPER_ADMIN'));for(const role of ['DEALER','SCHOOL_ADMIN','MEMBER','TEMPORARY'])assert(!canOpenSection('high-school-keys',role));
});
test('v200: teslim edilen yedi sentetik şablon okunur, yedi boş şablon eksik cevap üretmez',()=>{
 const x=require('xlsx');for(const kind of ['9','10','11','12','TYT','AYT','YDT'])for(const suffix of ['bos','sentetik']){
  const file=`apps/web/public/templates/v200/${kind}-${suffix}.xlsx`;assert(fs.existsSync(file),file);const book=x.readFile(file),rows=x.utils.sheet_to_json(book.Sheets.Sorular,{header:1,defval:''});
  if(suffix==='bos')assert.throws(()=>parseHighSchoolRows(rows));else assert.deepEqual(parseHighSchoolRows(rows),syntheticHighSchool(kind));
 }
});
test('v200: lise tarihi boş/null/gönderilmemiş olabilir; geçersiz tarih reddedilir, Excel 17 sütunda kalır',()=>{
 const original=syntheticHighSchool('TYT');
 for(const input of [null,'','   ',undefined]){
  const key=highSchoolKeySchema.parse({...original,metadata:{...original.metadata,examDate:input}});
  assert.equal(key.metadata.examDate,null);
  const rows=highSchoolRows(key);assert.equal(rows[0].length,17);assert(rows.slice(1).every(row=>row[4]===''));assert.deepEqual(parseHighSchoolRows(rows),key);
  assert.equal(highSchoolDigest(key,'p'),highSchoolDigest({...original,metadata:{...original.metadata,examDate:null}},'p'));
 }
 for(const examDate of ['2026-02-30','2026-13-01','17.12.2026',0,false])assert(!highSchoolKeySchema.safeParse({...original,metadata:{...original.metadata,examDate}}).success);
 const mixed=highSchoolRows(original);mixed[1][4]='';assert.throws(()=>parseHighSchoolRows(mixed),/tutarlı/);
 assert.notEqual(highSchoolDigest(original,'p'),highSchoolDigest({...original,metadata:{...original.metadata,examDate:null}},'p'));
 // Existing dated records retain their exact digest; no data rewrite is needed.
 const old=require('node:crypto').createHash('sha256').update(JSON.stringify({publisherId:'p',metadata:{...original.metadata,publisherName:undefined},questions:[...original.questions].sort((a,b)=>a.booklet.localeCompare(b.booklet)||a.test.localeCompare(b.test)||a.testNumber-b.testNumber)})).digest('hex');
 assert.equal(highSchoolDigest(original,'p'),old);
});
