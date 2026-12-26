> Güncel premium görüşme ekranı, performans ve inceleme bağlantıları: [KAI premium teslimi](v213-kai-premium-review.md). Aşağıdaki kayıt önceki aşamanın tarihsel kabulüdür.

# v2.1.3 — KAI karakteri, konuşma ve gerçek sese tepki

26 Aralık 2026. **Nihai animasyon ve ses seçilmedi.** Commit, push, deploy, canlı DB, migration ve generate yapılmadı. Önceki v2.1.3 kabul kayıtları tarihsel kapsamlarıyla korunur.

[Yerel ürün demosu](http://127.0.0.1:3221/demo/ogrenci) · [Türkçe ses laboratuvarı](http://127.0.0.1:3223/) · [Önceki ses/lisans ve yerel–canlı raporu](v213-vosk-comparison.md)

## Yerel inceleme

Ürün demosunda **KAI ile konuş → Animasyon adayı → Gelgit / İpek / Nefes**, ardından **Görüşmeyi izle** seçilir. Başlangıçta aday yoktur; seçim yalnız sekmedeki önizlemedir. Dinleme/düşünme/konuşma ayrıca incelenebilir. Zorlanmış görsel durum, gerçek görüşme durumuyla uyuşmuyorsa ses ölçülüyormuş gibi hareket verilmez. Her ekranda tek canvas vardır; ana Kurumsal Sınav logosu değiştirilmedi.

Ses ayarlarından hazır yerel İlkiz/Fahrettin sesi ve Vosk seçilip görüşme başlatılabilir. Mikrofon yalnız bilgilendirme/onay ve başlatma sonrasında açılır. “Sana ne sorabilirim?”, “Önceki sınavımda matematik netim kaç?”, “Merhaba”, “Peki Türkçe?”, “Tekrar et” dizisi denenebilir. Öğrencinin ham/geçici transkripti kapalı kalır; altyazı da kapalı başlar ve yalnız KAI yanıtını gösterir.

Araç denemeleri: “25 dakikalık çalışma sayacı başlat”, “Sayacı durdur”, “Yarın matematik çalışacağımı not et”, “Yanlış defterimi aç”, “Son sınavımın analizini göster”, “Çalışma planımı aç”. Demo gerçek öğrenci kaydı yazmaz. Not isteği bir taslak açar; **Onaylıyorum, bu notu oluştur** düğmesine kadar kayıt oluşturmaz. “Yarın” İstanbul takvimindeki somut tarihle belirtilir; hatırlatıcı veya bildirim sözü verilmez.

## Gerçek ses ve görsel form

Mikrofon ve Piper oynatma sesi için RMS, zamana bağlı envelope, 70–350 / 350–2200 / 2200–6500 Hz bant enerjileri ve enerji artışı ölçülür. Tekrar kullanılabilir anlık FFT/PCM tamponları kayıt oluşturmaz; kalıcı saklama veya dış ses servisi yoktur. Vosk’un mevcut AudioContext/MediaStream kaynağı paylaşılır; ikinci mikrofon açılmaz. Native tanıma mevcut mikrofon analiz yolunu kullanır. Piper’ın gerçek HTMLAudioElement’i bir MediaElementAudioSource üzerinden analiz edilir. Bu bağlantılar [AnalyserNode](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode) ve [MediaElementAudioSourceNode](https://developer.mozilla.org/en-US/docs/Web/API/MediaElementAudioSourceNode) API’lerini kullanır.

Gelgit, İpek ve Nefes’in temel geometrisi ve üç sıvı ışık katmanı korunur. Ölçülen enerji; GLSL dış kontur deformasyonunu, hacmi, domain warping’i, katman geçirgenliğini, renk geçişlerini ve iç akışı etkiler. Yalnız hız değişmez. Envelope yaklaşık 45 ms attack / 200 ms release kullanır; kelime aralarında akış yumuşar. Dinleme daha açık, düşünme daha yoğun içe dönük, konuşma daha yayılan bir form kullanır. Büyük parlaklık sıçraması veya ekolayzer çubukları eklenmedi.

Native TTS ses örneklerini sunmadığında `available=false`, `source=native-tts` kalır; yalnız durum hareketi ve bunu açıklayan metin gösterilir. Rastgele/sentetik bir genlik gerçek analiz diye sunulmaz. Reduced-motion, görünürlük ve sekme duraklatması korunur; çizim en çok yaklaşık 30 fps, mevcut piksel/DPR sınırı ve tek render pass/üç katman sürer. Görüşme bitirme/unmount analiz bağlantılarını, oynatıcıyı, URL’yi ve AudioContext’i bırakır.

Gerçek Web Audio testinde osilatör → sentetik MediaStream → gerçek AnalyserNode kullanıldı. Animasyon zamanı sabitken sesin açılması üç tasarımın dış form alanını yaklaşık **%17–29** büyüttü; kontur genişliği, ışık ve renk dağılımı da değişti. Sessizlikte envelope sönümlendi. İki gerçek Piper WAV oynatmasından değişken RMS ve frekans verisi alındı. Testte çıkış destination gain ile sıfırlandı; analiz kaynağındaki gerçek ses korundu. Bunlar fiziksel mikrofon/hoparlör veya görsel beğeni kabulü değildir.

## KAI kimliği ve doğal konuşma

KAI adını, Kayı telaffuzunu ve Kurumsal Sınav’a ait olduğunu söyler. Bu sürümün belirli kurallar ve erişime açık verilerle çalışan deterministik bir yardımcı olduğunu açıklar; genel amaçlı LLM veya tamamlanmamış özellik sözü vermez. Kimlik, ad, geliştirildiği platform, yetenekler, erişebildiği veriler ve sınırları için ayrı niyetler vardır. Yardım yanıtı ortak dört özellik kaydından üretilir: sonuçlar, karşılaştırma, kayıtlı eksiklerden çalışma adımı, mevcut çalışma araçları.

Selamlaşma, teşekkür, vedalaşma, yardım, tekrar ve düzeltme desteklenir. “Sana ne sora bilirim”, “sana ne sorabilim”, “sana ne sorabilin” gibi sınırlı ve gerçekçi ASR yazımları yardım niyetine gider. Bu, genel Türkçe tanıma doğruluğunu artıran yeni bir ASR modeli değildir. Çok düşük güvenli akademik/veri/araç istekleri yine sesli netleştirilir. Yalnız dar ve zararsız genel KAI kimlik/yetenek soruları bu güven eşiğinden muaf tutulur; başka öğrencinin verisi veya araç isteği bu istisnaya girmez. Güven eşiği doğruluk yüzdesi değildir.

Akademik bağlam (`intent`, `examId`, `lesson`, `outcome`) ile son etkileşim (`lastIntent`) ayrıdır. Genel konuşma önceki sınav/dersi silmez. Tekrar isteği yetkili mevcut veriden aynı niyeti yeniden anlatır; son araç komutunu yeniden çalıştırmaz. “Türkçe değil fen” gibi açık düzeltmeler desteklenir; belirsiz düzeltmede KAI doğal biçimde yeniden sorar. Yazılı not özetleme de akademik bağlamı korur. Yetkisiz sınav bağlamı kimlik/yardım/not taslağı/not özeti isteklerinde de reddedilir; giriş şeması strict kalır.

Yazılı yanıtın tamamı, tabloları ve mevcut geçmişi korunur. Ayrı `spokenText` uzun yanıtı konuşmaya uygun kısaltır; karşılaştırmada fark önceliklidir. Her yanıt sonuna soru eklenmez. Sesli yanıt ortak yetkili API/context yolunu kullanır; öğrencinin ham konuşması yazılı geçmişe eklenmez. Mevcut yazılı `ask` fonksiyonu önceki izole teslim kopyasıyla byte eşittir.

## Eğitim rehberliği kapsamı

| Alan | Durum ve veri sınırı |
| --- | --- |
| Performans özeti | Yeni açık niyet; erişilebilen seçili sınavın kayıtlı puan/net/doğru/yanlış/boş özeti. Hesaplanmamış puan uydurulmaz. |
| İlerleme ve gerileme | Mevcut karşılaştırma, gelişen ders ve gerileme niyetleri korundu. Farklı ölçme içerikleri/eksik dersler karşılaştırılmaz. |
| Güçlü ve zorlanılan dersler | Mevcut soru sayısı/net oranı ve eksik veri kontrolleri korundu. Tek sınav gözlemi kalıcı kişilik/öğrenme teşhisi sayılmaz. |
| Eksik kazanımlar | Kayıtlı kazanım ve soru kanıtı kullanılır; veri yokken özel eksik üretilmez. |
| Günlük öneri / sonraki adım | Mevcut çalışma önerisine yeni sonraki-adım niyeti bağlandı. Kayıtlı yanlış kazanımdan kısa tekrar ve alıştırma adımı önerilir. |
| Motivasyon | Genel destek yanında erişilebilen sınav/net ve varsa kayıtlı yanlış kazanım kullanılır. Başarı, gelişme veya gelecekteki puan vaat edilmez. |

Geliştirmede gerçek öğrenci verisi okunmadı. Bu özellikler ürünün zaten yetkilendirilmiş veri katmanından gelen sonuçlarla çalışır; testler kurgusal/sentetik veri kullanır. Yeni puan motoru, LLM, ücretli API veya harici veri işleme servisi eklenmedi.

## Mevcut araçlara güvenli bağlantı

Yeni paralel sayaç, not veritabanı veya planlayıcı oluşturulmadı. Sayaç aynı durum/yerel kayıt anahtarını ve gerçek zaman farkını kullanır. Başlatma açık süre ister; devam eden süreyi değiştirme onay bekler. Aynı çalışan süre yeniden sıfırlanmaz. Aktif sınav düzeni KAI tarafından durdurulamaz/değiştirilemez. Negatif, ondalıklı, sınır dışı veya ertelenmiş sayaç isteği uygulanmadan netleştirilir. “25 dakika çalışacağımı not et” bir not taslağıdır.

Not taslağı ayrı inceleme durumudur; mevcut otomatik kaydetme mekanizmasını tetiklemez. Açık onay sonrasında mevcut not API’si ve yetki/owner/version katmanı kullanılır. Demo yalnız React belleğinde oluşturur; gerçek not API’sine yazmaz. Silme için otomatik komut yoktur; kullanıcı mevcut kayıt ekranında kontrol/onay yapar. Kaydedilmemiş işlem gezinme korumaları korunur.

Yanlış defteri ve analiz mevcut ekranları açar; çalışma planı sabit `/calisma-plani` yoluna gider. İçerik veya token URL’ye taşınmaz. Komutlar sabit tür/hedef/süre sınırlarıyla doğrulanır. Ana sayfadaki kısa demo, komutu istemci gezinmesinde yalnız sekme belleğinden öğrenci demosuna aktarır. Aktarım tek kullanımlıktır ve 15 saniyede geçersiz olur; URL/storage/sunucu kuyruğu kullanılmaz. Tam yenilemede veya süresi dolduğunda komut kendiliğinden uygulanmaz. İstek kimliği tekrarlı effect çalışmasında aynı komutu yeniden uygulamaz; oturum değişiminde eski istek taşınmaz. Sesli araç geçişi yalnız yanıtın gerçek bitiş callback’inden sonra yapılır; iptal/mute/eski yanıt korumaları geçerlidir. Ekrana geçerken sesli görüşme kapanır; gizli mikrofon bırakılmaz. Yazılı sohbette mevcut eylem düğmesi kullanılır.

## Doğrulama ve ölçümlerin kapsamı

- **798 Node testi geçti**; önceki 788 kapsamı ve assertion’ları korundu, 10 yeni KAI testi eklendi. Test Merkezi: 801 katalog / 798 passed / 3 önceki not_run. Bunlar fiziksel ses testleri değildir.
- API/Web izole üretim build’i ve Web/laboratuvar tip kontrolleri geçti. Ürün kaynaklarının build kopyasıyla eşitliği ayrıca doğrulandı. İlk 768 MiB API tip denemesi heap sınırına geldi; standart 1536 MiB API doğrulaması/build’i geçti. Bu derleyici ölçümüdür, öğrenci başına sunucu belleği değildir.
- Yeni ürün UI senaryosu gerçek demo motoruyla yardım/ASR yazımı, kısa sesli sunum, native ses erişimsizliği, gizlilik, ortak bağlam, yazılı geçmiş ve mevcut sayaç/not/yanlış defteri/analiz/plan geçişlerini geçti. Ana sayfadan sayaç ve onaysız not taslağı aktarımı da gerçek istemci gezinmesiyle geçti; içerik URL/storage’a girmedi. Bu senaryoda tanıma/native sentez mock’tur.
- Önceki KAI UI kabulü yeniden geçti: gerçek WebGL’de 9 ürün + 9 laboratuvar durumu, mobil/masaüstü açık/koyu düzenler, reduced-motion, netleştirme, ortak bağlam, mikrofon temizliği. Görsel kalite onayı değildir.
- İki sesle gerçek Vosk WASM/AudioWorklet → demo motoru → gerçek Piper → gerçek HTMLAudio → yeniden dinleme/mute/end geçti; mikrofon ve Piper analiz bağlantıları da gerçek ürün ekranında doğrulandı. Giriş sentetik MediaStream, çıkış muted headless; fiziksel kabul değildir.
- Ayrı gerçek Web Audio/GLSL testinin sayısal kareleri `test-results/v213-kai-character/real-audio-coupling.json` içindedir. İnsan konuşma WER’i veya ses doğallığı puanı bu çalışmada ölçülmedi. Önceki sentetik Vosk/SODA raporu geçerlidir; SODA’nın sonuç üretemediği denemeler başarılı sayılmaz.

Gerçek ses/GLSL denemesi yaklaşık **23,8 saniyede 182,3 toplam CPU-s** ve **927,6 MiB tepe toplu Chrome RSS** kaydetti. Toplam CPU-s birden çok Chrome sürecinin çekirdek zamanlarının toplamıdır. Aynı headless ayarları ayrı oturumda **SwiftShader/SwANGLE yazılımsal çizim** gösterdi; bu ağır yerel yazılım render yüküdür. RSS ortak sayfaları çift sayabilir; Piper Python ve Vosk bu ölçüme dahil değildir. Bu değerler fiziksel GPU/mobil performans garantisi veya sunucu yükü olarak kullanılamaz. Fiziksel düşük donanım kabulü açıktır. Kaynak: `real-audio-coupling.json`, `gpu-info.json`.

Saf deterministik yanıt motoru, kurgusal fixture ile 2.000 çağrıda p50 yaklaşık **1,01 ms**, p95 **2,91 ms**; toplam yaklaşık 3,29 CPU-s ölçtü. Node RSS yaklaşık 76,7 → 83,4 MiB oldu. HTTP/DB/ASR/TTS içermez; öğrenci başına bellek veya hosting kapasitesi değildir. Yeni niyetler hazır yetkili insights verisini işler; yeni DB sorgusu eklenmedi. Gerçek API yolunun toplam gecikmesi/sorgu sayısı yeniden ölçülmedi.

Lazy ses parçası **35.720 byte / gzip 11.641**, ayrı shader **13.268 / gzip 5.467**. İkisi başlangıç rota manifestinde değildir; bunlar bütün sayfanın ilk yükleme boyutu değildir. Büyük mevcut yardım envanteri ses parçası diye sayılmadı. Ana sayfada otomatik model indirme yoktur; ASR öğrencinin worker’ında kalır, cPanel’e ses modeli/öğrenci başına ağır iş eklenmedi.

İlk başarısız eski niyet/yardım uyumluluğu testleri düzeltildi; eski assertion’lar silinmedi. Yeni tarayıcı sürücülerindeki erişilebilir ad/zamanlama/önizleme sırası hataları düzeltilip senaryolar tekrar tamamlandı. İlk başarısız tam paket, heap ve son önizleme sırası denemesi günlükleri kanıt dizininde korunur. Mevcut `pdf-tools.html:181` boşluk uyarısı başlangıç hash’iyle aynıdır; önceki CSS autoprefixer uyarıları ayrı tutulur.

## Açık kabul ve korunan sınırlar

Nihai animasyon, nihai ses, sesin ticari hak zinciri, insan mikrofon doğruluğu, fiziksel hoparlör/yankı/doğallık ve farklı cihaz kabulü açıktır. Otomatik tam çift yönlü söz kesme yoktur; **Söz al** düğmesi vardır. Teknik testler bu açık kabullerin yerine geçmez.

Yerel Piper helper bütün öğrencilerin cihazında kendiliğinden bulunmaz. Canlı sitede tüm öğrencilere doğal Türkçe ses sunma, tarayıcı/dil paketi desteği ve ticari ses hakları önceki [yerel–canlı raporundaki](v213-vosk-comparison.md) engellere tabidir. Bu görev yeni ücretli API veya canlıya ses modeli dağıtımı eklemedi.

PDF, sınav yükleme/hesaplama, analiz motoru, auth/kurum izolasyonu, KVKK kapıları, mevcut migration SQL’leri, paketler, SEO ve ana marka kaynakları başlangıç manifestine göre korunur. Akademik asistanın niyet/yanıt katmanı ve ilgili `student-services` bağlam doğrulaması bu görevin bilinçli değişiklikleridir. Yeni kabul JSON’u `docs/v213-kai-character-acceptance.json`, kanıtlar `test-results/v213-kai-character/` altındadır.

Başlangıçtaki 2.844 dosyanın 2.814’ü byte eşittir. 30 beklenen değişiklik ve 10 yeni kaynak/rapor dosyası `source-final.json` içindedir; korunan kritik alanlarda değişiklik veya kayıp yoktur. HEAD başlangıçla aynıdır. Resmî Test Merkezi kaynak parmak izi nihai kaynakla eşleşir; ürün kaynakları izole build kopyasıyla eşittir.
