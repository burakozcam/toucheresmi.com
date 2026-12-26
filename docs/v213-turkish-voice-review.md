# v2.1.3 — Türkçe ses incelemesi ve gerçek kabul sınırları

**Güncel KAI görünümü:** [Konuşma odaklı arayüz, transkript gizliliği ve seçilebilir animasyonlar](v213-kai-voice-review.md). Aşağıdaki önceki ses altyapısı/ölçümleri kendi kaynak kapsamıyla korunur.

**26 Aralık ek güncelleme:** Kullanıcı Vosk indirme/kurulumunu açıkça onayladı; model kuruldu ve gerçek tarayıcı motoruyla iki sesli uçtan uca görüşme çalıştı. Güncel doğruluk, CPU/RAM, lisans ve yerel/canlı farkları [Vosk / SODA karşılaştırmasında](v213-vosk-comparison.md). Fiziksel kabul hâlâ açık. Aşağıdaki ilk aşama kanıtları tarihsel kapsamıyla korunur.

26 Aralık 2026, Europe/Istanbul. **Yerel inceleme hazır; fiziksel Türkçe görüşme kabulü tamamlanmadı. Nihai ses seçilmedi.** Üretim/cPanel/Aiven, gerçek öğrenci hesabı ve AI tasarım adayları değiştirilmedi. Commit, push, deploy, migration ve Prisma generate yok.

## Dinlenebilir ekran

