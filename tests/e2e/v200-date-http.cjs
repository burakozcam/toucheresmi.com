require('./v200-env.cjs');require('tsx/cjs');
const fs=require('node:fs'),assert=require('node:assert/strict'),x=require('xlsx');
const {app}=require('../../apps/api/src/server.ts'),{prisma}=require('../../apps/api/src/db.ts'),{issueSession}=require('../../apps/api/src/auth-sessions.ts');
const {syntheticHighSchool}=require('../fixtures/v200-high-school.ts'),{highSchoolRows,parseHighSchoolRows}=require('../../apps/api/lib/high-school-key.ts');
const out='test-results/v200-optional-date',base='http://127.0.0.1:4186';fs.mkdirSync(out,{recursive:true});let server,token;const checks=[];
const pass=name=>{checks.push(name);console.log('PASS '+name)};
async function req(route,{method='GET',body,status=200,auth=token}={}){const r=await fetch(base+'/api'+route,{method,headers:{...(auth?{Authorization:'Bearer '+auth}:{}),...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},body:body instanceof FormData?body:body?JSON.stringify(body):undefined});const text=await r.text();assert(Array.isArray(status)?status.includes(r.status):r.status===status,route+' HTTP '+r.status+' '+text.slice(0,400));return text?JSON.parse(text):null;}
const body=(key,extra={})=>({key,publisherId:'v200-date-p',published:false,confirm:true,...extra});
const undated=(n)=>{const key=syntheticHighSchool('9',n);key.metadata.examDate=null;return key};
async function preview(rows,status=200){const book=x.utils.book_new();x.utils.book_append_sheet(book,x.utils.aoa_to_sheet(rows),'Sorular');const f=new FormData();f.append('file',new Blob([x.write(book,{type:'buffer',bookType:'xlsx'})]),'undated.xlsx');return req('/admin/high-school-answer-keys/preview',{method:'POST',body:f,status});}
(async()=>{try{
 const middle=await prisma.publishedAnswerKey.findUniqueOrThrow({where:{id:'v200-date-middle'}}),admin=await prisma.user.findUniqueOrThrow({where:{id:'v200-date-admin'}});token=(await issueSession(admin,undefined,{mfaVerifiedAt:new Date()})).token;
 server=app.listen(4186,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const key=undated(8100),rows=highSchoolRows(key),p=await preview(rows);assert.equal(rows[0].length,17);assert.equal(p.key.metadata.examDate,null);assert.equal(await prisma.publishedAnswerKey.count({where:{educationLevel:'HIGH',examName:key.metadata.examName}}),0);
 const created=await req('/admin/high-school-answer-keys',{method:'POST',body:body(key,{published:true}),status:201});assert.equal((await prisma.publishedAnswerKey.findUniqueOrThrow({where:{id:created.id}})).examDate,null);
 for(const date of [null,'','   ',undefined]){const replay=structuredClone(key);replay.metadata.examDate=date;const result=await req('/admin/high-school-answer-keys',{method:'POST',body:body(replay)});assert.equal(result.status,'skipped');assert.equal(result.id,created.id);}
 const changed=structuredClone(key);changed.questions[0].answer='E';await req('/admin/high-school-answer-keys',{method:'POST',body:body(changed),status:409});assert.equal(await prisma.publishedAnswerKey.count({where:{educationLevel:'HIGH',examName:key.metadata.examName}}),1);
 pass('blank Excel previews without writes; null/blank/omitted API dates remain null and identical uploads skip; different content conflicts');
 const concurrent=undated(8101),responses=await Promise.all([req('/admin/high-school-answer-keys',{method:'POST',body:body(concurrent),status:[200,201]}),req('/admin/high-school-answer-keys',{method:'POST',body:body(concurrent),status:[200,201]})]);assert.deepEqual(responses.map(r=>r.status).sort(),['skipped','success']);
 const race=undated(8102),different=structuredClone(race);different.questions[0].answer='D';const raceResults=await Promise.all([race,different].map(k=>fetch(base+'/api/admin/high-school-answer-keys',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body(k))})));assert.deepEqual(raceResults.map(r=>r.status).sort(),[201,409]);
 pass('simultaneous undated copies and conflicting contents create exactly one record per identity');
 const dated=structuredClone(key);dated.metadata.examDate='2026-12-17';const datedRecord=await req('/admin/high-school-answer-keys',{method:'POST',body:body(dated),status:201});
 const datedRow=await prisma.publishedAnswerKey.findUniqueOrThrow({where:{id:datedRecord.id}});await req('/admin/high-school-answer-keys/'+datedRecord.id,{method:'PUT',body:body(key,{confirmOverwrite:true,expectedUpdatedAt:datedRow.updatedAt.toISOString()}),status:409});
 const old=await prisma.publishedAnswerKey.findUniqueOrThrow({where:{id:'v200-date-existing'}}),oldKey=syntheticHighSchool('TYT',8000);oldKey.metadata.examDate=null;await req('/admin/high-school-answer-keys/'+old.id,{method:'PUT',body:body(oldKey,{confirmOverwrite:true,expectedUpdatedAt:old.updatedAt.toISOString()})});assert.equal((await prisma.publishedAnswerKey.findUniqueOrThrow({where:{id:old.id}})).examDate,null);
 pass('dated and undated identities stay separate; date removal needs overwrite consent and cannot collide with an undated key');
 const list=await req('/admin/high-school-answer-keys');assert.equal(list.find(r=>r.id===created.id).metadata.examDate,null);
 const detail=await req('/answer-keys/'+created.id,{auth:''});assert.equal(detail.examDate,null);
 const catalog=await req('/answer-keys?educationLevel=HIGH',{auth:''});assert.equal(catalog.items.find(r=>r.id===created.id).examDate,null);
 const suggestion=await req('/answer-key-suggestions?search=Sentetik',{auth:''});assert(suggestion.items.some(r=>r.id===created.id));
 const response=await fetch(base+'/api/high-school-answer-keys/'+created.id+'/excel');assert.equal(response.status,200);const excel=x.read(Buffer.from(await response.arrayBuffer()),{type:'buffer'}),exportRows=x.utils.sheet_to_json(excel.Sheets.Sorular,{header:1,defval:''});assert.equal(exportRows[0].length,17);assert(exportRows.slice(1).every(r=>r[4]===''));assert.equal(parseHighSchoolRows(exportRows).metadata.examDate,null);
 pass('admin/public catalog/detail and Excel export round-trip null dates without epoch or current-date substitution');
 const mixed=highSchoolRows(dated);mixed[1][4]='';await preview(mixed,400);const invalid=structuredClone(key);invalid.metadata.examDate='2026-02-30';await req('/admin/high-school-answer-keys',{method:'POST',body:body(invalid),status:400});
 assert.deepEqual(await prisma.publishedAnswerKey.findUniqueOrThrow({where:{id:middle.id}}),middle);pass('mixed/invalid dates rejected; existing middle-school record remains byte-equivalent');
 fs.writeFileSync('/tmp/ks-v200-date-browser-auth.json',JSON.stringify({token,id:created.id}));fs.writeFileSync(out+'/http.json',JSON.stringify({checks},null,2));
}finally{if(server){server.closeAllConnections();await new Promise(r=>server.close(r))}await prisma.$disconnect()}})().catch(e=>{console.error(e);process.exitCode=1});
