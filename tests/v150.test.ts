import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectExamProfile,fillMissingProfile,examTypeFor} from '../apps/api/lib/score-profile-selection';
import {temporaryStudentPassword,studentLoginEmail} from '../apps/api/src/student-credentials';
import {answerKeyTitle,answerKeyPath} from '../apps/web/lib/answer-key';
const questions=[{lesson:'TÜRKÇE',weight:9,scoreBase:80},{lesson:'MATEMATİK',weight:null}];
const general={name:'Genel LGS',publisher:'GENEL',grade:8,examType:'LGS',active:true,base:100,weights:{TURKCE:4,MATEMATIK:5}};
test('v150 SEO titles remove repeated filename labels without changing existing URLs',()=>{
 const item={id:'existing',publisher:{name:'Adrenalin Yayınları'},grade:8,examName:'Adrenalin 8. Sınıf Müfredat İzleme 1'};
 assert.equal(answerKeyTitle(item),'Adrenalin Yayınları 8. Sınıf Müfredat İzleme 1 Cevap Anahtarı');
 assert.equal(answerKeyPath(item),'/cevap-anahtarlari/8-sinif-adrenalin-yayinlari-adrenalin-8-sinif-mufredat-izleme-1-existing');
});
test('v150 Adrenalin matches general grade/type profile and preserves supplied coefficients',()=>{
 const name='Türkiye Geneli Müfredat İzleme 1';
 assert.equal(examTypeFor(name,8,questions),'LGS');
 assert.equal(selectExamProfile([general],'Adrenalin Yayınları',8,questions,name),general);
 assert.deepEqual(fillMissingProfile(questions,general).map(q=>[q.weight,q.scoreBase]),[[9,80],[5,80]]);
 const own={...general,publisher:'Adrenalin',weights:{TURKCE:2,MATEMATIK:3}};
 assert.equal(selectExamProfile([general,own],'Adrenalin Yayınları',8,questions,name),own);
});
test('v150 defaults reject unrelated, inactive, wrong grade/type and incomplete general profiles',()=>{
 for(const changed of [{publisher:'ÖZDEBİR'},{grade:7},{examType:'TYT'},{active:false},{weights:{TURKCE:4}},{examType:'',name:'Genel'}])assert.equal(selectExamProfile([{...general,...changed}],'Adrenalin',8,questions),null);
 assert.equal(selectExamProfile([general],'Adrenalin',8,questions,'TYT Denemesi'),null);
 assert.equal(selectExamProfile([{...general,examType:'',publisher:'LGS'}],'Adrenalin',8,questions)?.publisher,'LGS');
});
test('v150 generated first-login credentials have the requested shape and independent values',()=>{
 const passwords=Array.from({length:200},temporaryStudentPassword),emails=Array.from({length:200},studentLoginEmail);
 assert.equal(new Set(passwords).size,passwords.length);assert.equal(new Set(emails).size,emails.length);
 for(const password of passwords){assert.match(password,/^[A-Z0-9]{9}$/);assert.match(password,/[A-Z]/);assert.match(password,/[0-9]/);}
 for(const email of emails)assert.match(email,/^[a-z0-9]{12}@ogr\.kurumsalsinav\.com$/);
});
