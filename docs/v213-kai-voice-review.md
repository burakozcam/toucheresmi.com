> Güncel premium görüşme ekranı, performans ve inceleme bağlantıları: [KAI premium teslimi](v213-kai-premium-review.md). Aşağıdaki kayıt önceki aşamanın tarihsel kabulüdür.

# v2.1.3 — KAI ve konuşma odaklı sesli görünüm

> Güncel devam: [KAI karakteri ve gerçek sese duyarlı animasyon](v213-kai-character-review.md). Bu belgedeki önceki aşama sonuçları kendi kaynak kapsamıyla korunur.


26 Aralık 2026. Marka adı **KAI**, Türkçe seslendirmesi **Kayı**. Kullanıcı bu adı belirledi; **nihai animasyon ve ses seçilmedi**. Commit, push, deploy, canlı DB erişimi, migration ve generate yapılmadı.

[Yerel KAI ses laboratuvarı](http://127.0.0.1:3223/) · [Ürün demosu](http://127.0.0.1:3221/demo/ogrenci)

## Öğrencinin gördüğü deneyim

| Alan | Varsayılan | İsteğe bağlı |
| --- | --- | --- |
| Merkez | KAI kimliği, doğal durum bildirimi ve ses kontrolleri | Yerel incelemede tek organik GLSL animasyonu |
| Öğrenci konuşması | Ham/geçici metin ana görünümde veya altyazıda yok | “Konuşma ayrıntıları” açılınca son tanınan metin ve geçici/sonuç ayrımı |
| KAI yanıtı | Sesle okunur | “Altyazıyı aç” yalnız KAI yanıtını gösterir |
| Belirsizlik | Yanlış metni anlamış gibi ilerlenmez | Sesli netleştirme; ardından otomatik dinleme |
| Yazılı sohbet | Mevcut geçmiş, tasarım ve işlevler sürer; isimler KAI oldu | Sesli oturum, yazılı geçmişe ham tanıma cümleleri eklemez |

Öğrenci transkripti ile KAI altyazısı artık ayrı callback kanallarıdır. Ürün panelinde kapalı ayrıntı görünümünde öğrenci metni DOM’a yazılmaz; son metin en çok 500 karakter olarak sekme belleğinde tutulur. Geçici sonuçlar varsayılan görünümü tekrar tekrar çizdirmez. Bitirme/unmount yeni bir ses kaydı veya metin arşivi oluşturmaz. Laboratuvarın 03 bölümündeki açık ASR doğruluk denemesi, teknik inceleme için referans ve tanınan metni göstermeye devam eder; 04 bölümündeki görüşme altyazısı kapalı, ayrıntıları kapalı başlar.

## Netleştirme ve ortak bağlam

Native tanımanın verdiği son güven sinyali ve Vosk’un gerçek kelime güven değerleri aktarılır. Vosk parçasının geçerli kelime güvenleri ortalanır; eksik skor uydurulmaz. Son parçalardan biri 0,72’nin altındaysa asistan isteği gönderilmeden **“Seni tam anlayamadım. Hangi ders veya sınavı sorduğunu bir daha söyler misin?”** seslendirilir. “Peki?”, “Kaç?” gibi tamamlanmamış girdiler de yeniden sorulur. Tam takip soruları (“Peki matematik?”, “Öncekiyle kıyasla.”) bu basit belirsizlik kuralıyla engellenmez.

0,72 bir koruyucu eşiktir; kalibre edilmiş doğruluk yüzdesi değildir. Yüksek güvenli yanlış tanıma hâlâ mümkündür. Mevcut asistanın “Şunu mu demek istedin?”, “Hangi sınavı kastediyorsun?” ve bağlamsız takip yanıtları sesli netleştirmeye çevrilir; bu yanıtlarda ortak bağlam değiştirilmez. Sunucunun niyet/puan motoru değiştirilmedi, yeni LLM veya harici işleme eklenmedi.

Sesli istek aynı yetkili `assistant` yolunu ve aynı sınav/ders bağlamını kullanır; yazılı konuşmayı güncelleyen `ask` işlevinden ayrı bir ses adaptörü vardır. Geçerli yanıt ortak bağlamı günceller; belirsiz yanıt güncellemez. İptal, oturum/sınav değişimi ve geç cevap korumaları sürer. Testte ortaya çıkan gereksiz sıfırlama giderildi: effect yeniden bağlansa bile sınav kimliği gerçekten değişmedikçe bağlam sıfırlanmaz. Güncel bağlam referansı sesli takiplerde kullanılır.

Kabul senaryosu gerçek kurgusal demo motoruyla şu zinciri doğrular: önceki sınavın matematik netini yazıyla sor → düşük güvenli ses al → yüksek güvenli ama anlaşılmayan ses al → Türkçe dersini sesle sor → yazılı sohbete dön → fen dersini sor. Aynı önceki sınav korunur; aradaki ses metinleri yazılı geçmişi değiştirmez. Bu senaryoda ses API’leri mock’tur; fiziksel konuşma doğruluğu kanıtı değildir.

Netleştirme okunurken de mikrofon ve tanıyıcı kapanır. “Söz al”, mute, bitirme ve geç callback korumaları bu duruma da uygulanır. Yanıt/netleştirme tamamlanınca tekrar dinleme otomatik açılır. Fiziksel yankı ve sesle otomatik çift yönlü söz kesme kabulü verilmez.

## Üç animasyonun yerel incelemesi

Ürün demosunda “KAI ile konuş” görünümündeki **Animasyon adayı** ve **Görsel durum** seçicileri; laboratuvarda 04 bölümü aynı üç adayı sunar. Başlangıçta aday seçili değildir. Gelgit, İpek ve Nefes için dinleme / düşünme / konuşma ayrı seçilebilir; “Görüşmeyi izle” gerçek görüşme durumunu takip eder. Bu kontroller mikrofon açmaz ve gerçek görüşmenin durumunu taklit ederek değiştirmez.

Her ekranda tek canvas/WebGL bağlamı kullanılır. Önceki üç adayın shader geometrisi, noise/domain warping ve ışık katmanları değişmedi; durumlar yalnız akış ritmini ayarlar. Ayrı tasarım odasındaki varsayılan ritim 1 olarak korunur. Sekme/görünürlük, reduced-motion, tema ve temizleme davranışları sürer. React geliştirme modunun effect’i tekrar bağlaması sırasında bağlı canvas’ın bağlamını erken kaybetme hatası düzeltildi; gerçek unmount’ta kaynaklar bırakılır. Laboratuvarda bitirip yeniden aday seçmek de denetlendi.

Seçimler sekme oturumundaki **önizlemedir**, kaydedilmez ve nihai marka kararı oluşturmaz. Ürün rotasındaki seçiciler yalnız development + loopback incelemesinde görünür. Canlı siteye bir aday atanmadı; Kurumsal Sınav logosu ve korunan marka animasyonları değiştirilmedi.

## KAI adlandırması ve seslendirme

Ana sayfa anlatımı, örnek ürün sahneleri, demo menüsü, öğrenci çalışma alanı/başlığı, soru alanının erişilebilir adı ve sesli görünüm KAI adını kullanır. “KAI’ya sor”, “KAI ile konuş”, “KAI ile çalış” ifadeleri eklendi. Ortak başlıkta küçük `by Kurumsal Sınav` yer alır; şirket logosu değiştirilmedi. Yazılı mesaj içeriği ve sayılar değiştirilmeden, yalnız ses sunumunda `KAI` → `Kayı` dönüşümü yapılır. Laboratuvarın ek telaffuz alanında bu ifade iki mevcut sesle dinlenebilir.

İlkiz/Fahrettin seslerinin ticari hak zinciri ve nihai ses seçimi önceki rapordaki gibi açıktır. [Vosk/SODA, ses lisansları ve yerel–canlı farkları](v213-vosk-comparison.md) hâlâ geçerlidir; yeni arayüz fiziksel doğruluğu veya model kalitesini kendiliğinden artırmış sayılmaz.

## Doğrulama

- **788 test geçti.** Test Merkezi 791 katalog / 788 passed / 3 eski not_run. Yeni altı KAI testi ve Vosk güven iletim testi mock sözleşme testleridir. Önceden runner’a alınmayan üç v180 kaydı başarılı sayılmadı.
- Web/laboratuvar tip kontrolü ve izole üretim Web build’i geçti. Sırlar, modeller ve npm kurulumu build’e taşınmadı; generate/migration yok.
- KAI ürün kabulünde 9 gerçek shader durumu, hareketli kare farkı, 4 mobil/masaüstü tema düzeni, reduced-motion’da sabit kare, varsayılan transkript/altyazı gizliliği, sesli netleştirme, iki yönlü bağlam ve yazılı geçmişin korunması geçti. Ses API’leri bu UI kontrolünde mock’tur.
- Laboratuvarda 9 gerçek shader durumu ve bitirme → yeniden aday seçme geçti. Ayrıca 10 gerçek WAV muted-headless oynatma ve 12 tema/genişlik düzeni; mevcut 28 asistan/analiz/ses kontrolü geçti.
- Ayrı gerçek ürün kontrolünde iki sesle **gerçek Vosk → demo asistanı → gerçek Piper → gerçek HTMLAudio → yeniden dinleme/mute/end** geçti. Giriş sentetik MediaStream, çıkış muted headless idi; fiziksel mikrofon/hoparlör kabulü değildir.

Lazy ses parçası 32.505 byte / gzip 10.685 byte; ayrı shader parçası 10.790 / gzip 4.595 byte. İkisi başlangıç rota listesinde değildir. Bu sayılar bütün sayfanın yükleme boyutu değildir. Ana sayfada otomatik ses modeli indirmesi yok; ASR yine cihazın worker’ında, cPanel’e ağır ses işi eklenmedi. API yolu değişmedi; bu UI görevi için canlı DB sorgu sayısı veya fiziksel CPU/RAM yeniden ölçülmedi. Önceki ölçümler kendi kaynak kapsamıyla korunur.

Kanıtlar `test-results/v213-voice-ui/`; özet `docs/v213-kai-voice-acceptance.json`. Başlangıç dosyaları ve Kurumsal Sınav logosu/hashleri koruma manifestinde denetlenir. API iş kaynakları, PDF/sınav hesaplama-yükleme, analiz, migration/schema ve paketler değiştirilmedi. Tam testin yeniden ürettiği eski v160 sentetik PDF örneği, kaynak değişikliği sayılmaz. `git diff --check` içindeki önceki PDF boşluk uyarısı ilgili dosyanın başlangıç hash’iyle ayrı tutulur.

**Açık kabul:** nihai animasyon seçimi, nihai ses ve ticari ses hakları; gerçek insan mikrofon doğruluğu, hoparlör/yankı ve doğallık; diğer fiziksel cihazlar. Teknik testler görsel beğeni veya fiziksel ses kalitesi onayı değildir.
