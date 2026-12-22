export type PrivacySpan={start:number;length:number};
export type PrivacyLayout={lineLength?:number;width?:number;fields:Record<string,PrivacySpan|undefined>;lessons?:readonly PrivacySpan[];blocks?:readonly PrivacySpan[];literals?:readonly {start:number;text:string}[]};
const privateFields=new Set(['identity','identityOrPhone','phone','nationalId','tc','tcNo']);
function spans(layout:PrivacyLayout){
 const ranges=Object.entries(layout.fields).filter(([key,span])=>privateFields.has(key)&&span).map(([,span])=>span!);
 for(const r of ranges){
  if(!Number.isSafeInteger(r.start)||!Number.isSafeInteger(r.length)||r.start<1||r.length<1)throw Error('Gizlilik alanının FMT konumu geçersiz.');
  const intersects=(v:PrivacySpan)=>r.start<v.start+v.length&&v.start<r.start+r.length;
  const protectedSpans=[...(layout.lessons??[]),...(layout.blocks??[]),...(layout.literals??[]).map(l=>({start:l.start,length:l.text.length})),...Object.entries(layout.fields).filter(([key,v])=>v&&!privateFields.has(key)&&!['id','studentNo'].includes(key)).map(([,v])=>v!)];
  if(protectedSpans.some(intersects))throw Error('Gizlilik alanı cevap veya gerekli başlık alanıyla çakışıyor; FMT kontrolü gerekli.');
 }
 return ranges;
}
function layoutFor(line:string,layouts:PrivacyLayout[]){
 const candidates=layouts.filter(l=>(l.lineLength??l.width)===line.length&&(l.literals??[]).every(v=>line.slice(v.start-1,v.start-1+v.text.length)===v.text));
 if(!candidates.length)throw Error('Dosyanın FMT düzeni doğrulanamadı; kimlik alanı tahmin edilmedi. Doğru formatı seçin.');
 const signatures=new Set(candidates.map(l=>JSON.stringify(spans(l))));
 if(signatures.size>1)throw Error('Birden fazla gizlilik alanı düzeni olası; doğru FMT açıkça seçilmeli.');
 return candidates[0];
}
export function redactDeclaredLine(line:string,layout:PrivacyLayout){
 let output=line;
 for(const r of spans(layout)){
  if(r.start-1+r.length>line.length)throw Error('Kimlik alanı kaynak satır sınırının dışında.');
  output=output.slice(0,r.start-1)+' '.repeat(r.length)+output.slice(r.start-1+r.length);
 }
 return output;
}
export function redactOpticalText(text:string,layouts:PrivacyLayout[]){
 if(!layouts.length)throw Error('Kimlik ayıklama için doğrulanmış FMT seçin.');
 let first=true;
 return text.replace(/[^\r\n]+/g,raw=>{
  const bom=first&&raw.startsWith('\ufeff')?'\ufeff':'';first=false;
  const line=raw.slice(bom.length);if(!line.trim())return raw;
  const layout=layoutFor(line,layouts);let output=line;
  for(const r of spans(layout))output=output.slice(0,r.start-1)+' '.repeat(r.length)+output.slice(r.start-1+r.length);
  return bom+output;
 });
}
/** Change only declared cells in the original byte array; BOM/newlines/encoding stay intact. */
export function redactOpticalBytes(input:Uint8Array,layouts:PrivacyLayout[],requested='auto'){
 let encoding=requested;
 if(encoding==='auto'){
  if(input[0]===255&&input[1]===254)encoding='utf-16le';else if(input[0]===254&&input[1]===255)encoding='utf-16be';
  else try{new TextDecoder('utf-8',{fatal:true}).decode(input);encoding='utf-8';}catch{encoding='windows-1254';}
 }
 if(!['utf-8','windows-1254','iso-8859-9','utf-16le','utf-16be'].includes(encoding))throw Error('Gizlilik ayıklaması için desteklenmeyen kodlama.');
 const text=new TextDecoder(encoding,{fatal:true,ignoreBOM:true}).decode(input),redacted=redactOpticalText(text,layouts),output=new Uint8Array(input);
 let offset=0;
 for(let i=0;i<text.length;i++){
  const code=text.codePointAt(i)!,char=String.fromCodePoint(code),size=encoding==='utf-8'?new TextEncoder().encode(char).length:encoding.startsWith('utf-16')?char.length*2:1;
  if(text[i]!==redacted[i]){
   if(redacted[i]!==' '||char.length!==1)throw Error('FMT hücresi güvenli biçimde boşaltılamadı.');
   if(encoding==='utf-16be'){output[offset]=0;output[offset+1]=32;}
   else if(encoding==='utf-16le'){output[offset]=32;output[offset+1]=0;}
   else {if(size!==1)throw Error('Kimlik alanında beklenmeyen çok baytlı karakter; kaynak kontrolü gerekli.');output[offset]=32;}
  }
  offset+=size;if(char.length===2)i++;
 }
 return {bytes:output,encoding,redacted:output.some((v,i)=>v!==input[i])};
}
