import './test-environment';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {readCard} from '../apps/web/lib/pdf-optical/readers';
import {normalize,verifyLesson,type CardStudent,type PdfPage,type System} from '../apps/web/lib/pdf-optical/model';
import {outputFields,outputIssues,outputWarnings,student7108,export7108} from '../apps/web/lib/pdf-optical/txt7108';
import {parseOptical,layout7108} from '../apps/api/src/optical-core';
const pages=(system:System):PdfPage[]=>JSON.parse(fs.readFileSync(`tests/fixtures/v183/${system}-pages-anonymous.json`,'utf8'));
const card=()=>readCard(pages('fernus')[0],'anonymous.pdf');
const field=(line:string,key:keyof typeof layout7108.fields)=>{const f=layout7108.fields[key];return line.slice(f.start-1,f.start-1+f.length);};
const questions=(s:CardStudent)=>layout7108.lessons.flatMap(f=>s.lessons.find(l=>l.name===f.name)!.answers.map((_,i)=>({lesson:f.name,number:i+1,answer:'A',weight:null,positions:{A:i+1,B:i+1}})));
for(const system of ['okulizyon','fernus','akbim'] as const)test(`v184 ${system}: every anonymous page exports as a complete file without helper edits`,()=>{
 const students=pages(system).map(p=>readCard(p,'anonymous.pdf'));
 // Exercise the actual source capacity limitations without introducing personal data.
 students.forEach(s=>{s.schoolCode='1234567';s.branch='XX';s.txtName='ÇAĞRI DOĞAN';s.txtSurname='ŞAHİNOĞULLARI';});
 const before=structuredClone(students),txt=export7108(students),lines=txt.split('\r\n').filter(Boolean);
 assert.equal(lines.length,system==='okulizyon'?7:system==='fernus'?1:67);assert.ok(lines.every(l=>l.length===171));
 const parsed=parseOptical(txt,layout7108,questions(students[0]),'Local',{expectedGrade:Number(students[0].grade)});
 assert.equal(parsed.students.length,students.length);assert.equal(parsed.diagnostics!.rejectedLines.length,0);
 students.forEach((s,i)=>{assert.deepEqual(outputIssues(s),[]);assert.deepEqual(parsed.students[i].answers,layout7108.lessons.flatMap(l=>s.lessons.find(v=>v.name===l.name)!.answers));assert.ok(Object.values(parsed.students[i].booklets).every(b=>b===s.booklet));});
 assert.deepEqual(students,before);
});
test('v184 institution codes fit or become blank without truncation, invalidation or invented digits',()=>{
 for(const [value,expected]of [['',''],['123','123'],['123456','123456'],['1234567',''],['ABC123','ABC123']]){const s={...card(),schoolCode:value};assert.deepEqual(outputIssues(s),[]);assert.equal(field(student7108(s),'schoolCode'),expected.padEnd(6));assert.equal(s.schoolCode,value);}
});
test('v184 all optional helper fields and date may be absent together',()=>{
 const s={...card(),studentNo:'',identity:'',gender:'',branch:'',schoolCode:'',examDate:''};assert.deepEqual(outputIssues(s),[]);
 const line=student7108(s);for(const key of ['id','schoolCode','branch','identity','gender'] as const)assert.equal(field(line,key),' '.repeat(layout7108.fields[key].length));
 const parsed=parseOptical(line,layout7108,questions(s),'Local');assert.equal(parsed.students.length,1);assert.equal(parsed.students[0].name,'ÇAĞRI ŞEN');
});
test('v184 long student numbers and branches are blanked, warned and never cut into another identity',()=>{
 const s={...card(),studentNo:'123456',branch:'AB'};assert.deepEqual(outputIssues(s),[]);assert.equal(field(student7108(s),'id'),'     ');assert.equal(field(student7108(s),'branch'),' ');assert.ok(outputWarnings(s).some(w=>w.startsWith('Öğrenci no:')));assert.ok(outputWarnings(s).some(w=>w.startsWith('Şube:')));
 const a={...s,studentNo:'123456',identity:'',id:'a'},b={...s,studentNo:'123457',identity:'',id:'b',name:'Başka Öğrenci',txtName:'BAŞKA'};
 const parsed=parseOptical(export7108([a,b]),layout7108,questions(s),'Local');assert.equal(parsed.students.length,2);
});
test('v184 long Turkish names shorten only in TXT, remain editable and leave every answer at its original position',()=>{
 const s={...card(),name:'ÇAĞRI DOĞAN ŞAHİNOĞULLARI',txtName:'ÇAĞRI DOĞAN',txtSurname:'ŞAHİNOĞULLARI'},before=structuredClone(s),line=student7108(s);
 assert.equal(field(line,'name'),'ÇAĞRI DOĞA');assert.equal(field(line,'surname'),'ŞAHİNOĞULL');assert.deepEqual(s,before);
 const edited={...s,...outputFields(s),txtName:'Ç. DOĞAN',txtSurname:'ŞAHİNOĞLU'};assert.equal(field(student7108(edited),'name'),'Ç. DOĞAN  ');assert.equal(edited.name,s.name);
 for(const f of layout7108.lessons)assert.equal(line.slice(f.start-1,f.start-1+f.length),s.lessons.find(l=>l.name===f.name)!.answers.map(a=>a||' ').join('').padEnd(20));
 assert.equal(new TextDecoder().decode(new TextEncoder().encode(export7108([s]))),export7108([s]));
});
test('v184 full 11-digit TC is preserved verbatim without a checksum gate or application masking',()=>{
 for(const identity of ['10000000146','12345678901']){const s={...card(),identity};assert.deepEqual(outputIssues(s),[]);assert.equal(outputFields(s).identity,identity);assert.equal(field(student7108(s),'identity'),identity);}
 const changed={...card(),identity:'10000000146'};changed.identity='12345678901';assert.equal(field(student7108(changed),'identity'),'12345678901');
});
test('v184 masked, missing or partial identity is blank, never reconstructed and never blocks export',()=>{
 for(const identity of ['','123******01','***********','1234567890','123456789012']){const s={...card(),identity};assert.equal(field(student7108(s),'identity'),' '.repeat(11));assert.deepEqual(outputIssues(s),[]);}
});
for(const system of ['okulizyon','fernus'] as const)test(`v184 ${system}: labelled full TC is read locally while masked TC stays empty`,()=>{
 const p=pages(system)[0];const items=[{text:'T.C. Kimlik No',x:10,y:p.height-24,width:80,height:8},{text:'10000000146',x:100,y:p.height-24,width:75,height:8}];
 assert.equal(readCard({...p,items:[...p.items,...items]},'anonymous.pdf').identity,'10000000146');
 items[1].text='100*****146';const masked=readCard({...p,items:[...p.items,...items,{text:'10000000146',x:250,y:p.height-24,width:75,height:8}]},'anonymous.pdf');assert.equal(masked.identity,'');assert.equal(field(student7108(masked),'identity'),' '.repeat(11));
});
test('v184 AKBIM full TC is preserved even without a student number; masked and absent values stay blank',()=>{
 for(const [text,expected]of [['10000000146 - 101','10000000146'],['10000000146 -','10000000146'],['100*****146 - 101',''],['*********** - 101',''],['- 101','']]){
  const p=structuredClone(pages('akbim')[0]),label=p.items.find(i=>normalize(i.text)==='TC VE OGRENCI')!;assert.ok(label);
  const cell=p.items.find(i=>i.x>label.x+label.width+10&&i.y>=label.y-1&&i.y<label.y+10)!;assert.ok(cell);cell.text=text;
  const s=readCard(p,'anonymous.pdf');if(text.endsWith('101'))assert.equal(s.studentNo,'101');assert.equal(s.identity,expected);assert.equal(field(student7108(s),'identity'),expected.padEnd(11));
 }
});
for(const system of ['okulizyon','fernus','akbim'] as const)test(`v184 ${system}: missing branch/number in recognizable headers does not reject the answer tables`,()=>{
 const p=structuredClone(pages(system)[0]);
 if(system==='fernus'){const row=p.items.find(i=>/^\d+\s*\/.*-\s*\d+$/.test(i.text))!;row.text=card().grade+' / - ';}
 else if(system==='okulizyon'){const row=p.items.find(i=>/^\d+\s*-\s*[A-Z]+$/.test(i.text))!;assert.ok(row);row.text='8 - ';}
 else {const row=p.items.find(i=>/^8\s*\/\s*[A-Z]+$/.test(i.text))!;assert.ok(row);row.text='8 / ';}
 const s=readCard(p,'anonymous.pdf');assert.equal(s.branch,'');assert.deepEqual(outputIssues(s),[]);assert.equal(student7108(s).length,171);
});
test('v184 D/Y/B, net and special-key comparisons are advisory and preserve the extracted answers',()=>{
 const s=card(),answers=structuredClone(s.lessons.map(l=>l.answers)),l=s.lessons[0];l.correct=999;l.wrong=999;l.blank=999;l.net=-999;l.key[0]='T';verifyLesson(s,l);
 assert.ok(outputWarnings(s).length);assert.deepEqual(outputIssues(s),[]);assert.equal(student7108(s).length,171);assert.deepEqual(s.lessons.map(l=>l.answers),answers);
});
test('v184 Fernus printed totals do not determine table size or invalidate complete numbered answers',()=>{
 const p=structuredClone(pages('fernus')[0]),before=readCard(p,'anonymous.pdf');const label=p.items.find(i=>i.text==='Doğru:')!;
 const count=p.items.filter(i=>Math.abs(i.y-label.y)<2&&i.x>label.x).sort((a,b)=>a.x-b.x)[0];count.text='99';
 const s=readCard(p,'anonymous.pdf');assert.deepEqual(s.lessons.map(l=>l.answers),before.lessons.map(l=>l.answers));assert.ok(outputWarnings(s).some(w=>w.includes('D/Y/B toplamı')));assert.deepEqual(outputIssues(s),[]);
});
test('v184 ambiguous booklets and unreadable answers remain blocking',()=>{
 const s=card();assert.throws(()=>student7108({...s,booklet:''}),/kitapçık/);const bad=structuredClone(s);bad.lessons[0].answers[0]='?';assert.throws(()=>student7108(bad),/geçersiz/);assert.throws(()=>export7108([]),/1–5.000/);
});
test('v184 helper control characters cannot inject lines or shift the 7108 answer columns',()=>{
 const s={...card(),txtName:'ÇAĞRI\r\nŞEN',txtSurname:'ŞE\u0000N',branch:'\n',studentNo:'12\n3',schoolCode:'12\t3',identity:'1000000014\n'};
 const txt=export7108([s]);assert.equal(txt.split('\r\n').length,2);assert.equal(txt.split('\r\n')[0].length,171);assert.equal(field(txt,'id'),' '.repeat(5));assert.equal(field(txt,'identity'),' '.repeat(11));
});
