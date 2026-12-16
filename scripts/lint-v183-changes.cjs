// Narrow release check; not a replacement for a TypeScript/React ESLint configuration.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),ts=require('typescript');
const root=path.resolve(__dirname,'..');let eslint,version;
for(const location of ['eslint','/usr/share/nodejs/eslint']){try{eslint=require(location);version=require(location+'/package.json').version;break;}catch{}}
if(!eslint?.Linter){console.error('ESLint kurulu değil. Bu dar kontrol çalıştırılamadı; TypeScript proje kontrollerini ayrıca çalıştırın.');process.exit(1);}
function git(args){try{return cp.execFileSync('git',args,{cwd:root,encoding:'utf8'});}catch(e){if(e.status===0&&typeof e.stdout==='string')return e.stdout;throw e;}}
const files=[...new Set((git(['diff','--name-only','HEAD'])+'\n'+git(['ls-files','--others','--exclude-standard'])).trim().split('\n'))].filter(f=>/\.(ts|tsx|cjs|js)$/.test(f)&&fs.existsSync(path.join(root,f)));
const linter=new eslint.Linter();let failures=0;
for(const file of files){const source=fs.readFileSync(path.join(root,file),'utf8'),text=/\.tsx?$/.test(file)?ts.transpileModule(source,{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2019,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText:source;const messages=linter.verify(text,{parserOptions:{ecmaVersion:2020,sourceType:text.includes('import.meta')?'module':'script'},env:{node:true,browser:true,es6:true},rules:{'no-debugger':'error','no-dupe-args':'error','no-dupe-keys':'error','no-constant-condition':'error','valid-typeof':'error','constructor-super':'error'}},{filename:file+'.js'});for(const message of messages){failures++;console.error(`${file}:${message.line}: ${message.message}`);}}
console.log(JSON.stringify({files:files.length,failures,typescript:'ES2019-transpiled',eslint:version,scope:'Changed files only; limited JavaScript rules after TypeScript transpilation.'}));process.exitCode=failures?1:0;
