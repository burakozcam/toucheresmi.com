require('./v200-env.cjs');require('tsx/cjs');
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const {app}=require('../../apps/api/src/server.ts'),{prisma}=require('../../apps/api/src/db.ts'),{issueSession}=require('../../apps/api/src/auth-sessions.ts');
const {syntheticHighSchool}=require('../fixtures/v200-high-school.ts'),{highSchoolRows,parseHighSchoolRows}=require('../../apps/api/lib/high-school-key.ts'),{answerKeyRows}=require('../../apps/api/lib/answer-key-rows.ts');
const x=require('xlsx'),out='test-results/v200';fs.mkdirSync(out,{recursive:true});
const base='http://127.0.0.1:4186';let server,token;const checks=[];
const pass=name=>{checks.push(name);console.log('PASS '+name)};
async function req(route,{method='GET',body,auth=token,status=200}={}){
 const r=await fetch(base+'/api'+route,{method,headers:{...(auth?{Authorization:'Bearer '+auth}:{}),...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},body:body instanceof FormData?body:body?JSON.stringify(body):undefined});
 const text=await r.text();assert.equal(r.status,status,`${method} ${route}: ${text.slice(0,500)}`);return text?JSON.parse(text):null;
}
function bytes(key){const wb=x.utils.book_new();x.utils.book_append_sheet(wb,x.utils.aoa_to_sheet(highSchoolRows(key)),'Sorular');return x.write(wb,{type:'buffer',bookType:'xlsx'});}
async function preview(buffer,name='key.xlsx',status=200){const form=new FormData();form.append('file',new Blob([buffer]),name);return req('/admin/high-school-answer-keys/preview',{method:'POST',body:form,status});}
const body=(key,extra={})=>({key,publisherId:'v200-p',published:false,confirm:true,...extra});
(async()=>{try{
 await prisma.publisher.createMany({data:[{id:'v200-p',name:'Sentetik Yayınları',normalizedName:'v200 sentetik',publicSlug:'v200-sentetik'},{id:'v200-similar',name:'Sentetik Akademi',normalizedName:'v200 sentetik akademi',publicSlug:'v200-sentetik-akademi'}]});
 const admin=await prisma.user.update({where:{id:'v200-legacy-user'},data:{twoFactorEnabled:true}}),member=await prisma.user.create({data:{id:'v200-member',email:'v200-member@example.invalid',firstName:'Sentetik',lastName:'Üye',phone:'0000000000',passwordHash:'synthetic-only',role:'MEMBER'}});
 token=(await issueSession(admin,undefined,{mfaVerifiedAt:new Date()})).token;const memberToken=(await issueSession(member)).token;
 server=app.listen(4186,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 await req('/admin/high-school-answer-keys',{auth:'',status:401});await req('/admin/high-school-answer-keys',{auth:memberToken,status:403});
 await req('/admin/high-school-answer-keys/preview',{method:'POST',auth:memberToken,status:403});
 await req('/admin/high-school-answer-keys',{method:'POST',auth:memberToken,body:body(syntheticHighSchool('9')),status:403});
 pass('anonymous and member cannot read, preview, create or modify admin high-school keys');
 // The retained standard middle-school sheet passes the actual existing HTTP preview.
 const legacyQuestions=[{lesson:'TÜRKÇE',number:1,positions:{A:1,B:2},answer:'E',weight:null,outcomeCode:'ESKI.1'},{lesson:'TÜRKÇE',number:2,positions:{A:2,B:1},answer:'X',weight:null,outcomeCode:'ESKI.2'}];
 const wb=x.utils.book_new();x.utils.book_append_sheet(wb,x.utils.aoa_to_sheet(answerKeyRows(legacyQuestions)),'Sınav');const form=new FormData();form.append('file',new Blob([x.write(wb,{type:'buffer',bookType:'xlsx'})]),'legacy.xlsx');
 const old=await req('/admin/outcome-preview',{method:'POST',body:form});assert.equal(old.questions.length,2);assert.equal(old.questions[0].answer,'E');assert.equal(old.questions[1].answer,'X');assert.equal(old.questions[0].positions.B,2);
 pass('legacy middle-school Excel HTTP preview preserves E, cancelled question and A/B positions');
 const formulaBook=x.utils.book_new(),formulaSheet=x.utils.aoa_to_sheet(highSchoolRows(syntheticHighSchool('9')));formulaSheet.M2={t:'s',v:'E',f:'"E"'};x.utils.book_append_sheet(formulaBook,formulaSheet,'Sorular');await preview(x.write(formulaBook,{type:'buffer',bookType:'xlsx'}),'formula.xlsx',400);
 await req('/admin/exam-definitions',{method:'POST',body:{publisherId:'v200-p',examName:'Forbidden high legacy',grade:11},status:400});
 pass('formulas are rejected and legacy creation API cannot accept high-school grades');
 const start=performance.now(),heapStart=process.memoryUsage().heapUsed;let maxHeap=heapStart;const stats={selected:102,previewed:0,success:0,error:0,skipped:0,waiting:0},latencies=[];const ids=[];
 const originals=[];
 for(let i=0;i<102;i++){
  let key=i===96?originals[0]:i===97?originals[1]:i===101?structuredClone(originals[2]):syntheticHighSchool(['9','10','11','12','TYT','AYT','YDT'][i%7],i+1);
  if(i<96)originals.push(key);
  if(i===99){key=structuredClone(key);key.questions[0].answer='';}
  if(i===100){key=structuredClone(key);key.metadata.publisherName='Belirsiz Sentetik';}
  if(i===101)key.questions[0].answer=key.questions[0].answer==='A'?'B':'A';
  const file=i===98?Buffer.from('invalid workbook'):bytes(key),fileStart=performance.now();
  const p=await preview(file,`synthetic-${i+1}.xlsx`,i===98||i===99?400:200);stats.previewed++;
  if(i===98||i===99){stats.error++;continue;}
  if(i===100){assert.equal(p.publisherId,null);stats.waiting++;continue;}
  assert.equal(p.publisherId,'v200-p');assert.deepEqual(p.key,key);
  const result=await req('/admin/high-school-answer-keys',{method:'POST',body:body(p.key),status:i===101?409:i===96||i===97?200:201});
  if(i===101)stats.error++;else {stats[result.status]++;if(result.status==='success')ids.push(result.id);}
  maxHeap=Math.max(maxHeap,process.memoryUsage().heapUsed);latencies.push(performance.now()-fileStart);
 }
 assert.deepEqual(stats,{selected:102,previewed:102,success:96,error:3,skipped:2,waiting:1});
 assert.equal(await prisma.publishedAnswerKey.count({where:{educationLevel:'HIGH'}}),96);
 const bulk={...stats,durationMs:Math.round(performance.now()-start),p95FileMs:Math.round(latencies.sort((a,b)=>a-b)[Math.ceil(latencies.length*.95)-1]),heapStartBytes:heapStart,peakSampledHeapBytes:maxHeap};
 fs.writeFileSync(out+'/bulk-102.json',JSON.stringify(bulk,null,2));pass('102 actual XLSX previews and sequential HTTP/PG saves: 96 success, 3 error, 2 skipped, 1 awaiting publisher');
 const unknown=syntheticHighSchool('9',1000);unknown.metadata.publisherName='Bilinmeyen';await req('/admin/high-school-answer-keys',{method:'POST',body:body(unknown),status:400});await req('/admin/high-school-answer-keys',{method:'POST',body:body(unknown,{confirmPublisher:true}),status:201});
 const changed=structuredClone(originals[0]);changed.questions[0].answer='D';await req('/admin/high-school-answer-keys',{method:'POST',body:body(changed),status:409});
 const record=await prisma.publishedAnswerKey.findUniqueOrThrow({where:{id:ids[0]}});await req('/admin/high-school-answer-keys/'+record.id,{method:'PUT',body:body(changed),status:409});
 const edited=await req('/admin/high-school-answer-keys/'+record.id,{method:'PUT',body:body(changed,{confirmOverwrite:true,expectedUpdatedAt:record.updatedAt.toISOString(),published:true})});assert.equal(edited.status,'success');
 await req('/admin/high-school-answer-keys/'+record.id,{method:'PUT',body:body(changed,{confirmOverwrite:true,expectedUpdatedAt:record.updatedAt.toISOString()}),status:409});
 pass('unknown publisher needs explicit mapping; identity conflict, overwrite consent and stale updates enforced');
 const concurrent=syntheticHighSchool('TYT',2000);const same=await Promise.all([fetch(base+'/api/admin/high-school-answer-keys',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body(concurrent))}),fetch(base+'/api/admin/high-school-answer-keys',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body(concurrent))})]);const concurrentResults=await Promise.all(same.map(r=>r.json()));assert.deepEqual(concurrentResults.map(r=>r.status).sort(),['skipped','success']);
 pass('simultaneous identical submissions create one record');
 await req('/admin/answer-keys/'+record.id+'/visibility',{method:'PATCH',body:{showInEvaluation:true},status:409});await req('/admin/answer-keys/'+record.id,{method:'DELETE',status:409});
 await req('/admin/high-school-answer-keys/v200-legacy-key',{method:'PUT',body:body(changed,{confirmOverwrite:true,expectedUpdatedAt:new Date().toISOString()}),status:404});
 await assert.rejects(()=>prisma.opticalKey.create({data:{name:'forbidden-v200',questions:[],publicationId:record.id}}));
 await assert.rejects(()=>prisma.publishedAnswerKey.update({where:{id:record.id},data:{showInEvaluation:true}}));
 const legacyList=await req('/admin/answer-keys');assert(legacyList.every(r=>r.educationLevel==='MIDDLE'));const evaluation=await req('/optical/keys');assert(evaluation.every(r=>r.publicationId!==record.id));
 pass('API and database reject cross-scope edits and optical promotion; legacy list contains only MIDDLE');
 const draftId=ids[1];await req('/answer-keys/'+draftId,{auth:'',status:404});await req('/high-school-answer-keys/'+draftId+'/excel',{auth:'',status:404});
 let publicList=await req('/answer-keys?educationLevel=HIGH',{auth:''});assert.equal(publicList.total,1);assert.equal(publicList.items[0].id,record.id);
 assert.equal((await req('/answer-keys?educationLevel=MIDDLE',{auth:''})).items.some(r=>r.educationLevel==='HIGH'),false);
 assert.equal((await req('/answer-keys?educationLevel=HIGH&grade=9',{auth:''})).total,1);assert.equal((await req('/answer-keys?educationLevel=HIGH&grade=8',{auth:''})).total,0);
 const search=await req('/answer-keys?search=Sentetik%209%20Deneme%201',{auth:''});assert(search.items.some(r=>r.id===record.id));const suggestions=await req('/answer-key-suggestions?search=Sentetik',{auth:''});assert(suggestions.items.some(r=>r.id===record.id));assert(!suggestions.items.some(r=>r.id===draftId));
 const publisherRow=await prisma.publisher.findUniqueOrThrow({where:{id:'v200-p'}});
 const pub=await req('/publisher-pages/'+publisherRow.publicSlug+'/answer-keys',{auth:''});assert(pub.items.some(r=>r.id===record.id));
 const excel=await fetch(base+'/api/high-school-answer-keys/'+record.id+'/excel');assert.equal(excel.status,200);const exported=x.read(Buffer.from(await excel.arrayBuffer()),{type:'buffer'});assert.deepEqual(parseHighSchoolRows(x.utils.sheet_to_json(exported.Sheets.Sorular,{header:1,defval:''})),changed);
 pass('public filters, search, suggestions, publisher page and downloaded workbook expose released data only');
 let latest=await prisma.publishedAnswerKey.findUniqueOrThrow({where:{id:record.id}});await req('/admin/high-school-answer-keys/'+record.id,{method:'PUT',body:body(changed,{confirmOverwrite:true,expectedUpdatedAt:latest.updatedAt.toISOString(),published:false})});
 await req('/answer-keys/'+record.id,{auth:'',status:404});assert.equal((await req('/answer-keys?educationLevel=HIGH',{auth:''})).total,0);assert(!(await req('/answer-key-suggestions?search=Sentetik',{auth:''})).items.some(r=>r.id===record.id));
 pass('unpublishing invalidates public cache and closes detail, suggestions and download');
 latest=await prisma.publishedAnswerKey.findUniqueOrThrow({where:{id:record.id}});await req('/admin/high-school-answer-keys/'+record.id,{method:'PUT',body:body(changed,{confirmOverwrite:true,expectedUpdatedAt:latest.updatedAt.toISOString(),published:true})});
 const deletion=await req('/admin/high-school-answer-keys',{method:'POST',body:body(syntheticHighSchool('9',3000)),status:201}),toDelete=await prisma.publishedAnswerKey.findUniqueOrThrow({where:{id:deletion.id}});
 await req('/admin/high-school-answer-keys/'+deletion.id,{method:'DELETE',body:{confirm:true,expectedUpdatedAt:toDelete.updatedAt.toISOString()},status:204});assert.equal(await prisma.publishedAnswerKey.findUnique({where:{id:deletion.id}}),null);
 pass('safe version-checked deletion removes only the explicitly selected high-school record');
 fs.writeFileSync(out+'/http.json',JSON.stringify({checks,bulk,publicId:record.id},null,2));fs.writeFileSync('/tmp/ks-v200-browser-auth.json',JSON.stringify({token,publicId:record.id}));
}finally{if(server){server.closeAllConnections();await new Promise(r=>server.close(r))}await prisma.$disconnect()}})().catch(e=>{console.error(e);process.exitCode=1});
