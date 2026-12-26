import {turkishSpeechText} from '../../apps/web/lib/turkish-speech';
export const samples=[
 'Merhaba Ezgi! Bugün hangi konuyu birlikte çalışalım?',
 'Son sınavında 475,32 puan aldın.',
 'Matematikte 18 doğru ve 2 yanlışın var.',
 'Önceki sınavına göre 10 puanlık bir gelişme göstermişsin.',
 'Fen bilimlerinde basınç konusuna tekrar çalışmanı öneriyorum.'
];
export const speechSamples=samples.map((text,index)=>({index,text,spoken:turkishSpeechText(text)}));
export const recognitionTrials=[
 'Son sınavım kaç puan?', 'Peki matematik?', 'Öncekiyle kıyasla.',
 'Matematikte on sekiz doğru ve iki yanlışım var.',
 'Son sınavımda dört yüz yetmiş beş virgül otuz iki puan aldım.',
 'Fen bilimlerinde basınç kazanımını tekrar çalışmak istiyorum.',
 'Türkçe netim kaç?', 'Yüzde on iki virgül beş başarı artışı.',
 'Kazanım, sınav, net, puan, matematik, fen bilimleri.'
];
export function recognitionScore(reference:string,actual:string){
 const normalize=(s:string)=>turkishSpeechText(s).normalize('NFC').toLocaleLowerCase('tr-TR').replace(/\u0307/g,'').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();
 const expected=normalize(reference).split(' ').filter(Boolean),heard=normalize(actual).split(' ').filter(Boolean);
 const previous=Array.from({length:heard.length+1},(_,i)=>i);
 for(let i=1;i<=expected.length;i++){let diagonal=previous[0];previous[0]=i;for(let j=1;j<=heard.length;j++){const old=previous[j];previous[j]=Math.min(previous[j]+1,previous[j-1]+1,diagonal+Number(expected[i-1]!==heard[j-1]));diagonal=old}}
 return {referenceWords:expected.length,errors:previous[heard.length],wer:expected.length?previous[heard.length]/expected.length:null};
}
