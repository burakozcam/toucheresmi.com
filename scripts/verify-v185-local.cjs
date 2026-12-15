// Read-only local acceptance. Personal fields and raw answers never leave this process.
require('../tests/test-environment.ts');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {decodeOptical,parseOptical,opticalSummary,validNationalIdentity}=require('../apps/api/src/optical-core');
const {layoutOzdebirSingle:single,layoutOzdebirVerbal:verbal,layoutOzdebirNumeric:numeric}=require('../apps/api/src/ozdebir-layout');
const {mergeStudentData,aggregateResults}=require('../apps/api/src/result-data');
const {identityHash,encryptIdentity}=require('../apps/api/src/result-identity');
const {opticalName}=require('../apps/api/src/optical-student-matching');
const root=process.argv[2];if(!root)throw Error('Local source directory required');
const qs=single.lessons.flatMap(l=>Array.from({length:['DİN','SOSYAL','İNGİLİZCE'].includes(l.name)?10:20},(_,i)=>({lesson:l.name,number:i+1,answer:'ABCD'[i%4],weight:null,positions:{A:i+1,B:i+1}})));
const read=name=>decodeOptical(fs.readFileSync(path.join(root,name)));
const parse=(text,layout)=>parseOptical(text,layout,qs,'Yerel kurum',{expectedGrade:8,institutionId:'local-school',hashIdentity:identityHash,encryptIdentity,allowMismatch:true});
const count=data=>({students:data.students.length,complete:data.students.filter(s=>!s.missingLessons.length).length,incomplete:data.students.filter(s=>s.missingLessons.length).length});
let stage='source';try{
 const names=['ayhan abi özdebir lgs sözel.txt','ayhan abi özdevir lgs.txt'];const texts=names.map(read),parts=texts.map((t,i)=>parse(t,i?numeric:verbal));
 const merged=mergeStudentData(...parts),reverse=mergeStudentData(parts[1],parts[0]),together=parse(texts.join('\n'),verbal);
 const sources=names.map((name,i)=>({file:name,sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,name))).digest('hex'),records:parts[i].students.length}));
 stage='pdf';const pdf=path.join(root,'sinav-sonuclari (17) (1).pdf'),pages=fs.readFileSync(process.argv[3],'utf8').split('\f').filter(p=>p.trim());
 stage='pdf-headers';const cards=pages.map(p=>{const lines=p.split('\n'),i=lines.findIndex(l=>l.includes('Öğrenci No')&&l.includes('Sınıf'));const values=lines.slice(i+1).find(l=>l.trim()).trim().split(/\s{2,}/);return {name:values[0],number:values[1],session:/TÜRKÇE\s*· Oturum yok/.test(p)?'numeric':/MATEMATİK\s*· Oturum yok/.test(p)?'verbal':'single',incomplete:p.includes('Eksik oturum nedeniyle puan hesaplanmadı.')};});
 const groups=new Map();for(const c of cards)groups.set(c.name,[...(groups.get(c.name)??[]),c]);
 const duplicated=[...groups.values()].filter(g=>g.length>1);const verifiedPairs=duplicated.filter(g=>{const a=parts[0].students.filter(s=>opticalName(s.name)===opticalName(g[0].name)),b=parts[1].students.filter(s=>opticalName(s.name)===opticalName(g[0].name));return a.length===1&&b.length===1&&a[0].identityHash&&a[0].identityHash===b[0].identityHash;}).length;
 const unresolved=duplicated.length-verifiedPairs;
 const byIdentity=new Map();for(const card of cards){const applicable=card.session==='numeric'?[parts[1]]:card.session==='verbal'?[parts[0]]:parts;
  const matches=applicable.flatMap(part=>part.students.filter(s=>opticalName(s.name)===opticalName(card.name)&&s.identityHash));
  const keys=new Set(matches.map(s=>s.identityHash));if(keys.size!==1)continue;const key=[...keys][0];byIdentity.set(key,[...(byIdentity.get(key)??[]),card]);
 }
 const safeGroups=[...byIdentity.values()].filter(group=>group.length>1),safeMerges=safeGroups.reduce((n,g)=>n+g.length-1,0),differentNamePairs=safeGroups.filter(group=>new Set(group.map(c=>c.name)).size>1).length;
 const incompleteBefore=cards.filter(c=>c.incomplete).length;
 // Verify every accepted session against the source canonical arrays, including blanks.
 stage='answers';let answerSlots=0;for(const part of parts)for(const source of part.students){const targets=merged.students.filter(s=>source.sourceRecordKeys.some(k=>s.sourceRecordKeys?.includes(k)));if(targets.length!==1)throw Error('Source record correspondence');const s=targets[0];for(let i=0;i<qs.length;i++)if(!source.missingLessons.includes(qs[i].lesson)){if(s.answers[i]!==source.answers[i])throw Error('Source answer mismatch');answerSlots++;}}
 // Independent physical-column reference (Poppler is separately used for PDF headers).
 stage='physical-columns';let physicalSlots=0;for(let file=0;file<texts.length;file++){
  const fields=file?{'MATEMATİK':[52,20],'FEN':[72,20]}:{'TÜRKÇE':[52,20],'DİN':[72,10],'SOSYAL':[92,10],'İNGİLİZCE':[112,10]};
  const lines=texts[file].replace(/^\uFEFF/,'').split(/\r\n|\n|\r/).filter(Boolean);
  for(let row=0;row<lines.length;row++){const source=parts[file].students.find(s=>s.sourceLines.includes(row+1));if(!source)throw Error('Unmatched physical record');
   for(let i=0;i<qs.length;i++){const field=fields[qs[i].lesson];if(!field)continue;const raw=lines[row][field[0]-1+qs[i].number-1]?.toUpperCase()??'',answer=/^[ABCDE*]$/.test(raw)?raw:'';if(source.answers[i]!==answer)throw Error('Physical column mismatch');physicalSlots++;}
  }
 }
 stage='replay';const replay=mergeStudentData(merged,parts[0]);if(replay.students.length!==merged.students.length)throw Error('Replay changed participant count');
 stage='baseline';const old=JSON.parse(fs.readFileSync(path.join(__dirname,'../tests/fixtures/v185/source-baseline.json'),'utf8'));
 for(let i=0;i<sources.length;i++)if(sources[i].sha256!==old.sources[i].sha256)throw Error('Source checksum mismatch');
 if(crypto.createHash('sha256').update(fs.readFileSync(pdf)).digest('hex')!==old.pdf.sha256)throw Error('PDF checksum mismatch');
 if(crypto.createHash('sha256').update(fs.readFileSync(process.argv[3])).digest('hex')!==old.pdf.popplerTextSha256)throw Error('Independent PDF reference checksum mismatch');
 if(physicalSlots!==1890)throw Error('Physical reference count');
 if(safeMerges!==15||differentNamePairs!==2||incompleteBefore!==32)throw Error("PDF matching acceptance count");
 if(answerSlots!==1890||merged.students.length!==22||reverse.students.length!==22||together.students.length!==22)throw Error('Acceptance count mismatch');
 const result={sources,pdf:{sha256:crypto.createHash('sha256').update(fs.readFileSync(pdf)).digest('hex'),cards:cards.length,uniqueNames:groups.size,repeatedNames:duplicated.length,sameNameVerifiedPairs:verifiedPairs,differentNameVerifiedPairs:differentNamePairs,totalVerifiedPairs:safeMerges,unresolvedPairs:unresolved,incompleteBefore,projectedCompleteAfter:cards.length-incompleteBefore+safeMerges,projectedIncompleteAfter:incompleteBefore-safeMerges*2,projectedSafeRecords:cards.length-safeMerges,scope:'PDF count projected from independently verified raw pairs; live snapshots were not read'},rawPair:{before:old.rawPair,after:count(merged),reverse:count(reverse),together:count(together),replay:count(replay),sourceAnswerSlots:answerSlots,independentPhysicalSlots:physicalSlots,scoreKey:"Structural probe; not the official GIS-2 key or booklet cross-map"}};
 console.log(JSON.stringify(result,null,2));
}catch(e){console.error('code',e.code,'status',e.status,'stack',String(e.stack).split('\n').filter(l=>l.trim().startsWith('at ')).slice(0,2));console.error('Local acceptance failed at '+stage+': '+e.name+'. Personal data suppressed.');process.exitCode=1;}
