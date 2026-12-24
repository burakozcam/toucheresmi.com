import './test-environment';
import test from 'node:test';
import assert from 'node:assert/strict';
import {env} from '../apps/api/src/config';
import {portalHash} from '../apps/api/src/automatic-portals';
import {sealPortalCode,openPortalCode} from '../apps/api/src/portal-code-vault';

test('v212 codes round-trip only within their institution, year, exact student number and current hash',()=>{
 const before=env.MFA_ENCRYPTION_KEY;env.MFA_ENCRYPTION_KEY='ad'.repeat(32);
 try{
  const code='A'.repeat(24);assert.equal(code.length,24);
  const scope={schoolId:'synthetic-school',academicYear:'2026-2027',studentNo:'00001'},codeCiphertext=sealPortalCode(code,scope),portal={...scope,codeCiphertext,codeHash:portalHash(code)};
  assert(!codeCiphertext.includes(code));assert.equal(openPortalCode(portal),code);
  assert.notEqual(sealPortalCode(code,scope),codeCiphertext);
  for(const change of [{schoolId:'another-school'},{academicYear:'2027-2028'},{studentNo:'1'},{codeHash:'f'.repeat(64)},{codeCiphertext:'v1.'+Buffer.alloc(52).toString('base64url')}])assert.throws(()=>openPortalCode({...portal,...change}));
  assert.equal(openPortalCode({...portal,codeCiphertext:null}),null);assert.equal(openPortalCode({...portal,codeHash:null}),null);
 }finally{env.MFA_ENCRYPTION_KEY=before}
});
test('v212 code vault fails closed when encryption is not configured; no code rotation fallback',()=>{
 const before=env.MFA_ENCRYPTION_KEY;env.MFA_ENCRYPTION_KEY=undefined;
 try{assert.throws(()=>sealPortalCode('A'.repeat(24),{schoolId:'synthetic',academicYear:'2026-2027',studentNo:'00001'}),e=>(e as any).code==='CODE_VAULT_UNCONFIGURED')}finally{env.MFA_ENCRYPTION_KEY=before}
});
