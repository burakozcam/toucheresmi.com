import {test} from 'node:test';
import assert from 'node:assert/strict';
import {institutionSignInAddress,institutionSignInLocal} from '../apps/api/lib/institution-login';
import {googleAuthAllowed,googleAuthPolicy} from '../apps/api/src/google-auth-policy';

test('v177 institutional local input and full pasted identifier use the same canonical address',()=>{
 for(const value of ['adasinav',' AdaSinav ','ADASINAV@KURUMSALSINAV.COM','  adasinav@kurumsalsinav.com  '])assert.equal(institutionSignInAddress(value),'adasinav@kurumsalsinav.com');
 assert.equal(institutionSignInLocal(' ADA.SINAV@KURUMSALSINAV.COM '),'ADA.SINAV');
 assert.equal(institutionSignInAddress('a.b_c-d'),'a.b_c-d@kurumsalsinav.com');
});
test('v177 sign-in never transliterates malformed identifiers or strips an unexpected domain',()=>{
 for(const value of ['','@kurumsalsinav.com','a..b','-adasinav','adasinav-','ada sinav','adı','ada@kurumsalsinav.com@kurumsalsinav.com','ada@ kurumsalsinav.com','ada@','a'.repeat(65)])assert.equal(institutionSignInAddress(value),null,value);
 assert.equal(institutionSignInLocal('ada@another.invalid'),'ada@another.invalid');
 assert.equal(institutionSignInAddress('Ada@Another.Invalid'),'ada@another.invalid');
 assert.equal(institutionSignInAddress('Ada+Eski@kurumsalsinav.com'),'ada+eski@kurumsalsinav.com');
 assert.equal(institutionSignInAddress('ada..eski@kurumsalsinav.com'),null);
 assert.equal(institutionSignInAddress('ada@kurumsalsinav.com.evil.invalid'),'ada@kurumsalsinav.com.evil.invalid');
 assert.notEqual(institutionSignInAddress('ada@another.invalid'),'ada@kurumsalsinav.com');
});
test('v177 Google methods stay disabled without provider configuration for all roles, inactive users and crafted roles',()=>{
 assert.equal(Object.isFrozen(googleAuthPolicy),true);assert.equal(Object.isFrozen(googleAuthPolicy.roles),true);
 for(const role of Object.keys(googleAuthPolicy.roles) as (keyof typeof googleAuthPolicy.roles)[]){assert(Object.isFrozen(googleAuthPolicy.roles[role]));for(const intent of ['registration','link','signIn'] as const)for(const active of [true,false])assert.equal(googleAuthAllowed(intent,{role,active}),false);}
 for(const intent of ['registration','link','signIn'] as const){assert.equal(googleAuthAllowed(intent),false);assert.equal(googleAuthAllowed(intent,{role:'ADMIN' as any,active:true}),false);}
});
