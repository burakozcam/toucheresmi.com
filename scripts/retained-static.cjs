'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function regular(file){for(let p=path.resolve(file);;p=path.dirname(p)){if(fs.lstatSync(p).isSymbolicLink())throw Error('Statik manifest symlink yolu kabul etmez.');if(path.dirname(p)===p)break;}if(!fs.lstatSync(file).isFile())throw Error('Statik manifest yalnız normal dosyaları kabul eder.');}
const hash=file=>{regular(file);return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');};
const valid=p=>typeof p==='string'&&p.length<=400&&p.startsWith('static/')&&p.split('/').every(s=>s&&s!=='.'&&s!=='..'&&(/^[a-zA-Z0-9_@().-]+$/.test(s)||/^\[(?:\.\.\.)?[a-zA-Z0-9_-]+\]$/.test(s)||/^\[\[\.\.\.[a-zA-Z0-9_-]+\]\]$/.test(s)));
/** Own only assets recorded by this mechanism. Unknown existing files are never removed. */
function retainedStaticPlan(webRoot,stageWeb,plan,validate){
 const prefix=path.join(webRoot,'.next')+path.sep,current=plan.filter(p=>p.from&&!p.remove&&p.to.startsWith(path.join(webRoot,'.next/static')+path.sep)).map(p=>({name:p.to.slice(prefix.length).split(path.sep).join('/'),sha:hash(p.from)}));
 if(!current.length)return [];
 if(current.length>20000||current.some(a=>!valid(a.name)))throw Error('Statik dosya manifesti sınırı veya yolu geçersiz.');
 const target=path.join(webRoot,'.ks-static-history.json');validate(target);let old={format:1,builds:[]};
 if(fs.existsSync(target)){regular(target);if(fs.statSync(target).size>2*1024*1024)throw Error('Statik geçmiş manifesti çok büyük.');old=JSON.parse(fs.readFileSync(target,'utf8'));if(old.format!==1||!Array.isArray(old.builds)||old.builds.length>2||old.builds.some(b=>typeof b.id!=='string'||!Array.isArray(b.assets)||b.assets.length>20000||b.assets.some(a=>!valid(a.name)||!/^[a-f0-9]{64}$/.test(a.sha))))throw Error('Statik geçmiş manifesti geçersiz; otomatik temizlik yapılmadı.');}
 const idFile=path.join(stageWeb,'.next/BUILD_ID');regular(idFile);const buildId=fs.readFileSync(idFile,'utf8').trim();if(!/^[a-zA-Z0-9_-]{1,128}$/.test(buildId))throw Error('Statik geçmiş için Build ID geçersiz.');
 const builds=[{id:buildId,assets:current},...old.builds.filter(b=>b.id!==buildId)].slice(0,2),keep=new Set(builds.flatMap(b=>b.assets.map(a=>a.name))),removals=[];
 for(const asset of old.builds.flatMap(b=>b.assets)){if(keep.has(asset.name))continue;const to=path.join(webRoot,'.next',...asset.name.split('/'));validate(to);if(fs.existsSync(to)&&hash(to)===asset.sha)removals.push({to,remove:true,retiredStatic:true});}
 const output=path.join(stageWeb,'ks-static-history-next.json');fs.writeFileSync(output,JSON.stringify({format:1,builds})+'\n',{mode:0o600});
 return [...new Map(removals.map(p=>[p.to,p])).values(),{from:output,to:target,staticHistory:true}];
}
function transferPriority(file){if(file.remove&&!file.retiredStatic)return 0;if(file.from&&/[/\\]\.next[/\\]static[/\\]/.test(file.to))return 10;if(file.retiredStatic)return 30;if(file.staticHistory)return 40;if(/[/\\]\.next[/\\]BUILD_ID$/.test(file.to))return 50;return 20;}
module.exports={retainedStaticPlan,transferPriority};
