import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import data from './fixtures/v200-phase2/reference-anonymous.json';
import {referenceTytKey} from './fixtures/v200-phase2/key';
import {decodeYks,evaluateYks} from '../apps/api/lib/yks-core';
import {yks129,tyt129Profile,yksRulesSchema,isYks129Layout} from '../apps/api/lib/yks-format';
import {matchYksStudent} from '../apps/api/src/yks-students';
import {inferFmt} from '../apps/api/src/fmt-inference';
import {parseOptical} from '../apps/api/src/optical-core';
const rules=()=>yksRulesSchema.parse({religion:'religion',multipleMark:'wrong',overrides:data.overrides,ackWarnings:true,note:'Anonim kaynakta referansla açık kontrol'});
const source=()=>decodeYks(Buffer.from(data.rows.join('\r\n')+'\r\n'));
test('YKS v200: 140 anonim kayıt, bağımsız PDF 1753 ders/test satırı ve 140 genel toplam eşleşir',()=>{
 const result=evaluateYks(source(),referenceTytKey(),rules());assert.equal(result.counts.pending,0);assert.equal(result.counts.ready,140);let compared=0;
 const names:Record<string,[string,string]>={'Türkçe':['lessons','Türkçe'],'Tarih-1':['lessons','Tarih'],'Coğrafya-1':['lessons','Coğrafya'],'Felsefe':['lessons','Felsefe'],'Din Kül. ve Ahl. Bil.':['lessons','Din Kültürü'],'TYT Sosyal':['tests','Sosyal Bilimler'],'Matematik-1':['subLessons','Temel Matematik / Matematik-1'],'Geometri':['subLessons','Temel Matematik / Geometri'],'TYT Matematik':['tests','Temel Matematik'],'Fizik':['lessons','Fizik'],'Kimya':['lessons','Kimya'],'Biyoloji':['lessons','Biyoloji'],'TYT Fen':['tests','Fen Bilimleri']};
 for(const expected of data.reference){const s=result.students[expected.line-1];for(const [label,values]of Object.entries(expected.scores)){if(label==='Felsefe (Seçmeli)')continue;const [group,name]=names[label],v=(s as any)[group][name];assert.deepEqual([v.capacity,v.correct,v.wrong,v.net],values,`anonymous line ${s.line} ${label}`);assert.equal(v.blank,v.capacity-v.correct-v.wrong-v.cancelled);compared++;}for(const [k,v]of Object.entries(expected.total))assert.equal((s.total as any)[k],v,`anonymous total ${s.line} ${k}`);}
 assert.equal(compared,1753);assert.equal(result.format.physicalCapacity,166);assert(result.students.some(s=>s.total.net<0||Object.values(s.lessons).some(l=>l.net<0)));
});
test('YKS v200: boş kitapçık A olmaz; boş ad, fiziksel uzunluk, kontrol işareti ve FMT ayrımı',()=>{
 const raw=source();const p=evaluateYks(raw,referenceTytKey(),{...rules(),overrides:[]});assert.equal(p.counts.pending,3);
 const bad=decodeYks(Buffer.from(data.rows[0].slice(0,-1)));assert(bad.rows[0].issues.some(s=>s.includes('uzunluk')));
 const layout={lineLength:222,fields:{id:{start:12,length:5},name:{start:17,length:20},booklet:{start:56,length:1}},lessons:yks129.blocks.map((b,i)=>({name:'Blok '+i,start:b.start,length:b.length})),literals:[{start:1,text:'129'}]};
 assert(isYks129Layout(layout));assert.equal(inferFmt(data.rows.join('\n'),[{id:'bad-middle',name:'Optik129',layout}]).candidates.length,0);assert.throws(()=>parseOptical(data.rows[0],layout as any,[],'test'),/YKS/);
 assert.deepEqual(decodeYks(Buffer.from(data.rows.join('\n'))).rows.map(r=>r.raw),raw.rows.map(r=>r.raw));
 const turkish=data.rows[0].slice(0,16)+'ÇAĞRI ŞİMŞEK'.padEnd(20)+data.rows[0].slice(36),cp=Buffer.from(turkish.replace(/[ĞİŞ]/g,c=>String.fromCharCode(({Ğ:208,İ:221,Ş:222} as Record<string,number>)[c])),'latin1');
 assert.equal(decodeYks(cp).encoding,'windows-1254');assert.equal(decodeYks(cp).rows[0].name,'ÇAĞRI ŞİMŞEK');assert.equal(decodeYks(Buffer.from(turkish)).rows[0].name,'ÇAĞRI ŞİMŞEK');assert.equal(decodeYks(cp).rows[0].studentNo,raw.rows[0].studentNo);
 assert(decodeYks(Buffer.from('\0'+data.rows[0].slice(1))).rows[0].issues.some(s=>s.includes('kontrol/kodlama')));assert(decodeYks(Buffer.from(data.rows[0].slice(0,56)+'?'+data.rows[0].slice(57))).rows[0].issues.some(s=>s.includes('dışında işaret')));
});
test('YKS v200: E, iptal, herkese doğru, çoklu işaret, alternatif tek dal ve esnek matematik alt dersi',()=>{
 const key=referenceTytKey();key.questions=key.questions.filter(q=>q.booklet==='A');key.questions[0].answer='X';key.questions[1].answer='H';key.questions[2].answer='E';key.questions[4].answer='T';
 for(let n=1;n<=5;n++)key.questions.push({booklet:'A',test:'Sosyal Bilimler',lesson:'Alternatif Felsefe',subLesson:'',number:n,testNumber:20+n,answer:'E',topic:'',outcomeCode:'',outcomeName:'',alternative:true});
 key.questions.filter(q=>q.test==='Temel Matematik').forEach(q=>q.subLesson=q.number<=17?'Matematik':'Geometri');
 const row=data.rows[0].split('');row[55]='A';for(let i=56;i<222;i++)row[i]=' ';row[58]='E';row[59]='*';for(let i=116;i<121;i++)row[i]='E';row[111]='A';const s=decodeYks(Buffer.from(row.join('')));
 const r=evaluateYks(s,key,{...rules(),overrides:[],religion:'alternative',alternativeStart:21});assert.equal(r.counts.pending,0);assert.equal(r.students[0].total.capacity,120);assert.equal(r.students[0].total.cancelled,1);assert.equal(r.students[0].lessons['Alternatif Felsefe'].correct,5);assert.equal(r.students[0].lessons['Din Kültürü'],undefined);assert.equal(r.students[0].subLessons['Temel Matematik / Geometri'].capacity,23);assert(r.students[0].warnings.some(w=>w.includes('birlikte')));
 const noMap=evaluateYks(s,key,{...rules(),overrides:[],religion:'alternative'});assert.equal(noMap.counts.pending,1);
 const blank=evaluateYks(s,key,{...rules(),overrides:[],multipleMark:'blank'});assert.equal(blank.students[0].total.wrong,0);assert.equal(blank.students[0].lessons['Türkçe'].correct,3);assert.equal(r.students[0].total.wrong,1);
});
test('YKS v200: yalnız ad veya boş numara öğrenci birleştirmez; kurum adayında çelişki ve açık seçim',()=>{
 const raw=source().rows[0],s=evaluateYks(source(),referenceTytKey(),rules()).students[0],existing={id:'one',schoolId:'school',identityHash:null,matchToken:null,name:s.name,studentNo:s.studentNo,grade:s.grade,branch:s.branch};
 assert.equal(matchYksStudent({...s,identityKind:'empty',studentNo:''},raw,[existing]).student,undefined);assert(matchYksStudent({...s,identityKind:'empty',studentNo:'42',name:'Farklı'},raw,[{...existing,studentNo:'42'}]).issue);
 assert(matchYksStudent({...s,studentId:'outside'},raw,[existing]).issue);assert.equal(matchYksStudent({...s,studentId:'one'},raw,[existing]).student?.id,'one');
});
test('YKS v200: geçersiz numara/sınıf açık düzeltmeyle giderilir; kaynak ve diğer fiziksel hatalar korunur',()=>{
 const chars=data.rows[0].split('');chars.splice(11,5,...'ABCDE');chars.splice(48,2,...'XX');chars[55]='A';const raw=chars.join(''),decoded=decodeYks(Buffer.from(raw));
 assert(decoded.rows[0].issues.some(s=>s.startsWith('Öğrenci numarası')));assert(decoded.rows[0].issues.some(s=>s.startsWith('Sınıf alanı')));
 const result=evaluateYks(decoded,referenceTytKey(),{...rules(),overrides:[{line:1,studentNo:'00123',grade:'12'}]});assert.equal(result.counts.pending,0);assert.equal(result.students[0].studentNo,'00123');assert.equal(result.students[0].grade,'12');assert.equal(decoded.rows[0].raw,raw.slice(0,36)+' '.repeat(11)+raw.slice(47));
 assert(!yksRulesSchema.safeParse({...rules(),overrides:[{line:1,studentNo:'INVALID'}]}).success);assert(!yksRulesSchema.safeParse({...rules(),overrides:[{line:1,grade:'INVALID'}]}).success);
 assert.equal(isYks129Layout({lineLength:222,lessons:[null,null,null,null]}),false);
});
