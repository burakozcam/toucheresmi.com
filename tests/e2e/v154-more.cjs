require('./v154-env.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {prisma}=require('../../apps/api/src/db.ts'),{portalCode,portalHash,legacyStudentKey}=require('../../apps/api/src/automatic-portals.ts');
const fixture=JSON.parse(fs.readFileSync('/tmp/ks154-fixture.json'));
async function api(path,body,method=body?'POST':'GET',token=fixture.token,expected=200){
 const response=await fetch('http://127.0.0.1:4155/api'+path,{method,headers:{Authorization:'Bearer '+token,...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},...(body?{body:body instanceof FormData?body:JSON.stringify(body)}:{})});
 const data=response.headers.get('content-type')?.includes('json')?await response.json():Buffer.from(await response.arrayBuffer());
 assert.equal(response.status,expected,path+' '+(data.error??''));return data;
}
async function publish(id){const checks=await api('/optical/results/'+id+'/checks');await api('/optical/results/'+id+'/publication',{published:true,reviewToken:checks.reviewToken,confirmWarnings:true},'PATCH');}
function txt(name='Test Ogrenci',number='15515',answers='A'.repeat(73)){return number.padStart(5,'0')+name.padEnd(20)+'8AA'+' '.repeat(9)+answers;}
(async()=>{
 const school=await prisma.school.create({data:{name:'Yil Kapsami '+crypto.randomUUID(),duplicateKey:crypto.randomUUID(),city:'İstanbul',district:'Kadıköy'}});
 async function year(value){await api('/student-portal-admin/settings',{schoolId:school.id,academicYear:value,method:'code'},'PATCH');}
 async function evaluate(source=txt(),key=fixture.exams[0].opticalKey.id,templateId=fixture.templateId){
  const form=()=>{const f=new FormData();f.set('schoolId',school.id);f.set('keyId',key);f.set('templateId',templateId);f.set('file',new Blob([source]),'qa.txt');return f;};
  const preview=await api('/optical/preview',form());
  const body=form();body.set('previewToken',preview.previewToken);body.set('confirmWarnings','true');
  const response=await fetch('http://127.0.0.1:4155/api/optical/evaluate',{method:'POST',headers:{Authorization:'Bearer '+fixture.token},body});
  const result=await response.json();assert([200,201].includes(response.status),result.error);return result;
 }
 await year('2025-2026');const old=await evaluate();await publish(old.id);
 const codes=await api('/student-portal-admin/codes',{schoolId:school.id,academicYear:'2025-2026'});
 const auth=await api('/student-portal/login',{code:codes.codes[0].code},'POST','');
 await year('2026-2027');const next=await evaluate();await publish(next.id);
 assert.notEqual(next.id,old.id);assert.equal(await prisma.studentPortal.count({where:{schoolId:school.id}}),2);
 const revision=await evaluate(txt('Test Ogrenci','15515','B'+'A'.repeat(72)));await publish(revision.id);
 const newerCodes=await api('/student-portal-admin/codes',{schoolId:school.id,academicYear:'2026-2027'});
 const newerAuth=await api('/student-portal/login',{code:newerCodes.codes[0].code},'POST','');
 const reports=await api('/student-portal/reports',undefined,'GET',newerAuth.token);
 assert.equal(reports.length,1);assert.equal(reports[0].resultId,revision.id);assert.equal((await api('/student-portal/reports',undefined,'GET',auth.token)).length,1);
 await api('/optical/results/'+revision.id+'/delete',{confirm:true});
 assert.equal((await api('/student-portal/reports',undefined,'GET',newerAuth.token)).length,0);
 assert.equal((await api('/student-portal/insights',undefined,'GET',newerAuth.token)).exams.length,0);
 console.log('PASS Academic years are isolated; revisions deduplicate; deleted reports disappear from assistant evidence');

 // Legacy records have no guessed year. Explicit selection is required and repeatable.
 const source=await prisma.opticalResult.findUniqueOrThrow({where:{id:fixture.resultIds[0]}});
 const legacy=await prisma.opticalResult.create({data:{schoolId:school.id,keyId:source.keyId,templateId:source.templateId,createdById:source.createdById,filename:'legacy-local',snapshot:source.snapshot,studentPublished:true}});
 const person=source.snapshot.data.students[0],legacyCode=portalCode();
 const legacyPortal=await prisma.studentPortal.create({data:{schoolId:school.id,academicYear:'2024-2025',studentNo:'015515',codeHash:portalHash(legacyCode),grants:{create:{resultId:legacy.id,studentId:person.id,identityKey:legacyStudentKey(person)}}}});
 await year('2024-2025');
 const body={schoolId:school.id,academicYear:'2024-2025',resultIds:[legacy.id]};
 await api('/student-portal-admin/backfill',body);assert.equal((await prisma.opticalResult.findUniqueOrThrow({where:{id:legacy.id}})).academicYear,null);
 for(let i=0;i<2;i++)await api('/student-portal-admin/backfill',{...body,confirm:true});
 assert.equal((await prisma.opticalResult.findUniqueOrThrow({where:{id:legacy.id}})).academicYear,'2024-2025');
 assert.equal(await prisma.studentPortal.count({where:{schoolId:school.id,academicYear:'2024-2025'}}),1);
 assert.equal((await prisma.studentPortal.findUniqueOrThrow({where:{id:legacyPortal.id}})).codeHash,portalHash(legacyCode));
 const legacyAuth=await api('/student-portal/login',{code:legacyCode},'POST','');
 assert.equal((await api('/student-portal/reports',undefined,'GET',legacyAuth.token)).length,1);
 await api('/student-portal-admin/students/'+legacyPortal.id,{confirm:true},'DELETE');
 await api('/student-portal/reports',undefined,'GET',legacyAuth.token,401);
 console.log('PASS Explicit historical preview/backfill is idempotent, preserves an existing code and normalizes leading zeros');

 // Existing saved LGS reference is evaluated with an actual six-lesson TXT.
 const key=fixture.exams[2].opticalKey.id;
 const template=await prisma.opticalTemplate.create({data:{name:'QA154 six lessons '+crypto.randomUUID(),originalFmt:'local',layout:{lineLength:43,fields:{id:{start:1,length:5},name:{start:6,length:20},grade:{start:26,length:1},branch:{start:27,length:1},booklet:{start:28,length:1}},lessons:['TÜRKÇE','MATEMATİK','FEN','SOSYAL','DİN','İNGİLİZCE'].map((name,i)=>({name,start:38+i,length:1}))}}});
 await year('2026-2027');const lgs=await evaluate(txt('Lgs Ogrenci','15517','AAAAAA'),key,template.id);await publish(lgs.id);
 assert(Math.abs(lgs.summary[0].score-220.408573)<1e-8);
 const lgsCodes=await api('/student-portal-admin/codes',{schoolId:school.id,academicYear:'2026-2027'});
 const lgsLogin=await api('/student-portal/login',{code:lgsCodes.codes.find(c=>c.studentNo==='15517').code},'POST','');
 const lgsReports=await api('/student-portal/reports',undefined,'GET',lgsLogin.token);
 const pdf=await api('/student-portal/pdf',{grantId:lgsReports[0].grantId},'POST',lgsLogin.token);
 const text=(await require('../../apps/api/lib/pdf-text.cjs').readPdfText(pdf)).flat().map(v=>v.text).join(' ');
 assert.match(text,/220[.,]409/);
 await prisma.schoolResultYear.update({where:{schoolId_academicYear:{schoolId:school.id,academicYear:'2026-2027'}},data:{games:['snake']}});
 await api('/student-portal/games?game=bird',undefined,'GET',lgsLogin.token,403);
 assert.deepEqual((await api('/student-portal/games',undefined,'GET',lgsLogin.token)).games,['snake']);
 console.log('PASS Saved reference profile evaluates to expected score, PDF agrees and game API enforces permission');
})().catch(e=>{console.error(e.stack);process.exitCode=1;}).finally(()=>prisma.$disconnect());
