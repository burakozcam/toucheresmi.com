export const normalizeStudentText=(text:string)=>text.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
const shortcuts:Record<string,string>={slm:'selam',mrb:'merhaba',snav:'sinav',sonav:'sinav',snavi:'sinavi',snv:'sinav',kç:'kac',kc:'kac',aldm:'aldim',mat:'matematik',matda:'matematik',matta:'matematik',trkce:'turkce',tr:'turkce',ing:'ingilizce',dkab:'din',napcam:'ne yapacagim',karsilastr:'karsilastir',kiyas:'kiyasla',sonuncu:'son',kotumuyum:'kotu muyum'};
const words=('sinav sinavi sinavim sinavlar sinavlarim sinavlarimi sonuc sonucum sonuclarim sonuclarimi sonuclari deneme denemem denememi matematik matematikte turkce turkcede ingilizce fen sosyal inkilap tarih din karsilastir kiyasla onceki oncekiyle goster getir kac puan puanim aldim net netim dogru dogrum yanlis yanlisim yanlislarim bos bosum kacinc kacincı siralama siralamam karne karnem karnemi sonucumu kazanım kazanim konular konu eksiklerim calisma calismaliyim calisayim onerisi oner ne yapacagim merhaba selam nasil nasilsin tesekkur ederim ortalama ortalamam toplam ilk en yuksek dusuk iyi kotu dersim sinif kurum genel notlarim defterim not kronometre simulator simulasyon haftalik program hedef gun kaldi lgs sure dakika soru yayinlari sayisal sozel ilerledim geriledim gelisim farkim').split(' ').map(normalizeStudentText);
/** Bounded Damerau edit distance; used for language tokens, never for student identity matching. */
export function tokenDistance(a:string,b:string){
 const matrix=Array.from({length:a.length+1},()=>Array<number>(b.length+1).fill(0));for(let i=0;i<=a.length;i++)matrix[i][0]=i;for(let j=0;j<=b.length;j++)matrix[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){matrix[i][j]=Math.min(matrix[i-1][j]+1,matrix[i][j-1]+1,matrix[i-1][j-1]+Number(a[i-1]!==b[j-1]));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])matrix[i][j]=Math.min(matrix[i][j],matrix[i-2][j-2]+1)}return matrix[a.length][b.length];
}
const vocabulary=[...new Set(words)],known=new Set(vocabulary);
export function canonicalStudentText(message:string,protectedWords?:Set<string>){return normalizeStudentText(message).split(' ').map(token=>{
 if(shortcuts[token])return shortcuts[token];if(token.length<4||token.length>24||known.has(token)||protectedWords?.has(token)||/\d/.test(token))return token;
 let score=token.length>=9?2:1,matches:string[]=[];
 for(const candidate of vocabulary){if(Math.abs(candidate.length-token.length)>score)continue;const distance=tokenDistance(token,candidate);if(distance<score){score=distance;matches=[candidate]}else if(distance===score)matches.push(candidate)}
 const roots=[...new Set(matches.map(word=>/^(dogru|yanlis|bos|net|sinav|sonuc|deneme|puan)/.exec(word)?.[1]??word))];return matches.length===1?matches[0]:roots.length===1?roots[0]:token;
}).join(' ');}
