import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {StatisticsStore,statisticsSchema} from '../apps/api/src/home-statistics';
import {institutionAllowed,institutionRequest} from '../apps/api/lib/institution-capabilities';
import {institutionPrivacy} from '../apps/api/src/institution-privacy';
import {passwordMinimum,passwordIssue} from '../apps/api/lib/password-policy';
import {reportBenchmarks} from '../apps/api/src/report-benchmarks';
import {prepareReportResources} from '../apps/api/src/report-resources';
import {schoolScope} from '../apps/api/src/dealer-policy';
const data={enabled:true,animate:true,cards:[{id:'exams' as const,value:17,visible:true}]};
test('v174 institution policy fails closed and separates global catalogs, raw sources and export formats',()=>{
 assert(institutionAllowed({},institutionRequest('GET','/api/optical/result-catalog')));
 for(const route of ['/api/admin/users','/api/optical/txt-files/x/download','/api/optical/result-exams/x/access-codes','/api/optical/results/x/delete'])assert.equal(institutionRequest('POST',route),null);
 assert.equal(institutionAllowed({pdf:false},institutionRequest('GET','/api/optical/result-exams/key/export',{format:'zip'})),false);
 assert.equal(institutionAllowed({pdf:false},institutionRequest('GET','/api/optical/result-exams/key/export',{format:'xlsx'})),true);
 assert.equal(institutionAllowed({saveResults:false},institutionRequest('POST','/api/optical/evaluate')),false);
 assert.equal(institutionAllowed({saveResults:false},institutionRequest('POST','/api/optical/preview')),true);
 assert.equal(passwordMinimum('SCHOOL_ADMIN'),8);assert.equal(passwordMinimum('SUPER_ADMIN'),15);assert(passwordIssue('12345678',8));
});
test('v174 an institution scope cannot overwrite a caller supplied foreign institution ID',()=>{
 const scope=schoolScope({id:'u',role:'SCHOOL_ADMIN',schoolId:'own',dealerId:null});const where={id:'foreign',...scope};assert.equal(where.id,'foreign');assert.deepEqual(where.AND,[{id:'own'}]);
});
test('v174 institution privacy removes identity material and embedded TC from nested diagnostics without mutating stored data',()=>{
 const original={data:{students:[{id:'s',studentNo:'0012',identityEncrypted:'secret',identityHash:'hash',name:'Örnek',answers:['A']}],diagnostics:['TC: 10000000146']}};
 const safe=institutionPrivacy(original);assert(!JSON.stringify(safe).includes('10000000146'));assert(!JSON.stringify(safe).includes('secret'));assert.equal(safe.data.students[0].studentNo,'0012');assert.equal(original.data.students[0].identityEncrypted,'secret');
});
test('v174 means exclude missing/nonfinite lessons and normalize each active question denominator',()=>{
 const person=(id:string)=>({id,branch:'8-A'}),row=(id:string,net:number|null,count:number,missing=false)=>({id,score:net===null?null:100,lessons:[{lesson:'Matematik',net,correct:count,wrong:0,blank:0,missing}]});
 const result=reportBenchmarks([{data:{students:[person('above'),person('below'),person('missing')]},summary:[row('above',8,10),row('below',1,5),row('missing',null,0,true)]}]);
 assert.equal(result.all.lessons.Matematik,4.5);assert.equal(result.all.percentages.Matematik,50);assert.equal(result.all.score,null);
 const one=reportBenchmarks([{data:{students:[person('one')]},summary:[row('one',7,10)]}]);assert.equal(one.all.percentages.Matematik,70);
 assert.equal(reportBenchmarks([]).all.score,null);assert.deepEqual(reportBenchmarks([]).all.percentages,{});
});
test('v174 report preparation preserves precomputed full-cohort means after a student-only filter',()=>{
 const schoolBenchmarks={all:{count:2,lessons:{Math:5},percentages:{Math:50},score:null},grades:{}};
 const view={data:{students:[{id:'one',branch:'8-A'}]},summary:[{id:'one',score:100,lessons:[{lesson:'Math',net:10,correct:10,wrong:0,blank:0}]}],reportResources:{schoolBenchmarks}};
 assert.equal(prepareReportResources(view).reportResources.schoolBenchmarks,schoolBenchmarks);
});
test('v174 file statistics distinguish drafts from publication and survive a new store instance',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'v174-stats-'));try{
 const a=new StatisticsStore(root),b=new StatisticsStore(root);assert.equal((await a.read()).published.enabled,false);
 let saved=await a.write(data,'empty',false);assert.equal((await b.read()).published.enabled,false);
 saved=await b.write(data,saved.revision,true);assert.equal((await a.read()).published.cards[0].value,17);
 const results=await Promise.allSettled([a.write({...data,animate:false},saved.revision,true),b.write({...data,enabled:false},saved.revision,true)]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(results.filter(r=>r.status==='rejected').length,1);
 assert.equal((await fs.stat(a.file)).mode&0o777,0o600);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
test('v174 corrupt/missing statistics fail closed, validation rejects negative, duplicated and unbounded values',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'v174-stats-corrupt-'));try{
 const store=new StatisticsStore(root);await fs.mkdir(path.dirname(store.file),{recursive:true});await fs.writeFile(store.file,'{invalid');assert.equal((await store.read()).published.enabled,false);assert.equal((await store.read()).revision,'invalid');
 assert(!statisticsSchema.safeParse({...data,cards:[{id:'exams',value:-1,visible:true}]}).success);assert(!statisticsSchema.safeParse({...data,cards:[...data.cards,...data.cards]}).success);assert(!statisticsSchema.safeParse({...data,cards:[{id:'exams',value:Infinity,visible:true}]}).success);
 await store.write(data,'invalid',true);assert.equal((await store.read()).published.cards[0].value,17);
 }finally{await fs.rm(root,{recursive:true,force:true});}
});

