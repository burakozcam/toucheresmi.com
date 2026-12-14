// Explicitly local files only; no DB imports, no raw student output.
// node --import tsx scripts/verify-v182-local.cjs <downloads-directory> [--anonymize]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
Object.assign(process.env,{NODE_ENV:'test',DATABASE_URL:'postgresql://test:test@127.0.0.1:1/isolated',ALLOW_REMOTE_DATABASE:'false',JWT_SECRET:crypto.randomBytes(32).toString('hex'),RECAPTCHA_ENABLED:'false',TURNSTILE_ENABLED:'false'});
const {decodeOptical,parseOptical,opticalSummary,validNationalIdentity}=require('../apps/api/src/optical-core');
const {layoutOzdebirVerbal:verbal,layoutOzdebirSingle:single}=require('../apps/api/src/ozdebir-layout');
const {mergeStudentData}=require('../apps/api/src/result-data');
const {previewFmt}=require('../apps/api/src/fmt-preview');
const {lessonIdentity}=require('../apps/api/lib/evaluation-compatibility');
const root=process.argv[2];if(!root)throw Error('Yerel kaynak klasörü gerekli.');
const anonymize=process.argv.includes('--anonymize'),out=path.resolve('tests/fixtures/v182');
const specs=[[5,'numeric','fb5syslozdebir.txt'],[6,'verbal','fb6sozozdebir.txt'],[6,'numeric','fb6syslozdebir.txt'],[7,'verbal','fb7sozozdebir.txt'],[7,'numeric','fb7syslozdebir.txt'],[8,'verbal','fb8sozozdebir.txt'],[8,'numeric','fb8syslozdebir.txt']];
// Structural probes only. Answers/cross-map for exam 2 are not provided here.
const probeQuestions=g=>single.lessons.flatMap(l=>Array.from({length:['DİN','SOSYAL','İNGİLİZCE'].includes(l.name)?10:g<7?15:20},(_,i)=>({lesson:l.name,number:i+1,answer:'A',weight:null,positions:{A:i+1,B:i+1,C:i+1,D:i+1}})));
const report={kind:'real-file structural verification; synthetic probe key, no exam-2 score/answer accuracy claim',files:[],grades:[],missing:['5. sınıf sözel TXT','İkinci sınav orijinal karneleri / doğrulanmış cevap-çapraz anahtarı']};
const gradeData=new Map(),manifest=[];const aliases=new Map(),identityAliases=new Map();
function anonymousIdentity(value){if(!value||/^(0+|\*+|-+)$/.test(value))return "";if(!identityAliases.has(value)){let serial=identityAliases.size+1,token="";for(let i=0;i<11;i++){token=String.fromCharCode(65+serial%26)+token;serial=Math.floor(serial/26);}identityAliases.set(value,token);}return identityAliases.get(value);}
const opaque=value=>crypto.createHash('sha256').update(value).digest('hex');
for(const [grade,session,file]of specs){
 const p=path.join(root,file);if(!fs.existsSync(p)){report.missing.push(file);continue;}
 const bytes=fs.readFileSync(p),text=decodeOptical(bytes),lines=text.replace(/^\uFEFF/,'').split(/\r\n|\r|\n/).filter(l=>l.length);
 const preview=previewFmt(text,verbal);assert.equal(preview.canSave,true,`${file}: physical fields`);
 const opts={expectedGrade:grade,allowMismatch:true,hashIdentity:opaque};
 const data=parseOptical(text,verbal,probeQuestions(grade),'Yerel Anonim Kurum',opts);
 assert.equal(data.diagnostics.rejectedLines.length,0);
 assert.equal(new Set(data.students.map(s=>s.id)).size,data.students.length);
 const files=gradeData.get(grade)??[];files.push({session,data});gradeData.set(grade,files);
 report.files.push({file,grade,session,records:lines.length,participants:data.students.length,widths:[...new Set(lines.map(l=>l.length))],headerGrades:[...new Set(lines.map(l=>l[25]))],rejected:data.diagnostics.rejectedLines.length,duplicates:data.diagnostics.duplicateRecords});
 if(anonymize){
  const anonymous=lines.map(line=>{
   const chars=[...line],set=(start,length,value)=>chars.splice(start-1,length,...value.padEnd(length).slice(0,length));
   const id=line.slice(9,14).trim(),identity=line.slice(14,25).trim(),school=line.slice(1,9).trim();
   const token=`${grade}:${school}:${id||identity||line.slice(29,51)}`;
   if(!aliases.has(token))aliases.set(token,String(aliases.size+1).padStart(5,'0'));
   const number=aliases.get(token);
   set(2,8,school?'90000001':'');set(10,5,id?number:'');set(15,11,anonymousIdentity(identity));
   // Keep lengths, field padding and answer blanks; rotate choices consistently.
   const name=line.slice(29,51);set(30,22,name.trim()?`ANONIM OGRENCI ${number}`:'');
   for(let i=51;i<chars.length;i++)if('ABCD'.includes(chars[i]))chars[i]='CDAB'['ABCD'.indexOf(chars[i])];
   return chars.join('');
  }).join('\n');
  fs.mkdirSync(out,{recursive:true});const fixture=`grade-${grade}-${session}.txt`;fs.writeFileSync(path.join(out,fixture),anonymous+'\n');
  manifest.push({source:file,sourceSha256:crypto.createHash('sha256').update(bytes).digest('hex'),fixture,records:lines.length,widths:[...new Set(lines.map(l=>l.length))],changes:'School/number/name replaced; TC replaced by opaque nonnumeric tokens; choices rotated A→C B→D C→A D→B; widths, blanks, booklet, discriminator and original fixed grade retained.'});
 }
}
for(const [grade,files]of gradeData){let data=files[0].data;for(const f of files.slice(1))data=mergeStudentData(data,f.data);let reverse=files.at(-1).data;for(const f of files.slice(0,-1).reverse())reverse=mergeStudentData(reverse,f.data);
 const content=d=>d.students.map(s=>JSON.stringify([s.studentNo??s.id,s.answers,s.missingLessons])).sort();assert.deepEqual(content(data),content(reverse));
 const replay=mergeStudentData(data,files[0].data);assert.equal(replay.students.length,data.students.length);
 report.grades.push({grade,uniqueParticipants:data.students.length,incomplete:data.students.filter(s=>s.missingLessons.length).length,orderIndependent:true,replayStable:true});
}
// The real single-session TXT is checked locally; only aggregate statistics leave memory.
const firstFile=path.join(root,'ÖZDEBİR TEK OPTİK (1).txt');
if(fs.existsSync(firstFile)){
 const text=decodeOptical(fs.readFileSync(firstFile)),rows=text.split(/\r\n|\r|\n/).filter(l=>l.length);
 const preview=previewFmt(text,single);assert.equal(preview.canSave,true,'real single-session physical fields');
 const first=parseOptical(text,single,probeQuestions(8),'Yerel Anonim Kurum',{expectedGrade:8,allowMismatch:true,hashIdentity:opaque});
 assert.equal(first.diagnostics.rejectedLines.length,0);
 const references=JSON.parse(fs.readFileSync(path.join(out,'first-exam-cards-anonymous.json'),'utf8'));
 const rotate=s=>[...s].map(c=>'ABCD'.includes(c.toUpperCase())?'CDAB'['ABCD'.indexOf(c.toUpperCase())]:c).join('');
 let cardMatches=0,lessonChecks=0,maxResidual=0;
 const profile=require('../apps/api/lib/ozdebir-profile.json');
 for(const row of rows){const match=references.find(ref=>ref.lessons.every(l=>{
   const field=single.lessons.find(f=>f.name===l.lesson);return rotate(row.slice(field.start-1,field.start-1+l.answers.length))===l.answers;
 }));if(!match)continue;
  const questions=match.lessons.flatMap(l=>[...rotate(l.key)].map((answer,i)=>({lesson:l.lesson,number:i+1,answer:answer==='T'?'H':answer,weight:profile.weights[lessonIdentity(l.lesson)],scoreBase:profile.base,multipleMark:'blank',positions:{A:i+1,B:i+1}})));
  const evaluated=parseOptical(row,single,questions,'Yerel Anonim Kurum',{allowMismatch:true,hashIdentity:opaque}),summary=opticalSummary(evaluated,3)[0];
  summary.lessons.forEach((l,i)=>{assert.equal(l.correct,match.correct[i]);assert.equal(l.wrong,match.wrong[i]);lessonChecks++;});
  const residual=Math.abs(summary.score-match.score);assert.ok(residual<.001);maxResidual=Math.max(maxResidual,residual);cardMatches++;
 }
 report.firstExam={file:path.basename(firstFile),records:rows.length,participants:first.students.length,rejected:first.diagnostics.rejectedLines.length,cardMatches,lessonChecks,maxDerivedScoreResidual:maxResidual,method:'Exact physical answer-chain match to supplied O8126 cards; per-booklet card key, no answer-key mutation'};
}else report.missing.push('Özdebir gerçek tek oturum TXT');
if(anonymize){const existing=fs.existsSync(path.join(out,'manifest.json'))?JSON.parse(fs.readFileSync(path.join(out,'manifest.json'),'utf8')).filter(m=>!m.fixture.endsWith('.txt')):[];fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify([...manifest,...existing],null,2)+'\n');}
console.log(JSON.stringify(report,null,2));
