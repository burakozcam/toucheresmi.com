import test from 'node:test';
import assert from 'node:assert/strict';
import {turkishInteger,turkishSpeechText,turkishRecognitionAvailability,installTurkishRecognition} from '../apps/web/lib/turkish-speech';
import {recognitionScore} from '../design-reviews/v213-voice/samples';

test('Turkish spoken numbers keep decimal values, zeroes, percentages and education counts',()=>{
 assert.equal(turkishSpeechText('Son sınavında 475,32 puan aldın.'),'Son sınavında dört yüz yetmiş beş virgül otuz iki puan aldın.');
 assert.equal(turkishSpeechText('18 doğru, 2 yanlış, 18,5 net.'),'on sekiz doğru, iki yanlış, on sekiz virgül beş net.');
 assert.equal(turkishSpeechText('%12,5 ve 12,5%'),'yüzde on iki virgül beş ve yüzde on iki virgül beş');
 assert.equal(turkishSpeechText('0,05; 1.234,50; -2.'),'sıfır virgül sıfır beş; bin iki yüz otuz dört virgül elli; eksi iki.');
 assert.equal(turkishInteger('00012'),'sıfır sıfır sıfır bir iki');
 assert.equal(turkishInteger('1000000001'),'bir milyar bir');
 assert.equal(turkishSpeechText('8. Sınıf 3. Deneme: 475 puan'),'sekizinci Sınıf üçüncü Deneme: dört yüz yetmiş beş puan');
});
test('Basic math is read as operators; markdown does not turn multiplication into a different value',()=>{
 assert.equal(turkishSpeechText('3 × 4 = 12. 9 / 3 = 3. 2^3 = 8.'),'üç çarpı dört eşittir on iki. dokuz bölü üç eşittir üç. iki üzeri üç eşittir sekiz.');
 assert.equal(turkishSpeechText('3 * 4 = 12; √9 = 3; 5²; 2³.'),'üç çarpı dört eşittir on iki; karekök dokuz eşittir üç; beş kare; iki küp.');
 assert.equal(turkishSpeechText('**Sonuç:** 18,5 net.'),'Sonuç: on sekiz virgül beş net.');
});
test('Language package inspection never installs a package or opens a microphone',async()=>{
 let installed=0;
 for(const status of ['available','downloadable','downloading','unavailable'])assert.equal(await turkishRecognitionAvailability({available:async options=>{assert.deepEqual(options,{langs:['tr-TR'],processLocally:true});return status},install:async()=>{installed++;return true}}),status);
 assert.equal(installed,0);assert.equal(await turkishRecognitionAvailability({}),'unsupported');assert.equal(await turkishRecognitionAvailability({available:async()=>{throw Error('denied')}}),'error');
});
test('Explicit install calls the browser inside the click stack and only requests local Turkish',async()=>{
 let called=false;const result=installTurkishRecognition({install:options=>{called=true;assert.deepEqual(options,{langs:['tr-TR'],processLocally:true});return Promise.resolve(true)}});assert(called);assert.equal(await result,true);assert.equal(await installTurkishRecognition({}),false);
});
test('WER reports actual errors and normalizes Turkish number spelling consistently',()=>{
 assert.equal(recognitionScore('475,32 puan','dört yüz yetmiş beş virgül otuz iki puan').wer,0);
 assert.equal(recognitionScore('Matematikte iki yanlışım var','Matematikte üç yanlışım var').errors,1);
 assert.equal(recognitionScore('Sınav net puan kazanım','Sınav net puan kazanım').wer,0);
 assert.equal(recognitionScore('Puan kaç','').wer,1);
});
