require('./v158-env.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {prisma}=require('../../apps/api/dist/src/db.js'),{readPdfText}=require('../../apps/api/lib/pdf-text.cjs');
const f=JSON.parse(fs.readFileSync('/tmp/ks158-fixture.json')),api='http://127.0.0.1:4159/api',out='test-results/v158';
fs.mkdirSync(out,{recursive:true});const checks=[],pass=(name,data)=>{checks.push({name,...data});console.log('PASS',name)};
async function req(path,body,token=f.token,method=body?'POST':'GET'){
 const r=await fetch(api+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},...(body?{body:body instanceof FormData?body:JSON.stringify(body)}:{})}),data=r.headers.get('content-type')?.includes('json')?await r.json():Buffer.from(await r.arrayBuffer());return{status:r.status,data};
}
const visible=(id,flags)=>req('/admin/answer-keys/'+id+'/visibility',{...flags,confirm:true},f.token,'PATCH');
(async()=>{
 // Re-run the exact old multipart shape on six real local records.
 const legacy=[];
 for(const exam of f.exams){const form=new FormData();for(const [key,value]of Object.entries({publisherId:exam.publisherId,grade:exam.grade,examName:exam.examName,published:true,showInEvaluation:exam.showInEvaluation,penalty:exam.opticalKey.penalty,publishedAt:exam.publishedAt.slice(0,10),confirmPublication:true}))form.set(key,String(value));legacy.push((await req('/admin/answer-keys/'+exam.id,form,f.token,'PATCH')).status);}
 pass('Old six-record multipart publication replay completed locally; no claim about the historical live cause',{statuses:legacy});
 for(const [i,exam]of f.exams.entries())await visible(exam.id,{published:i===1,showInEvaluation:i===1});
 const before=await prisma.publishedAnswerKey.findMany({where:{id:{in:f.exams.map(e=>e.id)}},include:{opticalKey:true,files:true}});
 // Current values differ from the UI's cached metadata; only visibility may change.
 const target=f.exams[5],newName=target.examName+' Güncel';await prisma.publishedAnswerKey.update({where:{id:target.id},data:{examName:newName,grade:7}});await prisma.opticalKey.update({where:{id:target.opticalKey.id},data:{penalty:4}});
 const statuses=[];for(const id of [f.exams[0].id,f.invalid.id,f.exams[1].id,'missing-qa158',...f.exams.slice(2).map(e=>e.id)])statuses.push(await visible(id,{showInEvaluation:true}));
 assert.equal(statuses.filter(r=>r.data.status==='updated').length,5);assert.equal(statuses.filter(r=>r.data.status==='unchanged').length,1);assert.deepEqual(statuses.filter(r=>r.status!==200).map(r=>r.status),[422,404]);
 const after=await prisma.publishedAnswerKey.findMany({where:{id:{in:f.exams.map(e=>e.id)}},include:{opticalKey:true,files:true}});
 for(const row of after){const original=before.find(b=>b.id===row.id);assert.equal(row.published,original.published);assert.equal(row.publisherId,original.publisherId);assert.deepEqual(row.files,original.files);assert.deepEqual(row.opticalKey.questions,original.opticalKey.questions);assert.equal(row.opticalKey.penalty,row.id===target.id?4:original.opticalKey.penalty);assert.equal(row.examName,row.id===target.id?newName:original.examName);}
 const choices=(await req('/optical/evaluation-exams')).data;for(const exam of f.exams)assert(choices.some(e=>e.publicationId===exam.id));
 for(const exam of f.exams)assert.equal((await visible(exam.id,{showInEvaluation:true})).data.status,'unchanged');
 assert.equal(await prisma.publishedAnswerKey.count({where:{id:{in:f.exams.map(e=>e.id)}}}),6);
 pass('Bulk visibility: 5 updated, 1 already visible, 2 isolated failures; public flag and current metadata preserved; six choices persist without duplicates');
 const unauth=await req('/admin/answer-keys/'+target.id+'/visibility',{showInEvaluation:true,confirm:true},f.accountToken,'PATCH');assert.equal(unauth.status,403);
 pass('Student account cannot mutate exam visibility');
 const lookup={city:'İstanbul',district:'Kadıköy',schoolId:f.school.id,studentNo:'00123'};
 const number=await req('/student-portal/lookup-number',lookup,'');assert.equal(number.status,200);assert.equal(number.data.token,undefined);assert.equal(number.data.results.length,4);assert(number.data.results.every(r=>!r.report&&!r.summary.lessons));assert(number.data.results.every(r=>r.date));assert(number.data.announcements.some(a=>a.id===f.announcement.id));
 pass('Number lookup returns four published nondeleted summaries and scoped announcements, with dates and no personal token');
 for(const scope of [{schoolId:f.school.id,studentNo:'456'},{schoolId:f.otherSchool.id,studentNo:'123'},{schoolId:f.school.id,studentNo:'123',academicYear:'2025-2026'}])assert.equal((await req('/student-portal/login',{code:f.code,...scope},'')).status,403);
 const login=await req('/student-portal/login',{code:f.code,schoolId:f.school.id,studentNo:'00123',academicYear:'2026-2027'},'');assert.equal(login.status,200);const token=login.data.token;
 assert.equal((await req('/student-portal/login',{code:f.wrongCode,schoolId:f.school.id,studentNo:'123'},'')).status,403);
 pass('Scoped code upgrade rejects another student, school or year; canonical student number succeeds while number sharing stays enabled');
 const reports=await req('/student-portal/reports',undefined,token);assert.equal(reports.status,200);assert.equal(reports.data.length,4);assert(reports.data.every(r=>r.report.data.students.length===1&&r.report.data.students[0].id==='00123'));assert(!JSON.stringify(reports.data).includes('Diğer Öğrenci'));assert.equal(reports.data.find(r=>r.resultId===f.results[2].id).report.summary[0].score,null);
 const privateReply=await req('/student-portal/assistant',{message:'Son sınavımı göster'},token);assert.equal(privateReply.status,200);assert.match(privateReply.data.text,/net.*puan/);assert.equal(privateReply.data.actions[0].id,reports.data.find(r=>r.resultId===f.results[0].id).grantId);
 const compare=await req('/student-portal/assistant',{message:'Önceki sınavla karşılaştır'},token),follow=await req('/student-portal/assistant',{message:'Peki matematikte?',context:compare.data.context},token);assert.equal(follow.data.context.intent,'compare');assert.equal(follow.data.context.lesson,'MATEMATİK');assert.equal(follow.data.table.length,3);
 const foreignContext=await req('/student-portal/assistant',{message:'Son sınavımı göster',context:{examId:f.wrongPortal.id}},token);assert.equal(foreignContext.status,404);
 const pdf=await req('/student-portal/pdf',{grantId:reports.data[0].grantId,templateId:'detailed-card'},token);assert.equal(pdf.status,200);assert.equal(pdf.data.subarray(0,4).toString(),'%PDF');const text=(await readPdfText(pdf.data)).flat().map(v=>v.text).join(' ');assert(!text.includes('Diğer Öğrenci'));fs.writeFileSync(out+'/student-report.pdf',pdf.data);
 assert.equal((await req('/student-portal/pdf',{grantId:'foreign'},token)).status,404);
 pass('Private reports, null scores, assistant context and real PDF stay within the published student grant; foreign contexts and PDFs rejected');
 await prisma.opticalResult.update({where:{id:f.results[0].id},data:{studentPublished:false}});const revoked=await req('/student-portal/reports',undefined,token);assert.equal(revoked.data.length,3);const unavailable=await req('/student-portal/pdf',{grantId:reports.data[0].grantId},token);assert.equal(unavailable.status,404);await prisma.opticalResult.update({where:{id:f.results[0].id},data:{studentPublished:true}});
 pass('Unpublishing removes the result and PDF authorization on the next request');
 await prisma.school.update({where:{id:f.school.id},data:{publicNumberLookup:false}});assert.equal((await req('/student-portal/lookup-number',lookup,'')).status,403);assert.equal((await req('/student-portal/login',{code:f.code},'')).status,200);await prisma.school.update({where:{id:f.school.id},data:{publicNumberLookup:true}});
 await prisma.schoolResultYear.update({where:{schoolId_academicYear:{schoolId:f.school.id,academicYear:'2026-2027'}},data:{closedAt:new Date()}});assert.equal((await req('/student-portal/reports',undefined,token)).status,401);assert.equal((await req('/student-portal/login',{code:f.code},'')).status,401);const closed=await req('/student-portal/lookup-number',lookup,'');assert.equal(closed.status,404);await prisma.schoolResultYear.update({where:{schoolId_academicYear:{schoolId:f.school.id,academicYear:'2026-2027'}},data:{closedAt:null}});
 const emptyLogin=await req('/student-portal/login',{code:f.otherCode},''),empty=await req('/student-portal/assistant',{message:'Son sınavımı göster'},emptyLogin.data.token);assert.match(empty.data.text,/verisi yok/);
 pass('Code-only sharing mode and closed academic year remain enforced; empty assistant response invents no result');
 const account=await req('/my-results',undefined,f.accountToken);assert.equal(account.status,200);assert.equal(account.data.length,4);assert(account.data.every(r=>r.summary.id==='00123'));const detail=await req('/my-results/'+account.data[0].id,undefined,f.accountToken);assert(detail.data.outcomes.length);assert.equal((await req('/my-results/'+account.data[0].id+'/pdf',undefined,f.accountToken)).status,200);
 pass('Existing account result list, own detail, outcomes and PDF remain available');
 fs.writeFileSync(out+'/http.json',JSON.stringify({checks},null,2));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>prisma.$disconnect());
