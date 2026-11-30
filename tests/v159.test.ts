import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import {numberIdentity,issueNumberAccess,numberReportId} from '../apps/api/src/student-number-access';
import {studentNotices,permittedFirstName} from '../apps/api/lib/student-notices';
import {env} from '../apps/api/src/config';
const student={id:'r1',studentNo:'00123',name:'Deniz Öğrenci'};
const rows=[{student,academicYear:'2026-2027',createdAt:new Date('2026-12-01')}];
test('v159 numara oturumu tek sunucu eşleşmesine bağlıdır ve yeni hesap veya kod gerektirmez',()=>{
 const token=issueNumberAccess(rows,'school','123','2026-2027'),claims=jwt.verify(token,env.JWT_SECRET) as jwt.JwtPayload;
 assert.equal(claims.purpose,'STUDENT_NUMBER');assert.equal(claims.studentNo,'123');assert.equal(claims.schoolId,'school');assert.equal(claims.exp!-claims.iat!,1200);assert.deepEqual(claims.years,['2026-2027']);assert(!JSON.stringify(claims).includes('Deniz'));assert.equal(claims.code,undefined);
});
test('v159 numara eşleşmesi farklı ad veya kimlik kanıtında kapalı kalır',()=>{
 assert.throws(()=>numberIdentity([...rows,{student:{...student,name:'Diğer Öğrenci'}}]),/tek bir kişi/);
 assert.throws(()=>numberIdentity([{student:{...student,identityHash:'one'}},{student:{...student,identityHash:'two'}}]),/tek bir kişi/);
 assert.deepEqual(numberIdentity(rows),numberIdentity([{student:{...student,studentNo:'123'}}]));
});
test('v159 karne seçicisi sınav, yıl ve öğrenciye bağlıdır',()=>{
 const identity=numberIdentity(rows).identityKey,a=numberReportId('exam','2026-2027',identity);
 assert.equal(a,numberReportId('exam','2026-2027',identity));assert.notEqual(a,numberReportId('exam2','2026-2027',identity));assert.notEqual(a,numberReportId('exam','2025-2026',identity));assert.notEqual(a,numberReportId('exam','2026-2027',numberIdentity([{student:{...student,studentNo:'456'}}]).identityKey));
});
test('v159 ad yalnız mevcut izinli ve tutarlı kayıtlardan alınır',()=>{
 assert.equal(permittedFirstName(['Deniz Öğrenci',' DENİZ   ÖĞRENCİ ']),'Deniz');assert.equal(permittedFirstName([]),undefined);assert.equal(permittedFirstName(['Deniz Öğrenci','Deniz Başka']),undefined);
});
test('v159 duyurular yeni tarihe göre sıralanır, sonuç bağlantısı yalnız yetkili girdiden gelir',()=>{
 const publication={id:'pub',examName:'Cevap',grade:8,published:true,publishedAt:new Date('2026-11-01'),publisher:{name:'Test',active:true},opticalKey:{active:true}};
 const notices=studentNotices([{id:'key',title:'Anahtar',summary:'Özet',category:'ANSWER_KEY',source:'ANSWER_KEY',sourceEvent:'answer-key:pub',startsAt:new Date('2026-11-29'),publication},{id:'exam',title:'Yeni Sınav',summary:'Özet',sourceEvent:'exam:pub',startsAt:new Date('2026-11-28'),publication},{id:'hidden-key',title:'Eski',summary:'Özet',startsAt:new Date('2026-11-27'),publication:{...publication,published:false}}],[{grantId:'own',examName:'Sonuç',createdAt:new Date('2026-11-30')}]);
 assert.deepEqual(notices.map(n=>n.kind),['RESULT','ANSWER_KEY','EXAM','GENERAL']);assert.equal(notices[0].reportId,'own');assert.equal(notices[1].answerKey?.id,'pub');assert.equal(notices[3].answerKey,undefined);
});
