> Güncel yayın hazırlığı: [v214-publish-preparation.md](v214-publish-preparation.md). Aşağıdaki yerel inceleme kaydı tarihsel kapsamıyla korunur.

# v2.1.4 — KAI yerel inceleme adayı

**Çalışan üretim build’iyle yerel öğrenci önizlemesi hazırlandı. Canlı yayın kabulü tamamlanmadı.** Standart sesin değişken yanıt sınırı ve yabancı adların sesle tanınması açık kalır. Fiziksel mikrofon, hoparlör ve mobil cihaz kabulü yapılmadı. Commit, push, deploy, canlı DB, migration, Prisma generate veya bağımlılık kurulumu yapılmadı.

[Öğrenci önizlemesi](http://127.0.0.1:3255/demo/ogrenci) · [Ana sayfa KAI örneği](http://127.0.0.1:3255/#ogrenci-asistani-demo) · [Ses ve sınırlar](v214-voice-review.md) · [Kabul kaydı](v214-acceptance.json) · [Önceki Seda hak zinciri](v213-final-voice-rights.md)

Önizleme mevcut Ezgi/sınav fixture’ını açık **kurgusal demo** etiketiyle kullanır; yeni öğrenci verisi uydurulmadı. Karne, analiz, yanlış defteri, not ve sayaç mevcut bileşenlerdir. Gerçek hesap/portal tarafı mevcut yetkili API’lere bağlıdır; burada canlı öğrenci verisiyle denenmedi. Yeni bir puan motoru veya ayrı öğrenci eşleştirme sistemi yoktur.

## Çalışan özellikler

- Orb, yazılı sohbet ve ses kontrolleri tek merkezde. Ayrı üst “KAI ile konuş” sekmesi kaldırıldı. Görüşme açık düğme ve gereken indirme onayından sonra başlar.
- Bağlama göre sol öneriler; sağda mevcut karne, analiz, çalışma araçları, plan ve tek güncel internet kartı. Mobilde paneller alt alta açılır; üç sütun zorlanmaz. Araç açmak ses motorunu unmount etmez.
- Yazılı ve sesli yanıtlar aynı sınırlı bellek içi geçmişi ve akademik bağlamı kullanır. Ham ASR metni gösterilmez; düşük güven netleştirmesi sohbete de eklenir. KAI altyazıları isteğe bağlıdır; standart özet kaydında altyazı gerçekten söylenen metni gösterir.
- Gelgit/İpek/Nefes WebGL kaynakları korunur. Orb, ses, hız, altyazı ve kalite tercihi hatırlanır. Orb değiştirmek model indirmez. Gerçek GPU’da mevcut AnalyserNode/GLSL ilişkisi sürer. Düşük bellek, iki çekirdek, seçilmiş hafif kalite ve yazılım GPU’sunda hafif CSS görünümü kullanılır; bu görünüm **durum hareketidir**, sahte ses ölçümü değildir. Üç tam form WebGL yolundadır.
- Selamün aleyküm, aleyküm selam, gündelik selamlaşma, teşekkür, can sıkıntısı, çalışma isteksizliği ve sohbet için sınırlı Türkçe/ASR varyantları. Günlük konuşma önceki sınav/ders bağlamını silmez; her yanıt ders çalışmaya zorlamaz.
- Google/YouTube sorguları, ABBA/Rammstein/Emre Aydın başlıkları ve izinli Habertürk bağlantısı. Sonuç okunmuş veya şarkı oynatılmış gibi yanıt verilmez. Dış bağlantı sadece kullanıcının karta tıklamasıyla açılır. Kartı tekrar açmak yeni API sorusu tüketmez.
- Birleşik arama + sayaç isteği, mevcut süre değiştirme onayı, not taslağı onayı, yanlış defteri, analiz, plan ve yarım kalan sayaç yoluna dönüş. Not kendiliğinden kaydedilmez.
- Üç turluk küçük bilgi/aritmetik/İngilizce kümeleri, sınırlı kelime listesi, bilmeceler, iki seçenekli kısa hikâye ve günlük hedef önerisi. Bunlar hazırlanmış deterministik içeriklerdir; sınırsız üretken sohbet değildir. Yeni bildirim veya bağımlılık teşvik eden döngü eklenmedi.

## Güvenlik ve veri sınırları

İnternet kartı istemcide tekrar doğrulanır; URL’ler sabit HTTPS platformlarından yeniden kurulur. Serbest site/protokol yönlendirmesi yoktur. Arama metnine isim, kurum veya sınav verisi otomatik eklenmez. Yaşa uygunluk için muhafazakâr yerel ön filtre ve arama parametreleri vardır; bunlar dış sitelerin içeriklerini garanti etmez. Düşük güvenli bir arama kelimesi, yüksek ortalama güvene rağmen yazılı netleştirme ister. Yabancı adlar tahmin edilerek değiştirilmez.

Mevcut sıkı asistan girdisi, yetkili sınav bağlamı, tenant/auth, CSRF/origin, oturum ve işlem onayı kapıları korunur. Karne sağ paneli her açılışta yeniden doğrulanır: 404 sonrası eski önbellek gösterilmez; iptal edilen/geç gelen yanıt kapatılmış paneli açamaz. Bu yeni istemci davranışı sentetik HTTP kaynağıyla test edildi; gerçek DB kabulü olarak sunulmaz.

## Doğrulama

| Alan | Sonuç ve kapsam |
| --- | --- |
| Node paketi | **831/831**: önceki 811 + 20 yeni test; 834 katalog, 3 önceki `not_run`. Önceki 132 `.test.ts/.test.cjs` dosyası byte eşit. Assertion silinmedi. |
| API/Web | API 1536 MiB, Web 1024 MiB heap sınırıyla izole seri üretim build’leri geçti. Son görsel/karne değişikliklerinde yalnız Web tekrarlandı. Yeni generate/migration/install yok. |
| Üretim tarayıcısı | Ortak sohbet, karne/analiz, sayaç/not onayı, aramalar, tercih, klavye odağı, mobil sağ panel, koyu tema ve açık dış bağlantı tıklaması geçti. 360/390/768/1280 ve masaüstü örnekleri; fiziksel mobil değildir. |
| Gerçek ses | Chrome’da gerçek Vosk/WASM/AudioWorklet → mevcut KAI → standart kayıt veya Seda ONNX/WASM → Web Audio → yeniden dinleme geçti. Türkçe sistem sesi testte yoktu. Üretim CSP’si ve geliştirici tanılayıcılarının yokluğu da kontrol edildi. |
| Firefox | Mevcut **Firefox 162.0.1** ile WebDriver BiDi üzerinden standart görüşme geçti. Yeni sürücü/program kurulmadı. Giriş sentetik MediaStream, sistem sesi testte kapalıdır. |
| Ses hata yolları | Gerçek ONNX worker: açık onay, 2 GB bildirimi ön kontrolü, hash/size cache, model HTTP’siz tekrar kullanım, hazır modelle offline sentez, bozuk cache evict/retry, indirme/çıkarım iptali, enjekte kota hatası ve worker temizliği geçti. Düşük bellek/kota fiziksel cihaz ölçümü değildir. |
| Karne erişimi | Sentetik hesap HTTP kaynağıyla önceden açılmış karneye 404 gelmesi ve kapatılmış panele geç yanıt geçişi test edildi. |
| Migration/diğer modüller | Şema ve **64 SQL** değişmedi; checksum kapısı geçti. Önceki kabul manifestindeki PDF/LGS/diğer araç kaynakları eşittir; eski PDF47/LGS54/diğer araç28 kanıtları kendi fixture sınırlarıyla yeniden kullanıldı, yeniden koşulmuş sayılmadı. YKS geliştirmesi yapılmadı. |
| Paketleme | Build kaynağıyla uygulama kaynak eşitliği ve statik izin kontrolü geçti. Model ağırlığı, `.env` veya özel storage build kaynağına taşınmadı. Quick Publish/rollback kaynakları değişmedi. |

Kanıt: `test-results/v214/`. Ana kayıtlar: `test-report.log`, `source-proof.json`, `browser-ui.json`, `production-voice.json`, `firefox.json`, `voice-faults.json`, `report-revocation.json`, `vosk-corpus.json`. İlk hatalı yardım envanteri/sürüm ve test sürücüsü denemeleri başarı diye sunulmadı; gerekli düzeltmelerden sonra kabul tekrarlandı. Eski v164/v167 autoprefixer uyarıları ayrıca kalır.

## Açık kabul ve kararlar

1. **Standart paket tam dinamik Türkçe TTS değildir.** Hazır kayıt eşleşmeyen yanıtı varsa yerel Türkçe sistem sesi okur. Sistem sesi yoksa tam metin sohbette kalır ve okunamadığı açıkça söylenir. İsim/puanları yapay şekilde parçalayıp doğal sesmiş gibi birleştirmedim. Bu durumda tam sesli yanıt için Seda gerekir.
2. Vosk yabancı sanatçı/şarkı adlarında güvenilir değildir. Yazılı komut kartları doğrudur; sesli ad kabulü açık. Kapalı grammar serbest konuşmaya zorlanmadı. Küçük sentetik derlem insan doğruluğu veya üretim WER’i değildir.
3. Fiziksel Türkçe mikrofon, ilk kelime, gürültü, yankı/hoparlör, insan dinleme, Android/iOS/termal/bellek ve gerçek arka sekme kabulü açık. Yarı çift yönlü konuşma ve **Söz al** korunur.
4. Seda/Vosk model ağırlıkları üretim paketine eklenmedi. Yerel sunucu bunları sabit, izinli preview yollarından sunar. Canlı statik model dağıtımı, cache/kota ve lisans bildirimleri ayrıca kabul edilmeden bu sürüm sesli canlı yayın için hazır sayılmaz.
5. Nihai ses/görsel tercih ve yerel önizleme onayı kullanıcıda. Mevcut API soru/rate sınırları korunur. Canlı API/DB gecikmesi, sorgu performansı ve saha CWV bu görevde ölçülmedi.

İncelemek için: “Selamün aleyküm”, “Son karnemi aç”, “Matematikte yanlış yaptığım konuları bul”, “25 dakikalık süre başlat”, “Yarın matematik çalışacağımı not et”, “ABBA The Winner Takes It All çal”, “Habertürk’ü aç”, “Bir bilmece sor”. Ses düğmesinin yanından Seda’yı seçip gösterilen boyutu onaylayabilirsiniz.
