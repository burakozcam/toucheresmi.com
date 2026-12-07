import {test} from 'node:test';
import assert from 'node:assert/strict';
import {canOpenSection} from '../apps/web/lib/panel-navigation';
import {checkedAccount} from '../apps/web/lib/session-bootstrap';
test('v168 campus publication section is super-admin only',()=>{assert(canOpenSection('campus','SUPER_ADMIN'));for(const role of ['DEALER','SCHOOL_ADMIN','STUDENT','PARENT','TEMPORARY'])assert(!canOpenSection('campus',role));});
test('v168 cancelled first effect does not poison concurrent current verification; no persisted trust',async()=>{
 const original=global.fetch;let requests=0,release:(value:Response)=>void=()=>{};
 global.fetch=async()=>{requests++;return new Promise<Response>(r=>release=r)};
 try{const first=new AbortController(),second=new AbortController();const a=checkedAccount('v168-concurrent',first.signal);const rejected=assert.rejects(a);const b=checkedAccount('v168-concurrent',second.signal);assert.equal(requests,1);first.abort();await rejected;release(new Response(JSON.stringify({role:'DEALER'})));assert.equal((await b).role,'DEALER');
 const c=checkedAccount('v168-concurrent',new AbortController().signal);assert.equal(requests,2);release(new Response('{}',{status:401}));await assert.rejects(c,(error:any)=>error.status===401);
 }finally{global.fetch=original}
});
test('v168 failed account request can really retry',async()=>{const original=global.fetch;let requests=0;global.fetch=async()=>{requests++;return new Response('{}',{status:requests===1?503:200})};try{await assert.rejects(checkedAccount('v168-retry',new AbortController().signal));await checkedAccount('v168-retry',new AbortController().signal);assert.equal(requests,2)}finally{global.fetch=original}});
