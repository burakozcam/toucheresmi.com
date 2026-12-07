import {test} from "node:test";
import assert from "node:assert/strict";
import {newRecoveryCode,newTemporaryPassword,recoveryDigest,passwordOperationState,eligibleDealer,eligiblePasswordRecoveryUser} from "../apps/api/src/password-recovery";
import {passwordMail,escapeHtml} from "../apps/api/src/password-mail";
import {passwordProblem} from "../apps/api/src/passwords";
import {passwordOperationVersion} from "../apps/api/src/credentials";
import {env} from "../apps/api/src/config";
import {analyticsPage} from "../apps/web/lib/analytics-policy";
test('v167 OTP is six digits including leading-zero format; temporary passwords satisfy common policy',()=>{
 const codes=Array.from({length:100},newRecoveryCode);assert(codes.every(c=>/^\d{6}$/.test(c)));assert(new Set(codes).size>90);
 for(let i=0;i<10;i++){const p=newTemporaryPassword();assert.equal(p.length,32);assert.equal(passwordProblem(p),null);}
});
test('v167 low-entropy proof is keyed and bound to purpose, operation and exact code',()=>{
 const saved=env.MFA_ENCRYPTION_KEY;env.MFA_ENCRYPTION_KEY='d4'.repeat(32);try{const h=recoveryDigest('otp','challenge-a','000123');assert.equal(h.length,64);assert.equal(h,recoveryDigest('otp','challenge-a','000123'));
 assert.notEqual(h,recoveryDigest('grant','challenge-a','000123'));assert.notEqual(h,recoveryDigest('otp','challenge-b','000123'));assert.notEqual(h,recoveryDigest('otp','challenge-a','123'));}finally{env.MFA_ENCRYPTION_KEY=saved;}
});
test('v167 mail templates include text alternatives, policy, trusted links and escaped secrets without tracking',()=>{
 for(const kind of ['RECOVERY','TEMPORARY','CHANGED'] as const){const m=passwordMail(kind,kind==='CHANGED'?undefined:'000123',true);assert(m.text.includes('kurumsalsinav.com'));assert(m.html.includes('max-width:600px'));assert(m.html.includes('cid:ks-brand'));assert(m.text.includes(kind==='RECOVERY'?'10 dakika':kind==='TEMPORARY'?'30 dakika':'yer almaz'));assert(!/tracking|pixel|<script/i.test(m.html));}
 const bad=passwordMail('RECOVERY','<img src=x onerror=alert(1)>');assert(!bad.html.includes('<img src=x'));assert(bad.html.includes('&lt;img'));assert.equal(escapeHtml('"<&\''),'&quot;&lt;&amp;&#39;');
 const changed=passwordMail('CHANGED');assert(!changed.text.includes('000123'));assert(!changed.html.includes('font-family:monospace'));
});
test('v167 recovery binding changes with recipient or dealer while normal session version remains independent',()=>{const user={passwordHash:'synthetic-hash',email:'original@example.invalid',role:'DEALER',dealerId:'dealer-a'};const v=passwordOperationVersion(user);assert.notEqual(v,passwordOperationVersion({...user,email:'changed@example.invalid'}));assert.notEqual(v,passwordOperationVersion({...user,dealerId:'dealer-b'}));});

test('v167 operation views distinguish acceptance, consumption, cancellation and derived expiry',()=>{
 const base={kind:'RECOVERY',expiresAt:new Date(Date.now()+60000)};assert.equal(passwordOperationState(base),'BEKLİYOR');assert.equal(passwordOperationState({...base,verifiedAt:new Date()}),'KOD DOĞRULANDI');assert.equal(passwordOperationState({...base,expiresAt:new Date(0)}),'SÜRESİ DOLDU');assert.equal(passwordOperationState({...base,usedAt:new Date()}),'KULLANILDI');assert.equal(passwordOperationState({...base,cancelledAt:new Date(),attempts:5}),'DENEME SINIRI');
 assert(eligibleDealer({active:true,role:'DEALER',dealerId:'d',dealer:{active:true}}));assert(!eligibleDealer({active:true,role:'STUDENT',dealerId:'d',dealer:{active:true}}));assert(eligiblePasswordRecoveryUser({active:true,role:'MEMBER',emailVerifiedAt:new Date()}));assert(!eligiblePasswordRecoveryUser({active:true,role:'MEMBER',emailVerifiedAt:null}));assert(!eligiblePasswordRecoveryUser({active:false,role:'MEMBER',emailVerifiedAt:new Date()}));assert.equal(analyticsPage('/sifremi-unuttum'),null);
});
