'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
test('Live cleanup inventory reads only bounded candidate metadata, never follows symlinks or changes files',()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'assistant-retirement-audit-')),home='/home/kurums22',real=file=>path.join(temp,path.relative(home,file));
 try{
  for(const rel of ['github-deploy/apps/api/src','api/src','web/public/voice-engine','kai-pilot/models','kai-pilot/written-0123456789ab','.ollama'])fs.mkdirSync(path.join(temp,rel),{recursive:true});
  fs.writeFileSync(path.join(temp,'github-deploy/apps/api/src/qwen-assistant.ts'),'retired synthetic source');
  fs.writeFileSync(path.join(temp,'web/public/voice-engine/worker.js'),'retired synthetic worker');
  fs.writeFileSync(path.join(temp,'kai-pilot/qwen-experimental.json'),'{"private":"synthetic-never-print"}');
  fs.writeFileSync(path.join(temp,'kai-pilot/models/Qwen3-1.7B-Q4_K_M.gguf'),Buffer.alloc(4*1024*1024+1));
  fs.symlinkSync('/outside-do-not-follow',path.join(temp,'web/public/voice-engine/unknown-link'));
  const reads=[],io={
   lstatSync(file){if(file===home||file==='/home'||file==='/')return fs.lstatSync(temp);return fs.lstatSync(real(file))},
   readdirSync(file){return fs.readdirSync(real(file))},
   readFileSync(file){reads.push(file);return fs.readFileSync(real(file))}
  };let output='';
  vm.runInNewContext(fs.readFileSync('scripts/assistant-retirement-audit.cjs','utf8'),{require:name=>name==='node:fs'?io:require(name),process:{getuid:()=>process.getuid()},console:{log:value=>output=value},Date});
  const result=JSON.parse(output);
  assert.equal(result.readOnly,true);assert.equal(result.inferenceRun,false);
  assert(result.files.some(f=>f.path.endsWith('/qwen-assistant.ts')&&f.sha256));
  assert.equal(result.roots.find(r=>r.path.endsWith('/voice-engine')).symlinks,1);
  assert.equal(result.roots.find(r=>r.path.endsWith('/models')).largeFiles[0].sha256Status,'large-file-not-rehashed');
  assert(!reads.some(f=>f.endsWith('.gguf')||f.includes('outside-do-not-follow')));
  assert(!output.includes('synthetic-never-print'));
  assert.equal(result.optionalSharedResources[0].review,'shared-resource-ownership-not-established-do-not-delete');
  assert.equal(fs.readFileSync(path.join(temp,'github-deploy/apps/api/src/qwen-assistant.ts'),'utf8'),'retired synthetic source');
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
});
