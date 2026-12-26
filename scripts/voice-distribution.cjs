'use strict';
// Offline, allowlisted static assets only. Never downloads or reads runtime secrets.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
const manifest=require('./voice-distribution.json');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function safeFile(root,relative){
 if(!relative||relative!==path.posix.normalize(relative)||relative.startsWith('/')||relative.split('/').some(p=>!p||p==='..'||p.startsWith('.'))||relative.includes('\\'))throw Error('Invalid voice asset path');
 root=path.resolve(root);
 // Check ancestors too: a regular file reached through a symlink is not safe.
 for(let p=root;;p=path.dirname(p)){if(fs.lstatSync(p).isSymbolicLink())throw Error('Voice asset root is a symlink');if(p===path.dirname(p))break;}
 let target=root;
 for(const part of relative.split('/')){target=path.join(target,part);if(fs.lstatSync(target).isSymbolicLink())throw Error('Voice asset symlink: '+relative);}
 if(!fs.statSync(target).isFile())throw Error('Voice asset is not a file: '+relative);
 return target;
}
function verifyFiles(root,files){
 for(const file of files){const target=safeFile(root,file.path);if(fs.statSync(target).size!==file.bytes||digest(fs.readFileSync(target))!==file.sha256)throw Error('Voice asset checksum/size: '+file.path);}
 return files.length;
}
function stageAssets(source,stage,packRoot){
 const publicRoot=path.join(source,'apps/web/public');
 if(!fs.existsSync(path.join(publicRoot,'voice-engine/seda-assets.js')))return {enabled:false};
 if(!packRoot)throw Error('KS_VOICE_ASSET_ROOT gerekli: doğrulanmış kai-v214 statik paketini önce hazırlayın. Model indirme/install yapılmadı.');
 // Validate the entire input before copying even one model.
 verifyFiles(publicRoot,manifest.sourceFiles);verifyFiles(packRoot,manifest.packFiles);
 const output=path.join(stage,'apps/web/public');
 for(const file of manifest.packFiles){const target=path.join(output,file.path);fs.mkdirSync(path.dirname(target),{recursive:true});
  // Staging must be disposable and free of links, including destination parents.
  for(let p=path.dirname(target);p!==path.dirname(output);p=path.dirname(p))if(fs.lstatSync(p).isSymbolicLink())throw Error('Voice staging destination symlink');
  fs.copyFileSync(safeFile(packRoot,file.path),target,fs.constants.COPYFILE_EXCL);
 }
 return {enabled:true,files:manifest.packFiles.length,bytes:manifest.packFiles.reduce((n,f)=>n+f.bytes,0)};
}
function verifyPublic(publicRoot){return verifyFiles(publicRoot,[...manifest.packFiles,...manifest.sourceFiles]);}
async function verifyHttp(origin){
 const base=new URL(origin);if(base.pathname!=='/'||base.search||base.hash||base.username||base.password||!(base.protocol==='https:'||base.protocol==='http:'&&base.hostname==='127.0.0.1'))throw Error('HTTPS origin required');
 for(const file of [...manifest.packFiles,...manifest.sourceFiles]){
  const response=await fetch(new URL('/'+file.path,base),{redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(120000)});
  if(!response.ok||response.headers.get('x-content-type-options')!=='nosniff')throw Error('Voice HTTP status/nosniff: '+file.path);
  const type=response.headers.get('content-type')||'';
  if(file.path.endsWith('.wasm')&&!type.startsWith('application/wasm')||/\.m?js$/.test(file.path)&&!/(?:javascript|ecmascript)/.test(type))throw Error('Voice HTTP MIME: '+file.path);
  const reader=response.body.getReader(),hash=createHash('sha256');let bytes=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>file.bytes)throw Error('Voice HTTP size limit');hash.update(value);}}catch(error){await reader.cancel();throw error;}
  if(bytes!==file.bytes||hash.digest('hex')!==file.sha256)throw Error('Voice HTTP checksum: '+file.path);
 }
 return {files:manifest.packFiles.length+manifest.sourceFiles.length,passed:true};
}
module.exports={manifest,safeFile,verifyFiles,stageAssets,verifyPublic,verifyHttp};
if(require.main===module)(async()=>{const [action,root]=process.argv.slice(2);if(!root)throw Error('Usage: voice-distribution.cjs verify-pack|verify-public|verify-http PATH_OR_ORIGIN');let result;if(action==='verify-pack')result=verifyFiles(root,manifest.packFiles);else if(action==='verify-public')result=verifyPublic(root);else if(action==='verify-http')result=await verifyHttp(root);else throw Error('Unknown action');console.log('Voice distribution verified: '+JSON.stringify(result));})().catch(error=>{console.error(error.message);process.exitCode=1;});
