require('./v156-env.cjs');
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),sharp=require('sharp');
const {prisma}=require('../../apps/api/src/db.ts'),{app}=require('../../apps/api/src/server.ts'),{issueSession}=require('../../apps/api/src/auth-sessions.ts');
const checks=[],pass=name=>{checks.push(name);console.log('PASS',name);};let server;
(async()=>{
 server=app.listen(4157,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 const previous=fs.existsSync('/tmp/ks156-fixture.json')?JSON.parse(fs.readFileSync('/tmp/ks156-fixture.json')):null;
 const reuse=previous&&await prisma.publisher.findUnique({where:{id:previous.publisher.id}});
 const root='http://127.0.0.1:4157',suffix=reuse?previous.suffix:crypto.randomBytes(3).toString('hex');
 const user=await prisma.user.upsert({where:{email:'qa156-'+suffix+'@example.test'},update:{},create:{email:'qa156-'+suffix+'@example.test',firstName:'Test',lastName:'Yonetici',role:'SUPER_ADMIN',passwordHash:'local-test-only',twoFactorEnabled:true}}),token=(await issueSession(user,undefined,{mfaVerifiedAt:new Date()})).token;
 async function req(path,body,method=body?'POST':'GET',status=200,auth=token){const r=await fetch(root+'/api'+path,{method,headers:{...(auth?{Authorization:'Bearer '+auth}:{}),...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},...(body?{body:body instanceof FormData?body:JSON.stringify(body)}:{})});const d=r.headers.get('content-type')?.includes('json')?await r.json():Buffer.from(await r.arrayBuffer());assert.equal(r.status,status,path+': '+(d.error??r.status));return d;}
 const names=['Zeytin Yayınları','Çınar Yayınları','İlke Yayınları','Güneş Yayınları','Okyanus Yayınları','Üçgen Yayınları','Akasya Yayınları','Bilge Yayınları','Örnek Yayınları','Işık Yayınları','Şafak Yayınları','Denge Yayınları','Eksen Yayınları','Fikir Yayınları','Hedef Yayınları','Rota Yayınları','Turkuaz Yayınları','Yıldız Yayınları'];
 const publishers=[];
 const logo=async(name,index,changed=false)=>sharp(Buffer.from(`<svg width="${index%2?420:160}" height="160" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" rx="16" fill="${changed?'#7c3a8c':index%2?'#1e5a9c':'#127568'}"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="${index%2?38:28}" fill="white">${changed?'YENİ':index%2?'ÖRNEK LOGO':'QA'}</text></svg>`)).png().toBuffer();
 for(let i=0;i<names.length;i++){
  const p=await prisma.publisher.upsert({where:{normalizedName:'qa156-'+suffix+'-'+i},update:{name:names[i],active:true},create:{name:names[i],normalizedName:'qa156-'+suffix+'-'+i}});const bytes=await logo(p.name,i);const f=new FormData();f.set('logo',new Blob([bytes],{type:'image/png'}),'logo.png');f.set('expectedUpdatedAt',(await prisma.publisherLogo.findUnique({where:{publisherId:p.id}}))?.updatedAt.toISOString()??'');await req('/admin/publisher-logos/'+p.id,f,'PUT');publishers.push(p);
 }
 const inactive=await prisma.publisher.upsert({where:{normalizedName:'inactive-'+suffix},update:{active:false},create:{name:'Kapalı Yayınları',normalizedName:'inactive-'+suffix,active:false}});const f=new FormData();f.set('logo',new Blob([await logo('',0)],{type:'image/png'}),'logo.png');f.set('expectedUpdatedAt',(await prisma.publisherLogo.findUnique({where:{publisherId:inactive.id}}))?.updatedAt.toISOString()??'');await req('/admin/publisher-logos/'+inactive.id,f,'PUT');
 const noLogo=await prisma.publisher.upsert({where:{normalizedName:'no-logo-'+suffix},update:{},create:{name:'Logosuz Yayınları',normalizedName:'no-logo-'+suffix}});
 const grid=await req('/publisher-pages?withLogo=true',undefined,'GET',200,'');assert.equal(grid.length,18);assert(!grid.some(p=>[inactive.id,noLogo.id].includes(p.id)));
 const expected=['Akasya','Bilge','Çınar','Denge','Eksen','Fikir','Güneş','Hedef','Işık','İlke','Okyanus','Örnek','Rota','Şafak','Turkuaz','Üçgen','Yıldız','Zeytin'].map(name=>name+' Yayınları');assert.deepEqual(grid.map(p=>p.name),expected);assert(grid.every(p=>p.logoUpdatedAt&&p.publicSlug));
 await req('/publisher-pages/'+inactive.publicSlug,undefined,'GET',404,'');await req('/publisher-pages/not-a-real-publisher',undefined,'GET',404,'');
 // Rows whose files are absent or invalid must not create placeholder homepage cards.
 const unavailable=[];
 for(const [kind,storedName]of [['missing','qa156-missing-'+suffix+'.png'],['invalid','qa156-invalid-'+suffix+'.png']]){
  const broken=await prisma.publisher.upsert({where:{normalizedName:kind+'-logo-'+suffix},update:{},create:{name:kind==='missing'?'Dosyası Eksik Yayınları':'Bozuk Görsel Yayınları',normalizedName:kind+'-logo-'+suffix}});
  await prisma.publisherLogo.upsert({where:{publisherId:broken.id},create:{publisherId:broken.id,storedName,checksum:'0'.repeat(64),width:100,height:100},update:{}});
  if(kind==='invalid')fs.writeFileSync(process.env.STORAGE_DIR+'/publisher-logos/'+storedName,'not a real PNG image');
  unavailable.push(broken.id);
 }
 const onlyImages=await req('/publisher-pages?withLogo=true',undefined,'GET',200,'');assert.equal(onlyImages.length,18);assert(!onlyImages.some(p=>unavailable.includes(p.id)));
 pass('Only active publishers with readable logo images appear, in Turkish order; missing files and corrupt images are excluded');
 const p=publishers.find(p=>p.name==='Okyanus Yayınları'),empty=publishers.find(p=>p.name==='Örnek Yayınları');assert.equal(p.publicSlug,'okyanus-yayinlari');
 const question=[{lesson:'MATEMATİK',number:1,answer:'A',positions:{A:1,B:1},weight:500}];
 const cover='data:image/png;base64,'+(await logo('',0)).toString('base64');
 const createKey=async(examName,published)=>(await prisma.publishedAnswerKey.findFirst({where:{publisherId:p.id,examName}}))??prisma.publishedAnswerKey.create({data:{publisherId:p.id,examName,grade:8,createdByUserId:user.id,published,publishedAt:new Date(),coverImage:cover,opticalKey:{create:{name:'key-'+crypto.randomUUID(),questions:question,penalty:3}}}});
 const visible=await createKey('Gerçek Kayıtlı Deneme '+suffix,true),hidden=await createKey('Gizli Deneme '+suffix,false);
 const keys=await req('/publisher-pages/'+p.publicSlug+'/answer-keys',undefined,'GET',200,'');assert.equal(keys.total,1);assert.equal(keys.items[0].id,visible.id);assert.deepEqual(keys.items[0].booklets,['A','B']);assert(keys.items[0].coverImage.endsWith('/thumbnail'));assert(!JSON.stringify(keys).includes(hidden.id));
 assert.equal((await req('/publisher-pages/'+empty.publicSlug+'/answer-keys',undefined,'GET',200,'')).total,0);
 await req('/answer-keys/'+hidden.id,undefined,'GET',404,'');
 pass('Publisher answer keys contain only published material, actual cover/grade/booklets; empty publisher has no fabricated keys');
 const before=grid.find(row=>row.id===p.id);
 await prisma.publisher.update({where:{id:p.id},data:{name:'Okyanus Yayınları · Güncel',publicSlug:'do-not-change-the-url'}});
 const updated=await req('/publisher-pages/'+p.publicSlug,undefined,'GET',200,'');assert.equal(updated.publicSlug,p.publicSlug);assert.equal(updated.name,'Okyanus Yayınları · Güncel');
 const replacement=new FormData();replacement.set('logo',new Blob([await logo('',1,true)],{type:'image/png'}),'new-logo.png');replacement.set('expectedUpdatedAt',before.logoUpdatedAt);await req('/admin/publisher-logos/'+p.id,replacement,'PUT');
 const after=(await req('/publisher-pages?withLogo=true',undefined,'GET',200,'')).find(row=>row.id===p.id);assert.equal(after.publicSlug,before.publicSlug);assert.notEqual(after.logoUpdatedAt,before.logoUpdatedAt);
 assert.equal((await req('/publishers/'+p.id+'/logo',undefined,'GET',200,'')).subarray(1,4).toString(),'PNG');
 pass('Renaming and replacing the admin logo preserve the stored URL and update public name/logo version');
 const collisions=await Promise.all(['Çağrı Yayın','Cagri Yayin'].map((name,i)=>prisma.publisher.upsert({where:{normalizedName:'collision-'+suffix+'-'+i},update:{},create:{name,normalizedName:'collision-'+suffix+'-'+i}})));assert.notEqual(collisions[0].publicSlug,collisions[1].publicSlug);assert(collisions.some(p=>p.publicSlug==='cagri-yayin'));
 pass('Concurrent transliteration collisions receive unique persisted URLs');
 fs.mkdirSync('test-results/v156',{recursive:true});fs.writeFileSync('test-results/v156/http.json',JSON.stringify({checks},null,2));
 fs.writeFileSync('/tmp/ks156-fixture.json',JSON.stringify({token,publisher:after,emptyPublisher:empty,noLogo,inactive,visible,hidden,publishers,expected,suffix}),{mode:0o600});
 if(process.argv.includes('--serve'))console.log('v156 local API ready');else{server.close();await prisma.$disconnect();}
})().catch(async e=>{console.error(e);server?.close();await prisma.$disconnect();process.exitCode=1;});
