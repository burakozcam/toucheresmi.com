import './test-environment';
import test from 'node:test';
import assert from 'node:assert/strict';
import {syntheticAcademic} from './fixtures/v210-general';
import {decodeAcademic,evaluateAcademic} from '../apps/api/lib/yks-academic';
import {academicRulesSchema} from '../apps/api/lib/yks-formats';
import {previewYksMatching,persistYksMatching} from '../apps/api/src/yks-matching-stage';
import {yksStudentReport,yksReportPdf} from '../apps/api/src/yks-report';
const rules=academicRulesSchema.parse({religion:'religion',multipleMark:'wrong',ackWarnings:true,note:''});
function fixture(number='00001',name='Demo Öğrenci'){
 const sample=syntheticAcademic(),source=decodeAcademic(Buffer.from(sample.row('A',number,name)),sample.format),result=evaluateAcademic(source,sample.format,sample.key,rules);
 return {sample,source,result,student:result.students[0]};
}
const candidate={id:'legacy',schoolId:'school',name:'Demo Öğrenci',studentNo:'00001',grade:'09',branch:'A',identityHash:null,matchToken:null};
test('v211 missing/invalid numbers preserve academic metrics and reports, without an identity grant',async()=>{
 const normal=fixture().student;
 for(const no of ['','ABC','00001']){const {sample,source,result,student}=fixture(no);assert.deepEqual(student.total,normal.total);assert.deepEqual(student.issues,[]);assert.equal(result.counts.ready,1);previewYksMatching(result.students,source.rows,no==='00001'?null:[],candidate.schoolId);assert(!student.studentId);assert(['review','unavailable'].includes(student.matching!.status));
 const context:any={schoolId:'school',schoolName:'Sentetik Kurum',examName:'Sentetik',examType:'LISE_GENEL',revision:1,evaluationId:'eval',examDate:null,snapshot:result,questions:sample.key.questions,sourceRows:source.rows};assert.equal(yksStudentReport(context,1).school.count,1);for(const kind of ['cards','school','classes'] as const)assert.equal((await yksReportPdf(context,{kind})).subarray(0,5).toString(),'%PDF-');}
});
test('v211 conflicts and foreign IDs remain unlinked without changing scores or ranking eligibility',()=>{
 for(const variant of [{...candidate,name:'Başka Öğrenci'},{...candidate,studentNo:'00002'},{...candidate,schoolId:'other'}]){const {source,result,student}=fixture(),before=structuredClone(student.total);student.studentId=candidate.id;previewYksMatching(result.students,source.rows,[variant],'school');assert(!student.studentId);assert.equal(student.matching?.status,'review');assert.deepEqual(student.total,before);assert.deepEqual(student.issues,[]);}
 const {source,result,student}=fixture();previewYksMatching(result.students,source.rows,[candidate],'school');assert.equal(student.studentId,candidate.id);assert.equal(student.studentNo,'00001');
});
test('v211 failed identity SQL rolls back its savepoint and clears every ID, while recovery failure propagates',async()=>{
 const {source,result,student}=fixture();const commands:string[]=[];
 const tx={$executeRawUnsafe:async(sql:string)=>commands.push(sql),yksStudent:{findMany:async()=>[candidate],create:async()=>{throw Error('synthetic failure')}}};
 tx.yksStudent.findMany=async()=>{throw Error('synthetic query failure')};student.studentId=candidate.id;const before=structuredClone(student.total),out=await persistYksMatching(tx,result.students,source.rows,'school');assert(out.unavailable);assert.equal(out.fresh,1);assert(!student.studentId);assert.equal(student.matching?.status,'unavailable');assert.deepEqual(student.total,before);assert.deepEqual(commands,['SAVEPOINT yks_identity_stage','ROLLBACK TO SAVEPOINT yks_identity_stage','RELEASE SAVEPOINT yks_identity_stage']);
 await assert.rejects(()=>persistYksMatching({...tx,$executeRawUnsafe:async(sql:string)=>{if(sql.startsWith('ROLLBACK'))throw Error('connection lost')}},result.students,source.rows,'school'),/connection lost/);
});
test('v211 conflicts do not create profiles and successful matching preserves legacy IDs',async()=>{
 for(const existing of [[candidate],[{...candidate,name:'Başka Öğrenci'}]]){const {source,result,student}=fixture();let creates=0;const tx={$executeRawUnsafe:async()=>{},yksStudent:{findMany:async()=>existing,create:async()=>{creates++;throw Error('unexpected creation')}}};const out=await persistYksMatching(tx,result.students,source.rows,'school');assert.equal(creates,0);assert(!out.unavailable);assert.deepEqual(student.issues,[]);assert.equal(student.studentId,existing[0].name===candidate.name?candidate.id:undefined);}
});
