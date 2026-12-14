import './unit-security-fixtures';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {plainText} from '../apps/web/lib/plain-text';
// Imports below are lazy; all infrastructure points at an unreachable local test DB.
Object.assign(process.env,{NODE_ENV:'test',DATABASE_URL:'postgresql://test:test@127.0.0.1:1/v180_no_database',JWT_SECRET:'v180-local-unit-test-secret-at-least-32',STORAGE_DIR:'/tmp/ks-v180-unit-storage',ALLOW_REMOTE_DATABASE:'false',RECAPTCHA_ENABLED:'false',TURNSTILE_ENABLED:'false',RATE_LIMIT_STORE:'memory'});

test('TXT: differing, blank and absent school codes evaluate only into the authorized selected institution',async()=>{
 const {prisma}=await import('../apps/api/src/db'),{opticalRouter}=await import('../apps/api/src/optical-routes');
 const {layout7108}=await import('../apps/api/src/optical-core');
 const {parseOpticalKeyRows}=await import('../apps/web/lib/optical');
 const questions=parseOpticalKeyRows(JSON.parse(fs.readFileSync('apps/web/data/nartest-8-optical.json','utf8')));
 const original=fs.readFileSync('tests/fixtures/7108-anonymous.txt','utf8');
 const restore:Array<()=>void>=[],patch=(obj:any,key:string,fn:any)=>{const old=obj[key];obj[key]=fn;restore.push(()=>obj[key]=old);};
 let writes=0,schoolChecks=0,templateReads=0,denyAtCommit=false;const stored:any[]=[];
 // Use the actual parser, preview seal, transaction authorization and result writer.
 patch(prisma.school,'findFirst',async({where}:any)=>{schoolChecks++;assert.equal(where.dealerId,'dealer-1');return where.id==='chosen-school'&&!(denyAtCommit&&schoolChecks>1)?{id:'chosen-school',name:'Seçili Kurum',code:'REGISTERED',city:null,district:null,activeAcademicYear:null}:null;});
 patch(prisma.opticalTemplate,'findFirst',async()=>{templateReads++;return{id:'fmt',name:'7108',layout:layout7108};});
 patch(prisma.opticalKey,'findFirst',async()=>({id:'key',name:'Deneme',penalty:3,questions}));
 patch(prisma.opticalResult,'findFirst',async()=>null);
 patch(prisma.opticalResult,'create',async({data}:any)=>{writes++;stored.push(data);return{id:'result-'+writes,createdAt:new Date(),...data};});
 patch(prisma,'$transaction',async(fn:any)=>fn(prisma));
 const invoke=async(endpoint:string,text:string,schoolId='chosen-school',previewToken?:string)=>{
  const handler=(opticalRouter as any).stack.find((l:any)=>l.route?.path===endpoint).route.stack.at(-1).handle;
  let status=200,data:any;
  await handler({user:{id:'dealer-user',role:'DEALER',dealerId:'dealer-1'},body:{schoolId,templateId:'fmt',keyId:'key',encoding:'auto',confirmWarnings:'true',previewToken},file:{originalname:'exam.txt',buffer:Buffer.from(text)}},{locals:{},status(n:number){status=n;return this;},json(value:any){data=value;}},(e:any)=>{if(e){if(e.status){status=e.status;data={error:e.message};}else throw e;}});
  return{status,data};
 };
 try{
  for(const code of ['999999','      ']){
   // 7108 code occupies 5..10; retain every other byte and matching rule.
   const content=original.split(/\r?\n/).map(line=>line.trim()?line.slice(0,4)+code+line.slice(10):line).join('\n');
   schoolChecks=0;const preview=await invoke('/preview',content);assert.equal(preview.status,200);assert.equal(preview.data.data.students.length,2);assert(!preview.data.checks.warnings.some((w:string)=>/okul kodu|kurum kodu/i.test(w)));
   const saved=await invoke('/evaluate',content,'chosen-school',preview.data.previewToken);assert.equal(saved.status,201);assert.equal(stored.at(-1).schoolId,'chosen-school');assert.equal(stored.at(-1).snapshot.schoolName,'Seçili Kurum');assert.equal(saved.data.data.students.length,2);assert(schoolChecks>=4);
  }
  // A FMT without a school-code field remains a valid source.
  const noCode=structuredClone(layout7108);delete noCode.fields.schoolCode;
  patch(prisma.opticalTemplate,'findFirst',async()=>({id:'fmt',name:'7108 without optional code',layout:noCode}));
  const preview=await invoke('/preview',original);assert.equal(preview.status,200);
  assert.equal((await invoke('/evaluate',original,'chosen-school',preview.data.previewToken)).status,201);
  const before=writes,reads=templateReads;
  for(const endpoint of ['/preview','/evaluate'])assert.equal((await invoke(endpoint,original,'foreign-school',preview.data.previewToken)).status,403);
  assert.equal(writes,before);assert.equal(templateReads,reads);
  schoolChecks=0;const last=await invoke('/preview',original);assert.equal(last.status,200);denyAtCommit=true;
  const changed=await invoke('/evaluate',original,'chosen-school',last.data.previewToken);assert([403,404].includes(changed.status));assert.equal(writes,before);
 }finally{restore.reverse().forEach(fn=>fn());}
});

