// Controlled localhost API responses, synthetic accounts and source-free questions only.
const fs=require('node:fs'),http=require('node:http'),assert=require('node:assert/strict');
const pw=process.env.KS_PLAYWRIGHT_MODULE||'/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright';const {chromium}=require(pw),{expect}=require(pw+'/test');
const base=process.env.KS_WEB_URL||'http://127.0.0.1:3185',checks=[],errors=[],requests=[];let browser,server,stage='start',countdown={enabled:false,date:'',time:'09:30',source:'',official:false};const wait=ms=>new Promise(r=>setTimeout(r,ms));
const profile=require('../../apps/api/lib/ozdebir-profile.json');
const structure=[['TÜRKÇE',20,'TURKCE'],['SOSYAL',10,'SOSYAL'],['DİN',10,'DIN'],['İNGİLİZCE',10,'INGILIZCE'],['MATEMATİK',20,'MATEMATIK'],['FEN',20,'FEN']];
const questions=structure.flatMap(([lesson,count])=>Array.from({length:count},(_,i)=>({lesson,number:i+1,answer:'ABCD'[i%4],weight:null,positions:{A:i+1,B:i+1,C:i+1,D:i+1},outcomeCode:'SYNTHETIC',outcomeName:'Sentetik kazanım açıklaması'})));
const publisher={id:'publisher',name:'Özdebir',active:true};const record={id:'source-exam',examName:'Sentetik GİS-2',grade:8,publisherId:publisher.id,publisher,files:[],published:false,showInEvaluation:true,examDate:'2027-01-10',publishedAt:'2026-12-16',createdAt:'2026-12-16',updatedAt:'2026-12-16',opticalKey:{id:'key',active:true,penalty:3}};
const admin={id:'synthetic-admin',role:'SUPER_ADMIN',email:'local@example.invalid',firstName:'Yerel',lastName:'Yönetici',active:true,emailVerifiedAt:'2026-12-16'},student={id:'synthetic-student',role:'STUDENT',email:'student@example.invalid',firstName:'Deniz',lastName:'Örnek',active:true,schoolId:'school'};
const token='local.'+Buffer.from(JSON.stringify({sub:'synthetic-admin',schoolId:null})).toString('base64url')+'.fixture';
async function context(role='',theme='light',width=1366){const c=await browser.newContext({viewport:{width,height:width===1920?1080:width===1366?768:900},timezoneId:'Europe/Istanbul'});c.setDefaultTimeout(18000);await c.addInitScript(({role,theme,token})=>{localStorage.setItem('ks-analytics-consent','denied');localStorage.setItem('kurumsal-theme',theme);if(role)sessionStorage.setItem('kurumsal-auth-token',token);window.__errors=[];window.__frame={missingSky:0};const frame=()=>{if(location.pathname==='/login'&&!document.querySelector('.login-sky'))window.__frame.missingSky++;requestAnimationFrame(frame)};requestAnimationFrame(frame)},{role,theme,token});
 const control={delay:400,replyMode:'long',assistantCalls:0,saves:[],keyQuestions:questions,keyPenalty:3};
 await c.route('**/*',async r=>{const q=r.request(),u=new URL(q.url()),p=u.pathname;if(!['127.0.0.1','localhost'].includes(u.hostname)&&!['data:','blob:'].includes(u.protocol))return r.abort();if(!p.startsWith('/api/'))return r.continue();let body=[],status=200;requests.push({p,method:q.method()});
 if(p==='/api/account')body=role==='student'?student:admin;
 else if(p==='/api/auth/human-verification')body={enabled:false};
 else if(p==='/api/auth/login')body={mfaRequired:true,challengeToken:'synthetic-challenge',setupRequired:false};
 else if(p==='/api/admin/users')body=[{id:'member',firstName:'Deniz',lastName:'Örnek',email:'synthetic@example.invalid',phone:null,role:'MEMBER',active:true,createdAt:'2026-12-16',lastLoginAt:null}];
 else if(p==='/api/admin/registration-requests'||p==='/api/admin/dealers')body=[];
 else if(p==='/api/support')body={rows:[{id:'ticket',number:7,subject:'Sentetik destek talebi',category:'Genel',status:'SENT',createdAt:'2026-12-16',updatedAt:'2026-12-16',user:student,updates:[{author:admin}]}],total:1};
 else if(p==='/api/admin/temporary-access/dealers')body=[];
 else if(p==='/api/admin/temporary-access')body={rows:[{id:'temporary',note:'Sentetik erişim',scopes:['PDF_TOOLS'],expiresAt:'2099-01-01',revokedAt:null}],serverNow:new Date().toISOString()};
 else if(p==='/api/admin/files')body={files:[{id:'file',name:'ornek.pdf',size:1024,folderId:null,createdAt:'2026-12-16',_count:{shares:0}}],folders:[],total:1,page:1,pages:1};
 else if(p==='/api/admin/folder-tree')body=[];
 else if(p==='/api/admin/publishers/delete-preview')body={rows:[{id:'publisher',name:'Özdebir',allowed:false,reason:'1 sınav bağlı; silinemez.'}]};
 else if(p==='/api/admin/publisher-requests')body=[];
 else if(p==='/api/admin/publishers'&&u.searchParams.has('page'))body={rows:[publisher],total:1};
 else if(p==='/api/optical/txt-files')body={items:[{id:'txt',name:'sentetik.txt',size:1200,createdAt:'2026-12-16',uploadedBy:'Yerel',sourceAvailable:true}],next:null};
 else if(p==='/api/optical/infer-fmt'){await wait(500);body=[{candidates:[{id:'fmt',name:'Sentetik FMT',score:.8,reasons:[]}],message:'Sentetik analiz'}]}
 else if(p==='/api/optical/suggest-exams'){await wait(600);body={items:[{id:'key',name:'Örnek sınav',publisher:'Özdebir',grade:8,matchPercent:80,matched:8,compared:10}]}}
 else if(p==='/api/optical/evaluation-templates')body=['fmt','manual'].map(id=>({id,name:id==='fmt'?'Sentetik FMT':'Elle seçilen FMT',active:true,layout:require('../../apps/api/lib/layout-7108.json')}));
 else if(p==='/api/optical/evaluation-catalog/details/key')body={id:'key',name:'Örnek sınav',publisher,grade:8,questionCount:90,booklets:['A','B']};
 else if(p==='/api/my-results')body=[];
 else if(p==='/api/student-welcome')body={message:'Merhaba',highlights:[],announcements:[],latest:null};
 else if(p==='/api/student-assistant'){control.assistantCalls++;await wait(control.delay);status=control.replyMode==='error'?500:control.replyMode==='limit'?429:200;body=status!==200?{error:status===429?'Oturum başına 12 soru sınırına ulaşıldı.':'Yerel bağlantı hatası.'}:{text:'## Küçük bir adımla başla\n\n'+('Konu tekrarından sonra örnek soruları çöz ve çözümünü kontrol et. '.repeat(35))+'\n\n- Konuyu incele\n- Soru çöz\n- Sonucuna yeniden bak',wrongQuestions:[{lesson:'MATEMATİK',number:12,code:'SYNTHETIC',outcome:'Pozitif tam sayıların çarpanları',grade:8},{lesson:'TÜRKÇE',number:4,code:'SYNTHETIC2',outcome:'Paragrafta anlam',grade:8}],suggestions:[]};}
 else if(p==='/api/admin/publishers'||p==='/api/publishers')body=[publisher];
 else if(p==='/api/admin/answer-keys'&&q.method()==='GET')body=[record];
 else if(p==='/api/admin/answer-keys/source-exam/copy-template')body={examName:record.examName,publisherId:publisher.id,grade:8,penalty:3,questions};
 else if(p==='/api/admin/outcome-preview')body={questions,checksum:'a'.repeat(64),issues:[],warnings:[]};
 else if(p.startsWith('/api/admin/answer-keys')&&q.method()==='POST'){const form=await new Response(q.postDataBuffer(),{headers:{'content-type':q.headers()['content-type']}}).formData();const payload=Object.fromEntries([...form.entries()].filter(([,v])=>typeof v==='string'));control.saves.push(payload);body={id:'new-independent-exam'};}
 else if(p==='/api/optical/score-profiles')body=[profile];
 else if(p==='/api/optical/keys/key'&&q.method()==='GET')body={id:'key',questions:control.keyQuestions,penalty:3,fingerprint:'b'.repeat(64),impact:{resultCount:1,schoolCount:1},publication:{grade:8,publisher}};
 else if(p==='/api/optical/keys/key'&&q.method()==='PATCH'){const input=q.postDataJSON();control.keyQuestions=input.questions;control.keyPenalty=input.penalty;control.saves.push(input);body={id:'key'};}
 else if(p==='/api/optical/keys/key/revisions')body=[{id:'historical',at:'2026-12-15',reason:'Sentetik önceki ayarlar',changes:['Katsayı değişimi'],before:{questions:questions.map(q=>({...q,weight:1,scoreBase:100})),penalty:3}}];
 else if(p==='/api/optical/evaluation-exams')body=[{id:'key',name:'Sentetik GİS-2',grade:8,publisher,evaluationReady:true}];
 else if(p==='/api/schools')body=[{id:'school',name:'Sentetik Kurum'}];
 else if(p==='/api/optical/re-evaluate-batch/preview')body={scoringChange:!!q.postDataJSON().scoring,scoringBefore:{questions:control.keyQuestions,penalty:control.keyPenalty},scoringAfter:q.postDataJSON().scoring??{questions:control.keyQuestions,penalty:control.keyPenalty},keyName:'Sentetik GİS-2',studentRecordCount:1,schoolCount:1,resultCount:1,alreadyCurrent:0,sourceTxtCount:1,currentFingerprint:'b'.repeat(64),previousFingerprints:['c'.repeat(64)],ready:1,errors:[],expires:Date.now()+60000,token:'d'.repeat(64),scoreChanges:[{resultId:'old-result',revision:1,nextRevision:2,changes:[{id:'student',name:'Sentetik Öğrenci',beforeScore:330,afterScore:350,beforeRank:2,afterRank:1}]}]};
 else if(p==='/api/optical/re-evaluate-batch'){const input=q.postDataJSON();if(input.scoring){control.keyQuestions=input.scoring.questions;control.keyPenalty=input.scoring.penalty}body={successCount:1,failedCount:0,note:'Yeni revizyon kaydedildi.'};}
 else if(p==='/api/optical/exam-templates')body=[];
 else if(p==='/api/admin/workspace/summary')body={metrics:{},pending:{},counts:{},recent:{}};
 else if(p==='/api/panel-notifications')body={notifications:[]};
 else if(p==='/api/admin/contact-messages')body={unreadCount:0};
 else if(p==='/api/health')body={status:'ok',version:'1.8.6'};
 else if(p==='/api/lgs-countdown')body=countdown;
 try{return await r.fulfill({status,contentType:'application/json',body:JSON.stringify(body)})}catch(e){if(!['aborted','closed','Target page'].some(s=>String(e).includes(s)))throw e}
 });const p=await c.newPage();p.on('pageerror',e=>errors.push({stage,message:e.message}));return {c,p,control};}
