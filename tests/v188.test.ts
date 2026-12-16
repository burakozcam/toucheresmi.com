import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {decodeOptical,parseOptical,layout7108} from '../apps/api/src/optical-core';
import {layoutMuba206} from '../apps/api/src/muba-layout';
import {layoutOzdebirVerbal,layoutOzdebirNumeric} from '../apps/api/src/ozdebir-layout';
import {systemEvaluationTemplates} from '../apps/api/src/evaluation-templates';
import {convertTxt,encodeTxt} from '../apps/api/src/txt-converter';
import {inferFmt} from '../apps/api/src/fmt-inference';
import {analyzeFmt} from '../apps/api/src/fmt-analyze';
import {libraryFmtBytes} from '../apps/api/src/fmt-library';
const plan={TÜRKÇE:20,SOSYAL:10,DİN:10,İNGİLİZCE:10,MATEMATİK:20,FEN:20};
const root=path.join(__dirname,'fixtures/v188'),fixture=(name:string)=>fs.readFileSync(path.join(root,'fixtures',name));
const expected=JSON.parse(fs.readFileSync(path.join(root,'fixtures/expected.json'),'utf8'));
const lessons:Record<string,string>={turkce:'TÜRKÇE',sosyal_inkilap:'SOSYAL',din:'DİN',ingilizce:'İNGİLİZCE',matematik:'MATEMATİK',fen:'FEN'};
test('v188 package fixtures agree with production physical layouts across all 15 examples',()=>{
 for(const f of expected.fixtures){const bytes=fixture(f.file),text=decodeOptical(bytes),row=text.slice(0,-2);const layout=f.file.startsWith('muba')?layoutMuba206:f.file.startsWith('7108')?layout7108:f.file.includes('sozel')?layoutOzdebirVerbal:layoutOzdebirNumeric;assert.equal(row.length,layout.lineLength,f.file);for(const l of layout.lessons){const id=Object.keys(lessons).find(k=>lessons[k]===l.name)!;if(f.expected.physical_answers[id]!==undefined)assert.equal(row.slice(l.start-1,l.start-1+l.length),f.expected.physical_answers[id],f.file+l.name);}assert.deepEqual(encodeTxt(text,'windows-1254'),bytes);}
});
test('v188 MUBA BLDM header was misread; legacy and 206 choices remain distinct',()=>{
 const t=systemEvaluationTemplates(),old=t.find(t=>t.id==='system-fmt-muba-502')!,current=t.find(t=>t.id==='system-fmt-muba-502-206')!;assert.equal(old.layout.lineLength,167);assert.equal(current.layout.lineLength,206);assert.deepEqual(analyzeFmt(decodeOptical(libraryFmtBytes('muba-502'))).layout,layoutMuba206);
 const q=[{number:1,lesson:'MATEMATİK',answer:'A',positions:{A:1,B:1},coefficient:1}];assert.throws(()=>parseOptical(decodeOptical(fixture('muba_8_sayisal.txt')),old.layout,q,'QA'),/167\/206/);assert.throws(()=>parseOptical('X'.repeat(167),layoutMuba206,q,'QA'),/167\/206/);
});
test('v188 MUBA inference inspects all rows and rejects shifted session, booklet and width',()=>{
 const row=decodeOptical(fixture('muba_8_sayisal.txt')).slice(0,-2),t=systemEvaluationTemplates();assert.equal(inferFmt(row+'\n'+row,t).candidates[0].id,'system-fmt-muba-502-206');for(const invalid of [row.slice(0,69)+'9'+row.slice(70),row.slice(0,68)+'Z'+row.slice(69),row.slice(1)])assert(inferFmt(row+'\n'+invalid,t).candidates.find(c=>c.id==='system-fmt-muba-502-206')!.score<1);
});
test('v188 MUBA 6/7/8 sessions retain own booklets and missing sessions',()=>{
 for(const grade of [6,7,8]){const v=decodeOptical(fixture(`muba_${grade}_sozel.txt`)),n=decodeOptical(fixture(`muba_${grade}_sayisal.txt`));const questions=['TÜRKÇE','MATEMATİK'].map(lesson=>({number:1,lesson,answer:'A',positions:{A:1,B:1},coefficient:1}));const data=parseOptical(v+n,layoutMuba206,questions,'QA',{allowMismatch:true,expectedGrade:grade});assert.equal(data.students.length,1);assert.equal(data.students[0].sessions?.verbal?.sourceLine,1);assert.equal(data.students[0].sessions?.numeric?.sourceLine,2);assert.equal(data.students[0].missingLessons?.length,0);const only=parseOptical(n,layoutMuba206,questions,'QA',{allowMismatch:true});assert(only.students[0].missingLessons?.includes('TÜRKÇE'));}
});
test('v188 overflow is excluded from score input and reports physical position',()=>{
 const row=decodeOptical(fixture('muba_8_sozel_overflow.txt'));const qs=Array.from({length:10},(_,i)=>({number:i+1,lesson:'SOSYAL',answer:'A',positions:{A:i+1,B:i+1},coefficient:1}));const data=parseOptical(row,layoutMuba206,qs,'QA',{allowMismatch:true});assert(data.warnings.some(w=>w.includes('117=')));assert.equal(data.students[0].answers.length,10);assert(row.slice(116,117).trim());
});
test('v188 converter maps MUBA and Özdebir by subject and retains line terminators',()=>{
 for(const [session,target]of [['sozel',layoutOzdebirVerbal],['sayisal',layoutOzdebirNumeric]]as const){const text=decodeOptical(fixture(`muba_8_${session}.txt`)),r=convertTxt(text,layoutMuba206,target,{questionCounts:plan});assert.equal(r.report.errorCount,0,JSON.stringify(r.report.issues));const row=decodeOptical(r.bytes);for(const l of target.lessons){const src=layoutMuba206.lessons.find(v=>v.name===l.name)!;assert.equal(row.slice(l.start-1,l.start-1+l.length),text.slice(src.start-1,src.start-1+src.length));}}
 const text=decodeOptical(fixture('muba_8_sayisal.txt'));for(const eol of ['\r\n','\n','']){const input=text.slice(0,-2)+eol;assert.deepEqual(convertTxt(input,layoutMuba206,layoutMuba206,{questionCounts:plan}).bytes,encodeTxt(input,'windows-1254'));}
 assert.equal(convertTxt(text,layoutMuba206,layout7108,{allowLoss:true,questionCounts:plan}).report.canDownload,false);
 const star=decodeOptical(fixture('ozdebir_8_sayisal_star.txt'));const r=convertTxt(star,layoutOzdebirNumeric,layoutMuba206);assert(r.report.issues.some(i=>i.field==='Özel işaret'));assert.equal(r.report.canDownload,false);
});
test('v188 production converter matches the 12 package byte-exact targets',()=>{
 const layoutFor=(file:string)=>file.startsWith('muba')?layoutMuba206:file.startsWith('7108')?layout7108:file.includes('sozel')?layoutOzdebirVerbal:layoutOzdebirNumeric;
 let count=0;
 for(const c of expected.conversion_tests){if(c.status.startsWith('blocked'))continue;const input=decodeOptical(fixture(c.source)),options=c.given_name?{nameParts:{'1':{name:c.given_name,surname:c.surname}}}:{};const f=expected.fixtures.find((f:any)=>f.file===c.source);const questionCounts=Object.fromEntries(Object.entries(f.expected.active_answers).map(([k,v])=>[lessons[k],(v as string).length]));const result=convertTxt(input,layoutFor(c.source),layoutFor(c.target),{...options,questionCounts});assert.equal(result.report.canDownload,true,`${c.source} => ${c.target}: ${JSON.stringify(result.report.issues)}`);assert.deepEqual(result.bytes,fixture(c.target),`${c.source} => ${c.target}`);count++;}assert.equal(count,12);
});
test('v188 converter rejects missing session, out-of-session marks and unreviewed overflow',()=>{
 const row=decodeOptical(fixture('muba_8_sayisal.txt'));for(const invalid of [row.slice(0,69)+' '+row.slice(70),row.slice(0,86)+'A'+row.slice(87)]){const r=convertTxt(invalid,layoutMuba206,layoutOzdebirNumeric,{questionCounts:plan,allowLoss:true});assert.equal(r.report.canDownload,false);assert(r.report.issues.some(i=>i.kind==='error'));}
 const overflow=decodeOptical(fixture('muba_8_sozel_overflow.txt'));assert.equal(convertTxt(overflow,layoutMuba206,layoutOzdebirVerbal,{questionCounts:plan,allowLoss:true}).report.canDownload,false);const reviewed=convertTxt(overflow,layoutMuba206,layoutOzdebirVerbal,{questionCounts:plan,reviewOverflow:true});assert.equal(reviewed.report.canDownload,true);assert.equal(decodeOptical(reviewed.bytes)[101],overflow[116]);
 const noPlan=convertTxt(row,layoutMuba206,layoutOzdebirNumeric);assert.equal(noPlan.report.canDownload,false);
});
