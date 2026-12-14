import {normalize,type PdfPage,type TextItem} from './model';
export const atRow=(page:PdfPage,y:number,tolerance=2)=>page.items.filter(i=>i.text.trim()&&Math.abs(i.y-y)<tolerance).sort((a,b)=>a.x-b.x);
export const textIn=(page:PdfPage,x1:number,y1:number,x2:number,y2:number)=>page.items.filter(i=>i.x>=x1&&i.x<x2&&i.y>=y1&&i.y<y2).sort((a,b)=>Math.abs(a.y-b.y)>3?a.y-b.y:a.x-b.x).map(i=>i.text).join(' ').replace(/\s+/g,' ').trim();
export function under(page:PdfPage,label:TextItem,nextY=18){return page.items.filter(i=>i.text.trim()&&i.y>label.y+4&&i.y<label.y+nextY&&i.x+i.width>label.x-5&&i.x<label.x+label.width+5).sort((a,b)=>a.y-b.y||a.x-b.x)[0]?.text??'';}
/** Reconstruct every cell from its x coordinate, including missing/blank text glyphs. */
export function readSlots(page:PdfPage,y:number,start:number,pitch:number,count:number,tolerance=2):string[]{
 const slots=Array<string>(count).fill('');const used=new Set<number>();
 for(const item of atRow(page,y,tolerance)){
  if(item.x<start-2||item.x>=start+pitch*count||!item.text.trim())continue;
  if(!/^[A-Da-dTt* .\-0-9]+$/.test(item.text))throw Error('Cevap tablosunda desteklenmeyen karakter veya sütun var.');
  const chars=Array.from(item.text),step=item.width/chars.length;
  for(let i=0;i<chars.length;i++){const x=item.x+i*step,index=Math.round((x-start)/pitch);if(index<0||index>=count||Math.abs(x-start-index*pitch)>pitch*.30)throw Error('Cevap hücreleri soru sütunlarına hizalanmıyor.');if(used.has(index)&&chars[i].trim())throw Error('Aynı soru konumunda çakışan cevaplar var.');if(!chars[i].trim()||chars[i]==='.'||chars[i]==='-')continue;used.add(index);slots[index]=chars[i].toUpperCase();}
 }
 return slots;
}

/** Optional identity is read only from an explicitly labelled header cell. */
export function readOptionalIdentity(page:PdfPage):string{
 const label=page.items.find(i=>/^(TC|TCKIMLIK(NO|NUMARASI)?|TCNO)$/.test(normalize(i.text).replace(/[^A-Z]/g,'')));
 if(!label)return '';
 const right=atRow(page,label.y).find(i=>i.x>=label.x+label.width&&i.x<label.x+label.width+180);
 const value=right?.text.trim()??under(page,label);
 return /^\d{11}$/.test(value)?value:'';
}
