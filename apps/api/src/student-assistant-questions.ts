import type {Intent} from './student-assistant';

export type AssistantQuestion={text:string;intent:Intent;followUp?:boolean};
export type AssistantQuestionCategory={title:string;questions:AssistantQuestion[]};

const category=(title:string,intent:Intent,texts:string[],followUp=false):AssistantQuestionCategory=>({
 title,
 questions:texts.map(text=>({text,intent,...(followUp?{followUp:true}:{})}))
});

export const studentAssistantQuestionCategories:AssistantQuestionCategory[]=[
 category('Son sınav ve puan','score',['Son notum ne?','En son denemede kaç puan aldım?']),
 category('Son sınav ve puan','latest',['Son sınavımı göster.','Son sınavımın adı neydi?','Son sınavım ne zaman yapıldı?']),
 category('Son sınav ve puan','totals',[
  'Bu sınavda kaç soru vardı?'
 ]),
 category('Son sınav ve puan','correct',['Son sınavda kaç doğru yaptım?']),
 category('Son sınav ve puan','wrong',['Son sınavda kaç yanlışım var?']),
 category('Son sınav ve puan','blank',['Son sınavda kaç boş bıraktım?']),
 category('Son sınav ve puan','net',['Son netim kaç?']),
 category('Derslere göre sonuçlar','net',['Matematik netim kaç?']),
 category('Derslere göre sonuçlar','wrong',['Türkçede kaç yanlışım var?']),
 category('Derslere göre sonuçlar','correct',['Fen Bilimlerinde kaç doğru yaptım?']),
 category('Derslere göre sonuçlar','blank',['İngilizcede kaç boşum var?']),
 category('Derslere göre sonuçlar','totals',['Sosyal Bilgiler sonucum nasıl?','Din Kültürü sonucumu göster.']),
 category('Derslere göre sonuçlar','totals',['Tüm derslerin doğru, yanlış ve boşlarını göster.']),
 category('Derslere göre sonuçlar','mostWrong',['En çok hangi derste yanlışım var?']),
 category('Derslere göre sonuçlar','bestLesson',['Bu sınavda en iyi dersim hangisi?']),
 category('Derslere göre sonuçlar','totals',['Ders ders netlerimi yazar mısın?']),
 category('Yanlış sorular ve kazanımlar','outcomes',[
  'Türkçedeki yanlışlarım hangi konulardan?','Fen yanlışlarımın kazanımları ne?',
  'En çok hangi konuda yanlış yaptım?','Çarpanlar ve katlarda kaç yanlışım var?',
  'Aynı kazanımdan yanlış yaptığım soru numaralarını göster.','Bu sınavdaki eksik konularımı ders ders göster.'
 ]),
 category('Yanlış sorular ve kazanımlar','repeatOutcomes',['Hangi kazanımlarda tekrar eden yanlışım var?']),
 category('Yanlış sorular ve kazanımlar','wrong',['Son sınavımdaki yanlış soruları göster.','Matematikte hangi soruları yanlış yaptım?']),
 category('Video ve konu tekrarı','videos',[
  'Son sınavımdaki yanlışlar için video var mı?','Matematikteki yanlışlarımın konu videolarını aç.',
  'Türkçedeki eksiklerim için hangi videoyu izleyebilirim?','Çarpanlar ve katlar videosu var mı?',
  'Matematikte yanlış yaptığım 12. sorunun konusu ne?','Türkçe 5. sorunun kazanımı için video var mı?',
  'Fen konularım için video göster.','Bu sınavda video eklenmiş kazanımları göster.'
 ]),
 category('Video ve konu tekrarı','videos',['Bir önceki denemedeki yanlışlarım için video var mı.']),
 category('Video ve konu tekrarı','wrong',['Yanlışlarımı izleyerek öğren.']),
 category('Çalışma planı','study',[
  'Hangi konuları tekrar etmeliyim?','Bugün ne çalışayım?','Nereden başlamalıyım?','Sadece 20 dakikam var, ne çalışayım?',
  'Matematiğe çalışmaya hangi konudan başlayayım?','Türkçe için kısa bir tekrar planı ver.',
  'Son sınavıma göre üç çalışma önerisi ver.','Bir sonraki denemeden önce neyi tekrar edeyim?',
  'Çok boş bıraktığım ders için ne yapayım?','Bu hafta hangi iki konuya öncelik vereyim?',
  'Önce video mu izleyeyim, soru mu çözeyim?'
 ]),
 category('Karşılaştırma ve gelişim','compare',[
  'Önceki sınavla karşılaştır.','Netim artmış mı?','Son iki denemede puanım nasıl değişti?',
  'Matematik netim önceki sınavdan yüksek mi?','Önceki sınava göre daha az boş bırakmış mıyım.',
  'İlk ve son yayımlanmış sonuçlarımı göster.','Son sınavlarımın gelişim özetini göster.'
 ]),
 category('Karşılaştırma ve gelişim','improved',['En çok gelişen ders hangisi?']),
 category('Karşılaştırma ve gelişim','decline',['Hangi derste gerilemişim?']),
 category('Karşılaştırma ve gelişim','highest',['En yüksek puan aldığım sınav hangisi?']),
 category('Karne ve sıralama','report',[
  'Karnemi aç.','Son sınavımın karnesini PDF olarak indirebilir miyim?','Bir önceki sınavın karnesine git.'
 ]),
 category('Karne ve sıralama','results',['Tüm sınavlarımı nereden görebilirim.']),
 category('Karne ve sıralama','ranking',[
  'Sınıfımda kaçıncıyım?','Kurum sıralamam kaç?','Genel sıralamam var mı?','Bu sınava kaç kişi katıldı?'
 ]),
 category('Karne ve sıralama','help',['Cevap anahtarını nereden açabilirim?','Karnemde puan görünmüyor, neden?']),
 category('Hava durumu','weather',[
  'Hava nasıl?','Hava nası?','Bugün hava nasıl?','Yarın hava nasıl olacak?','Yarın hava durumu ne?',
  'Yarın hava kaç derece?','Bugün yağmur var mı?','Yarın yağmur yağacak mı?','Bugün şemsiye alayım mı?',
  'Yarın dışarısı soğuk olur mu.'
 ]),
 category('Asistan ve panel kullanımı','help',[
  'Sana ne sorabilirim?','Neler yapabiliyorsun?','Sonuçlarımı nereden açacağım?','Öğrenci panelinde neler var?',
  'Duyurularımı nasıl görürüm?','Yanlış yaptığım soruları nereden bulurum?','Videoları nereden izleyebilirim?',
  'Analizim ekranında ne var?','Karnemi telefona nasıl indiririm?','Oyunlara nereden girebilirim?'
 ]),
 category('Sohbeti devam ettiren sorular','follow',['Peki matematikte?','Türkçe için de göster.'],true),
 category('Sohbeti devam ettiren sorular','latest',['Bir önceki sınavda kaçtı?']),
 category('Sohbeti devam ettiren sorular','report',['Aynı sınavın karnesini aç.'],true),
 category('Sohbeti devam ettiren sorular','videos',['O kazanımın videosu var mı?'],true),
 category('Sohbeti devam ettiren sorular','wrong',['Sadece yanlışları göster.','Soru numaralarını da yaz.'],true),
 category('Sohbeti devam ettiren sorular','weather',['Peki yarın hava?']),
 category('Sohbeti devam ettiren sorular','follow',['Bunu daha kısa anlat.'],true),
 category('Sohbeti devam ettiren sorular','study',['Bana ilk yapacağım şeyi söyle.'],true)
];

export const studentAssistantQuestions=studentAssistantQuestionCategories.flatMap(group=>group.questions);
export const studentAssistantExamples=[
 'Son notum ne?','Hangi konuları tekrar etmeliyim?','Bugün ne çalışayım?','Karnemi aç.','Yarın hava nasıl olacak?'
];

/** Comparative examples require two distinct accessible published exams. Unknown counts fail closed. */
export function availableAssistantQuestion(text:string,examCount:number){
 const question=studentAssistantQuestions.find(q=>q.text===text);
 if(examCount>=2)return true;
 return !(['compare','improved','decline','highest','repeatOutcomes'].includes(question?.intent??'')||/önceki|gelişen|gelişim|karşılaştır/i.test(text));
}