[Türkçe ses laboratuvarını aç](http://127.0.0.1:3223/). Aynı beş cümle için iki sesle **10 gerçek WAV** vardır. Oynatıcılar kullanıcı tıklayınca dosyayı çalar; ana sayfada veya sayfa açılışında model/ses dosyası indirilmez. Kadın aday İlkiz, erkek aday Fahrettin; tarayıcı yerel Türkçe ses sunarsa bunlar da aynı cümlelerle denenebilir. Aynı anda tek oynatma/görüşme çalışır. Açık/koyu tema ve altı ekran genişliği denetlendi.

Bu Linux Mint 22.3 / Chrome 159 ortamında native `speechSynthesis` yerel Türkçe ses sayısı hâlâ **0**. İzole yerel Piper motoru iki ayrı sinir ağı sesi sağlar; tarayıcı listesini değiştirmiş gibi gösterilmez. Paketler `/tmp/ks-v213-voice-venv`, modeller ve sentetik örnekler ignore edilen `test-results/v213-voice-real/` içindedir. Sistem çapında ses/apt kurulumu yapılmadı; ürünün npm bağımlılıkları değişmedi.

| Ses | Yerel model | Lisans/provenans | Karar |
| --- | ---: | --- | --- |
| Fahrettin medium | 63.201.294 byte / 60,27 MiB | Sabit eski model kartı kendi verisini CC0 olarak bildiriyor; **Lessac tabanından türetilmiş**. Yalnız kartın CC0 satırına bakılarak ticari kullanım onaylanamaz. | Yerel araştırma/dinleme adayı, nihai ürün onayı yok |
| İlkiz | 63.516.174 byte / 60,57 MiB | Yayıncı kadın ses ve MIT beyan ediyor; eğitim verisi/taban zinciri belgelenmemiş, kartta doldurulmamış alanlar var. | Gerçek yerel dinleme adayı; ticari hak zinciri ayrıca doğrulanmalı |

Piper 1.9.2 motoru **GPL-3.0-or-later**; model lisansından ayrıdır. Model dosyaları, motor veya örnekler web ürününe/cPanel’e dağıtılmadı. Kaynak ve SHA256’lar `model-manifest.json`, üçüncü taraf kartlar `models/*-MODEL_CARD.md` içindedir. [Piper lisans açıklaması](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/LICENSING.md), [ticari kullanım zinciri](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md), [İlkiz kartı](https://huggingface.co/ilkeraktuna/piper-tts-tr-ilkiz-medium).

Kullanıcının beş örnek metni aynen ekranda görünür. Sesli okuma için 475,32 “dört yüz yetmiş beş virgül otuz iki”, 18/2 doğru-yanlış sayıları kelimelerle sunulur. Yüzde, sıfırlı ondalık, negatif değer, temel matematik operatörleri ve “8. Sınıf / 3. Deneme” sıra sayıları ele alınır. **Yazılı yanıt, puan, hesaplama ve eşleştirme verisi değiştirilmez.** Ek telaffuz alanında sayı/yüzde/matematik seçilen sesle gerçekten üretilebilir. Hız 0,85–1,1× aralığındadır; doğallık ve telaffuz için kullanıcı değerlendirmesi vardır. Ölçülmüş/insan tarafından verilmiş bir MOS kalite puanı uydurulmadı.

## Türkçe tanıma paketi ve mevcut engel

Kullanıcı ayrı Chrome deneme profilinde tr-TR kurulumu için açık onay verdi. `available()` başlangıçta `downloadable` idi; onaylı `install({langs:['tr-TR'],processLocally:true})` çağrısından sonra **`available` doğrulandı**. Profil `/tmp/ks-v213-voice-chrome`; kişisel Chrome profili kullanılmadı. Kurulum mikrofonu açmadı.

İlk otomasyon tarayıcısının bileşen güncellemesini kapatan varsayılanları kurulumun beklemesine neden oldu. Yalnız deneme tarayıcısında bu otomasyon engeli kaldırıldı. 120 saniyelik ara gözlem başarı sayılmadı; son hazır durum esas alınır (`language-installation.json`).

Diskte Türkçe paket 63.955.324 byte; ortak SODA kitaplığı 40.056.940 byte ölçüldü. Chrome’un ayrıca otomatik hazırladığı en-US bileşeni 202.550.283 byte’tı; kullanılmayan bu deneme önbelleği temizlendi, ayrı başlatıcıda gereksiz ön indirme kapatıldı. Türkçe ve ortak SODA korundu. Bu boyut Türkçe paket diye sunulmaz. Bunlar tarayıcının kendi ayrı profilindeki bileşenleridir, ana sayfanın model indirmesi değildir. [MDN paket kurulumu](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/install_static), [erişilebilirlik ve kurulumun durumu açığa çıkarması](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/available_static).

Ürün ve laboratuvarda paket yalnız açık onay düğmesiyle hazırlanır; hydration otomatik indirme başlatmaz. `unsupported`, `unavailable`, `downloadable`, `downloading`, `available` ve hata ayrılır. Harici tanımaya otomatik geçiş kaldırıldı; `processLocally=true` korunur. Mikrofon ve cihaz üstü paket politikası aynı dört asistan rotasıyla sınırlıdır.

**Gerçek tanıma testi başarı olarak kapanmadı:** gerçek Chrome/SODA motoruna sentetik WAV’dan `start(audioTrack)` ve sentetik mikrofon yolu ile giriş denendi. Paket hazır ve tanıma başlangıç olayı var; final transkript elde edilemedi. Taşıma/cihaz/motor ayrımı henüz kesin kök neden değildir. Bu sonuç “Türkçe modelin doğruluğu %0” veya “bütün fiziksel cihazlarda çalışmaz” diye yorumlanamaz. WER başarısı, doğru eğitim terimi veya gerçek görüşme gecikmesi iddia edilmez. Başarısız denemeler `real-asr-synthetic-track.json`, `real-asr-synthetic-microphone.json` ve günlüklerde ayrı saklanır. Model hazır olması ile tanıma kabulü birbirinin yerine konulmadı. [MDN ses izi girişi](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/start), [Chromium sentetik mikrofon konusu](https://issues.chromium.org/issues/40278497).

Alternatif Vosk küçük Türkçe modelinin yaklaşık 35 MB ve Apache-2.0 olduğu doğrulandı. Ayrı onay daha sonra kullanıcı tarafından verildi; model indirildi/kuruldu. Güncel tarayıcı denemesi 36 sentetik cümlede 46/260 hata (normalize WER %17,69) verdi; [güncel karşılaştırma](v213-vosk-comparison.md). Sağlayıcı Türkçe model için WER garantisi yayımlamıyor; gerçek korpusla ayrıca ölçülmelidir. [Vosk model tablosu](https://alphacephei.com/vosk/models.html).

## Karşılıklı görüşme ve kaynaklar

Mevcut `VoiceConversation` ve yetkili `ask/context` yolu korunur. Tek recognizer, epoch/turn koruması, sınırlı yeniden deneme, iptal, mikrofon kapatma ve bitirme sürer. Final sonuçlar indeksle tutulur; tekrar gelen aynı sonuç soruyu çoğaltmaz. Tarayıcının doğal `speechend` olayı sonrasında final sonucu almak için kısa durdurma akışı vardır. Native uzun TTS yanıtları cümlelere ayrılır; bitiş yalnız son cümleden sonra yeniden dinlemeyi açar. “Söz al” sesi kesip dinlemeye döner; tam çift yönlü otomatik sesle söz kesme kabulü verilmedi.

Sentez sırasında recognizer ve uygulamanın mikrofon akışı kapatılır. Yerel motorda başlamış kısa sentez işi istemci iptalinden sonra tamamlanabilir; iptal edilen çıktı oynatılmaz veya saklanmaz. Gizli sekme, gizlenen öğrenci paneli, görüşmeyi bitirme ve unmount; track, AudioContext, sentez, fetch, timer ve ObjectURL kaynaklarını bırakır. Yankı önleyici getUserMedia tercihleri korunur; fiziksel hoparlör yankısı için ayrıca cihaz testi gerekir.

Laboratuvar gerçek mikrofonla seçilen eğitim cümlesini tanırsa normalize WER ve konuşma bitişi→sonuç süresini gösterir. Sohbet denemesinde yanıt, sentez başlangıcı ve bitiş bildirimi→oynatma süreleri toplanır. Bunlar tarayıcı API olaylarıdır; fiziksel son fonem/hoparlör gecikmesi değildir. Desteklenen tarayıcı JS heap’i ile yerel TTS sürecinin CPU/RSS ölçümü ayrıdır. Son TTS işi ortak yerel motora aittir; başka bir yerel denemeden gelmiş olabilir. JSON indirmesi ham ses ve sohbet metni içermez. Fiziksel cihaz onayı kutusu kullanıcı beyanıdır, otomatik sertifika değildir.

## Platform ve alternatifler

| Platform/alternatif | Araştırma sonucu ve sınır |
| --- | --- |
| Linux Mint | Bu Chrome’da native Türkçe ses yok. Speech Dispatcher sistemde mevcut; bunun Chrome’a Türkçe ses sağladığı doğrulanmadı. Yerel neural Piper iki gerçek dinleme sağlar. eSpeak’in mekanik sesi nihai kalite çözümü olarak seçilmedi. |
| Windows | Microsoft yerleşik Türkçe listesinde Tolga vardır; aynı listede Türkçe kadın ses yoktur. Narrator’ın “natural voices” listesi Türkçeyi kapsamıyor. Kurulum Speech / Manage voices üzerinden; tarayıcıda görünmesi ve `localService` ayrıca kontrol edilir. [Microsoft](https://support.microsoft.com/en-us/accessibility/windows/narrator/appendix-a-supported-languages-and-voices) |
| Android | Motor/dil/hız ve ses verileri erişilebilirlikte yönetilir; Google veya cihaz üreticisi seçenekleri değişir. İndirilmiş Türkçe veri ve tarayıcının gerçekten sunduğu yerel ses denenmelidir. Bu cihazda çalıştırılmadı. [Google](https://support.google.com/accessibility/android/answer/6006983?hl=tr) |
| macOS | Accessibility / Read & Speak içinden ses indirilip önizlenebilir. İşletim sistemindeki her sesin Safari Web Speech’e sunulduğu varsayılmaz. Cihaz testi açık. [Apple](https://support.apple.com/en-euro/guide/mac-help/mchlp2290/27/mac/27) |
| iOS/iPadOS | Accessibility / Spoken Content veya VoiceOver’da dil ve geliştirilmiş ses seçilir; geliştirilmiş sesler 100 MB üzeri olabilir. Safari’de cihaz üstü tanıma ve yerel ses feature-detect edilmelidir; harici moda düşülmez. [Apple](https://support.apple.com/en-us/111798) |
| Piper DFKI | Modelin veri lisansı CC BY-NC-SA 4.0; ticari Kurumsal Sınav için onaylanmış ücretsiz seçenek diye sunulmadı. [Kart](https://huggingface.co/rhasspy/piper-voices/blob/main/tr/tr_TR/dfki/medium/MODEL_CARD) |
| FreyaTTS-small | Türkçe odaklı 183M parametre, Apache-2.0 beyanı; ana ağırlık dosyası 732.811.956 byte, ek AudioVAE gerekir. Yayıncının M3/4090 hızları bu Linux ölçümü değildir. Büyük model indirilmedi; cPanel/ana sayfaya eklenmedi. [Model ve koşullar](https://huggingface.co/freyavoice/freya-tts-small) |
| Bulut/ücretli sesler | Kullanıcı onayı olmadan API veya harici işleme eklenmedi. İşletim sistemi ses adlarıyla ücretli bulut sesleri eşitlenmedi. |

## Yerel ölçüm ve doğrulama

İki aday / beş cümle / iki CPU inference thread’i ile gerçek Piper sentezi yapıldı. Kontrol edilen BLAS profiliyle model soğuk açılışı dahil ilk iş 1,60–1,74 sn; diğer kısa işler 316–486 ms. Bu on örnekte tepe süreç RSS yaklaşık 228 MiB ve toplam üç thread görüldü. HTTP sunucusu ve uzun metin işleri başka RAM/thread değerleri gösterebilir. CPU-ms duvar saati değildir. İlk farklı BLAS ortamı ayrı JSON’da saklanır; sonuçlar karıştırılmadı. `synthesis-benchmark.json`, model sürümleri ve gereksinim kilidi kaynak kapsamını belirtir.

Gerçek ürün `/demo/ogrenci` ekranında yerel ses keşfi → geçici aday seçimi → mevcut asistan yanıtı → gerçek Piper HTTP sentezi → Blob AudioElement oynatma ayrıca geçti (`product-piper-browser.json`). Bu özel kontrolde recognition ve mikrofon girdisi mock/sentetiktir; TTS ve oynatma gerçektir, çıkış headless sessizdir.

WAV’larda gerçek PCM, sıfırdan büyük enerji ve sıfır kırpılmış örnek doğrulandı; bu insan doğallık/telaffuz onayı değildir. Gerçek Chrome 10 WAV’ı **muted headless** oynatmada çözdü; fiziksel hoparlör kabulü diye sayılmaz. 12 tema/genişlik ekranı var. Native recognition/synthesis mock’lu 28 asistan regresyonu ayrıca geçer; gerçek tanıma sonucuyla birleştirilmez. Web tip kontrolü/build ve mevcut tam test paketi teknik kanıttır; fiziksel kalite değildir.

İlk tam test komutu projenin `npm test` içindeki 512 MiB heap sınırını kullanmadı; bellek admission koruması ve yeni yardım kimlikleri nedeniyle başarısızdı. Yardım kimlikleri üretildi; üretim kaynak kontrolleri değiştirilmeden doğru npm profiliyle 775/775 geçti; son gecikme/izin testi dahil o aşamanın paketi 776/776 oldu. Vosk ek sözleşme testleriyle güncel sonuç 781/781; Test Merkezi 784 katalog/781 passed/3 eski not_run kaydıdır. İlk başarısız log silinmedi. Yeni testler mevcut Test Merkezi üreticisiyle ayrıca güncel kaynak hash’ine bağlandı; bunun için kullanılan test deposu ayrılmış geçici dizindir. Önceki aşamanın Test Merkezi kataloğunda 779 kayıt/776 passed/3 not_run vardı: `tests/v180.test.ts` içindeki üç eski test başlangıç runner’ında da import edilmiyordu. Bunlar çalıştı/başardı diye sayılmadı, assertion silinmedi; `preexisting-catalog-omissions.json` eski build hash’iyle karşılaştırmayı kaydeder. Bu kapsam eksikliği ses değişikliğinin yeni sonucu değildir. Önceki aşamanın kesin sonucu `test-results/v213-voice-real/acceptance.json`, güncel Vosk aşaması `test-results/v213-vosk/acceptance.json` içindedir; eski 766/112 tekrar koşulmuş gibi sayılmaz.

## Fiziksel deneme ve yeniden açma

Sistem ayarları salt okunur kontrol edildi: varsayılan dijital mikrofon ve çıkış sessizde değil, mikrofon seviyesi %94; ayar değiştirilmedi. Bu ses yakalama veya fiziksel kalite kanıtı değildir. Hazır pencerede uygulama kaynakları0 ve mikrofon izni `prompt` idi.

1. Ayrı Chrome deneme penceresindeki laboratuvarda örnek sesleri hoparlör/kulaklıkla dinle. Ses ve hız seçimi bu denemeye aittir.
2. Türkçe paketi kontrol et; yalnız `available` olduğunda mikrofon denemesini başlat. Normal kişisel tarayıcıdan açarsan o profil için de açık kurulum onayı gerekebilir; hazır profilin durumunu başka profilde hazır diye göstermeyiz.
3. Eğitim cümlelerini doğal söyleyip sus; gelen metni gözden geçir. Metin gelmezse görüşmeyi başarılı sayma. Ortam/cihazı ve hata metnini kaydet; gerçek öğrenci bilgisi söyleme.
4. Görüşmeyi bir kez başlat; “Son sınavım kaç puan? → Peki matematik? → Öncekiyle kıyasla.” dene. Demo aynı kurgusal Ezgi/475 puan motorudur; örnek TTS cümlesindeki 475,32 gerçek demo sonucu gibi sunulmaz.
5. “Söz al”, mikrofon kapat/aç, sekme gizleme ve bitirmeyi dene. Uygulama sayaçları sıfırlanmalı; tarayıcının mikrofon göstergesini de kontrol et. Doğallık/telaffuz değerlendirmesi ve metinsiz JSON ölçümünü indir.

Proje kökünden `node design-reviews/v213-voice/prepare.cjs`, ardından `node design-reviews/v213-voice/start.cjs` sunucuyu açar. Var olan izole TTS ortamı `/tmp/ks-v213-voice-venv` gerekir. `node design-reviews/v213-voice/open-browser.cjs --background` hazır ayrı Chrome profilini açar; fiziksel mikrofonu kendiliğinden başlatmaz. Model indirme ve üçüncü taraf motor yeniden kurulumu sessiz bir ana sayfa işlemi değildir.

**Açık kabul:** fiziksel Türkçe tanıma, gerçek karşılıklı ses akışı, hoparlör/yankı ve insan ses kalitesi; diğer platform/cihazlar; ticari ses hak zinciri; nihai ses seçimi. PDF, sınav yükleme, analiz ve AI animasyon kaynakları başlangıç hashleriyle korunur. Ham mikrofon kaydı saklayan bir servis, harici LLM, ücretli ses API’si veya cPanel ses modeli eklenmedi.
