// Local reference analysis only. Export numeric features without any student identifiers.
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const [pdf,matchedReference,privateOutput]=process.argv.slice(2);
if(!pdf||!matchedReference||!privateOutput||!path.resolve(privateOutput).startsWith('/tmp/'))throw Error('Usage: node scripts/v200-score-reference.cjs PDF PRIVATE_REFERENCE /tmp/PRIVATE_SAMPLES.json');
(async()=>{const pdfjs=await import('pdfjs-dist/legacy/build/pdf.mjs'),doc=await pdfjs.getDocument({data:new Uint8Array(fs.readFileSync(pdf)),isEvalSupported:false,disableFontFace:true,useSystemFonts:false,verbosity:0}).promise,refs=JSON.parse(fs.readFileSync(matchedReference)),samples=[];const keywords={katsayı:0,standart:0,sapma:0,taban:0,formül:0};
 for(let number=1;number<=doc.numPages;number++){
  const page=await doc.getPage(number),text=await page.getTextContent(),items=text.items.filter(i=>i.str&&Math.abs(i.transform[1])<.01&&Math.abs(i.transform[2])<.01).map(i=>({s:i.str,x:i.transform[4],y:i.transform[5]}));
  for(const i of items)for(const k of Object.keys(keywords))if(i.s.toLocaleLowerCase('tr-TR').includes(k))keywords[k]++;
  const ref=refs.find(r=>r.page===number);if(!ref)continue;
  const cells=items.filter(i=>i.x>90&&i.x<140&&i.y>630&&i.y<640&&/^\d+,\d{3}$/.test(i.s));assert.equal(cells.length,1,'Expected one printed three-decimal TYT score per reference student');
  samples.push({nets:['Türkçe','TYT Sosyal','TYT Matematik','TYT Fen'].map(s=>ref.scores[s]?.[3]??0),score:Number(cells[0].s.replace(',','.'))});
 }
 assert.equal(samples.length,140);fs.writeFileSync(privateOutput,JSON.stringify({samples,keywords}),{mode:0o600});await doc.destroy();console.log('140 anonymous numeric score samples extracted; no personal fields exported');
})().catch(e=>{console.error(e.message);process.exitCode=1});
