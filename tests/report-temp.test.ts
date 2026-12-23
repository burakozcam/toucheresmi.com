import './test-environment';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {prepareReportDirectory} from '../apps/api/src/report-temp';
import {cpuJob} from '../apps/api/src/cpu-jobs';
import {env} from '../apps/api/src/config';
test('report cleanup preserves live and unknown owners and never follows a symlink',async()=>{const root=await fs.mkdtemp(path.join(os.tmpdir(),'ks-report-owner-'));try{const live=await prepareReportDirectory(root,'report-'),unknown=path.join(root,'report-abcdef'),dead=path.join(root,'yks-report-ghijkl'),outside=path.join(root,'outside');await fs.mkdir(unknown);await fs.mkdir(dead);await fs.writeFile(path.join(dead,'.owner.json'),JSON.stringify({pid:process.pid,start:'different-boot:123'}));await fs.mkdir(outside);await fs.writeFile(path.join(outside,'keep'),'private');await fs.symlink(outside,path.join(root,'report-mnopqr'));const current=await prepareReportDirectory(root,'yks-report-');assert(await fs.stat(live));assert(await fs.stat(unknown));assert(await fs.stat(current));await assert.rejects(()=>fs.stat(dead),{code:'ENOENT'});assert.equal(await fs.readFile(path.join(outside,'keep'),'utf8'),'private');}finally{await fs.rm(root,{recursive:true,force:true});}});
test('actual bounded worker timeout releases admission and a later valid job can run',async()=>{
 const old=env.STORAGE_DIR,root=await fs.mkdtemp(path.join(os.tmpdir(),'ks-worker-timeout-'));env.STORAGE_DIR=root;
 const templates=[{id:'synthetic-timeout',name:'Synthetic timeout workload',layout:{lineLength:64,fields:{id:{start:1,length:6},name:{start:7,length:25},grade:{start:32,length:1},branch:{start:33,length:1},booklet:{start:34,length:1}},lessons:[{name:'MATEMATİK',start:35,length:10}]}}];
 const row='000001'+'Demo Ogrenci'.padEnd(25)+'8AA'+'A'.repeat(10)+' '.repeat(20);
 try{
  // Warm the shared pool first: an empty job can legitimately finish within 1 ms.
  await cpuJob({kind:'infer',text:'',templates:[]});
  await assert.rejects(()=>cpuJob({kind:'infer',text:Array(5000).fill(row).join('\n'),templates},1),(error:any)=>error.status===504&&error.code==='CPU_TIMEOUT');
  const files=await fs.readdir(path.join(root,'.cpu-admission'));
  assert.equal(files.filter(name=>name.startsWith('slot-')||name.startsWith('tenant-')).length,0);
  const result=await cpuJob({kind:'infer',text:row+'\n'+row,templates});
  assert.equal(result.confidence,'strong');
 }finally{env.STORAGE_DIR=old;await fs.rm(root,{recursive:true,force:true});}
});
