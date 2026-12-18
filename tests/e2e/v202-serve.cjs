'use strict';
// Real authorization routers + synthetic persisted records. No database client or sockets to a DB.
Object.assign(process.env,{NODE_ENV:'test',DATABASE_URL:'postgresql://test:test@127.0.0.1:1/unused',ALLOW_REMOTE_DATABASE:'false',JWT_SECRET:'v202-local-fixture-secret-never-production',RECAPTCHA_ENABLED:'false',TURNSTILE_ENABLED:'false',RATE_LIMIT_STORE:'memory',WEB_ORIGIN:'http://127.0.0.1:3202'});
const fs=require('node:fs'),express=require('express'),jwt=require('jsonwebtoken');
const models={};let calls=0,mode='normal';
globalThis.optikPrisma=new Proxy({}, {get(_target,model){if(model==='$disconnect')return async()=>{};if(model==='$transaction')return async operations=>Promise.all(operations);return models[model]??new Proxy({},{get(_o,method){return ()=>{throw Error('Unexpected fixture query: '+String(model)+'.'+String(method));}}});}});
const {credentialVersion}=require('../../apps/api/src/credentials.ts'),version=credentialVersion('synthetic-password-hash');
const sessions={},tokens={};
for(const [id,role,capability] of [['school','SCHOOL_ADMIN',{}],['school-relogin','SCHOOL_ADMIN',{}],['school-denied','SCHOOL_ADMIN',{tools:false}],['dealer','DEALER',{}],['restricted','DEALER',{'pdf:edit':false,'pdf:text-edit':false}],['dealer-denied','DEALER',{'menu:pdf-tools':false}],['student','STUDENT',{}],['member','MEMBER',{}],['revoked','SCHOOL_ADMIN',{}],['expired','SCHOOL_ADMIN',{}]]){
 const user={id:'user-'+id,active:true,role,passwordHash:'synthetic-password-hash',twoFactorEnabled:false,emailVerifiedAt:new Date(),dealerId:role==='DEALER'?'dealer-'+id:null,schoolId:'school',school:{active:true,capabilityOverrides:capability},dealer:{active:true,capabilityOverrides:capability}};
 sessions[id]={id,user,userId:user.id,role,credentialVersion:version,expiresAt:new Date(Date.now()+43200_000),revokedAt:id==='revoked'?new Date():null};
 tokens[id]=jwt.sign({role,credentialVersion:version},process.env.JWT_SECRET,{subject:user.id,jwtid:id,expiresIn:id==='expired'?-10:43200,algorithm:'HS256'});
}
tokens.forged=jwt.sign({role:'SCHOOL_ADMIN'},'wrong-fixture-signing-secret',{subject:'user-school',jwtid:'school',expiresIn:43200});
tokens.portal=jwt.sign({purpose:'STUDENT_PORTAL',version:1},process.env.JWT_SECRET,{subject:'portal',expiresIn:43200});
tokens['portal-expired']=jwt.sign({purpose:'STUDENT_PORTAL',version:1},process.env.JWT_SECRET,{subject:'portal',expiresIn:-10});
tokens['portal-revoked']=jwt.sign({purpose:'STUDENT_PORTAL',version:0},process.env.JWT_SECRET,{subject:'portal',expiresIn:43200});
models.authSession={findUnique:async({where})=>sessions[where.id]??null,updateMany:async({where,data})=>{let count=0;for(const session of Object.values(sessions))if(where.OR?.some(w=>w.id===session.id&&w.userId===session.userId||w.parentSessionId&&w.parentSessionId===session.parentSessionId&&w.actorAdminId===session.actorAdminId)){Object.assign(session,data);count++;}return{count};}};
models.auditLog={create:async({data})=>data};
models.dealer={findUnique:async({where})=>Object.values(sessions).find(s=>s.user.dealerId===where.id)?.user.dealer??null};
models.studentPortal={findFirst:async({where})=>where.id==='portal'&&where.version===1?{id:'portal',schoolId:'school',academicYear:'2026-2027',disabledAt:null}:null};
models.school={findUnique:async()=>({id:'school',active:true,publicNumberLookup:true})};
models.schoolResultYear={findUnique:async()=>null};
const app=express();app.use(require('cors')({origin:'http://127.0.0.1:3202'}));app.use(express.json());
app.get('/api/account',require('../../apps/api/src/auth.ts').requireAuth,(_q,r)=>r.json({...r.locals.accountProfile,firstName:'Sentetik',lastName:'Hesap',email:'fixture@example.invalid'}));
app.get('/api/student-portal/session',async(q,r,next)=>{try{await require('../../apps/api/src/student-portal.ts').authorizedPortal(q,false);r.json({});}catch(e){next(e);}});
app.post('/__fixture/mode',(q,r)=>{mode=q.body.mode;r.json({mode});});
app.get('/__fixture/metrics',(_q,r)=>r.json({calls}));
app.use((q,r,next)=>{if(!q.path.endsWith('/tools/authorize'))return next();calls++;if(mode==='offline')return r.status(503).json({error:'fixture unavailable'});if(mode==='malformed')return r.json({});if(mode==='redirect')return r.redirect('/__fixture/metrics');next();});
app.use(require('../../apps/api/src/dealer-routes.ts').dealerRouter);
app.use(require('../../apps/api/src/student-portal.ts').studentPortalRouter);
app.use(require('../../apps/api/src/security-routes.ts').securityRouter);
app.use((error,_q,r,_n)=>r.status(error.status??error.statusCode??500).json({error:'Fixture request denied',code:error.code}));
fs.mkdirSync('test-results/v202',{recursive:true});fs.writeFileSync('test-results/v202/fixture.json',JSON.stringify({tokens}));
app.listen(4202,'127.0.0.1',()=>console.log('v202 isolated API fixture ready on loopback (real JWT/session/permission routers; no DB)'));
