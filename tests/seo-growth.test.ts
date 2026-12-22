import './test-environment';
import test from 'node:test';
import assert from 'node:assert/strict';
import {NextRequest} from 'next/server';
import {calculateNet,compareNets} from '../apps/web/lib/net-calculator';
import {publicSeoGate} from '../apps/web/lib/public-seo-gate';
import {GET as sitemapRoute} from '../apps/web/app/sitemap.xml/route';
import {publicSitemap,sitemapXml} from '../apps/web/lib/public-sitemap';
import {answerKeyTitle,answerKeyPath} from '../apps/web/lib/answer-key';
import {prisma} from '../apps/api/src/db';
import {publisherPagesRouter} from '../apps/api/src/publisher-pages';
import {scheduleRouter} from '../apps/api/src/schedule';

test('SEO net calculator validates counts and rules, retains negative values, and compares only equal question totals',()=>{
 assert.equal(calculateNet({total:'40',correct:'24',wrong:'6'},3).value?.net,22);
 assert.equal(calculateNet({total:'40',correct:'24',wrong:'6'},4).value?.net,22.5);
 assert.equal(calculateNet({total:'40',correct:'24',wrong:'6'},0).value?.blank,10);
 assert.equal(calculateNet({total:'40',correct:'0',wrong:'40'},4).value?.net,-10);
 for(const value of ['', '-1','1.5','1e2','Infinity','501',' 2'])assert(calculateNet({total:'40',correct:value,wrong:'0'},4).error,value);
 assert(calculateNet({total:'0',correct:'0',wrong:'0'},4).error);
 assert(calculateNet({total:'40',correct:'30',wrong:'11'},4).error);
 assert(calculateNet({total:'40',correct:'20',wrong:'5'},2).error);
 const a=calculateNet({total:'40',correct:'24',wrong:'8'},4).value!,b=calculateNet({total:'40',correct:'28',wrong:'4'},4).value!;
 assert.deepEqual(compareNets(a,b),{netDifference:5,correctDifference:4,wrongDifference:-4,blankDifference:0});
 assert.equal(compareNets(a,{...b,total:50}),null);
});
test('SEO dated answer titles preserve canonical slugs and never invent unknown dates',()=>{
 const key={id:'key1',publisher:{name:'Örnek Yayınları'},grade:8,examName:'Deneme 1'};
 assert.match(answerKeyTitle({...key,examDate:'2026-12-06T00:00:00Z'}),/06\.12\.2026|6\.12\.2026/);
 assert.equal(answerKeyTitle({...key,examDate:'bad'}),answerKeyTitle(key));
 const dated={...key,examDate:'2026-12-06T00:00:00Z'};
 assert.equal(answerKeyPath(dated),answerKeyPath(key));
});
test('SEO public first pages and schedule details fail with 503, public filters are forwarded without credentials',async()=>{
 const original=globalThis.fetch;
 try{
  globalThis.fetch=async()=>{throw Error('private failure');};
  for(const p of ['/cevap-anahtarlari','/blog','/yayinevleri','/sinav-takvimi/example']){
   const r=await publicSeoGate(new NextRequest('http://localhost'+p,{headers:{cookie:'private',authorization:'Bearer private'}}));
   assert.equal(r.status,503,p);assert.equal(r.headers.get('retry-after'),'15');assert(!(await r.text()).includes('private'));
  }
  globalThis.fetch=async(url,init)=>{assert.equal(init?.headers,undefined);assert.match(String(url),/grade=12/);assert.match(String(url),/examType=TYT/);return Response.json({items:[],totalPages:1});};
  assert.equal((await publicSeoGate(new NextRequest('http://localhost/yayinevleri/ornek?grade=12&examType=TYT'))).status,200);
  globalThis.fetch=async()=>new Response(null,{status:404});
  assert.equal((await publicSeoGate(new NextRequest('http://localhost/sinav-takvimi/missing'))).status,404);
 }finally{globalThis.fetch=original;}
});
test('SEO sitemap is complete or unavailable; timestamps derive from records and pagination escapes XML',async()=>{
 const original=globalThis.fetch;
 try{
  globalThis.fetch=async(url)=>{
   const p=new URL(String(url)).pathname;
   if(p==='/api/publisher-pages')return Response.json([{publicSlug:'ornek',updatedAt:'2026-12-01T00:00:00Z',logoUpdatedAt:null}]);
   if(p==='/api/answer-key-index')return Response.json([{id:'key1',publisher:{name:'Örnek'},grade:8,examName:'Deneme',updatedAt:'2026-12-02T00:00:00Z'}]);
   if(p==='/api/blog')return Response.json({items:[],pages:1});
   if(p==='/api/exam-schedule')return Response.json([]);
   return Response.json({open:false});
  };
  const rows=await publicSitemap();assert(rows.some(r=>r.url.endsWith('/sinav-sozlugu/net')));assert(!rows.find(r=>r.url==='https://kurumsalsinav.com')?.lastModified);
  assert.equal(new Date(rows.find(r=>r.url.endsWith('/yayinevleri/ornek'))!.lastModified!).toISOString(),'2026-12-01T00:00:00.000Z');
  assert.match(sitemapXml([{url:'https://kurumsalsinav.com/blog?a=2&b=3'}]),/a=2&amp;b=3/);
  globalThis.fetch=async()=>new Response(null,{status:503});
  const r=await sitemapRoute();assert.equal(r.status,503);assert.equal(r.headers.get('retry-after'),'15');assert(!(await r.text()).includes('<urlset'));
 }finally{globalThis.fetch=original;}
});
async function invoke(router:any,path:string,query:Record<string,unknown>){
 const layer=router.stack.find((r:any)=>r.route?.path===path);
 let body:any,status=200,error:unknown;
 const response:any={setHeader(){},status(n:number){status=n;return this;},json(v:any){body=v;return this;}};
 await layer.route.stack[0].handle({query,params:{slug:'ornek'}},response,(e:unknown)=>{error=e;});
 if(error)throw error;return {body,status};
}
test('SEO publisher filters preserve published/date gates and use correct middle/high school scopes',async()=>{
 const originals=[prisma.publisher.findFirst,prisma.publishedAnswerKey.findMany,prisma.publishedAnswerKey.count];
 let captured:any;
 try{
  prisma.publisher.findFirst=async()=>({id:'p',name:'Örnek',logo:null}) as any;
  prisma.publishedAnswerKey.findMany=async(args:any)=>{captured=args;return[];};
  prisma.publishedAnswerKey.count=async()=>0;
  assert.equal((await invoke(publisherPagesRouter,'/api/publisher-pages/:slug/answer-keys',{grade:'12',examType:'TYT'})).status,200);
  assert.equal(captured.where.publisherId,'p');assert.equal(captured.where.published,true);assert(captured.where.publishedAt.lte instanceof Date);
  assert.equal(captured.where.examType,'TYT');assert.deepEqual(captured.where.AND[0].OR,[{educationLevel:'MIDDLE',grade:12},{educationLevel:'HIGH',gradeLevels:{has:12}}]);
  assert.equal((await invoke(publisherPagesRouter,'/api/publisher-pages/:slug/answer-keys',{grade:'99'})).status,400);
  assert.equal((await invoke(publisherPagesRouter,'/api/publisher-pages/:slug/answer-keys',{examType:'LGS'})).status,400);
 }finally{[prisma.publisher.findFirst,prisma.publishedAnswerKey.findMany,prisma.publishedAnswerKey.count]=originals as any;}
});
test('SEO publisher schedule filtering is bounded and retains the publication gate',async()=>{
 const original=prisma.examScheduleEntry.findMany;let captured:any;
 try{
  prisma.examScheduleEntry.findMany=async(args:any)=>{captured=args;return[];};
  assert.equal((await invoke(scheduleRouter,'/api/exam-schedule',{publisherId:'publisher'})).status,200);
  assert.deepEqual(captured.where,{published:true,publisherId:'publisher'});assert.equal(captured.take,100);
  await invoke(scheduleRouter,'/api/exam-schedule',{});assert.equal(captured.take,5000);
  assert.equal((await invoke(scheduleRouter,'/api/exam-schedule',{publisherId:['a','b']})).status,400);
 }finally{prisma.examScheduleEntry.findMany=original;}
});
