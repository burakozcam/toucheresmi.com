'use strict';
// Read-only gate over the explicit proposed commit scope. Never stages or changes Git.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const reference='190b565',manifest='docs/v201-commit-files.txt',failures=[];
const check=(v,m)=>{if(!v)failures.push(m)};
const files=fs.readFileSync(manifest,'utf8').trim().split('\n').filter(Boolean);
const blocked=/^(?:outputs?|test-results|storage|\.manual-deploy|node_modules)\/|(?:^|\/)\.env(?:\.|$)|(?:^|\/)(?:auth|session|token)\.json$|\.(?:xlsx?|pdf|zip|dump|log|png|jpe?g|dat|enc|pem|key)$/i;
check(new Set(files).size===files.length,'Duplicate manifest paths');
const findings=[];let tcCandidates=0;
for(const f of files){
 check(f===path.posix.normalize(f)&&!f.startsWith('/')&&!f.startsWith('../'),'Invalid path '+f);check(!blocked.test(f),'Excluded artifact in scope '+f);
 check(fs.existsSync(f)&&fs.lstatSync(f).isFile()&&!fs.lstatSync(f).isSymbolicLink(),'Missing or non-regular file '+f);if(!fs.existsSync(f))continue;
 const text=fs.readFileSync(f,'utf8');
 if(/eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}/.test(text))findings.push({file:f,kind:'literal-jwt'});
 if(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(text))findings.push({file:f,kind:'private-key'});
 const dbUrls=text.match(/postgres(?:ql)?:\/\/[^\s'"`<>]+/g)??[];
 for(const raw of dbUrls){try{check(['127.0.0.1','localhost','[::1]'].includes(new URL(raw).hostname),'Non-local datasource literal in '+f);}catch{check(false,'Unparseable datasource literal in '+f);}}
 for(const match of text.matchAll(/\b[1-9]\d{10}\b/g)){const digits=[...match[0]].map(Number);const odd=digits[0]+digits[2]+digits[4]+digits[6]+digits[8],even=digits[1]+digits[3]+digits[5]+digits[7];if(((odd*7-even)%10+10)%10===digits[9]&&digits.slice(0,10).reduce((a,b)=>a+b,0)%10===digits[10])tcCandidates++;}
}
check(!findings.length,'Secret pattern findings require review');check(tcCandidates===0,'TCKN checksum candidate requires review');
const migrations=fs.readdirSync('apps/api/prisma/migrations').filter(f=>fs.existsSync('apps/api/prisma/migrations/'+f+'/migration.sql')).sort();
const old=git('ls-tree','-r','--name-only',reference,'apps/api/prisma/migrations').split('\n').filter(f=>f.endsWith('/migration.sql'));
check(migrations.length===54&&old.length===54,'Migration count differs from accepted 54');
for(const file of old){const original=execFileSync('git',['show',reference+':'+file]);check(hash(original)===hash(fs.readFileSync(file)),'Migration checksum changed '+file);}
const preserved=JSON.parse(fs.readFileSync('docs/v201-preserved-files.json','utf8')).files;
for(const [file,expected] of Object.entries(preserved))check(hash(fs.readFileSync(file))===expected,'Protected file changed '+file);
for(const f of ['package.json','apps/api/package.json','apps/web/package.json'])check(JSON.parse(fs.readFileSync(f)).version==='2.0.1','Wrong version '+f);
const lock=JSON.parse(fs.readFileSync('package-lock.json'));check(lock.version==='2.0.1','Wrong lockfile version');for(const key of ['','apps/api','apps/web'])check(lock.packages[key].version==='2.0.1','Wrong workspace lock version '+key);
const originalLock=JSON.parse(execFileSync('git',['show',reference+':package-lock.json'],{encoding:'utf8'}));
const scrub=value=>{const copy=structuredClone(value);delete copy.version;for(const key of ['','apps/api','apps/web'])delete copy.packages[key].version;return JSON.stringify(copy)};
check(scrub(lock)===scrub(originalLock),'Dependency graph changed');
const schema='apps/api/prisma/schema.prisma';check(hash(fs.readFileSync(schema))===hash(execFileSync('git',['show',reference+':'+schema])),'Prisma schema changed');
const staged=git('diff','--cached','--name-only').split('\n').filter(Boolean);check(staged.length===0,'Index unexpectedly nonempty');
const pending=[...git('diff','--name-only').split('\n'),...git('ls-files','--others','--exclude-standard').split('\n')].filter(Boolean);const outside=pending.filter(f=>!files.includes(f));check(!outside.length,'Unreviewed pending paths outside manifest');
check(git('check-ignore','outputs/v201-excluded-probe.xlsx')==='outputs/v201-excluded-probe.xlsx','outputs not ignored');
check(git('check-ignore','test-results/v201/auth.json')==='test-results/v201/auth.json','test sessions not ignored');
const result={version:'2.0.1',reference,proposedFiles:files.length,stagedFiles:staged.length,migrations:migrations.length,newMigrations:0,schemaUnchanged:true,dependencyGraphUnchanged:true,preservedFiles:Object.keys(preserved).length,secretFindings:findings,tcChecksumCandidates:tcCandidates,outputsAndSessionsExcluded:true,outsideManifest:outside,failures,sha256:Object.fromEntries(files.map(f=>[f,hash(fs.readFileSync(f))]))};
fs.mkdirSync('test-results/v201',{recursive:true});fs.writeFileSync('test-results/v201/release-audit.json',JSON.stringify(result,null,2));console.log(JSON.stringify({...result,sha256:undefined},null,2));if(failures.length)process.exitCode=1;
