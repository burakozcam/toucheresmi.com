// Local PDFs only. No database, student fields, raw answers or score data in output.
require('../tests/test-environment.ts');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {readCard,detectSystem}=require('../apps/web/lib/pdf-optical/readers');
const {student7108,outputIssues}=require('../apps/web/lib/pdf-optical/txt7108');
const {parseOptical,layout7108}=require('../apps/api/src/optical-core');
let stage='start';
const rotate=s=>[...s].map(c=>'ABCD'.includes(c)?'CDAB'['ABCD'.indexOf(c)]:c).join('');
(async()=>{const root=process.argv[2];if(!root)throw Error('PDF source directory required.');const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');const refs=JSON.parse(fs.readFileSync(path.join(__dirname,'../tests/fixtures/v183/card-reference-anonymous.json'),'utf8')),reports=[];
 for(const [system,filename]of [['okulizyon','okulizyon.pdf'],['fernus','fernus karne.pdf'],['akbim','downloadreport.pdf']]){
  stage=system+':source';const bytes=fs.readFileSync(path.join(root,filename)),hash=require('node:crypto').createHash('sha256').update(bytes).digest('hex');assert.equal(hash,refs[system].sourceSha256,'Source hash must match the independently extracted reference.');
  const doc=await getDocument({data:new Uint8Array(bytes),verbosity:0}).promise;let answerSlots=0,matched=0,exportableWithoutEdits=0,roundTrips=0,warningRecords=0;const metadataRead={name:0,number:0,grade:0,school:0};const booklets={};
  for(let n=1;n<=doc.numPages;n++){const p=await doc.getPage(n),v=p.getViewport({scale:1}),c=await p.getTextContent(),page={number:n,width:v.width,height:v.height,items:c.items.filter(i=>'str'in i).map(i=>({text:i.str,x:i.transform[4],y:v.height-i.transform[5],width:i.width,height:i.height}))};assert.equal(detectSystem(page),system);stage=system+':read:'+n;const s=readCard(page,filename);if(s.warnings.length)warningRecords++;for(const [field,key]of [['name','name'],['number','studentNo'],['grade','grade'],['school','school']])if(s[key])metadataRead[field]++;if(!outputIssues(s).length)exportableWithoutEdits++;booklets[s.booklet]=(booklets[s.booklet]??0)+1;
   stage=system+':reference:'+n;for(const lesson of s.lessons){const ref=refs[system].pages[n-1].lessons.find(l=>l.name===lesson.name);assert.equal(lesson.answers.length,ref.answers.length);for(let i=0;i<lesson.answers.length;i++){answerSlots++;if(rotate(lesson.answers[i])===ref.answers[i])matched++;}}assert.equal(answerSlots,matched,'Every source answer slot must match; do not log student fields.');
   // Source metadata may exceed 7108 capacities. Explicit anonymous test metadata
   // replaces only those headers for a structural round trip, never the source answers.
   stage=system+':roundtrip:'+n;const probe={...s,txtName:'ÇAĞRI',txtSurname:'ŞEN',studentNo:String(100+n),identity:'',schoolCode:'900001',branch:'A'};
   if(outputIssues(probe).length)throw Error('Anonymous header validation');const qs=layout7108.lessons.flatMap(field=>{const l=probe.lessons.find(l=>l.name===field.name);return l.answers.map((a,i)=>({lesson:field.name,number:i+1,answer:'ABCD'.includes(l.key[i])?l.key[i]:'H',weight:null,positions:{A:i+1,B:i+1}}));});const line=student7108(probe),parsed=parseOptical(line,layout7108,qs,'Anonim',{expectedGrade:Number(s.grade)});assert.equal(line.length,171);assert.deepEqual(parsed.students[0].answers,layout7108.lessons.flatMap(l=>s.lessons.find(v=>v.name===l.name).answers));assert.equal(parsed.students[0].name,'ÇAĞRI ŞEN');assert.ok(Object.values(parsed.students[0].booklets).every(b=>b===s.booklet));roundTrips++;
  }
  reports.push({system,pages:doc.numPages,students:doc.numPages,answerSlots,matched,exportableWithoutEdits,structuralRoundTripsWithExplicitAnonymousHeaders:roundTrips,warningRecords,metadataRead,booklets});await doc.destroy();bytes.fill(0);
 }
 console.log(JSON.stringify(reports,null,2));
})().catch(error=>{console.error('Local PDF verification failed at '+stage+'. '+error.name+'. Student data was not printed.');console.error(String(error.stack).split('\n').filter(s=>/^\s+at /.test(s)).slice(0,3).join('\n'));process.exitCode=1;});
