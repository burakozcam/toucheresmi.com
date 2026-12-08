// Reuse the existing platform acceptance scenarios against only this task's isolated DB.
require('./stabilization-env.cjs');
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const filename=path.join(__dirname,'v165-http.cjs');
Object.assign(process.env,{V165_KEEP_SERVER:'false',V165_REPRODUCE_OLD:'false'});
const source=fs.readFileSync(filename,'utf8')
 .replace("require('./v165-env.cjs');",'')
 .replace("OUT='test-results/v165'","OUT='test-results/stabilization/platform'")
 .replace("BASE='http://127.0.0.1:4000'","BASE='http://127.0.0.1:4002'")
 .replace("server=app.listen(4000,","server=app.listen(4002,");
const acceptance=new Module(filename,module);acceptance.filename=filename;acceptance.paths=module.paths;acceptance._compile(source,filename);
