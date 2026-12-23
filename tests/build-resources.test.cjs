'use strict';const {test}=require('node:test'),assert=require('node:assert/strict');
const {snapshot,policy,admission,diagnosis}=require('../scripts/build-resources.cjs');
test('build NPROC gate leaves a reserve and never interprets unknown visibility as zero',()=>{
 const limits=policy({});assert.deepEqual(limits,{nproc:250,reserve:50,budget:48});admission({threads:79},limits);admission({threads:152},limits);assert.throws(()=>admission({threads:153},limits),/NPROC/);assert.throws(()=>admission({threads:162},limits),/NPROC/);admission({threads:null},limits);assert.throws(()=>admission({threads:0},{nproc:20,reserve:10,budget:10}));for(const value of ['0','-1','NaN','Infinity','1e4','1000001'])assert.throws(()=>policy({KS_BUILD_NPROC_LIMIT:value}));
});
test('resource diagnosis contains only numeric observations and no environment secrets',()=>{const value=snapshot();assert(value.threads===null||value.threads>=value.processes);assert(value.hostAvailableMemory>0);const sentinel='synthetic-must-not-be-logged';process.env.KS_TEST_PRIVATE_SENTINEL=sentinel;try{assert(!diagnosis().includes(sentinel));}finally{delete process.env.KS_TEST_PRIVATE_SENTINEL;}});
