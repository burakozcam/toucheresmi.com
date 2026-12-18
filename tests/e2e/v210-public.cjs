require('./v210-env.cjs');require('tsx/cjs');
const fs=require('node:fs'),assert=require('node:assert/strict'),{app}=require('../../apps/api/src/server.ts'),{prisma}=require('../../apps/api/src/db.ts'),{syntheticHighSchool}=require('../fixtures/v200-high-school.ts'),{diagnostics}=require('../../apps/api/src/request-diagnostics.ts');
const {token}=JSON.parse(fs.readFileSync('test-results/v210/auth.json')),base='http://127.0.0.1:4193/api';let server;const checks=[];
async function req(route,{body,method=body?'POST':'GET',auth=false,status=200,binary=false}={}){const r=await fetch(base+route,{method,headers:{...(auth?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});assert.equal(r.status,status,route+' '+await(r.status===status?Promise.resolve(''):r.text()));if(binary)return Buffer.from(await r.arrayBuffer());return r.json();}
const patch=(id,published,expectedUpdatedAt,options={})=>req('/admin/high-school-answer-keys/'+id+'/publication',{method:'PATCH',body:{published,confirm:true,expectedUpdatedAt},auth:true,...options});
(async()=>{try{
 server=app.listen(4193,'127.0.0.1');await new Promise(r=>server.once('listening',r));const seed=Date.now(),ids=[];
 const before=await prisma.publishedAnswerKey.findMany({orderBy:{id:'asc'}});
 for(const [i,kind] of ['TYT','AYT','YDT'].entries()){
  const key=syntheticHighSchool(kind,seed+i);key.metadata.publisherName='ÇAP';key.metadata.examDate=null;
  const saved=await req('/admin/high-school-answer-keys',{body:{key,publisherId:'v210-p1',published:false,confirm:true},auth:true,status:201});ids.push(saved.id);
  const route='/answer-keys?educationLevel=HIGH&examType='+kind+'&search='+encodeURIComponent(String(seed+i));
  assert.equal((await req(route)).total,0);await req('/answer-keys/'+saved.id,{status:404});await req('/high-school-answer-keys/'+saved.id+'/excel',{status:404});
  const row=await prisma.publishedAnswerKey.findUniqueOrThrow({where:{id:saved.id}});
  await patch(saved.id,true,row.updatedAt.toISOString(),{auth:false,status:401});
  await patch(saved.id,true,row.updatedAt.toISOString());await patch(saved.id,false,row.updatedAt.toISOString(),{status:409});
  const after=await prisma.publishedAnswerKey.findUniqueOrThrow({where:{id:saved.id}});assert.deepEqual(after.highSchoolQuestions,row.highSchoolQuestions);assert.equal(after.highSchoolDigest,row.highSchoolDigest);assert.equal(after.examDate,null);assert.equal(after.educationLevel,'HIGH');assert.equal(after.grade,0);
  const publicList=await req(route);assert.equal(publicList.total,1);assert.equal(publicList.items[0].id,saved.id);
  assert.equal((await req('/answer-keys?educationLevel=MIDDLE&search='+encodeURIComponent(String(seed+i)))).total,0);
  assert.equal((await req(route+'&grade=13')).total,1);assert.equal((await req(route+'&grade=9')).total,0);
  assert.equal((await req(route+'&page=2')).items.length,0);assert.equal((await req('/answer-keys/'+saved.id)).id,saved.id);
  assert((await req('/high-school-answer-keys/'+saved.id+'/excel',{binary:true})).length>0);
  const suggestions=await req('/answer-key-suggestions?search='+encodeURIComponent(String(seed+i)));assert(suggestions.items.some(r=>r.id===saved.id));
  const catalog=await req('/publisher-pages'),slug=catalog.find(p=>p.id==='v210-p1').publicSlug;const publisher=await req('/publisher-pages/'+slug+'/answer-keys');assert(publisher.items.some(r=>r.id===saved.id));
  await patch(saved.id,false,after.updatedAt.toISOString());assert.equal((await req(route)).total,0);await req('/answer-keys/'+saved.id,{status:404});
  checks.push(`${kind}: draft hidden; publish invalidates cached empty query; blank date/grade13/search/pagination/detail/Excel/suggestions/publisher; unpublish hidden; stale version/anonymous denied; questions unchanged`);
 }
 assert.deepEqual(await prisma.publishedAnswerKey.findMany({where:{id:{notIn:ids}},orderBy:{id:'asc'}}),before);
 fs.writeFileSync('test-results/v210/public-http.json',JSON.stringify({checks,preExistingRowsUnchanged:before.length,ids},null,2));
}finally{await diagnostics.flush();await new Promise(r=>server?server.close(r):r());await prisma.$disconnect();}})().catch(e=>{console.error(e);process.exitCode=1});
