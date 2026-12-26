export const kaiText=(s:string)=>s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
export const kaiDialoguePhrases={
 identity:['sen kimsin','kimsin','kendini tanitir misin'],name:['adin ne','senin adin ne','ismin ne'],creator:['seni kim gelistirdi','seni kim yapti','hangi platforma aitsin'],
 knownData:['benim hakkimda ne biliyorsun','beni taniyor musun'],dataAccess:['sinav sonuclarimi gorebiliyor musun','sonuclarima erisebiliyor musun'],aiNature:['yapay zeka misin','sen bir yapay zeka misin'],
 repeat:['tekrar et','tekrar eder misin','bir daha soyle','bir daha soyler misin','son yanitini tekrarla'],summary:['performansimi ozetle','sinav performansimin ozeti','son sinavimi ozetle'],nextStep:['siradaki adim ne','bir sonraki adimim ne','simdi ne yapmaliyim'],correction:['yanlis anladin','beni yanlis anladin'],tool:['arac istegi'],
 peace:['selamun aleykum','selamunaleykum','selamun aleykum kayi','selam aleykum','selamun aleykum kai','selamunaleykum'],peaceReply:['aleykum selam','aleykumselam','aleykum esselam'],bored:['canim sikiliyor','sikildim','canim sikildi'],reluctant:['bugun ders calisasim yok','ders calismak istemiyorum','bugun ders calismak istemiyorum','bugun ders calistim yok'],chat:['biraz sohbet edelim','sohbet edelim','konusalim'],internet:['internet istegi'],activity:['etkinlik istegi']
} as const;
export type KaiSocialIntent=keyof typeof kaiDialoguePhrases|'help'|'greeting'|'thanks'|'farewell'|'wellbeing';
export function kaiSocialIntent(message:string):KaiSocialIntent|undefined{
 const raw=kaiText(message).replace(/^(?:kai|kayi) (?:ya )?/,'').replace(/ lutfen$/,'');
 const text=({slm:'selam',mrb:'merhaba',meraba:'merhaba',nasilsn:'nasilsin','nasil sin':'nasilsin',nbr:'naber','nab er':'naber',tesekurler:'tesekkurler',tesekur:'tesekkurler','selamin aleykum':'selamun aleykum'} as Record<string,string>)[raw]??raw;
 for(const [key,phrases]of Object.entries(kaiDialoguePhrases))if((phrases as readonly string[]).includes(text))return key as keyof typeof kaiDialoguePhrases;
 if(/^(?:(?:sana|size) )?ne sora? ?bilir(?:im|in|im ki)?$/.test(text)||/^(?:sana )?ne sorabil(?:irim|im|ir)$/.test(text)||['sana ne sorabilirim','sana ne sora bilirim','sana ne sorabilim','sana ne sorabilin','sana ne sora bilirim','sana ne sorabilir im','sana ne sorabilirim ben','sana ne sorabilirim ki','neler yapabiliyorsun','neler yapabilirsin','ne yapabiliyorsun','bana nasil yardimci olabilirsin','nasil yardim edebilirsin','bana yardim et','yardim eder misin','yardim'].includes(text))return 'help';
 if(/^(merhaba|merhabalar|selam|selamlar|gunaydin|iyi aksamlar|iyi gunler)( kai| kayi)?$/.test(text))return 'greeting';
 if(['tesekkurler','tesekkur ederim','sag ol','cok tesekkurler','sagol'].includes(text))return 'thanks';
 if(['gorusuruz','hosca kal','iyi geceler','kendine iyi bak'].includes(text))return 'farewell';
 if(['nasilsin','naber','ne haber','iyi misin'].includes(text))return 'wellbeing';
}
export const publicKaiQuestion=(text:string)=>['identity','name','creator','aiNature','help'].includes(kaiSocialIntent(text)??'');
export const kaiCapabilities=[
 {id:'results',text:'Sonuçların puan, net ve doğru-yanlış özetlerini anlatabilirim'},
 {id:'evidence',text:'Uygun sonuçlarda ilerlemeyi, güçlü ve zorlanılan dersleri karşılaştırabilirim'},
 {id:'study',text:'Kayıtlı eksiklerden günlük tekrar ve sonraki adımı önerebilirim'},
 {id:'tools',text:'Mevcut sayaç, yanlış defteri, not taslağı ve çalışma planını açmana yardımcı olabilirim'}
] as const;
export function kaiSocialReply(intent:string|undefined,examCount:number){switch(intent){
 case 'identity':return 'Ben KAI, Kurumsal Sınav’ın eğitim yardımcısıyım. Sonuçlarını anlamana ve sonraki çalışma adımını seçmene yardımcı olurum.';
 case 'name':return 'Adım KAI; Kayı diye okunur.';
 case 'creator':return 'Kurumsal Sınav platformu için geliştirildim. Platformun öğrenci çalışma alanının bir parçasıyım.';
 case 'aiNature':return 'Kurumsal Sınav’ın analiz yardımcısı KAI’yım. Bu sürümde belirli kurallar ve erişimine açık verilerle çalışıyorum; her konuda yanıt üreten bir model değilim.';
 case 'knownData':return examCount?`Bu oturumda sana açılmış ${examCount} sınav sonucunu inceleyebiliyorum. Puan, net, ders ve varsa kazanım kayıtlarıyla sınırlıyım; kişiliğin veya hayatın hakkında çıkarım yapmam.`:'Bu oturumda erişebildiğim yayımlanmış sınav sonucu yok. Söylemediğin kişisel bilgileri bildiğimi varsaymam.';
 case 'dataAccess':return examCount?`Evet, yalnız hesabına açılmış ${examCount} yayımlanmış sonuç bu yanıta alınmış. Diğer öğrencilerin ve yayımlanmamış sonuçların bilgilerini göremem.`:'Şu anda bu oturumda sana açılmış sonuç bulunmuyor. Bağlanmamış veya yayımlanmamış sonuçları göremem.';
 case 'help':return kaiCapabilities.map(c=>c.text+'.').join(' ')+' Yalnız sana açılmış verileri kullanırım; not kaydı onayını bekler.';
 case 'greeting':return 'Merhaba, ben KAI. Birlikte sonuçlarına ve çalışma adımlarına bakabiliriz.';
 case 'thanks':return 'Rica ederim, ne zaman istersen buradayım.';
 case 'farewell':return 'Görüşürüz, kendine iyi bak.';
 case 'wellbeing':return 'Teşekkür ederim, buradayım ve sohbet etmeye hazırım.';
 case 'peace':return 'Aleyküm selam, hoş geldin.';
 case 'peaceReply':return 'Hoş geldin, sohbet etmek güzel.';
 case 'bored':return 'Bazen insanın canı sıkılabiliyor. İstersen bir bilmece, kelime oyunu ya da kısa bir hikâyeyle vakit geçirebiliriz.';
 case 'reluctant':return 'Her gün aynı enerjide olmak zorunda değilsin. Biraz mola verebiliriz; istersen sadece sohbet edelim.';
 case 'chat':return 'Olur. Kısa bir hikâye, bilmece, İngilizce pratik ya da günlük hedef seçebiliriz. Şimdilik bu küçük, hazırlanmış etkinliklerle sohbet edebiliyorum.';
 case 'correction':return 'Düzeltelim. Hangi dersi veya sınavı kastettiğini bir daha söyler misin?';
 default:return null;
}}
export function shortKaiSpeech(text:string){if(text.length<=440)return text;const lines=text.split('\n').map(s=>s.trim()).filter(Boolean);let short=lines.slice(0,2).join(' ');if(short.length>390){const at=short.lastIndexOf(' ',390);short=short.slice(0,at>100?at:390).replace(/[,:;]$/,'')+'…'}return short+' Ayrıntılar yazılı yanıtta yer alıyor.'}
export function correctedKaiQuestion(message:string){const text=kaiText(message),negated=text.match(/^(?:hayir )?.{2,80} degil (.+)$/);if(negated)return negated[1];return text.replace(/^(?:hayir|yanlis anladin|beni yanlis anladin) /,'')!==text?text.replace(/^(?:hayir|yanlis anladin|beni yanlis anladin) /,''):message;}
