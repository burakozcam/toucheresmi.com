import './test-environment';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {databaseUnavailable} from '../apps/api/src/security-errors';
import {createDiagnosticLogger,uploadTrace} from '../apps/api/src/request-diagnostics';
const id='12345678-1234-1234-1234-123456789012';
test('v210 upload trace accepts only bounded anonymous correlation/count fields',()=>{
 const trace={batch:id,item:id,phase:'save',total:58,completed:18,active:2,pending:38};
 assert.deepEqual(uploadTrace(JSON.stringify({...trace,name:'PRIVATE',token:'SECRET'})),{...trace,source:'client-reported'});
 for(const patch of [{total:59},{active:3,pending:37},{batch:'PRIVATE'},{completed:-1},{phase:'student-name'}])assert.equal(uploadTrace(JSON.stringify({...trace,...patch})),undefined);
 assert.equal(uploadTrace('x'.repeat(401)),undefined);assert.equal(uploadTrace('null'),undefined);
});
test('v210 diagnostic files rotate to three bounded files; write failures do not fail requests',async()=>{
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'v210-diagnostics-'));
 try{
  const logger=createDiagnosticLogger(directory,1000);
  for(let i=0;i<80;i++)logger.write({timestamp:new Date().toISOString(),requestId:id,event:'synthetic',sequence:i});
  await logger.flush();const files=(await fs.readdir(directory)).filter(f=>f.startsWith('requests.jsonl'));
  assert.equal(files.length,3);
  for(const file of files){assert((await fs.stat(path.join(directory,file))).size<=1000);for(const line of (await fs.readFile(path.join(directory,file),'utf8')).trim().split('\n'))assert.equal(JSON.parse(line).requestId,id);assert.equal((await fs.stat(path.join(directory,file))).mode&0o777,0o600);}
  const failing=createDiagnosticLogger(path.join(directory,'requests.jsonl','impossible'));failing.write({event:'synthetic'});await failing.flush();
 }finally{await fs.rm(directory,{recursive:true,force:true});}
});

test('v210 Prisma initialization errorCode and request code both classify outages without parsing message',()=>{for(const error of [{errorCode:'P1001'},{code:'P2024'},{code:'P1017'}])assert.equal(databaseUnavailable(error),true);assert.equal(databaseUnavailable({message:'P1001 PRIVATE'}),false);});
