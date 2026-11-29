require('./v154-env.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const {prisma}=require('../../apps/api/src/db.ts'),{app}=require('../../apps/api/src/server.ts');
const {issueSession}=require('../../apps/api/src/auth-sessions.ts');
const {calculate500,applyLgsProfile}=require('../../apps/api/lib/score-adjustment.ts');
const {portalCode,portalHash}=require('../../apps/api/src/automatic-portals.ts');
const checks=[];
let server;
const pass=name=>{checks.push(name);console.log('PASS',name);};
function txt(name='Test Ogrenci',number='15515',answers='A'.repeat(73)){
 return number.padStart(5,'0')+name.padEnd(20)+'8'+'A'+'A'+' '.repeat(9)+answers;
}
(async()=>{
 server=app.listen(4155,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const root='http://127.0.0.1:4155',suffix=crypto.randomBytes(3).toString('hex');
 const user=await prisma.user.create({data:{email:'qa154-'+suffix+'@example.test',firstName:'Test',lastName:'Yonetici',passwordHash:'local-test-only',role:'SUPER_ADMIN',twoFactorEnabled:true}});
 const token=(await issueSession(user,undefined,{mfaVerifiedAt:new Date()})).token;
 async function request(path,body,method=body?'POST':'GET',auth=token,expected=200){
  const r=await fetch(root+'/api'+path,{method,headers:{...(auth?{Authorization:'Bearer '+auth}:{}),...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},...(body?{body:body instanceof FormData?body:JSON.stringify(body)}:{})});
  if(r.status!==expected){const error=await r.json();throw Error(path+' HTTP '+r.status+' '+(error.error??''));}
  return r.headers.get('content-type')?.includes('json')?r.json():Buffer.from(await r.arrayBuffer());
 }
 async function publish(id,published=true){
  const checks=published?await request('/optical/results/'+id+'/checks'):{};
  return request('/optical/results/'+id+'/publication',{published,reviewToken:checks.reviewToken,confirmWarnings:true},'PATCH');
 }
 const publisher=await prisma.publisher.create({data:{name:'QA154 '+suffix,normalizedName:'qa154-'+suffix}});
 const schools=[];
 for(const name of ['GPT Ortaokulu','Diger Ortaokul'])schools.push(await prisma.school.create({data:{name:name+' '+suffix,city:'İstanbul',district:'Kadıköy',duplicateKey:crypto.randomUUID()}}));
 for(const school of schools)await request('/student-portal-admin/settings',{schoolId:school.id,academicYear:'2026-2027',method:'code'},'PATCH');
 const questions=Array.from({length:73},(_,i)=>({lesson:'MATEMATİK',number:i+1,answer:'A',positions:{A:i+1},weight:null}));
 const scored=calculate500(questions);
 const exams=[];
 for(let i=0;i<3;i++){
  const p=await prisma.publishedAnswerKey.create({data:{publisherId:publisher.id,examName:'Deneme '+(i+1)+' '+suffix,grade:8,createdByUserId:user.id,published:true,showInEvaluation:true,opticalKey:{create:{name:'QA154-'+suffix+'-'+i,questions:scored,penalty:3}},files:{create:{category:'ANSWER_KEY',originalFileName:'qa.pdf',storedFileName:'qa.pdf',mimeType:'application/pdf',size:1,storagePath:'/tmp/qa154.pdf'}}},include:{opticalKey:true}});
  exams.push(p);
 }
 const template=await prisma.opticalTemplate.create({data:{name:'QA154 FMT '+suffix,originalFmt:'QA154 local fixture',layout:{lineLength:110,fields:{id:{start:1,length:5},name:{start:6,length:20},grade:{start:26,length:1},branch:{start:27,length:1},booklet:{start:28,length:1}},lessons:[{name:'MATEMATİK',start:38,length:73}]}}});
 const resultIds=[];
 async function evaluate(school,key,source=txt()){
  const form=()=>{const f=new FormData();f.set('schoolId',school.id);f.set('keyId',key.opticalKey.id);f.set('templateId',template.id);f.set('file',new Blob([source],{type:'text/plain'}),'qa.txt');return f;};
  const preview=await request('/optical/preview',form());
  const before=await prisma.studentPortal.count({where:{schoolId:school.id}});
  const f=form();f.set('previewToken',preview.previewToken);f.set('confirmWarnings','true');
  const response=await fetch(root+'/api/optical/evaluate',{method:'POST',headers:{Authorization:'Bearer '+token},body:f});
  const result=await response.json();assert([200,201].includes(response.status),result.error);
  return {result,before};
 }
 const usersBefore=await prisma.user.count();
 assert.equal(await prisma.studentPortal.count({where:{schoolId:schools[0].id}}),0);
 for(const exam of exams.slice(0,2)){
  const {result}=await evaluate(schools[0],exam);
  resultIds.push(result.id);assert.equal(result.summary[0].score,500);
  await publish(result.id,true);
 }
 assert.equal(await prisma.studentPortal.count({where:{schoolId:schools[0].id}}),1);
 assert.equal(await prisma.user.count(),usersBefore);
 pass('Two normal TXT evaluations create one portal, two grants and no student account');
 const portal=await prisma.studentPortal.findFirstOrThrow({where:{schoolId:schools[0].id}});
 assert.equal(portal.codeHash,null);
 const firstCodes=await request('/student-portal-admin/codes',{schoolId:schools[0].id,academicYear:'2026-2027'});
 assert.equal(firstCodes.created,1);
 const code=firstCodes.codes[0].code;
 assert.equal((await request('/student-portal-admin/codes',{schoolId:schools[0].id,academicYear:'2026-2027'})).created,0);
 const login=await request('/student-portal/login',{code},'POST','');
 const reports=await request('/student-portal/reports',undefined,'GET',login.token);assert.equal(reports.length,2);
 const pdf=await request('/student-portal/pdf',{grantId:reports[0].grantId},'POST',login.token);assert(pdf.subarray(0,5).equals(Buffer.from('%PDF-')));
 const pdfText=(await require('../../apps/api/lib/pdf-text.cjs').readPdfText(pdf)).flat().map(x=>x.text).join(' ');
 assert.match(pdfText,/500(?:[.,]0+)?/);assert.equal(reports[0].report.summary[0].score,500);
 const answer=await request('/student-portal/assistant',{message:'Son sınavdan kaç aldım?'},'POST',login.token);assert.match(answer.text,/500/);
 pass('Stable bulk-generated code opens two private reports, assistant and a PDF containing 500');
 const repeated=await evaluate(schools[0],exams[0]);assert(repeated.result.reused);
 assert.equal(await prisma.studentPortal.count({where:{schoolId:schools[0].id}}),1);
 assert.equal((await request('/student-portal/reports',undefined,'GET',login.token)).length,2);
 const savedPortal=await prisma.studentPortal.findUniqueOrThrow({where:{id:portal.id}});assert.equal(savedPortal.codeHash,portalHash(code));
 pass('Repeated normal evaluation and repeated code generation preserve portal and working code');
 const {result:otherResult}=await evaluate(schools[1],exams[0]);await publish(otherResult.id,true);
 const otherCodes=await request('/student-portal-admin/codes',{schoolId:schools[1].id,academicYear:'2026-2027'});
 const otherLogin=await request('/student-portal/login',{code:otherCodes.codes[0].code},'POST','');
 assert.equal((await request('/student-portal/reports',undefined,'GET',otherLogin.token)).length,1);
 await request('/student-portal/pdf',{grantId:reports[0].grantId},'POST',otherLogin.token,404);
 const {result:conflict}=await evaluate(schools[0],exams[2],txt('Baska Cocuk')+'\n'+txt('Diger Ogrenci','15516'));
 assert(conflict.portalStatus.warnings.some(w=>w.includes('15515')));
 assert.equal(await prisma.studentPortal.count({where:{schoolId:schools[0].id}}),2);
 assert.equal(await prisma.portalMatchIssue.count({where:{resultId:conflict.id}}),1);
 pass('Same number stays isolated across institutions; identity conflict affects only its own student');
 const renewed=await request('/student-portal-admin/students/'+portal.id+'/rotate',{confirm:true});
 await request('/student-portal/reports',undefined,'GET',login.token,401);
 await request('/student-portal/login',{code},'POST','',404);
 const fresh=await request('/student-portal/login',{code:renewed.code},'POST','');
 await publish(resultIds[0],false);
 assert.equal((await request('/student-portal/reports',undefined,'GET',fresh.token)).length,1);
 await publish(resultIds[0],true);
 await request('/student-portal-admin/settings',{schoolId:schools[0].id,academicYear:'2026-2027',method:'number'},'PATCH');
 await request('/student-portal/reports',undefined,'GET',fresh.token,401);
 const summary=await request('/student-portal/lookup-number',{city:'İstanbul',district:'Kadıköy',schoolId:schools[0].id,studentNo:'015515'},'POST','');
 assert.equal(summary.results.length,2);assert.equal(summary.token,undefined);
 await request('/student-portal-admin/settings',{schoolId:schools[0].id,academicYear:'2026-2027',method:'code'},'PATCH');
 await request('/student-portal/lookup-number',{city:'İstanbul',district:'Kadıköy',schoolId:schools[0].id,studentNo:'15515'},'POST','',403);
 await request('/student-portal-admin/years/close',{schoolId:schools[1].id,academicYear:'2026-2027',confirm:true});
 await request('/student-portal/reports',undefined,'GET',otherLogin.token,401);
 await request('/student-portal/login',{code:otherCodes.codes[0].code},'POST','',401);
 assert(await prisma.opticalResult.findUnique({where:{id:otherResult.id}}));
 pass('Rotation invalidates code/session; number mode issues summaries only; year closure revokes access and preserves records');
 const lgs=applyLgsProfile(['TÜRKÇE','MATEMATİK','FEN','SOSYAL','DİN','İNGİLİZCE'].map(lesson=>({lesson,number:1,answer:'A',weight:null,positions:{A:1}})));
 const input=await request('/optical/keys/'+exams[2].opticalKey.id);
 await request('/optical/keys/'+exams[2].opticalKey.id,{questions:lgs,penalty:3,confirmImport:true,expectedFingerprint:input.fingerprint,reason:'QA LGS reference verification',confirmation:'ONAYLA'},'PATCH');
 const stored=await request('/optical/keys/'+exams[2].opticalKey.id);assert.equal(stored.questions[0].weight,4.112247);assert.equal(stored.questions[0].scoreBase,203.05256);
 fs.mkdirSync('test-results/v154',{recursive:true});fs.writeFileSync('test-results/v154/http.json',JSON.stringify({checks},null,2));
 fs.writeFileSync('/tmp/ks154-fixture.json',JSON.stringify({token,schoolId:schools[0].id,schools,exams,templateId:template.id,resultIds,portalId:portal.id,suffix}),{mode:0o600});
 pass('Reference LGS coefficients persist through existing key edit and reload');
 if(process.argv.includes('--serve'))console.log('Local v154 API ready on 4155');
 else server.close();
})().catch(e=>{console.error(e.stack);process.exitCode=1;server?.close();}).finally(()=>{if(!process.argv.includes('--serve'))prisma.$disconnect();});
