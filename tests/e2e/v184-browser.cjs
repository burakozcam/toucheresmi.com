// Local production Web + real PDF.js worker. No DB, uploads, raw student output or screenshots.
require('../test-environment.ts');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {parseOptical,layout7108}=require('../../apps/api/src/optical-core');
const {chromium}=require(process.env.KS_PLAYWRIGHT_MODULE||'/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {expect}=require((process.env.KS_PLAYWRIGHT_MODULE||'/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')+'/test');
const base=process.env.KS_WEB_URL||'http://127.0.0.1:3184',root=process.argv[2]||'/home/burak/Masaüstü';
const refs=JSON.parse(fs.readFileSync(path.join(__dirname,'../fixtures/v183/card-reference-anonymous.json'),'utf8'));
let stage='start';
function checkTxt(txt,system){
 const ref=refs[system],lines=txt.split('\r\n').filter(Boolean);assert.equal(lines.length,ref.pages.length);assert.ok(lines.every(l=>l.length===171));
 const qs=layout7108.lessons.flatMap(f=>ref.pages[0].lessons.find(l=>l.name===f.name).answers.map((_,i)=>({lesson:f.name,number:i+1,answer:'A',weight:null,positions:{A:i+1,B:i+1}})));
 const parsed=parseOptical(txt,layout7108,qs,'Local');assert.equal(parsed.students.length,lines.length);assert.equal(parsed.diagnostics.rejectedLines.length,0);
 let slots=0;for(let n=0;n<lines.length;n++)for(const f of layout7108.lessons){const r=ref.pages[n].lessons.find(l=>l.name===f.name),actual=lines[n].slice(f.start-1,f.start-1+r.answers.length);assert.equal([...actual].map(a=>'ABCD'.includes(a)?'CDAB'['ABCD'.indexOf(a)]:a===' '?'':a).join('|'),r.answers.join('|'));slots+=r.answers.length;}
 return {students:lines.length,answerSlots:slots,readerRoundTrips:parsed.students.length};
}
(async()=>{let server,browser;const checks=[],errors=[],calls=[];let dialogs=0,acceptExclusions=false,workers=0;
 try{
 server=http.createServer((req,res)=>{res.setHeader('Content-Type','application/json');if(req.url.startsWith('/api/tools/authorize')&&req.headers.authorization==='Bearer fixture-token'){res.end(JSON.stringify({allowed:['optical-txt']}));return;}res.writeHead(403);res.end('{}');});await new Promise(resolve=>server.listen(4184,'127.0.0.1',resolve));
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 const c=await browser.newContext({viewport:{width:1366,height:950},acceptDownloads:true,reducedMotion:'reduce'});
 await c.addInitScript(()=>{sessionStorage.setItem('kurumsal-auth-token','fixture-token');localStorage.setItem('ks-analytics-consent','denied');});
 await c.addCookies([{name:'ks-tool-session',value:'fixture-token',url:base,sameSite:'Strict'},{name:'ks-tool-kind',value:'account',url:base,sameSite:'Strict'}]);
 await c.route('**/*',async r=>{const req=r.request(),u=new URL(req.url());if(!['127.0.0.1','localhost'].includes(u.hostname)&&!['blob:','data:'].includes(u.protocol))return r.abort();
 if(u.pathname.startsWith('/api/')){calls.push({method:req.method(),path:u.pathname,body:req.postData(),query:u.search});return r.fulfill({contentType:'application/json',body:JSON.stringify(u.pathname==='/api/account'?{id:'fixture',role:'SUPER_ADMIN',email:'x@example.invalid',firstName:'Anonim',lastName:'Test',emailVerifiedAt:'2026-12-15'}:u.pathname==='/api/tool-session'?{allowed:['optical-txt']}:[])});}return r.continue();});
 const p=await c.newPage();p.on('pageerror',()=>errors.push('pageerror'));p.on('worker',()=>workers++);p.on('dialog',async d=>{dialogs++;if(d.type()==='confirm'&&d.message().includes('TXT\'ye alınmayacak')){assert.ok(d.message().includes('broken.pdf')||d.message().includes('sayfa'));await (acceptExclusions?d.accept():d.dismiss());}else await d.accept();});
 async function open(){await p.goto(base+'/pdf-optik-donusturucu');await expect(p.locator('.pdf-optical-converter input[type=file]')).toBeVisible({timeout:60000});}
 async function download(){const event=p.waitForEvent('download');await p.getByRole('button',{name:'7108 TXT indir',exact:true}).click();const d=await event,file=await d.path(),txt=fs.readFileSync(file,'utf8');fs.unlinkSync(file);return txt;}
 for(const [system,file,count]of [['okulizyon','okulizyon.pdf',7],['fernus','fernus karne.pdf',1],['akbim','downloadreport.pdf',67]]){
  stage=system+':real-pdf';await open();await p.locator('input[type=file]').setInputFiles(path.join(root,file));await expect(p.locator('.optical-summary')).toContainText(`${count} geçerli kayıt`,{timeout:120000});await expect(p.locator('.optical-export')).toContainText(`${count} geçerli / ${count} kayıt`);await expect(p.getByRole('button',{name:'7108 TXT indir',exact:true})).toBeEnabled();assert.equal(await p.locator('.optical-export input[type=checkbox]').count(),0);assert.equal(await p.getByLabel(/kurum kodu/i).count(),0);
  const before=dialogs,txt=await download();assert.equal(dialogs,before);checks.push({system,...checkTxt(txt,system),manualHelperEdits:0});
  if(system==='akbim')assert.ok(txt.split('\r\n').filter(Boolean).every(l=>l.slice(4,10)===' '.repeat(6)));
 }
 stage='TC-preview-edit';await open();await p.locator('input[type=file]').setInputFiles(path.join(root,'fernus karne.pdf'));await expect(p.locator('.optical-export')).toContainText('1 geçerli / 1 kayıt',{timeout:60000});
 await p.getByRole('button',{name:'Düzenle',exact:true}).click();const name=await p.getByLabel('PDF öğrenci adı',{exact:true}).inputValue(),short=await p.getByLabel('TXT adı (10 karakter)',{exact:true}).inputValue();assert.ok(short.length<=10);await p.getByLabel('TC (varsa)',{exact:true}).fill('10000000146');await p.getByRole('button',{name:'Önizlemeye kaydet',exact:true}).click();await expect(p.locator('.optical-preview tbody')).toContainText(name);await expect(p.locator('.optical-preview tbody')).toContainText('TC: 10000000146');assert.equal((await download()).slice(37,48),'10000000146');
 stage='partial-rejection-and-acceptance';await p.locator('input[type=file]').setInputFiles({name:'broken.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-not-valid')});await expect(p.locator('.optical-source-list')).toContainText('PDF açılamadı',{timeout:30000});await expect(p.getByRole('button',{name:'7108 TXT indir',exact:true})).toBeEnabled();const before=dialogs;await p.getByRole('button',{name:'7108 TXT indir',exact:true}).click();assert.equal(dialogs,before+1);acceptExclusions=true;checkTxt(await download(),'fernus');acceptExclusions=false;
 stage='zero-valid';await p.getByRole('button',{name:'Düzenle',exact:true}).click();await p.locator('[data-help-id=pdf-optik-donusturucu-converter-26]').selectOption('');await p.getByRole('button',{name:'Önizlemeye kaydet',exact:true}).click();await expect(p.getByRole('button',{name:'7108 TXT indir',exact:true})).toBeDisabled();const zeroDialogs=dialogs;await expect(p.locator('.optical-export')).toContainText('İndirilebilir kayıt yok');assert.equal(dialogs,zeroDialogs);
 stage='responsive';const responsive=[];
 for(const width of [1366,768,375])for(const theme of ['light','dark']){await p.setViewportSize({width,height:950});await p.evaluate(theme=>localStorage.setItem('kurumsal-theme',theme),theme);await open();await p.locator('input[type=file]').setInputFiles(path.join(root,'fernus karne.pdf'));await expect(p.locator('.optical-export')).toContainText('1 geçerli / 1 kayıt',{timeout:60000});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));responsive.push({width,theme,noOverflow:true});}
 assert.deepEqual(errors,[]);assert.ok(workers>0);assert.ok(calls.every(r=>!r.body&&(r.method==='GET'||(r.method==='POST'&&r.path==='/api/tool-session'))));assert.ok(calls.every(r=>!r.query.includes('10000000146')));assert.ok(calls.filter(r=>r.path==='/api/tool-session').length>=6);
 console.log(JSON.stringify({checks,responsive,fullTcPreviewAndEdit:true,partialDeclinedThenAccepted:true,zeroValidDownloadBlocked:true,workers,pageErrors:errors.length,studentPayloadRequests:0},null,2));await c.close();
 }catch(e){console.error('v184 browser verification failed at '+stage+' ('+e.name+'). Student data was not printed.');console.error(String(e.stack).split('\n').filter(s=>/^\s+at /.test(s)).slice(0,3).join('\n'));process.exitCode=1;}finally{await browser?.close();if(server)await new Promise(resolve=>server.close(resolve));}
})();
