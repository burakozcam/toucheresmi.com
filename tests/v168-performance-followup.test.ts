import {test} from 'node:test';
import assert from 'node:assert/strict';
import {awaitWithSignal} from '../apps/web/lib/abortable';
test('v168 one login deadline stops late CAPTCHA before a credential request, without automatic retries',async()=>{
 const controller=new AbortController();let release:(token:string)=>void=()=>{},sent=0;
 const captcha=new Promise<string>(resolve=>release=resolve);
 const attempt=(async()=>{const token=await awaitWithSignal(captcha,controller.signal);controller.signal.throwIfAborted();sent++;return token})();
 const rejected=assert.rejects(attempt,(error:any)=>error.name==='TimeoutError');
 controller.abort(new DOMException('Timed out','TimeoutError'));await rejected;release('synthetic-test-proof');await new Promise(resolve=>setImmediate(resolve));assert.equal(sent,0);
});
test('v168 manual retry uses a fresh signal; rejected or already-aborted stages do not stick',async()=>{
 const expired=new AbortController();expired.abort();await assert.rejects(awaitWithSignal(Promise.reject(Error('synthetic provider failure')),expired.signal));
 const fresh=new AbortController();assert.equal(await awaitWithSignal(Promise.resolve('fresh-proof'),fresh.signal),'fresh-proof');
 await assert.rejects(awaitWithSignal(Promise.reject(Error('failed-stage')),fresh.signal),/failed-stage/);
});
