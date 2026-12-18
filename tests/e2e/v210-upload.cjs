require('./v210-env.cjs');require('tsx/cjs');
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),x=require('xlsx');
const {app}=require('../../apps/api/src/server.ts'),{prisma}=require('../../apps/api/src/db.ts'),{issueSession}=require('../../apps/api/src/auth-sessions.ts');
const {syntheticHighSchool}=require('../fixtures/v200-high-school.ts'),{highSchoolRows}=require('../../apps/api/lib/high-school-key.ts'),{runUploadQueue,uploadRequest}=require('../../apps/web/lib/bounded-upload.ts');
let server,token;const base='http://127.0.0.1:4191/api',checks=[];
async function request(path,body,method=body?'POST':'GET',auth=true){return uploadRequest(base+path,{method,headers:{...(auth?{Authorization:'Bearer '+token}:{}),...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},...(body?{body:body instanceof FormData?body:JSON.stringify(body)}:{})});}
(async()=>{try{
 assert.equal(await prisma.publishedAnswerKey.count(),0,'requires empty synthetic key catalog');
 const admin=await prisma.user.upsert({where:{id:'v210-admin'},update:{},create:{id:'v210-admin',email:'admin@example.invalid',firstName:'Sentetik',lastName:'Test',phone:'0000000000',passwordHash:'synthetic',role:'SUPER_ADMIN',twoFactorEnabled:true}});
 token=(await issueSession(admin,undefined,{mfaVerifiedAt:new Date()})).token;
 const names=['Hız ve Renk','Çap Yayınları','Yayın Denizi','Aktif Yayınları'];
 for(const [i,name] of names.entries())await prisma.publisher.upsert({where:{id:'v210-p'+i},update:{},create:{id:'v210-p'+i,name,normalizedName:'v210 '+i,publicSlug:'v210-p'+i}});
 server=app.listen(4191,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 for(const size of [58,102,250]){
  const started=performance.now(),items=Array.from({length:size},(_,i)=>i);let done=0;const bodies=[];
  const results=await runUploadQueue(items,async i=>{
   const key=syntheticHighSchool(['9','10','11','12','TYT','AYT','YDT'][i%7],size*1000+i);key.metadata.publisherName=['HIZ VE RENK','ÇAP','YAYIN DENİZİ','AKTİF'][i%4];key.metadata.examDate=null;
   const book=x.utils.book_new();x.utils.book_append_sheet(book,x.utils.aoa_to_sheet(highSchoolRows(key)),'Sorular');
   const form=new FormData();form.append('file',new Blob([x.write(book,{type:'buffer',bookType:'xlsx'})]),'synthetic.xlsx');
   const preview=await request('/admin/high-school-answer-keys/preview',form);assert.equal(preview.publisherId,'v210-p'+i%4);
   const body={key:preview.key,publisherId:preview.publisherId,published:i%2===0,confirm:true};bodies[i]=body;
   assert.equal((await request('/admin/high-school-answer-keys',body)).status,'success');
  },()=>done++);
  assert.equal(done,size);assert(results.every(r=>r.status==='fulfilled'),JSON.stringify(results.filter(r=>r.status==='rejected').map(r=>String(r.reason)+' '+String(r.reason.cause)+' '+String(r.reason.cause?.cause))));
  const count=await prisma.publishedAnswerKey.count();
  for(const body of bodies.slice(0,3))assert.equal((await request('/admin/high-school-answer-keys',body)).status,'skipped');
  assert.equal(await prisma.publishedAnswerKey.count(),count);
  checks.push({size,responded:done,concurrency:2,replayed:3,elapsedMs:Math.round(performance.now()-started),rss:process.memoryUsage().rss});console.log(JSON.stringify(checks.at(-1)));
 }
 assert.equal(await prisma.publisher.count(),4);
 const migrations=await prisma.$queryRaw`SELECT migration_name,checksum FROM "_prisma_migrations" ORDER BY migration_name`;assert.equal(migrations.length,54);
 for(const m of migrations)assert.equal(crypto.createHash('sha256').update(fs.readFileSync('apps/api/prisma/migrations/'+m.migration_name+'/migration.sql')).digest('hex'),m.checksum);
 fs.writeFileSync('test-results/v210/upload-http.json',JSON.stringify({checks,migrations:54,publishersUnchanged:true,records:await prisma.publishedAnswerKey.count()},null,2));
}finally{await new Promise(r=>server?server.close(r):r());await prisma.$disconnect();}})().catch(e=>{console.error(e);process.exitCode=1});
