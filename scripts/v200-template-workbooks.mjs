// Authoring utility. Uses the external Codex artifact runtime, not an application dependency.
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const runtimeRequire=createRequire(process.env.ARTIFACT_RUNTIME_ENTRY||import.meta.url);
const {Workbook,SpreadsheetFile}=await import(pathToFileURL(runtimeRequire.resolve('@oai/artifact-tool')).href);
const data=JSON.parse(await fs.readFile(process.argv.slice(2).find(v=>!v.startsWith('--'))||'/tmp/v200-template-data.json','utf8'));
const output='apps/web/public/templates/v200';await fs.mkdir(output,{recursive:true});await fs.mkdir('/tmp/ks-v200-template-previews',{recursive:true});await fs.mkdir('test-results/v200/templates',{recursive:true});
for(const {kind,rows}of data)for(const blank of [true,false]){
 const wb=Workbook.create(),s=wb.worksheets.add('Sorular');s.showGridLines=false;
 const matrix=rows.map((row,i)=>i===0||!blank?row:row.map((v,c)=>[0,1,4,12,13,14,15].includes(c)?'':v));
 s.getRange(`A1:Q${matrix.length}`).values=matrix;
 s.getRange(`A1:Q${matrix.length}`).format.font={name:'Helvetica Neue',size:10,color:'#1F2937'};
 s.getRange(`A1:Q${matrix.length}`).format.rowHeight=14;
 s.getRange(`A1:Q${matrix.length}`).format.verticalAlignment='center';
 s.getRange('A1:Q1').format.fill='#F2F2F2';s.getRange('A1:Q1').format.font.bold=true;s.getRange('A1:Q1').format.horizontalAlignment='center';s.getRange('A1:Q1').format.rowHeight=28;s.getRange('A1:Q1').format.wrapText=true;
 const widths=[26,30,18,23,16,17,33,27,23,14,16,16,17,30,21,55,22];
 for(let c=0;c<17;c++)s.getRangeByIndexes(0,c,matrix.length,1).format.columnWidth=widths[c];
 s.getRange(`K2:L${matrix.length}`).setNumberFormat('0');s.getRange(`K2:L${matrix.length}`).format.horizontalAlignment='right';
 s.getRange(`M2:M${matrix.length}`).dataValidation={rule:{type:'list',values:['A','B','C','D','E','X','H','T']}};
 s.getRange(`Q2:Q${matrix.length}`).dataValidation={rule:{type:'list',values:['EVET','HAYIR']}};
 if(blank)for(const col of ['A','B','E','M','N','O','P'])s.getRange(`${col}2:${col}${matrix.length}`).format.fill='#FFF2CC';
 s.freezePanes.freezeRows(1);s.freezePanes.freezeColumns(2);
 const guide=wb.worksheets.add('Kılavuz');guide.showGridLines=false;
 const instructions=[['Alan','Doldurma kuralı'],['Yayınevi','Etkin yayınevinin tam adı. Belirsiz eşleşme elle onaylanır.'],['Sınav Adı','Tam adı yazın. Benzer adlar otomatik birleştirilmez.'],['Sınav Türü','LISE_GENEL, TYT, AYT veya YDT'],['Sınıf Seviyeleri','9,10,11,12,Mezun. Birden çok değer virgülle ayrılır.'],['Sınav Tarihi','İsteğe bağlı. Biliniyorsa YYYY-MM-DD; bilinmiyorsa boş bırakın.'],['Dil','Yalnız YDT: İngilizce, Almanca, Fransızca, Arapça, Rusça'],['Test ve Ders','Standart TYT/AYT/YDT test ve ana ders adlarını koruyun.'],['Alt Ders','Matematik, geometri ve felsefe grubu alt ayrımları serbesttir.'],['Kitapçık','A–Z tek harf. Her kitapçık için ayrı soru satırları.'],['Ders Soru No','Her test, ders ve kitapçıkta 1’den başlar.'],['Test Soru No','Her test ve kitapçıkta 1’den başlar, dersler boyunca sürer.'],['Doğru Cevap','A–E; X iptal; H veya T herkese doğru. Boş cevap yüklenmez.'],['Konu ve kazanım','Konu, Kazanım Kodu ve Kazanım Metni isteğe bağlıdır.'],['Alternatif Felsefe','EVET veya HAYIR. Alternatif sorular din kültürünün yerine geçer.'],['Aktif kapasite','TYT 120, AYT 160, YDT 80. İptal soruları kapasitede kalır.'],['Alternatif kapasite','TYT +5, AYT +6 alternatif satır aktif toplamı artırmaz.'],['Bağımsız kitapçıklar','B kitapçığını A’dan tahmin etmeyin; gerçek cevap ve kazanımı girin.'],['Genel lise','Ders ve soru sayıları esnektir. Bu örnek zorunlu dağılım değildir.'],['Dosya kapsamı','Bir dosyada tek sınav; sınav bilgileri tüm satırlarda aynı olmalıdır.'],['Kaydetme','Önizleme kayıt oluşturmaz. Son onaydan sonra taslak veya yayın kaydedilir.'],['Sentetik örnek','Örnek cevaplar ve kazanımlar tamamen sentetiktir.']];
 guide.getRange(`B5:C${4+instructions.length}`).values=instructions;
 guide.getRange(`B2:C${4+instructions.length}`).format.font={name:'Helvetica Neue',size:10,color:'#1F2937'};guide.getRange(`B2:C${4+instructions.length}`).format.verticalAlignment='center';
 guide.getRange('B2').values=[['Lise ve YKS cevap anahtarı doldurma kılavuzu']];guide.getRange('B2').format.font.size=14;guide.getRange('B2:C2').format.borders={bottom:{style:'thin',color:'#B8C9D4'}};guide.getRange('B3').values=[['Kılavuz']];
 guide.getRange('A1:A28').format.columnWidth=2.83203125;guide.getRange('B2:B28').format.columnWidth=32;guide.getRange('C2:C28').format.columnWidth=100;guide.getRange('B5:C5').format.fill='#F2F2F2';guide.getRange('B5:C5').format.font.bold=true;guide.getRange('B5:C5').format.horizontalAlignment='center';guide.getRange('B5:C28').format.rowHeight=14;
 wb.recalculate();
 const errors=await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#NUM!',options:{useRegex:true,maxResults:10},maxChars:1000});
 if(errors.ndjson.includes('"type":"match"'))throw Error(errors.ndjson);
 const file=`${output}/${kind}-${blank?'bos':'sentetik'}.xlsx`;
 await (await SpreadsheetFile.exportXlsx(wb)).save(file);
 await fs.rename(file+'.inspect.ndjson',`test-results/v200/templates/${kind}-${blank?'bos':'sentetik'}.inspect.ndjson`).catch(()=>{});
 // Every distinct layout is rendered. Wide import tables are checked in three adjacent ranges.
 if(!blank&&!process.argv.includes('--skip-unchanged-previews')){for(const range of ['A1:F6','G1:M6','N1:Q6']){const blob=await wb.render({sheetName:'Sorular',range,scale:1,format:'png'});await fs.writeFile(`/tmp/ks-v200-template-previews/${kind}-${range.replace(':','-')}.png`,new Uint8Array(await blob.arrayBuffer()));}}
 if(kind==='9'&&!blank){const blob=await wb.render({sheetName:'Kılavuz',range:'B2:C26',scale:1,format:'png'});await fs.writeFile('/tmp/ks-v200-template-previews/guide.png',new Uint8Array(await blob.arrayBuffer()));}
 console.log(file);
}
