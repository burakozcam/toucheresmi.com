export const yksEncodings=['auto','utf-8','windows-1254','iso-8859-9','utf-16le','utf-16be'] as const;
export type YksEncoding=typeof yksEncodings[number];
export function decodeYksText(bytes:Uint8Array,encoding:YksEncoding='auto'){
 let used=encoding;
 if(encoding==='auto'){
  if(bytes[0]===255&&bytes[1]===254)used='utf-16le';else if(bytes[0]===254&&bytes[1]===255)used='utf-16be';
  else try{return {text:new TextDecoder('utf-8',{fatal:true}).decode(bytes),encoding:'utf-8' as YksEncoding}}catch{used='windows-1254'}
 }
 return {text:new TextDecoder(used,{fatal:true}).decode(bytes),encoding:used};
}