test('v174 explicit schema maintenance requires backup/restore, preserves old Client and keeps the deploy lock across both commands',async()=>{
 const {prepare}=require('../scripts/prepare-v174-database.cjs'),root=await fs.mkdtemp(path.join(os.tmpdir(),'v174-preparation-')),source=path.join(root,'source'),apiRoot=path.join(root,'api'),generatedRoot=path.join(root,'generated');
 try{await fs.mkdir(path.join(source,'apps/api/prisma'),{recursive:true});await fs.mkdir(path.join(apiRoot,'prisma'),{recursive:true});await fs.mkdir(generatedRoot);await fs.writeFile(path.join(source,'package.json'),JSON.stringify({version:'1.7.4'}));await fs.writeFile(path.join(source,'apps/api/prisma/schema.prisma'),'new schema');await fs.writeFile(path.join(apiRoot,'prisma/schema.prisma'),'old schema');await fs.writeFile(path.join(generatedRoot,'schema.prisma'),'old generated schema');
 const common={source,apiRoot,generatedRoot,node:process.execPath,prismaCli:'synthetic-cli',databaseUrl:'postgresql://synthetic:synthetic@127.0.0.1:1/synthetic'},calls:string[][]=[],stages:string[]=[];
 await assert.rejects(()=>prepare({...common,verify:async()=>{throw Error('must not reach')}}),/yedek|restore/);
 const result=await prepare({...common,backupReference:'synthetic-backup-ref',restoreTested:true,verify:async(stage:string)=>{assert.equal((await fs.readFile(path.join(source,'.quick-deploy.lock'),'utf8')),String(process.pid));stages.push(stage)},run:(_node:string,_cli:string,args:string[],_cwd:string,env:any)=>{assert(!args.includes(common.databaseUrl));assert.equal(env.PRISMA_GENERATE_SKIP_AUTOINSTALL,'true');calls.push(args)}});
 assert.deepEqual(stages,['before','after']);assert.deepEqual(calls.map(v=>v.slice(0,2)),[['migrate','deploy'],['generate','--schema']]);assert.equal(await fs.readFile(path.join(result.backup,'generated-client/schema.prisma'),'utf8'),'old generated schema');assert.equal(await fs.readFile(path.join(result.backup,'prisma/schema.prisma'),'utf8'),'old schema');await assert.rejects(()=>fs.stat(path.join(source,'.quick-deploy.lock')));
 }finally{await fs.rm(root,{recursive:true,force:true});}
});

test('v174 display naming separates publisher/grade from the exam code without changing record paths',async()=>{
 const {displayExamName}=await import('../apps/api/lib/exam-display'),{answerKeyPath,answerKeyTitle}=await import('../apps/web/lib/answer-key');
 const item={id:'stable-record',publisher:{name:'Örnek Yayınları'},grade:8,examName:'Örnek_8._Sınıf_Deneme_KOD-042_Cevap_Anahtarı.pdf'},path=answerKeyPath(item);
 assert.equal(displayExamName(item.examName,{publisherName:item.publisher.name,grade:8}),'Deneme KOD-042');assert.equal(answerKeyTitle(item),'Örnek Yayınları 8. Sınıf Deneme KOD-042 Cevap Anahtarı');assert.equal(answerKeyPath(item),path);assert.equal(item.examName,'Örnek_8._Sınıf_Deneme_KOD-042_Cevap_Anahtarı.pdf');
});

test('v174 institution login identifiers transliterate Turkish names and remove whitespace without provisioning mailboxes',async()=>{
 const {institutionLoginStem,institutionLoginAddress}=await import('../apps/api/lib/institution-login');
 assert.equal(institutionLoginStem('ABC Okulları'),'abcokullari');
 assert.equal(institutionLoginStem('Çığ ŞİŞLİ Özel Öğretim Üsküdar'),'cigsisliozelogretimuskudar');
 assert.equal(institutionLoginAddress('abcokullari'),'abcokullari@kurumsalsinav.com');
 assert.equal(institutionLoginStem('   💡 — '),'kurum');assert.equal(institutionLoginStem('A'.repeat(80)).length,64);
});
test('v174 fixed-domain identifiers reject suffix injection and invalid local parts',async()=>{
 const {institutionLoginAddress}=await import('../apps/api/lib/institution-login');
 for(const value of ['a@foreign.invalid','abc okul','çağrı','.abc','abc.','a..b','x'.repeat(65),''])assert.equal(institutionLoginAddress(value),null,value);
 assert.equal(institutionLoginAddress(' Abc.Okul-2_Ankara '),'abc.okul-2_ankara@kurumsalsinav.com');
});
test('v174 equal and long institution names have bounded deterministic collision candidates',async()=>{
 const {institutionLoginCandidates,unusedInstitutionLogin}=await import('../apps/api/lib/institution-login');
 const candidates=institutionLoginCandidates('ABC Okulları','institution-a');assert.equal(candidates[0],'abcokullari@kurumsalsinav.com');assert.equal(candidates[1],'abcokullari2@kurumsalsinav.com');
 assert.equal(unusedInstitutionLogin(candidates,new Set(candidates.slice(0,3))),candidates[3]);assert.equal(unusedInstitutionLogin(candidates,new Set(candidates)),undefined);
 const a=institutionLoginCandidates('A'.repeat(100),'stable-a'),b=institutionLoginCandidates('A'.repeat(100),'stable-b');assert.equal(new Set(a).size,a.length);assert(a.every(v=>v.split('@')[0].length<=64));assert.notEqual(a.at(-1),b.at(-1));
});
