'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const host='127.0.0.1',port=3219;
if(process.argv.includes('--background')){
 const {spawn}=require('node:child_process'),dir=path.resolve(__dirname,'../../test-results/v213-visual-review');fs.mkdirSync(dir,{recursive:true});
 const log=fs.openSync(path.join(dir,'server.log'),'a',0o600),child=spawn(process.execPath,[__filename],{cwd:__dirname,env:{PATH:process.env.PATH,LANG:'C.UTF-8'},detached:true,stdio:['ignore',log,log]});child.unref();fs.closeSync(log);fs.writeFileSync(path.join(dir,'server.pid'),String(child.pid)+'\n');console.log('Local review process started: '+child.pid);process.exit(0);
}
const assets=new Map([['/',['index.html','text/html; charset=utf-8']],['/review.css',['review.css','text/css; charset=utf-8']],['/review.js',['review.js','text/javascript; charset=utf-8']],['/light-form.js',['light-form.js','text/javascript; charset=utf-8']]]);
const server=http.createServer((req,res)=>{
 const hostname=(req.headers.host||'').split(':')[0];
 if(!['127.0.0.1','localhost'].includes(hostname)){res.writeHead(403);res.end();return}
 const asset=assets.get(new URL(req.url,'http://127.0.0.1').pathname);
 if(!asset||!['GET','HEAD'].includes(req.method)){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':asset[1],'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",'Permissions-Policy':'camera=(), microphone=(), geolocation=()'});
 if(req.method==='HEAD')res.end();else fs.createReadStream(path.join(__dirname,asset[0])).pipe(res);
});
server.listen(port,host,()=>console.log('Local design room: http://'+host+':'+port));
