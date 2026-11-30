require('./v158-env.cjs');
const {chromium,expect:baseExpect}=require('/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright/test');
const fs=require('node:fs'),assert=require('node:assert/strict'),jwt=require('jsonwebtoken');
const {prisma}=require('../../apps/api/dist/src/db.js'),{opticalSummary}=require('../../apps/api/dist/src/optical-core.js');
const f=JSON.parse(fs.readFileSync('/tmp/ks158-fixture.json')),output='test-results/v158',expect=baseExpect.configure({timeout:15000});let browser,original,examDate;
(async()=>{
 original=await prisma.opticalResult.findUniqueOrThrow({where:{id:f.results[5].id}});examDate=(await prisma.publishedAnswerKey.findUniqueOrThrow({where:{id:f.exams[0].id}})).examDate;
 const snapshot=structuredClone(original.snapshot);snapshot.data.students.find(s=>s.id==='00123').answers=snapshot.data.questions.map(()=>'B');snapshot.summary=opticalSummary(snapshot.data,snapshot.penalty);
 const net=snapshot.summary.find(s=>s.id==='00123').net;assert(net<0);
 await prisma.opticalResult.update({where:{id:original.id},data:{snapshot}});await prisma.publishedAnswerKey.update({where:{id:f.exams[0].id},data:{examDate:new Date('2026-11-29T00:00:00Z')}});
 const token=jwt.sign({purpose:'STUDENT_PORTAL',version:f.portal.version},process.env.JWT_SECRET,{subject:f.portal.id,expiresIn:'20m',algorithm:'HS256'});
 browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const checks=[];
 for(const width of [1440,390])for(const theme of ['light','dark']){
  const ctx=await browser.newContext({viewport:{width,height:width<700?844:1000},reducedMotion:'reduce'});await ctx.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());await ctx.addInitScript(({token,theme})=>{sessionStorage.setItem('kurumsal-student-portal-token',token);localStorage.setItem('kurumsal-theme',theme);localStorage.setItem('ks-analytics-consent','denied')},{token,theme});
  const p=await ctx.newPage();await p.goto('http://127.0.0.1:3159/sonuclarim');await expect(p.locator('.student-page-heading h1')).toHaveText('Ana Sayfa');if(width<700)await p.getByRole('button',{name:'Öğrenci menüsü',exact:true}).click();await p.locator('.student-sidebar').getByRole('button',{name:'Karnelerim',exact:true}).click();
  const report=p.locator('.student-exam-card').filter({has:p.getByRole('heading',{name:f.exams[0].examName,exact:true})});await expect(report.locator('header small')).toContainText('29.11.2026');const chart=report.locator('.student-history-chart');await chart.scrollIntoViewIfNeeded();await expect(chart.locator('i[data-negative=true]')).toHaveCount(1);await expect(chart.locator('b').filter({hasText:'−'})).toHaveCount(0);await expect(chart).toContainText(net.toLocaleString('tr-TR',{maximumFractionDigits:2}));
  const geometry=await chart.locator('.student-bar-track').evaluateAll(tracks=>tracks.map(track=>{const bar=track.querySelector('i'),r=bar.getBoundingClientRect(),t=track.getBoundingClientRect();return{negative:bar.dataset.negative==='true',top:r.top-t.top,bottom:r.bottom-t.top,zero:t.height/2,height:t.height,animation:getComputedStyle(bar).animationName};}));
  for(const g of geometry){assert(g.negative?g.top>=g.zero-1:g.bottom<=g.zero+1);assert.equal(g.animation,'none');}assert.equal(await p.locator('.student-panel-v158').evaluate(el=>el.scrollWidth>el.clientWidth+1),false);
  await chart.screenshot({path:output+`/signed-chart-${width}-${theme}.png`});await p.locator('.student-panel-v158').evaluate(el=>el.scrollTop=0);await p.screenshot({path:output+`/final-reports-${width}-${theme}.png`});checks.push({width,theme,net,geometry});await ctx.close();
 }
 fs.writeFileSync(output+'/report-chart.json',JSON.stringify({checks},null,2));console.log('PASS signed negative/positive net chart and actual exam date at desktop/phone widths in both themes; reduced motion and restored portal route');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await browser?.close();if(original)await prisma.opticalResult.update({where:{id:original.id},data:{snapshot:original.snapshot}});if(examDate!==undefined)await prisma.publishedAnswerKey.update({where:{id:f.exams[0].id},data:{examDate}});await prisma.$disconnect();});
