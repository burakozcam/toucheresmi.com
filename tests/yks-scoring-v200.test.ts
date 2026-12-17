import test from 'node:test';
import assert from 'node:assert/strict';
import {syntheticYksScore} from './fixtures/v200-phase3';
import data from './fixtures/v200-phase2/reference-anonymous.json';
import {referenceTytKey} from './fixtures/v200-phase2/key';
import {decodeYks,evaluateYks} from '../apps/api/lib/yks-core';
import {scoreYksStudent,applyYksScoring} from '../apps/api/lib/yks-scoring';
import {scoreSpecSchema,profilePriority,scoreSelectionSchema} from '../apps/api/lib/yks-scoring-schema';
import {yksResultQuery} from '../apps/api/src/yks-result-query';
import {institutionRequest} from '../apps/api/lib/institution-capabilities';
import {requestCapabilities} from '../apps/api/lib/dealer-capabilities';
import {canOpenSection} from '../apps/web/lib/panel-navigation';
const key=()=>referenceTytKey(),net=()=>evaluateYks(decodeYks(Buffer.from(data.rows.join('\n'))),key(),{religion:'religion',multipleMark:'wrong',overrides:data.overrides,ackWarnings:true,note:''});
const version=(spec=syntheticYksScore())=>({id:'revision',profileId:'profile',revision:7,spec});
test('YKS puan: tam ondalık çarpma, negatif net ve üç yuvarlama kuralı',()=>{
 const s=net().students[0],spec=syntheticYksScore();spec.base='0';spec.terms.forEach(t=>t.coefficient='0');spec.terms[0].coefficient='0.1';s.tests['Türkçe'].net=.1;
 assert.equal(scoreYksStudent(s,version(spec),key().questions).score,'0.010');assert.equal(scoreYksStudent(s,version(spec),key().questions).rawScore,'0.01');
 s.tests['Türkçe'].net=.000000001;spec.terms[0].coefficient='1';assert.equal(scoreYksStudent(s,version(spec),key().questions).rawScore,'0.000000001');
 s.tests['Türkçe'].net=-1.25;spec.terms[0].coefficient='3.141592653';assert.equal(scoreYksStudent(s,version(spec),key().questions).score,'-3.927');assert.equal(scoreYksStudent(s,version(spec),key().questions).rawScore,'-3.92699081625');
 spec.terms[0].coefficient='0';for(const [base,rounding,expected]of [['1.2345','HALF_UP','1.235'],['1.2345','HALF_EVEN','1.234'],['-1.2345','HALF_EVEN','-1.234'],['-1.2349','TRUNCATE','-1.234']] as const){spec.base=base;spec.rounding=rounding;assert.equal(scoreYksStudent(s,version(spec),key().questions).score,expected)}
});
test('YKS puan: NaN/sonsuz, yürütülebilir formül, örtüşme ve yanlış doğrulama etiketi reddedilir',()=>{
 const spec=syntheticYksScore();for(const coefficient of ['NaN','Infinity','-Infinity','1e3','0.1234567891','2;process.exit()'])assert(!scoreSpecSchema.safeParse({...spec,terms:[{...spec.terms[0],coefficient}]}).success);
 assert(!scoreSpecSchema.safeParse({...spec,formula:'eval(x)'}).success);assert(!scoreSpecSchema.safeParse({...spec,terms:[...spec.terms,{...spec.terms[0],lesson:'Türkçe'}]}).success);
 assert(!scoreSpecSchema.safeParse({...spec,method:'PUBLISHER',verification:'UNVERIFIED'}).success);assert(!scoreSpecSchema.safeParse({...spec,method:'EMPIRICAL',verification:'REFERENCE_FIT'}).success);assert(!scoreSpecSchema.safeParse({...spec,scoreType:'SAY'}).success);
 assert(scoreSpecSchema.safeParse({...spec,scoreType:'SAY',status:'DRAFT'}).success);
});
test('YKS puan: eksik profil ve sağlanmayan koşul sıfır puan üretmez',()=>{
 const s=net().students[0];assert.equal(scoreYksStudent(s,null,key().questions).score,null);const spec=syntheticYksScore();spec.conditions.requireTurkishOrMathHalfNet=true;s.tests['Türkçe'].net=0;s.tests['Temel Matematik'].net=-1;
 const score=scoreYksStudent(s,version(spec),key().questions);assert.equal(score.score,null);assert.match(score.reason!,/0,5/);s.tests['Temel Matematik'].net=.5;assert.notEqual(scoreYksStudent(s,version(spec),key().questions).score,null);
});
test('YKS puan: ders/alt ders tam kapsamı ve eksik katsayı koşulu',()=>{
 const s=net().students[0],spec=syntheticYksScore();spec.terms=spec.terms.filter(t=>t.test!=='Temel Matematik');spec.terms.push({test:'Temel Matematik',lesson:'Matematik',subLesson:'Matematik-1',coefficient:'3.12575'},{test:'Temel Matematik',lesson:'Matematik',subLesson:'Geometri',coefficient:'3.12575'});
 assert.equal(scoreYksStudent(s,version(spec),key().questions).score,scoreYksStudent(s,version(),key().questions).score);spec.terms.pop();const score=scoreYksStudent(s,version(spec),key().questions);assert.equal(score.score,null);assert.match(score.reason!,/tam ve yalnız/);
});
test('YKS puan: profil önceliği seçim yapmaz ve sürüm snapshot içinde kalır',()=>{
 assert.deepEqual(['GENERAL','EXAM','PUBLISHER'].sort((a,b)=>profilePriority({scope:a as any})-profilePriority({scope:b as any})),['EXAM','PUBLISHER','GENERAL']);assert.equal(scoreSelectionSchema.parse(undefined),null);
 const result=applyYksScoring(net(),version(),key().questions);assert.equal(result.scoring?.revision,7);assert.equal(result.scoring?.spec.method,'ESTIMATED');assert(result.scoring?.label.includes('tahmini'));assert.equal(applyYksScoring(net(),null,key().questions).students[0].scoring.score,null);
});
test('YKS puan: 140 öğrencinin doğru/yanlış/boş/neti puan eklenmesiyle değişmez',()=>{
 const original=net(),before=JSON.stringify(original),scored=applyYksScoring(original,version(),key().questions);assert.equal(JSON.stringify(original),before);assert.equal(scored.students.length,140);for(let i=0;i<140;i++){const {scoring,...student}=scored.students[i];assert.deepEqual(student,original.students[i]);assert.notEqual(scoring.score,null)}
});
test('YKS puan: yetki matrisi, bağımsız LGS ve Excel yetkisi',()=>{
 assert(canOpenSection('yks-scoring','SUPER_ADMIN'));for(const role of ['DEALER','SCHOOL_ADMIN','MEMBER'])assert(!canOpenSection('yks-scoring',role));
 assert.deepEqual(institutionRequest('GET','/api/yks/results/rows/export'),['viewResults','excel']);assert.equal(institutionRequest('POST','/api/yks/results/one/re-score'),null);assert(requestCapabilities('POST','/api/yks/results/one/re-score').includes('menu:yks-reevaluate'));assert(!requestCapabilities('GET','/api/optical/score-profiles').includes('menu:yks-scoring'));
});
test('YKS puan: sonuç sayfalama ve sıralama girdileri sınırlıdır',()=>{
 for(const pageSize of ['25','50','100'])assert.equal(yksResultQuery.parse({pageSize}).pageSize,Number(pageSize));for(const input of [{pageSize:'200'},{page:'0'},{sort:'score;DROP TABLE'},{direction:'x'},{schoolId:['a','b']}])assert(!yksResultQuery.safeParse(input).success);
});
