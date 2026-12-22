'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{tokens}=JSON.parse(fs.readFileSync('test-results/v210-release/fixture.json','utf8'));
const base='http://127.0.0.1:4214',checks=[];
async function req(path,token,body,expected=200,method){const r=await fetch(base+path,{method:method??(body?'POST':'GET'),headers:{...(token?{Authorization:'Bearer '+token}:{}),Origin:'http://127.0.0.1:3213',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),bytes=Buffer.from(await r.arrayBuffer());let value;try{value=JSON.parse(bytes.toString())}catch{}assert.equal(r.status,expected,path+' '+JSON.stringify(value));checks.push({path:path.split('?')[0],method:method??(body?'POST':'GET'),status:r.status});return {r,value,bytes};}
(async()=>{
 await req('/api/privacy/students?schoolId=school',null,null,401);
 await req('/api/privacy/students?schoolId=school',tokens.revoked,null,401);
 await req('/api/privacy/students?schoolId=school',tokens.member,null,403);
 await req('/api/privacy/students?schoolId=foreign',tokens.school,null,404);
 const own=await req('/api/privacy/students?schoolId=school',tokens.school);assert.equal(own.value.total,270);assert.equal(own.value.items.length,25);assert.equal(own.value.items[0].studentNo,'00001');assert(own.r.headers.get('cache-control').includes('no-store'));assert(!JSON.stringify(own.value).includes('phone'));
 assert.equal((await req('/api/privacy/students?schoolId=school&page=2',tokens.school)).value.items[0].studentNo,'00026');
 const csv=await req('/api/privacy/students/export?schoolId=school',tokens.school);assert(csv.bytes.toString().includes('00001'));assert(csv.r.headers.get('content-type').includes('text/csv'));
 await req('/api/privacy/requests/ticket-school',tokens.dealer,null,404);
 await req('/api/privacy/requests?inbox=true',tokens.school,null,403);
 const ticket=await req('/api/privacy/requests',tokens.member,{kind:'Bilgi alma',message:'SENTINEL-PRIVATE-REQUEST-TEXT'},201);assert(ticket.value.deadlineAt);assert.equal((await req('/api/privacy/requests/'+ticket.value.id,tokens.member)).value.description,'SENTINEL-PRIVATE-REQUEST-TEXT');
 await req('/api/privacy/requests/'+ticket.value.id+'/claim',tokens.member,{},403);
 await req('/api/privacy/requests',tokens.member,{kind:'Bilgi alma',message:'Synthetic request',phone:'unnecessary'},400);
 const preview=await req('/api/privacy/retention/dry-run',tokens.school,{schoolId:'school'});assert.equal(preview.value.deleted,0);assert.equal(preview.value.eligibleForDestruction,null);
 await req('/api/privacy/retention/dry-run',tokens.school,{schoolId:'foreign'},404);
 const report='/api/yks/results/demo-tyt/report?expectedEvaluationId=eval-TYT&kind=cards&line=1';
 await req(report,null,null,401);await req(report,tokens.member,null,403);await req(report,tokens['pdf-denied'],null,403);
 const pdf=await req(report,tokens.school);assert.equal(pdf.bytes.subarray(0,5).toString(),'%PDF-');assert(pdf.r.headers.get('cache-control').includes('no-store'));fs.writeFileSync('test-results/v210-release/http-student.pdf',pdf.bytes);
 await req(report.replace('eval-TYT','changed'),tokens.school,null,409);await req(report.replace('line=1','line=4999'),tokens.school,null,404);await req(report.replace('demo-tyt','foreign'),tokens.school,null,404);
 const classroom=await req('/api/yks/results/demo-ayt/report?expectedEvaluationId=eval-AYT&kind=classes',tokens.school);assert.equal(classroom.bytes.subarray(0,5).toString(),'%PDF-');fs.writeFileSync('test-results/v210-release/http-classes.pdf',classroom.bytes);
 const page=await req('/api/yks/results?schoolId=school&examType=TYT&pageSize=25&page=6',tokens.school);assert.equal(page.value.total,126);assert.equal(page.value.items.length,1);assert.equal(page.value.items[0].id,'source-125');
 await req('/api/yks/results?schoolId=school&pageSize=25&from=2026-12-20&to=2026-12-01',tokens.school,null,400);
 const metrics=await fetch(base+'/__fixture/metrics').then(r=>r.json());assert.equal(metrics.unexpected,0);assert(!JSON.stringify(metrics.audits).includes('SENTINEL-PRIVATE-REQUEST-TEXT'));fs.writeFileSync('test-results/v210-release/http.json',JSON.stringify({checks,noDatabase:true,unexpectedQueries:metrics.unexpected,privateAuditText:false},null,2));console.log(checks.length+' real-router synthetic HTTP checks passed');
})().catch(error=>{console.error(error);process.exitCode=1});