test('publisher logos: existing SUPER_ADMIN guard, upload signatures, size and image content validation remain enforced',async()=>{
 const {publisherLogoRouter,optimizePublisherLogo}=await import('../apps/api/src/publisher-logos');
 const mounted=(publisherLogoRouter as any).stack.find((layer:any)=>layer.handle?.stack?.some((l:any)=>l.route?.methods.put));assert(mounted);
 const roleGuard=mounted.handle.stack[1].handle;
 for(const role of ['DEALER','SCHOOL_ADMIN','STUDENT','MEMBER',undefined]){let status=200,passed=false;roleGuard({user:role?{role}:undefined},{status(n:number){status=n;return this;},json(){}},()=>passed=true);assert.equal(status,403);assert.equal(passed,false);}
 let passed=false;roleGuard({user:{role:'SUPER_ADMIN'}},{},()=>passed=true);assert(passed);
 assert.equal(mounted.handle.stack[0].handle.name,'requireAuth');
 const sharp=(await import('sharp')).default;
 const png=await sharp({create:{width:50,height:20,channels:4,background:'#145c9b'}}).png().toBuffer();
 const result=await optimizePublisherLogo(png);assert.equal(result.width,50);assert.equal(result.height,20);assert.equal((await sharp(result.bytes).metadata()).format,'png');
 for(const bytes of [Buffer.from('<svg onload="alert(1)"></svg>'),Buffer.from('not an image'),Buffer.alloc(5*1024*1024+1),Buffer.concat([png.subarray(0,8),Buffer.from('corrupted')])])await assert.rejects(()=>optimizePublisherLogo(bytes));
 const route=mounted.handle.stack.find((l:any)=>l.route?.methods.put).route;
 const handler=route.stack.at(-1).handle,{prisma}=await import('../apps/api/src/db');const old=prisma.publisher.findUnique;
 prisma.publisher.findUnique=(async()=>({id:'publisher'})) as any;
 try{for(const file of [{originalname:'logo.svg',mimetype:'image/svg+xml',buffer:png},{originalname:'logo.png',mimetype:'image/png',buffer:Buffer.from('fake png') }]){let status=200;await handler({params:{id:'publisher'},file},{setHeader(){},status(n:number){status=n;return this;},json(){}},(e:any)=>{if(e)throw e;});assert.equal(status,400);}}
 finally{prisma.publisher.findUnique=old;}
});

test('escaped API errors remain plain readable text, including markup and invalid entities',()=>{
 assert.equal(plainText('TXT&#x20;yüklenemedi&#32;&amp; eksik'),'TXT yüklenemedi & eksik');
 assert.equal(plainText('&lt;img src=x onerror=alert(1)&gt;'),'<img src=x onerror=alert(1)>');
 assert.equal(plainText('&#x110000; &#xD800;'),'&#x110000; &#xD800;');
});
