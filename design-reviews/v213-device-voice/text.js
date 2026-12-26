// WordPiece and character alignment for the published Seda Turkish configuration.
export function normalizeVoiceText(text,symbols){const known=new Set(symbols);return text.toLocaleLowerCase('tr-TR').normalize('NFC').replace(/[’‘]/g,"'").replace(/[^\S\n]+/g,' ').split('').filter(c=>known.has(c)).join('').replace(/\s+/g,' ').trim()}
export function wordPieces(text,tokenizer){
 const vocab=tokenizer.model.vocab,ids=[vocab['[CLS]']],offsets=[[0,0]];
 for(const match of text.matchAll(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu)){
  const word=match[0],start=match.index,parts=[];let at=0;
  while(at<word.length){let end=word.length,found=null;while(end>at){const piece=(at?'##':'')+word.slice(at,end);if(vocab[piece]!==undefined){found=[vocab[piece],[start+at,start+end]];break}end--}if(!found){parts.length=0;parts.push([vocab['[UNK]'],[start,start+word.length]]);break}parts.push(found);at=end}
  for(const [id,offset] of parts){ids.push(id);offsets.push(offset)}
 }
 ids.push(vocab['[SEP]']);offsets.push([0,0]);if(ids.length>256)throw Error('Text token limit');
 const alignment=new Uint16Array(text.length);offsets.forEach(([a,b],i)=>{for(let j=a;j<b;j++)alignment[j]=i});for(let i=1;i<text.length;i++)if(text[i]===' ')alignment[i]=alignment[i-1];
 return {ids,offsets,alignment};
}
export function sentencePieces(text,limit=120){const result=[];let current='';for(const word of text.split(/\s+/)){if(word.length>limit)throw Error('Word length limit');if(current.length+word.length+1>limit){result.push(current);current=''}current+=(current?' ':'')+word;if(/[.!?;:]$/.test(word)&&current.length>55){result.push(current);current=''}}if(current)result.push(current);return result}
