import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {institutionRequest} from '../apps/api/lib/institution-capabilities';
test('v177 institution logo capability admits only authenticated reads; school ownership remains a server guard',()=>{
 assert.deepEqual(institutionRequest('GET','/api/schools/own/logo'),[]);
 for(const method of ['PUT','POST','PATCH','DELETE'])assert.equal(institutionRequest(method,'/api/schools/own/logo'),null);
 assert.equal(institutionRequest('GET','/api/schools/own/logo/extra'),null);
 assert.equal(institutionRequest('PUT','/api/admin/institution-accounts/own/logo'),null);
});
test('v177 approved schema preparation backs up client before additive migration and preserves recovery files on failure',async()=>{
 const {prepare}=require('../scripts/prepare-v174-database.cjs'),root=await fs.mkdtemp(path.join(os.tmpdir(),'v177-logo-preparation-'));
 const source=path.join(root,'source'),apiRoot=path.join(root,'api'),generatedRoot=path.join(root,'generated');
 try{await fs.mkdir(path.join(source,'apps/api/prisma'),{recursive:true});await fs.mkdir(path.join(apiRoot,'prisma'),{recursive:true});await fs.mkdir(generatedRoot);
  await fs.writeFile(path.join(source,'package.json'),JSON.stringify({version:'1.7.7'}));await fs.writeFile(path.join(source,'apps/api/prisma/schema.prisma'),'approved new schema');await fs.writeFile(path.join(apiRoot,'prisma/schema.prisma'),'old live schema');await fs.writeFile(path.join(generatedRoot,'schema.prisma'),'old generated schema');
  const common={source,apiRoot,generatedRoot,node:process.execPath,prismaCli:'unused',databaseUrl:'postgresql://test:test@127.0.0.1:1/qa',backupReference:'synthetic-backup-ref',restoreTested:true,expectedVersion:'1.7.7'};
  await assert.rejects(()=>prepare({...common,restoreTested:false}),/restore/);
  const stages:string[]=[],calls:string[][]=[];const result=await prepare({...common,verify:async(s:string)=>{stages.push(s);assert.equal(await fs.readFile(path.join(source,'.quick-deploy.lock'),'utf8'),String(process.pid))},run:(_n:string,_p:string,args:string[],_cwd:string,env:any)=>{assert(!args.includes(common.databaseUrl));assert.equal(env.PRISMA_GENERATE_SKIP_AUTOINSTALL,'true');calls.push(args)}});
  assert.deepEqual(stages,['before','after']);assert.deepEqual(calls.map(a=>a.slice(0,2)),[['migrate','deploy'],['generate','--schema']]);assert.equal(await fs.readFile(path.join(result.backup,'generated-client/schema.prisma'),'utf8'),'old generated schema');assert.equal(await fs.readFile(path.join(result.backup,'prisma/schema.prisma'),'utf8'),'old live schema');
  await assert.rejects(()=>prepare({...common,verify:async()=>{},run:()=>{throw Error('injected migration failure')}}),/injected migration failure.*yedeği/i);
  await assert.rejects(()=>fs.stat(path.join(source,'.quick-deploy.lock')));
  const backups=await fs.readdir(path.join(root,'release-backups'));assert.equal(backups.length,2);for(const name of backups)assert(await fs.stat(path.join(root,'release-backups',name,'generated-client/schema.prisma')));
 }finally{await fs.rm(root,{recursive:true,force:true})}
});
