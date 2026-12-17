// Run only on user-supplied local references. All intermediate text stays in /tmp.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const [dat,pdf,output]=process.argv.slice(2);if(!dat||!pdf||!output)throw Error('Usage: node scripts/v200-reference-extract.cjs DAT PDF PRIVATE_TMP_DIRECTORY');
const root=path.resolve(output);if(!root.startsWith(os.tmpdir()+path.sep))throw Error('Private extraction directory must be inside /tmp.');fs.mkdirSync(root,{recursive:true,mode:0o700});fs.chmodSync(root,0o700);
(async()=>{
 const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs'),doc=await pdfjs.getDocument({data:new Uint8Array(fs.readFileSync(pdf)),isEvalSupported:false,disableFontFace:true,useSystemFonts:false,verbosity:0}).promise;
 const source=fs.readFileSync(dat),rows=new TextDecoder('windows-1254',{fatal:true}).decode(source).split(/\r\n|\n|\r/);if(rows.at(-1)==='')rows.pop();assert(rows.every(r=>r.length===222&&r.startsWith('129')));
 const labels=['Türkçe','Tarih-1','Coğrafya-1','Felsefe','Din Kül. ve Ahl. Bil.','Felsefe (Seçmeli)','TYT Sosyal','Matematik-1','Geometri','TYT Matematik','Fizik','Kimya','Biyoloji','TYT Fen'];
 const physical=r=>[r.slice(56,96),r.slice(96,116),r.slice(142,182),r.slice(182,202)],fingerprint=v=>JSON.stringify(v),index=new Map();rows.forEach((r,i)=>{const k=fingerprint(physical(r));index.set(k,[...(index.get(k)||[]),i])});
 const refs=[],seen=new Set(),allKeys=new Map();
 for(let number=1;number<=doc.numPages;number++){
  const page=await doc.getPage(number),content=await page.getTextContent(),items=content.items.filter(i=>i.str&&Math.abs(i.transform[1])<.01&&Math.abs(i.transform[2])<.01).map(i=>({s:i.str,x:i.transform[4],y:i.transform[5],w:i.width}));
  if(!items.some(i=>i.s==='Cevap Anahtarı'))continue;
  const ref={page:number,scores:{},keys:{},books:{},responses:[' '.repeat(40),' '.repeat(20),' '.repeat(40),' '.repeat(20)],total:{}};
  for(const label of labels){const h=items.find(i=>i.s===label);if(!h)continue;const ns=items.filter(i=>Math.abs(i.y-h.y)<1&&i.x>140&&/^-?\d+(?:,\d+)?$/.test(i.s)).sort((a,b)=>a.x-b.x).slice(0,4).map(i=>Number(i.s.replace(',','.')));assert.equal(ns.length,4);ref.scores[label]=ns;}
  for(const k of items.filter(i=>i.s==='Cevap Anahtarı')){
   const title=items.filter(i=>Math.abs(i.y-k.y-11.338582)<1&&i.x<85).sort((a,b)=>a.x-b.x).map(i=>i.s).join(' '),block=title.includes('Türkçe')?0:title.includes('Sosyal')?1:title.includes('Matematik')?2:title.includes('Fen')?3:-1;assert(block>=0);
   const cells=items.filter(i=>Math.abs(i.y-k.y)<1&&/^[A-E]$/.test(i.s)&&i.x>85).sort((a,b)=>a.x-b.x),book=cells[0].s,key=cells.slice(1).map(i=>i.s).join('');assert.equal(key.length,[40,20,40,20][block]);const keyId=book+':'+block;if(allKeys.has(keyId))assert.equal(allKeys.get(keyId),key,'PDF answer keys disagree');allKeys.set(keyId,key);
   ref.keys[block]=key;ref.books[block]=book;ref.booklet=book;const answers=Array(key.length).fill(' ');
   for(const i of items.filter(i=>Math.abs(i.y-k.y-11.338582)<1&&i.x>97&&i.x<575&&i.s.length===1&&i.s.trim())){const position=Math.round((i.x+i.w/2-102.33)/11.905512);if(position>=0&&position<answers.length)answers[position]=i.s.toUpperCase();}ref.responses[block]=answers.join('');
  }
  for(const [name,label]of [['capacity','Soru'],['correct','Doğru'],['wrong','Yanlış'],['blank','Boş'],['net','Net']]){const h=items.find(i=>i.s===label&&i.y>700);assert(h);const vs=items.filter(i=>Math.abs(i.y-(h.y-35.8))<2&&Math.abs(i.x-h.x)<35&&/^-?\d+(?:,\d+)?$/.test(i.s));assert.equal(vs.length,1);ref.total[name]=Number(vs[0].s.replace(',','.'));}
  const matches=index.get(fingerprint(ref.responses))||[];assert.equal(matches.length,1,'Reference response matching must be unique');ref.sourceIndex=matches[0];assert(!seen.has(ref.sourceIndex));seen.add(ref.sourceIndex);refs.push(ref);
 }
 assert.equal(refs.length,140);assert.equal(seen.size,rows.length);assert.equal(allKeys.size,8);fs.writeFileSync(path.join(root,'matched-reference.json'),JSON.stringify(refs),{mode:0o600});await doc.destroy();console.log('Private extraction complete: 140 unique response matches; no student fields exported.');
})().catch(e=>{console.error(e.message);process.exitCode=1});
