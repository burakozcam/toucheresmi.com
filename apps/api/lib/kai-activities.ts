import {kaiText} from './kai-dialogue';
export const activityKinds=['quiz','riddle','word','math','english','story','goal'] as const;
export type KaiActivity={kind:typeof activityKinds[number];step:number};
export function validKaiActivity(v:unknown):v is KaiActivity{const a=v as KaiActivity;return !!a&&activityKinds.includes(a.kind)&&Number.isInteger(a.step)&&a.step>=0&&a.step<3}
// Small reviewed sets: arithmetic, elementary definitions and explicitly fictional stories.
const sets={
 quiz:[['Bir üçgenin iç açılarının toplamı kaç derecedir?','180','180 derece.'],['Suyun kimyasal formülü nedir?','h2o','H iki O.'],['Dünya’nın doğal uydusunun adı nedir?','ay','Ay.']],
 riddle:[['Ben giderim, o gider. Üstümde gölge eder. Nedir?','semsiye','Şemsiye.'],['Dört ayağı var, yürüyemez. Nedir?','masa','Masa.'],['Gece görünür, gündüz kaybolur; uzak bir güneş olabilir. Nedir?','yildiz','Yıldız.']],
 word:[['“Kalem” kelimesinin son harfiyle başlayan bir kelime söyle.','m','M ile başlamalı.'],['“Kitap” kelimesinin son harfiyle başlayan bir kelime söyle.','p','P ile başlamalı.'],['“Deniz” kelimesinin son harfiyle başlayan bir kelime söyle.','z','Z ile başlamalı.']],
 math:[['Yedi çarpı sekiz kaç eder?','56','56.'],['Yüzün dörtte biri kaçtır?','25','25.'],['On iki artı on sekiz kaç eder?','30','30.']],
 english:[['“Good morning” Türkçede ne demektir?','gunaydin','Günaydın.'],['“Kitap” İngilizcede nasıl söylenir?','book','Book.'],['“How are you?” sorusuna kısa bir İngilizce yanıt ver.','fine','Örneğin: I am fine, thank you.']]
} as const;
export function kaiActivityPrompt(current:KaiActivity){if(!validKaiActivity(current))return 'Etkinliği yeniden seçebilirsin.';return current.kind==='story'?'Harita bahçeyi mi, denizi mi gösteriyordu? İkisinden birini seç.':current.kind==='goal'?'Bugün için küçük bir hedef seçebilirsin.':sets[current.kind][current.step][0]}
export function kaiActivityReply(message:string,current?:KaiActivity){
 const text=kaiText(message);
 if(current&&/^(?:bitir|oyunu bitir|dur|yeter|cik|vazgec)$/.test(text))return {text:'Burada bırakalım. İstediğinde başka bir şey yapabiliriz.',activity:undefined};
 let kind:KaiActivity['kind']|undefined;
 if(/^(?:bilgi yarismasi|genel kultur)(?: yapalim| baslat| oynayalim)?$/.test(text))kind='quiz';
 if(/^(?:bir )?bilmece(?: sor| sorar misin| oynayalim)?$/.test(text))kind='riddle';
 if(/^kelime oyunu(?: oyna| oynayalim| baslat)?$/.test(text))kind='word';
 if(/^matematik duellosu(?: yapalim| baslat)?$/.test(text))kind='math';
 if(/^ingilizce (?:pratik|kelime|diyalog)(?: yapalim| baslat)?$/.test(text))kind='english';
 if(/^(?:birlikte )?hikaye(?: olusturalim| yazalim| baslat)$/.test(text))kind='story';
 if(/^gunluk hedef(?: belirle| belirleyelim)?$/.test(text))kind='goal';
 if(kind){
  if(kind==='goal')return {text:'Bugün için tek, küçük bir hedef seç: kısa bir tekrar, birkaç soru veya bir not. Kaydetmemi istersen içeriği yazıp “not et” diyebilirsin; kaydetmeden önce onayını beklerim.',activity:undefined};
  if(kind==='story')return {text:'Birlikte kısa bir hikâye: Bir çocuk kütüphanede ışıldayan bir harita buldu. Harita bahçeyi mi, denizi mi gösteriyordu? İkisinden birini seç. Bu, seçenekli bir hikâye; sınırsız metin üretmiyorum.',activity:{kind,step:0} as KaiActivity};
  return {text:sets[kind][0][0]+' İstersen “bitir” diyebilirsin.',activity:{kind,step:0} as KaiActivity};
 }
 if(!current||!validKaiActivity(current))return null;
 if(current.kind==='story'){
  if(!/^(bahce(?:yi)?|deniz(?:i)?)$/.test(text))return null;
  return {text:text.startsWith('bahce')?'Harita eski bir ağacı gösterdi. Çocuk ağacın altındaki kutuda bir mektup buldu: “En güzel keşif, merak etmektir.” Kısa hikâyemiz burada bitti.':'Harita kıyıya uzanıyordu. Çocuk sahilde bir şişenin içindeki notu buldu: “Denizi temiz tut, keşifler sürsün.” Kısa hikâyemiz burada bitti.',activity:undefined};
 }
 if(current.kind==='goal')return null;
 const row=sets[current.kind][current.step],raw=text.replace(/ derece$/,''),answer=({'elli alti':'56','yirmi bes':'25',otuz:'30','yuz seksen':'180','ha iki o':'h2o'} as Record<string,string>)[raw]??raw;
 // An unrelated command goes back to the regular assistant without being consumed.
 if(answer.split(' ').length>7||/sinav|netim|puan|defter|sayac|google|youtube|merhaba|selam/.test(answer))return null;
 const dictionary=['masa','mavi','muz','merak','pencere','para','portakal','zaman','zil','zebra'];
 if(current.kind==='word'&&answer.startsWith(row[1])&&!dictionary.includes(answer))return {text:'Bu sözcük küçük doğrulanmış listemde yok; yanlış olduğunu söylemiyorum. Başka bir kelime deneyebilir veya “bitir” diyebilirsin.',activity:current};
 const correct=current.kind==='word'?dictionary.includes(answer)&&answer.startsWith(row[1]):current.kind==='english'&&current.step===2?/\b(?:fine|good|well)\b/.test(answer):answer===row[1];
 const step=current.step+1;
 return {text:(correct?'Evet. ':'Bu örnekte beklediğim yanıt: ')+row[2]+(step<3?' '+sets[current.kind][step][0]:' Üç kısa turu tamamladık. İstersen burada mola verebiliriz.'),activity:step<3?{kind:current.kind,step} as KaiActivity:undefined};
}
