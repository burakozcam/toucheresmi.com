import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import jwt from 'jsonwebtoken';
import {passwordIssue,passwordMinimum,passwordStrength} from '../apps/api/lib/password-policy';
import {newPasswordSchema,normalPasswordSchema,rolePasswordProblem} from '../apps/api/src/passwords';
import PasswordField from '../apps/web/app/password-field';
import {corporateMail} from '../apps/api/src/mail-template';
import {retentionDays,expiredAudit} from '../apps/api/src/audit-retention';
import {MARKETING_ACTION,marketingChoice,unsubscribeToken,unsubscribeClaims,unsubscribeLink,readEmailPreference,marketingMail} from '../apps/api/src/email-preferences';
import {env} from '../apps/api/src/config';

test('v173 normal 6-character policy preserves the strong admin policy and rejects predictable passwords',()=>{
 assert(normalPasswordSchema.safeParse('Kaya!7').success);assert(!newPasswordSchema.safeParse('Kaya!7').success);
 for(const role of ['STUDENT','PARENT','MEMBER','DEALER'])assert.equal(rolePasswordProblem('Kaya!7',role),null);
 for(const role of ['SUPER_ADMIN','SCHOOL_ADMIN']){assert.equal(passwordMinimum(role),role==='SUPER_ADMIN'?15:8);assert(rolePasswordProblem('Kaya!7',role));}
 for(const value of ['123456','123123','qwerty','Şifre123!','abcabcabc','aaaaaa','    ab','password123456789'])assert(passwordIssue(value),value);
 assert(passwordIssue('Kaya!',6));assert(passwordIssue('a'.repeat(129)));assert.equal(passwordIssue('farklı uzun kelimeler kullanabilirim 2026'),null);
 assert.equal(passwordStrength('123456').level,0);assert.equal(passwordStrength('Kaya!7').level,1);assert.equal(passwordStrength('Güçlü farklı kelimeler! 2026').level,2);
});
test('v173 password field exposes the same accessible policy and strength for normal and admin accounts',()=>{
 const normal=renderToStaticMarkup(React.createElement(PasswordField,{name:'password',newPassword:true,value:'Kaya!7'}));
 const admin=renderToStaticMarkup(React.createElement(PasswordField,{name:'password',newPassword:true,policyRole:'SUPER_ADMIN',value:'Kaya!7'}));
 assert.match(normal,/minLength="6"/);assert.match(admin,/minLength="15"/);assert.match(normal,/Az güvenli/);assert.match(admin,/Güvenli değil/);assert(!normal.includes('<script'));
});
test('v173 unsubscribe tokens are scoped, signed, expiring and stay in a URL fragment',()=>{
 const user={id:'synthetic-member-id',email:'private@example.invalid'},token=unsubscribeToken(user),claims=unsubscribeClaims(token),link=new URL(unsubscribeLink(user));
 assert.equal(claims.userId,user.id);assert(!JSON.stringify(jwt.decode(token)).includes(user.email));assert.equal(link.search,'');assert(link.hash.length>30);
 assert.throws(()=>unsubscribeClaims(token.slice(0,-5)+'wrong'));
 const expired=jwt.sign({purpose:'EMAIL_MARKETING_UNSUBSCRIBE',address:'a'},env.JWT_SECRET,{subject:user.id,issuer:'kurumsalsinav',audience:'marketing-unsubscribe',expiresIn:-1});assert.throws(()=>unsubscribeClaims(expired));
 const account=jwt.sign({role:'MEMBER'},env.JWT_SECRET,{subject:user.id});assert.throws(()=>unsubscribeClaims(account));
});
test('v173 absent, malformed or revoked marketing consent defaults to no permission; opt-in needs adult declaration',async()=>{
 for(const summary of [null,'broken','{}','{"enabled":false}'])assert.equal((await readEmailPreference({auditLog:{findFirst:async()=>summary===null?null:{summary,createdAt:new Date()}}},'id')).enabled,false);
 assert.deepEqual(marketingChoice.parse({}),{marketingOptIn:false,adultConfirmed:false});assert(!marketingChoice.safeParse({marketingOptIn:true}).success);assert(marketingChoice.safeParse({marketingOptIn:true,adultConfirmed:true}).success);
 assert.equal(retentionDays(MARKETING_ACTION),null);assert(!expiredAudit({action:MARKETING_ACTION,createdAt:new Date(0)}));
});
test('v173 corporate mail escapes content, carries both alternatives and isolates promotional opt-out from security mail',()=>{
 const mail=corporateMail({title:'Doğrulama',paragraphs:['<b>Güvenli metin</b>','10 dakika'],secret:'<script>bad</script>'});
 assert.match(mail.html,/max-width:580px/);assert.match(mail.html,/&lt;script&gt;/);assert(!mail.html.includes('<script>'));assert(!mail.html.includes('Company logo'));assert.equal((mail.html.match(/<img /g)??[]).length,1);assert(mail.text.includes('10 dakika'));assert(!mail.html.includes('abonelikten çık'));
 const promo=corporateMail({title:'Yenilik',paragraphs:['Örnek'],unsubscribe:'https://example.invalid/eposta-tercihleri#safe'});assert.match(promo.html,/abonelikten çıkabilirsiniz/);assert(promo.text.includes('#safe'));
});
test('v173 release headers permit local audio, retain every other CSP directive and keep opt-out private',()=>{
 const {releaseHeaders}=require('../apps/web/scripts/release-headers.cjs');
 const input=[{source:'/:path*',headers:[{key:'Content-Security-Policy',value:"default-src 'self'; script-src 'self'; frame-ancestors 'self'"},{key:'X-Custom-Hosting',value:'keep'}]}];
 const output=releaseHeaders(input),csp=output[0].headers[0].value;
 assert(csp.includes("script-src 'self'"));assert(csp.includes("frame-ancestors 'self'"));assert(csp.includes("media-src 'self' blob:"));assert.equal(output[0].headers[1].value,'keep');assert.deepEqual(releaseHeaders(output),output);assert(!input[0].headers[0].value.includes('blob:'));
 assert(output.find((v:any)=>v.source==='/eposta-tercihleri').headers.some((v:any)=>v.value==='no-referrer'));
});

test('v173 promotional mail always has scoped opt-out and is blocked pending legal/IYS approval',async()=>{
 const {sendMail}=await import('../apps/api/src/mail-service');
 const mail=marketingMail({id:'synthetic-member',email:'private@example.invalid'},'Yenilik',['Örnek']);
 assert.equal(mail.category,'marketing');assert(mail.html.includes('abonelikten çıkabilirsiniz'));assert(!mail.text.includes('private@example.invalid'));
 await assert.rejects(()=>sendMail({...mail,to:'private@example.invalid'}),/MARKETING_DISABLED_PENDING_LEGAL_IYS_REVIEW/);
});

test('v173 legacy image-tool denials survive the split into individual crop and resize permissions',async()=>{
 const {capabilityAllowed}=await import('../apps/api/lib/dealer-capabilities');
 for(const key of ['pdf:image-crop','pdf:image-resize']){assert(!capabilityAllowed({'pdf:image-image':false},key));assert(capabilityAllowed({'pdf:image-image':false,[key]:true},key));assert(!capabilityAllowed({[key]:false},key));}
 assert(capabilityAllowed({},'pdf:image-crop'));
});
