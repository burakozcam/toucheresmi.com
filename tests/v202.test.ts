import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {NextRequest} from 'next/server';
import {GET} from '../apps/web/app/araclar/[asset]/route';
import {authorizeTool} from '../apps/web/lib/tool-authorization';
const {protectedToolAssets}=require('../apps/web/scripts/protected-tool-assets.cjs');
const web=path.resolve(__dirname,'../apps/web');

test('v202 every protected HTML/JS route requires a fresh API authorization; cookies alone grant nothing', async t=>{
 const previous=process.cwd();process.chdir(web);t.after(()=>process.chdir(previous));
 let calls=0,status=200,data:any={allowed:['merge','edit','text-edit']},failed=false;
 const mock=t.mock.method(globalThis,'fetch',async(url:any,options:any)=>{
  calls++;assert.equal(options.cache,'no-store');assert.equal(options.redirect,'error');assert.equal(options.headers.Authorization,'Bearer fake-session');
  if(failed)throw Error('offline');
  return new Response(JSON.stringify(data),{status});
 });
 for(const asset of Object.keys(protectedToolAssets)){
  const route=(cookie='',query='')=>GET(new NextRequest('http://localhost/araclar/'+asset+query,{headers:{cookie}}),{params:Promise.resolve({asset})});
  let before=calls;assert.equal((await route()).status,401);assert.equal(calls,before);
  for(const code of [401,403,500]){status=code;data={error:'secret'};const denied=await route('ks-tool-session=fake-session');assert.equal(denied.status,code===500?503:code);assert.match(denied.headers.get('cache-control')!,/private.*no-store/);assert(!((await denied.text()).includes('secret')));}
  status=200;data={allowed:['merge','edit','text-edit']};failed=true;assert.equal((await route('ks-tool-session=fake-session')).status,503);failed=false;
  for(const malformed of [{},{allowed:[]},{allowed:'*'},null]){data=malformed;assert.equal((await route('ks-tool-session=fake-session')).status,503);}
  data={allowed:['merge','edit','text-edit']};before=calls;const accepted=await route('ks-tool-session=fake-session','?embedded=1&tool=merge&probe=%C4%9F');assert.equal(accepted.status,200);assert.equal(calls,before+1);
  assert.deepEqual(Buffer.from(await accepted.arrayBuffer()),fs.readFileSync(path.join(web,'server-assets/pdf-tools',asset)));
  assert.match(accepted.headers.get('content-type')!,asset.endsWith('.js')?/javascript/:/text\/html/);
  // A previous success cannot authorize the next request after revocation.
  status=401;assert.equal((await route('ks-tool-session=fake-session')).status,401);
 }
 assert(mock.mock.callCount()>50);
});

test('v202 fixed editor capabilities, portal routing and invalid paths cannot be overridden',async t=>{
 const previous=process.cwd();process.chdir(web);t.after(()=>process.chdir(previous));
 const urls:string[]=[];
 t.mock.method(globalThis,'fetch',async(url:any)=>{urls.push(String(url));return new Response(JSON.stringify({allowed:['merge']}));});
 for(const asset of ['pdf-page-editor.html','pdf-page-editor.js','pdf-text-editor.html','pdf-text-editor.js','pdf-text-edit-core.js']){
  const r=await GET(new NextRequest('http://localhost/araclar/'+asset+'?tool=merge',{headers:{cookie:'ks-tool-session=token; ks-tool-kind=portal'}}),{params:Promise.resolve({asset})});
  assert.equal(r.status,403);assert.match(urls.at(-1)!,/\/api\/student-portal\/tools\/authorize\?tool=(edit|text-edit)$/);
 }
 for(const asset of ['__proto__','constructor','../pdf-tools.html','pdf-tools.html.bak','pdf-tools.html.gz'])assert.equal((await GET(new NextRequest('http://localhost/araclar/probe'),{params:Promise.resolve({asset})})).status,404);
 assert.equal((await authorizeTool('token','account','merge')).status,200);assert.match(urls.at(-1)!,/\/api\/tools\/authorize/);
});

test('v202 protected payloads cannot be shipped from public, including renamed/compressed copies',()=>{
 const {assertNoPublicTools}=require('../scripts/protected-tool-files.cjs');assertNoPublicTools(web);
 for(const name of Object.keys(protectedToolAssets))assert(!fs.existsSync(path.join(web,'public/araclar',name)));
});
