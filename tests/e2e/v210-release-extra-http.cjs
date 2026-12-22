'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const {tokens}=JSON.parse(fs.readFileSync('test-results/v210-release/fixture.json')),base='http://127.0.0.1:4214',checks=[];
async function get(path,token=tokens.admin){return fetch(base+path,{headers:{Authorization:'Bearer '+token}})}
async function session(revoked){const r=await fetch(base+'/__fixture/session',{method:'POST',headers:{'Content-Type':'application/json',Origin:'http://127.0.0.1:3213'},body:JSON.stringify({id:'school',revoked})});assert.equal(r.status,200)}
function frames(bytes){const tags=[];let offset=0;while(offset<bytes.length){assert(offset+5<=bytes.length);const length=bytes.readUInt32BE(offset+1);assert(offset+5+length<=bytes.length);tags.push(String.fromCharCode(bytes[offset]));offset+=5+length;}return tags}
(async()=>{
 const one=await get('/api/admin/high-school-answer-keys?summary=true&page=1&pageSize=25'),text=await one.text(),first=JSON.parse(text);assert.equal(one.status,200);assert.equal(first.total,270);assert.equal(first.items.length,25);assert.equal(first.items[0].id,'managed-0');assert(!text.includes('questions'));assert(!text.includes('highSchoolQuestions'));checks.push('metadata page 1 of 270 without questions');
 const second=await(await get('/api/admin/high-school-answer-keys?summary=true&page=2&pageSize=25')).json();assert.equal(second.items[0].id,'managed-25');checks.push('metadata page 2');
 const detail=await(await get('/api/admin/high-school-answer-keys/managed-25')).json();assert.equal(detail.questions.length,120);checks.push('explicit question detail');
 assert.equal((await get('/api/admin/high-school-answer-keys?summary=true',tokens.school)).status,403);checks.push('management list admin only');
 const assign=await fetch(base+'/api/privacy/requests/ticket-school/claim',{method:'POST',headers:{Authorization:'Bearer '+tokens.admin,Origin:'http://127.0.0.1:3213'}});assert.equal(assign.status,200);checks.push('privacy request assignment');
 const report='/api/yks/results/demo-tyt/report?expectedEvaluationId=eval-TYT&kind=cards&format=zip&progress=frames';
 try{const response=await get(report,tokens.school);assert.equal(response.status,200);await session(true);const bytes=Buffer.from(await response.arrayBuffer()),tags=frames(bytes);assert(tags.includes('P'));assert(tags.includes('E'));assert(!tags.includes('D'));assert(!tags.includes('Z'));checks.push('revoked during generation: progress and error without ZIP bytes');}finally{await session(false)}
 const started=performance.now(),zipResponse=await get(report,tokens.school),bytes=Buffer.from(await zipResponse.arrayBuffer()),tags=frames(bytes);assert.equal(tags.at(-1),'D');assert(tags.includes('Z'));assert(!tags.includes('E'));assert.equal(tags.filter(t=>t==='P').length,25);checks.push('24 student ZIP with progress and terminal frame');
 // Completion precedes finally cleanup by one event-loop turn; the metrics request is another turn.
 const metrics=await(await fetch(base+'/__fixture/metrics')).json();assert.equal(metrics.unexpected,0);assert(metrics.audits.some(a=>a.action==='PRIVACY_REQUEST_ASSIGNED'));
 const temp='/tmp/ks-v210-release-fixture/report-temp';assert.deepEqual(fs.existsSync(temp)?fs.readdirSync(temp):[],[]);checks.push('temporary ZIP directories removed');
 fs.writeFileSync('test-results/v210-release/http-extra.json',JSON.stringify({checks,metadataBytes:Buffer.byteLength(text),detailBytes:Buffer.byteLength(JSON.stringify(detail)),zipFramesBytes:bytes.length,zipMilliseconds:performance.now()-started,unexpectedQueries:metrics.unexpected},null,2));console.log(checks.length+' extra HTTP groups passed');
})().catch(error=>{console.error(error);process.exitCode=1});
