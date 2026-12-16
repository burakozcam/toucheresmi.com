import './test-environment';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {normalizeCatalog,catalogTerms,searchCatalog} from '../apps/api/src/catalog-search';
import {CountdownStore,initialCountdown} from '../apps/api/src/countdown-settings';
test('v190 Turkish catalog terms preserve publisher identity, meaningful exam numbers and grade',()=>{
 for(const query of ['Fenomen','fenomen','Fenomen Yayınları'])assert.deepEqual(catalogTerms(query),['fenomen']);
 assert.deepEqual(catalogTerms(' Fenomen  8. SINIF, Süreç İzleme-2! '),['fenomen','8','surec','izleme','2']);
 for(const [a,b] of [['ÖZDEBİR','ozdebir'],['HIZ','hiz'],['Karekök','karekok'],['MUBA Yayıncılık','muba']])assert.equal(catalogTerms(a).join(' '),b);
 assert.deepEqual(catalogTerms('Fenomen Ankara'),['fenomen']);assert.deepEqual(catalogTerms('Ankara Yayıncılık'),['ankara']);assert.deepEqual(catalogTerms('yayınları'),[]);assert.notEqual(normalizeCatalog('Fenomen Ankara'),normalizeCatalog('Ankara Yayıncılık'));
});
test('v190 ranked query binds values, limits before fetching documents and always restricts publication',async()=>{
 const queries:any[]=[];const db={$queryRaw:async(q:any)=>{queries.push(q);return q.sql.startsWith('SELECT count')?[{total:3n}]:[{id:'exact'},{id:'variant'}]}};
 const result=await searchCatalog(db as any,{search:'Fenomen 8. sınıf',fileType:'ANSWER_KEY',page:2,limit:12});assert.deepEqual(result,{ids:['exact','variant'],total:3});
 for(const q of queries){assert.match(q.sql,/a.published = true/);assert.match(q.sql,/a.grade=\?/);assert.match(q.sql,/EXISTS/);assert(q.values.includes(8));assert(!q.sql.includes('fenomen'))}
 assert.match(queries[0].sql,/ORDER BY CASE/);assert.deepEqual(queries[0].values.slice(-2),[12,12]);
 queries.length=0;await searchCatalog(db as any,{search:"%'; DROP TABLE Publisher;--",page:1,limit:5});assert(!queries[0].sql.includes('DROP TABLE'));
});
test('v190 independent countdown files never overwrite stored LGS preference',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'v190-countdown-'));try{const lgs=new CountdownStore(root),yks=new CountdownStore(root,'yks');assert.deepEqual((await lgs.read()).data,initialCountdown);assert.equal((await yks.read()).data.enabled,false);
 const saved=await lgs.write({...initialCountdown,enabled:false,date:'2027-06-21'},'empty'),bytes=await fs.readFile(lgs.file);
 const first=await yks.read();await yks.write({...first.data,enabled:true,date:'2027-06-19',time:'10:15',source:'',official:false},first.revision);
 assert((await fs.readFile(lgs.file)).equals(bytes));assert.deepEqual(await new CountdownStore(root).read(),saved);assert.equal((await new CountdownStore(root,'yks').read()).data.enabled,true);await assert.rejects(yks.write(first.data,'empty'),/değişti/);
 }finally{await fs.rm(root,{recursive:true,force:true})}
});

test('v190 YKS settings reject anonymous and non-admin callers before touching storage',async()=>{
 const {homeStatisticsRouter}=await import('../apps/api/src/home-statistics-routes');
 for(const method of ['get','put']){
  const route=(homeStatisticsRouter as any).stack.find((layer:any)=>layer.route?.path==='/api/admin/yks-countdown'&&layer.route.methods[method]).route;
  let status=0;const response={status(n:number){status=n;return this},json(){}};
  await route.stack[0].handle({headers:{},header:()=>undefined},response,()=>assert.fail('Anonymous request reached storage'));assert.equal(status,401);
  route.stack[1].handle({user:{role:'STUDENT'}},response,()=>assert.fail('Student reached admin settings'));assert.equal(status,403);
 }
});