(async()=>{try{fs.mkdirSync('test-results/v188',{recursive:true});browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--no-sandbox']});for(const width of [1366,375])for(const theme of ['light','dark']){const {c,p}=await context('admin',theme,width);await p.goto(base+'/panel?section=exam');await p.getByLabel('sentetik.txt dosyasını seç').check();const fmt=p.locator('[data-help-id="panel-fmt-guess-1"]'),exam=p.locator('[data-help-id="panel-fmt-guess-2"]'),both=p.locator('[data-help-id="panel-fmt-guess-3"]');await expect(both).toBeEnabled();assert((await both.boundingBox()).y>(await fmt.boundingBox()).y);await fmt.click();await expect(fmt).toHaveAttribute('aria-pressed','true');await expect(exam).toHaveAttribute('aria-pressed','false');await exam.click();await expect(both).toHaveAttribute('aria-pressed','true');await p.getByRole('button',{name:'FMT Seçiniz',exact:true}).click();await p.getByRole('option',{name:/Elle seçilen FMT/}).click();await expect(fmt).toHaveAttribute('aria-pressed','false');await expect(both).toHaveAttribute('aria-pressed','false');await both.click();await expect(fmt).toHaveAttribute('aria-pressed','true');await expect(exam).toHaveAttribute('aria-pressed','true');await expect(both).toHaveAttribute('aria-pressed','true');await p.screenshot({path:`test-results/v188/suggestions-${width}-${theme}.png`});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await c.close();checks.push({width,theme,derivedSelection:true});}assert.deepEqual(errors,[]);fs.writeFileSync('test-results/v188/suggestions.json',JSON.stringify(checks,null,2));console.log('4 suggestion selection scenarios passed');}finally{await browser?.close()}})().catch(e=>{console.error(e);process.exitCode=1});
