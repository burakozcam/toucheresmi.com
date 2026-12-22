'use strict';
require('./v210-continuation-env.cjs');
const fs=require('fs'),assert=require('assert/strict'),jwt=require('jsonwebtoken'),{prisma}=require('../../apps/api/src/db.ts');
const fixture=JSON.parse(fs.readFileSync('test-results/v210-continuation/postgres-browser-session.json'));
const before=process.argv.includes('--observe-before');
async function read(path,token=fixture.tokens.student){const r=await fetch('http://127.0.0.1:4214/api/student-yks'+path,{headers:{Authorization:'Bearer '+token}});return {status:r.status,body:await r.json()};}
(async()=>{
 const portal=await prisma.studentPortal.findUniqueOrThrow({where:{id:fixture.portalId},include:{enrollment:true}});
 assert(portal.enrollment);assert.equal(portal.schoolId,portal.enrollment.schoolId);
 // The original fixture's normal 20-minute code session has expired during
 // the full release run. Issue the same bounded synthetic proof for this check.
 const portalToken=jwt.sign({purpose:'STUDENT_PORTAL',version:portal.version},process.env.JWT_SECRET,{subject:portal.id,expiresIn:'20m',algorithm:'HS256'});
 const other=await prisma.user.findUniqueOrThrow({where:{id:jwt.decode(fixture.tokens.foreign).sub}});assert(other.email.endsWith('@example.invalid'));assert.notEqual(other.schoolId,portal.schoolId);
 const initial=await read('/results');assert.equal(initial.status,200);assert(initial.body.items.length>0);
 let mismatchList,mismatchReport,code;
 try{
  await prisma.studentEnrollment.update({where:{id:portal.enrollmentId},data:{schoolId:other.schoolId}});
  mismatchList=await read('/results');mismatchReport=await read('/results/'+fixture.grantId);
  assert.equal(mismatchList.status,200);assert.equal(mismatchList.body.items.length>0,before);assert.equal(mismatchReport.status,before?200:404);
  if(!before){code=await read('/results',portalToken);assert.equal(code.status,200);assert(code.body.items.length>0);}
 }finally{await prisma.studentEnrollment.update({where:{id:portal.enrollmentId},data:{schoolId:portal.schoolId}});}
 const restored=await read('/results');assert.equal(restored.status,200);assert.equal(restored.body.items.length,initial.body.items.length);
 const latestGeneral=initial.body.items.filter(v=>v.examType==='LISE_GENEL').sort((a,b)=>b.date.localeCompare(a.date))[0];assert(latestGeneral);
 const pdf=await fetch('http://127.0.0.1:4214/api/student-yks/results/'+latestGeneral.id+'/pdf',{headers:{Authorization:'Bearer '+fixture.tokens.student}});assert.equal(pdf.status,200);const bytes=Buffer.from(await pdf.arrayBuffer());assert.equal(bytes.subarray(0,4).toString(),'%PDF');if(!before)fs.writeFileSync('test-results/v210-continuation/student-history-postgres.pdf',bytes);
 fs.writeFileSync('test-results/v210-continuation/legacy-enrollment-'+(before?'before':'accepted')+'.json',JSON.stringify({syntheticOnly:true,legacyCrossSchoolEnrollmentCanExist:true,mismatchedAccountListRows:mismatchList.body.items.length,mismatchedAccountReportStatus:mismatchReport.status,validCodeUnaffected:!before&&code.body.items.length>0,restoredAccountRows:restored.body.items.length,pdfStatus:pdf.status},null,2));
 console.log(before?'Legacy enrollment institution mismatch reproduced in isolated fixture':'Legacy enrollment mismatch denied; valid code and restored account/PDF preserved');
})().catch(e=>{console.error(e.name+': '+e.message);process.exitCode=1}).finally(()=>prisma.$disconnect());
