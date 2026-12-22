import './test-environment';
import test from 'node:test';
import assert from 'node:assert/strict';
import {redactOpticalBytes,redactOpticalText} from '../apps/api/lib/optical-privacy';
import {sameStudentIdentity,exactStudentNumber} from '../apps/api/lib/student-identity';
import {matchYksStudent} from '../apps/api/src/yks-students';
import {resolveNumberEntry,authorizedNumberAccess} from '../apps/api/src/student-number-access';
import {compatibleStudent} from '../apps/api/src/result-data';
import {resolveInstitutionStudents} from '../apps/api/src/optical-student-matching';
const layout={lineLength:31,fields:{id:{start:1,length:4},name:{start:5,length:10},identity:{start:15,length:11}},lessons:[{start:26,length:6}]};
const line='0007'+'ÖRNEK KİŞİ'+'11111111111'+'ABCD A';
test('v210 privacy redaction retains UTF-8 BOM, CRLF, Turkish text, offsets and answer blocks',()=>{
 const raw=new TextEncoder().encode('\ufeff'+line+'\r\n'+line+'\r\n');const result=redactOpticalBytes(raw,[layout]);
 const text=new TextDecoder('utf-8',{ignoreBOM:true}).decode(result.bytes);assert(text.startsWith('\ufeff'));assert.equal(text,'\ufeff'+line.slice(0,14)+' '.repeat(11)+line.slice(25)+'\r\n'+line.slice(0,14)+' '.repeat(11)+line.slice(25)+'\r\n');
 assert.equal(result.bytes.length,raw.length);assert.equal(result.redacted,true);assert.deepEqual(redactOpticalBytes(result.bytes,[layout]).bytes,result.bytes);
});
test('v210 privacy redaction preserves CP1254 bytes and both UTF-16 byte orders',()=>{
 const ascii=line.replace('Ö','O').replace('İ','I'),cp=Uint8Array.from([...ascii+'\r\n'].map(c=>c.charCodeAt(0)));cp[4]=0xd6;
 const result=redactOpticalBytes(cp,[layout],'windows-1254').bytes;
 assert.equal(result[4],0xd6);assert.deepEqual(result.slice(14,25),new Uint8Array(11).fill(32));assert.deepEqual(result.slice(25),cp.slice(25));
 for(const encoding of ['utf-16le','utf-16be']){
  const bytes=new Uint8Array(2+(line.length+2)*2);bytes.set(encoding==='utf-16le'?[255,254]:[254,255]);
  [...line+'\r\n'].forEach((c,i)=>{const n=c.charCodeAt(0);bytes[2+i*2+(encoding==='utf-16le'?0:1)]=n&255;bytes[2+i*2+(encoding==='utf-16le'?1:0)]=n>>8;});
  const out=redactOpticalBytes(bytes,[layout],encoding).bytes;assert.equal(out.length,bytes.length);assert.equal(new TextDecoder(encoding).decode(out),line.slice(0,14)+' '.repeat(11)+line.slice(25)+'\r\n');
 }
});
test('v210 privacy refuses unknown layouts, conflicting candidates and answer-overlapping spans',()=>{
 assert.throws(()=>redactOpticalText(line,[]));assert.throws(()=>redactOpticalText(line,[{...layout,lineLength:32}]));
 assert.throws(()=>redactOpticalText(line,[layout,{...layout,fields:{...layout.fields,identity:{start:16,length:10}}}]));
 assert.throws(()=>redactOpticalText(line,[{...layout,fields:{...layout.fields,identity:{start:25,length:2}}}]));
});
test('v210 student identity requires full number and normalized full name while retaining zeroes',()=>{
 assert(sameStudentIdentity({studentNo:' 0007 ',name:' ışıl  çağrı '},{studentNo:'0007',name:'ISIL CAGRI'}));
 for(const b of [{studentNo:'7',name:'IŞIL ÇAĞRI'},{studentNo:'0007',name:'BAŞKA KİŞİ'},{studentNo:'0008',name:'IŞIL ÇAĞRI'},{studentNo:'0007',name:''}])assert(!sameStudentIdentity({studentNo:'0007',name:'IŞIL ÇAĞRI'},b));
 assert.equal(exactStudentNumber('0007'),'0007');
});
test('v210 YKS matching ignores national hashes, scopes school and stops normalized collisions',()=>{
 const student:any={studentNo:'0007',name:'IŞIL ÇAĞRI',grade:'12',branch:'A',identityKind:'national'};
 const raw:any={identityOrPhone:'11111111111'};
 const person:any={id:'one',schoolId:'s1',studentNo:'0007',name:'ISIL CAGRI',grade:'12',branch:'A',identityHash:'legacy',matchToken:'legacy'};
 assert.equal(matchYksStudent(student,raw,[person],'s1').student?.id,'one');
 assert.equal(matchYksStudent(student,raw,[{...person,schoolId:'s2'}],'s1').student,undefined);
 assert(matchYksStudent(student,raw,[person,{...person,id:'two'}],'s1').issue);
 assert(matchYksStudent({...student,name:'FARKLI KİŞİ'},raw,[person],'s1').issue);
 assert.equal(matchYksStudent(student,raw,[person],'s1').tokens.identityHash,null);
});
test('v210 LGS matching cannot use matching identity hashes to bypass number/name or school checks',()=>{
 const student:any={id:'0007',studentNo:'0007',name:'IŞIL ÇAĞRI',institutionId:'s1',school:'A',branch:'8-A',identityHash:'same'};
 assert(!compatibleStudent(student,{...student,institutionId:'s2'}));assert(!compatibleStudent(student,{...student,id:'7',studentNo:'7'}));assert(!compatibleStudent(student,{...student,name:'FARKLI'}));
 const data:any={students:[structuredClone(student)],warnings:[]};
 resolveInstitutionStudents(data,[{id:'portal',studentNo:'0007',studentName:'FARKLI',identityHash:'same'}],'s1','2026-2027');
 assert.equal(data.students[0].rosterKey,undefined);assert.equal(data.students[0].matchingIssue,true);
});
test('v210 a student number can neither start nor resume a personal result session',async()=>{
 await assert.rejects(()=>resolveNumberEntry({schoolId:'s1',studentNo:'0007',city:'x',district:'y'}),/tek başına/);
 await assert.rejects(()=>authorizedNumberAccess({},false),/tek başına/);
});
