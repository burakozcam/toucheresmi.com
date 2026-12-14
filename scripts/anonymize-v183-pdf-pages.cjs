// Keep structural coordinates and rotated answer glyphs only. No original student fields.
const fs=require('node:fs'),path=require('node:path');
const rotate=s=>[...s].map(c=>'ABCDabcd'.includes(c)?'CDABcdab'['ABCDabcd'.indexOf(c)]:c).join('');
(async()=>{const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');const root=process.argv[2],output=process.argv[3];if(!root||!output)throw Error('Source directory and anonymous output directory required.');fs.mkdirSync(output,{recursive:true});
for(const [system,filename]of [['okulizyon','okulizyon.pdf'],['fernus','fernus karne.pdf'],['akbim','downloadreport.pdf']]){
 const doc=await getDocument({data:new Uint8Array(fs.readFileSync(path.join(root,filename))),verbosity:0}).promise,pages=[];
 for(let number=1;number<=doc.numPages;number++){
  const page=await doc.getPage(number),v=page.getViewport({scale:1}),c=await page.getTextContent();let items=c.items.filter(i=>'str'in i&&i.str.trim()).map(i=>({text:i.str,x:i.transform[4],y:v.height-i.transform[5],width:i.width,height:i.height}));
  const add=(text,x,y,width=40,height=8)=>items.push({text,x,y,width,height});
  if(system==='okulizyon'){
   items=items.filter(i=>i.x<300&&i.y>=90&&i.y<440||['SONUÇ BELGESİ','Öğrenci','Numara','Sınıf'].includes(i.text));
   items=items.filter(i=>/^(?:Sözel|Sayısal|Cevap|Soru|Türkçe|Tarih|Din|İngilizce|Matematik|Fen|Toplam|Ders|Doğru|Yanlış|Net|Başarı|Sınıf|Kurum|Genel|Puan|Ort\.|Katılımlar|A$|B$)/.test(i.text)||/^[A-Da-d0-9* .,%\-]+$/.test(i.text)||['SONUÇ BELGESİ','Öğrenci','Numara','Sınıf'].includes(i.text));
   for(const i of items)if(i.y>285&&i.x>=80&&i.x<200&&/^[A-Da-dTt0-9* .-]+$/.test(i.text))i.text=rotate(i.text);
   add('ÇAĞRI ŞEN',25.51,80.72,60);add(String(100+number),214.05,80.72,25);add('8-A',265.49,80.72,18);add('ANONİM KURUM',25.51,49.54,100);add('ANONİM SINAV',300.47,31.7,120);
  }else if(system==='fernus'){
   items=items.filter(i=>i.x>310&&i.x<355&&i.y>60&&i.y<550||i.x>=355&&i.y>60&&i.y<550&&(/^(Doğru:|Yanlış:|Boş:|Net:)$/.test(i.text)||/^\d+(\.\d+)?$/.test(i.text)||/\([ABCD]\)$/.test(i.text)));
   for(const i of items)if(i.x>325&&i.x<344&&i.height<5.2&&/^[A-Da-d*]$/.test(i.text))i.text=rotate(i.text);
   add('ÖĞRENCİ SINAV SONUÇ BELGESİ',17.01,27.39,180,11);add('ANONİM SINAV',17.01,38.95,120,7);add('ŞEN ÇAĞRI',25.51,71.03,100,10);add('6/A - 101',22.68,81.47,35,7);add('ANONİM KURUM',22.68,92.81,100,7);
  }else{
   const labels=['MEB KODU','SOYADI - ADI','SINAV ADI','SINAV SONUÇ BELGESİ','TC VE ÖĞRENCİ','NUMARASI','SINAV TARİHİ','ŞUBE','SORU SAYISI','DOĞRU CEVAP','YANLIŞ CEVAP'];
   items=items.filter(i=>i.y>264&&i.y<375||labels.includes(i.text)||i.x<390&&i.y>77&&i.y<116&&/^\d+$/.test(i.text));
   for(const i of items)if(i.y>290&&i.y<375&&(i.x>=93&&i.x<280||i.x>=373)&&/^[A-Da-dTt* ]+$/.test(i.text))i.text=rotate(i.text);
   add('900001',41.43,49.44,27.98,7.9);add('ÇAĞRI ŞEN',173.05,49.44,92.34,7.9);add('ANONİM SINAV',381.37,49.44,117.86,7.9);add('8 / A',104.81,49.44,14.8,7.9);add('ANONİM KURUM',47.2,15.79,141.46,9.9);add('*********** - '+(100+number),493.87,65.98,60.82,6.9);add('23.10.2026',508.8,83.08,31.41,6.9);add('AKBİM',20.94,826,40,6);
  }
  pages.push({number,width:v.width,height:v.height,items});
 }
 fs.writeFileSync(path.join(output,system+'-pages-anonymous.json'),JSON.stringify(pages)+'\n');console.log(JSON.stringify({system,pages:pages.length,containsOriginalHeaders:false}));await doc.destroy();}
})();
