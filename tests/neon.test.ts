import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import {publicCacheRoute} from '../apps/api/src/public-response-cache';
import {prisma} from '../apps/api/src/db';
import {requireAuth} from '../apps/api/src/auth';
import {credentialVersion} from '../apps/api/src/credentials';
import {env} from '../apps/api/src/config';
import {keyMetadata,publicKeySummary} from '../apps/api/src/optical-metadata';
import {latestGrantedResults} from '../apps/api/src/result-snapshot-storage';
test('Neon cache accepts only anonymous public paths and canonicalizes query order',()=>{
 const route=(path:string,headers:any={},query:any={})=>publicCacheRoute({path,headers,query,method:'GET'} as any);
 assert(route('/api/blog'));assert(route('/api/answer-keys'));assert.equal(route('/api/account'),null);assert.equal(route('/api/student-portal/reports'),null);assert.equal(route('/api/blog',{authorization:'Bearer secret'}),null);assert.equal(route('/api/blog',{cookie:'session=secret'}),null);assert.equal(route('/api/blog',{}, {page:['1','2']}),null);
 assert.equal(route('/api/answer-keys',{}, {page:'1',limit:'10'})?.key,route('/api/answer-keys',{}, {limit:'10',page:'1'})?.key);assert(route('/api/campus/status')?.gate);
});
test('Neon auth reuses only an unchanged principal in one request and excludes the routine avatar',async()=>{
 const original=prisma.authSession.findUnique;let calls=0,selection:any;
 const user={id:'neon-unit',role:'MEMBER',active:true,email:'unit@example.invalid',emailVerifiedAt:new Date(),passwordHash:'old-hash',mustChangePassword:false,twoFactorEnabled:false,dealerId:null,schoolId:null};
 const cv=credentialVersion(user.passwordHash),session={id:'neon-session',userId:user.id,role:user.role,credentialVersion:cv,expiresAt:new Date(Date.now()+60000),revokedAt:null,user};
 (prisma.authSession as any).findUnique=async(input:any)=>{calls++;selection=input.include.user.select;return session;};
 const token=jwt.sign({role:user.role,jti:session.id,credentialVersion:cv},env.JWT_SECRET,{subject:user.id}),q:any={header:()=>`Bearer ${token}`,originalUrl:'/api/account?session=1',query:{session:'1'},method:'GET'},r:any={locals:{},status(){return this},json(){return this}};let next=0;
 try{await requireAuth(q,r,()=>{next++});await requireAuth(q,r,()=>{next++});assert.equal(next,2);assert.equal(calls,1);assert.equal(selection.avatar,false);assert.equal(selection.twoFactorSecret,undefined);assert.equal(selection.recoveryHashes,undefined);
 await requireAuth({...q,user:undefined},r,()=>{next++});assert.equal(calls,2);q.user={...q.user,schoolId:'changed'};await requireAuth(q,r,()=>{next++});assert.equal(calls,3);
 }finally{prisma.authSession.findUnique=original;}
});
test('Neon key metadata is a parameterized aggregate and never overrides the public publication ID',async()=>{
 let query:any;const m={id:'private-key',questionCount:2,lessonCount:1,lessonCounts:{MATEMATİK:2},booklets:['A']};const map=await keyMetadata({$queryRaw:async(q:any)=>{query=q;return [m]}} as any,["k' OR true",'other']);assert(query.values.includes("k' OR true"));assert(!query.text.includes("k' OR true"));assert.deepEqual(map.get(m.id),m);assert.deepEqual({...{id:'publication'},...publicKeySummary(m)},{id:'publication',questionCount:2,lessonCount:1,booklets:['A']});
});
test('Neon granted revision resolution batches chains and refuses an overlong chain',async()=>{
 let count=0;const db:any={$queryRaw:async(q:any)=>{count++;assert(!q.text.includes('snapshot'));return [{root:'one',id:'latest',depth:3}]}};const rows=await latestGrantedResults(db,['one','two']);assert.equal(count,1);assert.equal(rows.get('one').id,'latest');await assert.rejects(()=>latestGrantedResults({$queryRaw:async()=>[{root:'one',depth:100}]} as any,['one']),/zinciri/);
});
test('Neon homepage deduplicates concurrent requests without retaining a stale publication response',async()=>{
 const original=globalThis.fetch;let calls=0;(globalThis as any).fetch=async()=>({ok:true,json:async()=>({open:++calls})});
 try{const {homePublic}=await import('../apps/web/lib/home-public-cache');const a=await Promise.all([homePublic('/api/store/status'),homePublic('/api/store/status')]);assert.deepEqual(a,[{open:1},{open:1}]);assert.deepEqual(await homePublic('/api/store/status'),{open:2});}finally{globalThis.fetch=original;}
});

test('Neon suspended/resource SQLSTATEs fail as temporary unavailability without hiding validation/conflict failures',async()=>{
 const {databaseUnavailable}=await import('../apps/api/src/security-errors');
 for(const error of [{code:'P1001'},{code:'P2024'},{code:'P2010',meta:{code:'53000'}},{code:'P2010',meta:{code:'53300'}},{code:'57P03'},{code:'08006'}])assert.equal(databaseUnavailable(error),true);
 for(const error of [null,{},new Error('generic'),{code:'P2002'},{code:'P2034'},{code:'P2010',meta:{code:'42703'}}])assert.equal(databaseUnavailable(error),false);
});
