const fs=require('node:fs'),sharp=require('sharp');
const source='test-results/v157',dest='docs/v157-gorseller';fs.mkdirSync(dest,{recursive:true});
(async()=>{for(const width of [1440,390])for(const theme of ['light','dark']){
 const tileWidth=width===1440?648:390,gap=16,label=32,columns=3;
 const tiles=[];
 for(let i=1;i<=12;i++){const input=`${source}/demo-${String(i).padStart(2,'0')}-${width}-${theme}.png`,buffer=await sharp(input).resize({width:tileWidth}).toBuffer(),meta=await sharp(buffer).metadata();tiles.push({buffer,height:meta.height,i});}
 const rowHeights=Array.from({length:4},(_,r)=>Math.max(...tiles.slice(r*3,r*3+3).map(t=>t.height))+label);
 const totalHeight=rowHeights.reduce((a,b)=>a+b,0)+gap*5+64,totalWidth=tileWidth*3+gap*4,background=theme==='dark'?'#101c30':'#f5f8fc';const layers=[];
 const svg=(text,w,h)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><text x="12" y="24" font-family="sans-serif" font-size="17" fill="${theme==='dark'?'#e3ecfa':'#16355a'}">${text}</text></svg>`);
 layers.push({input:svg(`KurumsalSınav v1.5.7 · ${width===1440?'Masaüstü':'Telefon'} · ${theme==='dark'?'Koyu':'Açık'} tema · 12 demo`,totalWidth,48),left:gap,top:gap});
 for(const t of tiles){const row=Math.floor((t.i-1)/3),left=gap+((t.i-1)%3)*(tileWidth+gap),top=64+gap+rowHeights.slice(0,row).reduce((a,b)=>a+b+gap,0);layers.push({input:svg(String(t.i).padStart(2,'0')+' / 12',tileWidth,label),left,top});layers.push({input:t.buffer,left,top:top+label});}
 await sharp({create:{width:totalWidth,height:totalHeight,channels:3,background}}).composite(layers).webp({quality:85}).toFile(`${dest}/${width===1440?'masaustu':'telefon'}-${theme==='dark'?'koyu':'acik'}-tum-demolar.webp`);
 console.log(width,theme,totalWidth,totalHeight);
}})().catch(e=>{console.error(e);process.exitCode=1});
