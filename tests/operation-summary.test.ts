import test from 'node:test';
import assert from 'node:assert/strict';
import {operationCounts} from '../apps/api/lib/operation-summary';
test('upload summary keeps academic readiness independent from missing numbers, review links and codes',()=>{
 const rows=[{name:'Ada Bir',studentNo:'0001',linkAuthority:{status:'LINKED'}},{name:'Can Iki',studentNo:'',linkAuthority:{status:'REVIEW'}},{name:'Can Iki',studentNo:'0002',linkAuthority:{status:'REVIEW'}},{name:'Can Iki',studentNo:'0002',linkAuthority:{status:'REVIEW'}},{held:true,issues:[],studentNo:'0003'},{issues:['booklet'],studentNo:'0004'}],before=structuredClone(rows);
 const counts=operationCounts({kind:'YKS',snapshot:{sourceRows:6},rows,newProfiles:1,missingCodes:1});
 assert.equal(counts.readyCards,4);assert.equal(counts.pendingIdentity,3);assert.equal(counts.academicErrors,1);assert.equal(counts.held,1);assert.equal(counts.missingNumber,1);assert.equal(counts.duplicateSuspects,1);assert.equal(counts.matchedExisting,0);assert.deepEqual(rows,before);
 const legacy=operationCounts({kind:'LGS',snapshot:{uploadReview:{acceptedRecords:6,rejectedRecords:2}},rows,newProfiles:null,missingCodes:0});assert.equal(legacy.read,8);assert.equal(legacy.academicErrors,3);assert.equal(legacy.newProfiles,null);assert.equal(legacy.matchedExisting,null);
});
