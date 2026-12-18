'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const pw=process.env.KS_PLAYWRIGHT_MODULE||'/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright';
const {chromium}=require(pw),{expect}=require(pw+'/test'),PDF=require('../../apps/web/public/vendor/pdf-lib.min.js');
const {tokens}=require('../../test-results/v202/fixture.json'),base='http://127.0.0.1:3202',api='http://127.0.0.1:4202',checks=[];
(async()=>{let browser;try{
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});
 for(const [id,kind,status]of [[null,'account',401],['forged','account',401],['expired','account',401],['school-denied','account',403],['school','account',200],['portal','portal',200]]){
  const c=await browser.newContext();if(id)await c.addCookies([{name:'ks-tool-session',value:tokens[id],url:base,httpOnly:true,sameSite:'Strict'},{name:'ks-tool-kind',value:kind,url:base,httpOnly:true,sameSite:'Strict'}]);
  c.setDefaultTimeout(20000);const p=await c.newPage(),url=base+'/araclar/pdf-tools.html?embedded=1&tool=merge&probe=a%2Bb';
  const r=await p.goto(url);assert.equal(r.status(),status);assert.equal(p.url(),url);
  if(status===200)await expect(p.locator('#tool-files')).toBeEnabled();else assert(!((await p.content()).includes('id="tool-files"')));
  checks.push({case:id??'anonymous',status,queryPreserved:true});console.log('CHECK',id??'anonymous',status);await c.close();
 }
 // Portal → real session endpoint → Web cookie → authorized editor and protected script requests.
 console.log('CHECK portal dashboard start');const c=await browser.newContext({viewport:{width:1366,height:950}});await c.addInitScript(t=>{sessionStorage.setItem('kurumsal-student-portal-token',t);localStorage.setItem('ks-analytics-consent','denied')},tokens.portal);
 c.setDefaultTimeout(20000);const p=await c.newPage();await p.goto(base+'/pdf-duzenleyici');await p.locator('[data-help-variant="text-edit"]').click();await expect(p.frameLocator('iframe').locator('#file')).toBeEnabled();checks.push({case:'portal dashboard opens text editor',status:200});await c.close();
 // Large local merge: actual preview and exported page count. Record latency without claiming live performance.
 const large=await PDF.PDFDocument.create();for(let i=0;i<25;i++)large.addPage([300,400]).drawText('PAGE '+(i+1),{x:25,y:330,size:22});const bytes=Buffer.from(await large.save());
 const big=await browser.newContext({viewport:{width:1366,height:950},acceptDownloads:true});await big.addInitScript(t=>{sessionStorage.setItem('kurumsal-auth-token',t);localStorage.setItem('ks-analytics-consent','denied')},tokens.school);
 big.setDefaultTimeout(20000);const page=await big.newPage();await page.goto(base+'/pdf-duzenleyici');await page.locator('[data-help-variant="merge"]').click();const frame=page.frameLocator('iframe');await expect(frame.locator('#tool-files')).toBeEnabled();const start=performance.now();await frame.locator('#tool-files').setInputFiles({name:'twentyfive-a.pdf',mimeType:'application/pdf',buffer:bytes});await frame.locator('#tool-files').setInputFiles({name:'twentyfive-b.pdf',mimeType:'application/pdf',buffer:bytes});await expect(frame.locator('.merge-thumbnails canvas').first()).toBeVisible();const previewMs=Math.round(performance.now()-start);
 const [file]=await Promise.all([page.waitForEvent('download'),frame.locator('#run-tool-top').click()]);const result=await PDF.PDFDocument.load(fs.readFileSync(await file.path()));assert.equal(result.getPageCount(),50);checks.push({case:'50-page merge',pages:50,previewMs,totalMs:Math.round(performance.now()-start)});
 await big.close();
 console.log(JSON.stringify({checks},null,2));
 }finally{await browser?.close();fs.writeFileSync('test-results/v202/access-browser.json',JSON.stringify({checks},null,2));}})().catch(e=>{console.error(e);process.exitCode=1});
