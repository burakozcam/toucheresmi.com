# v2.1.3 — Son teknik kabul ve yayın hazırlığı

**Cihaz içi Türkçe sentez yerel prototipte çalışıyor; canlı yayın kabulü tamamlanmadı.** Premium tasarım ve KAI karakteri korunur. Nihai ses ve animasyon seçilmedi. Commit, push, deploy, migration, Prisma generate ve canlı DB işlemi yapılmadı.

[Yerel cihaz içi prototip](http://127.0.0.1:3241/) · [Dört dinleme örneği](../design-reviews/v213-device-voice/audition.html) · [Hak zinciri raporu](v213-final-voice-rights.md) · [Önceki premium görsel teslim](v213-kai-premium-review.md)

## Tamamlananlar

- **811/811 Node testi geçti.** Önceki 805 testi içeren 124 test dosyası byte olarak korunur; altı yeni cihaz içi TTS onay/iptal/worker/hata/çıktı/bellek kontrolü eklendi. Test Merkezi 814 katalog / 811 passed / 3 önceki not_run.
- **API ve Web üretim build'leri geçti.** API doğrudan TypeScript + asset copy; Web tip kapısı açık Next üretim build'i. İzole kopyaya `.env`, özel storage veya üretim yedeği taşınmadı. Generate/migration yok. Yeni prototipin tip kontrolü de geçti.
- Kullanıcının tek seslik indirme onayıyla **Seda v03** alındı. Yayıncının model, BERT, sentetik veri ve öğretmen lisans zinciri belgeleri incelendi; atıflar ve sabit revizyon/hashler saklandı. İlkiz ve Fahrettin üretime alınmadı. Supertonic veya büyük öğretmen modeller indirilmedi.
- **Vosk → mevcut KAI demo motoru → Seda BERT/VITS ONNX/WASM → gerçek Web Audio oynatma → otomatik yeniden dinleme** çalıştı. ASR ve TTS ayrı worker; sentez tek CPU thread. Python/Piper helper, ücretli API, sunucuda sentez veya öğrencinin kuracağı ayrı program kullanılmaz. Teknik sayfa ayrı yerel çalışma tezgâhıdır; normal öğrenci ekranına kontrol eklenmedi.
- Model hazırlığı açık düğme onayıyla başlar. Statik model boyutu önceden gösterilir. CacheStorage'daki TTS dosyaları boyut/SHA256 ile doğrulanır; Vosk mevcut IndexedDB yolunu kullanır. Worker iptali model indirmesi ve WASM çıkarımını da keser. Mesaj/çıktı/kuyruk sınırları vardır; eski callback yeni oturumu diriltemez.
- Gerçek CacheStorage ve gerçek WASM ile **10 kontrol** geçti: model HTTP isteksiz önbellek yeniden kullanımı, hazır sentez sırasında bağlantısız çalışma, 2 GB ön kontrolü, bozuk cache'in reddi/atılması, açık yeniden deneme, çıkarım iptali, art arda üç start/end, hazırlık iptali, indirme bağlantı kesilmesi, enjekte kota hatası. Bellek/kota senaryoları emülasyon/enjeksiyondur; fiziksel düşük bellek kabulü değildir. Hazır modelin offline çalışması, sitenin tüm kabuğunun offline/PWA olduğu anlamına gelmez.
- Yazılı KAI yalnız konuşma sunumunda **Kayı** olur. Mevcut Türkçe sayı/ondalık/eksi/sıra sayısı normalizer'ı kullanılır. Karşılama, 475,32 puan, 18,5 net, eksi 0,25 ve ders adları için dört gerçek WASM WAV örneği üretildi. Yazılı yanıt, puan/net verisi ve hesaplama değiştirilmez.
- Yeni cihaz içi oynatma gerçek AnalyserNode'a bağlandı; mevcut GLSL yalnız yeni `device-tts` ses kaynağını da kabul edecek şekilde genişletildi. Geometri, renkler ve üç animasyon adayı değiştirilmedi. Yeni TTS kodu normal öğrenci üretim chunk'larında erişilebilir değildir; başlangıçta model indirmez.

## Performans ve kapsam

| Ölçüm | Sonuç |
| --- | --- |
| İlk ses hazırlığı | **249.755.606 byte**, yaklaşık 250 MB / 238 MiB |
| Seda/BERT model + config/tokenizer | 195.130.040 byte |
| ONNX Runtime Web gerekli dosyaları | 11.975.718 byte |
| Mevcut Vosk model + runtime | 42.649.848 byte |
| Kesintisiz gerçek motor testi | **602,2 sn / 59 yanıt** |
| KAI durum/GLSL çizimi | Yaklaşık **30,1 FPS**, AMD donanım renderer'ı |
| Chrome toplam CPU zamanı | **325,29 CPU-s**, ortalama yaklaşık bir çekirdeğin %54'ü |
| Toplu Chrome RSS, başlangıç → bitiş | **1948,2 → 1602,1 MiB** |
| Tepe toplu RSS | **1982,8 MiB** |
| Bitişten iki saniye sonra RSS | **1074,6 MiB** |
| Tanıma sonu → gerçek oynatma başlangıcı | p50 **2538 ms**, p95 **2936 ms** |
| Sentez isteği → gerçek oynatma başlangıcı | p50 **2152 ms** |
| Dört bağımsız örnekte sentez/ses süresi | Yaklaşık **0,49–0,51 RTF** |
| Bitişte ses kaynakları | ASR/TTS worker, recognizer, canlı input track, input/oynatma context'i, oynatma ve pending iş: **0** |

Bu yeni ölçüm **iki motoru da Chrome içinde** kapsar; önceki Piper Python'u dışarıda bırakan ölçümle karıştırılmaz. CDP'nin raporladığı Chrome süreçlerinin RSS toplamı paylaşılan sayfaları çift sayabilir; tek modele veya öğrenciye ait RAM değildir. Ana JS heap'i worker/WASM heap'i değildir. İlk hazırlık boyutuna küçük sayfa/worker/worklet bootstrap JS dosyaları ayrıca eklenir. Paketler gizlice ana sayfaya eklenmez.

10 dakika boyunca tanıma ve sentez gerçek; giriş önceki sabit sentetik WAV'den MediaStream, çıkış testte sıfır gain üzerinden gerçek AudioBufferSource idi. Ses sinyali gerçekten analiz edildi; sahte genlik yok. Bu, fiziksel mikrofon/hoparlör, insan WER, yankı veya dinleyici doğallığı kabulü değildir. Uzun test aynı çıkarım/motor yolunu ölçer; son hazırlık ön kontrolleri, bounded indirme ve hata yolları ayrıca hedefli testlerle doğrulandı. Teknik sayfadaki tek canvas sayfa açık kaldığı sürece tutulur, bitişte RAF durur; öğrenci premium ekranı kapatıldığında mevcut unmount temizliği sürer.

## Tanıma ve kalite deneyi

Sekiz kısa/eğitim terimli sentetik girişte sabit kapalı grammar denendi: 27 referans kelimede hata 11'den 10'a indi (%40,74 → %37,04). Örneğin “Türkçe netim kaç” düzeldi. Ancak dört serbest cümlede hata **%15,22'den %86,96'ya** çıktı; karşılama yanlışlıkla yardım isteğine dönüşebildi. **Kapalı grammar üretime uygulanmadı.** Akademik niyetleri, isimleri veya sayıları sessizce düzeltmekten kaçınıldı; mevcut düşük güven/doğal netleştirme yolu ve yetkili akademik veri kaynağı korunur.

Bu küçük sentetik örneklem insan konuşması başarısı veya TTS kalitesi sıralaması değildir. Seda WAV'lerinin Vosk ile geri okunması iki motorun birleşik hatasını ölçer; telaffuz için altın standart sayılmaz. “Ben Kayı” birleşmesi gibi hatalar insan dinlemesiyle ayrı değerlendirilmelidir. Ham öğrenci transkripti normal arayüzde varsayılan gizli kalır; bu görev yalnız sabit sentetik metinlerin deney transkriptlerini saklar.

## KAI dışındaki v2.1.3 regresyonları

| Alan | Güncel kanıt ve sınır |
| --- | --- |
| PDF/önizleme | **47 kontrol**: render feedback kararlılığı, zoom/sayfa/scroll korunması, fullscreen, gerçek yaklaşık 19 MB/100 sayfa ZIP bütünlüğü, metin/sayfa düzenleme, birleştirme/ayırma, görsel/Excel çıktıları. Yetki taşıması UI testinde sentetik stub; güvenlik Node paketinde ayrıca. |
| LGS toplu yükleme | **54 kontrol**: 1/10/50/100 dosya, en fazla 20 DOM satırı, katsayı/Excel roundtrip, açık 4 seçenek seçimi, hatalı dosya düzeltme, mobil/tema. Gerçek parser ve Excel; API persistence stub, gerçek DB yük testi değil. |
| Diğer öğrenci/belge araçları | **28 kontrol**: tarama, görsel dönüşümü, gerçek OCR/kesici/ZIP ve belirsiz optikten öğrenci uydurmama. |
| Analiz ve yazılı KAI | **12 genişlik/tema birleşimi**: 360–1920 px, analiz yüksekliği, yanıt/geçmiş korunması, tam ekran ses görünümü, model indirmeme. |
| KAI karakteri/öğrenci araçları | Güncel üretim build'inde mevcut sayaç/not onayı/yanlış defteri/analiz/plan akışları geçti. Bu UI kontrolünün tanıma/native sesi mock; fiziksel konuşma kabulü değil. |
| KAI üretim görünümü | Motor/adayı/geliştirici incelemesi yok; ayarlar kompakt; üretim CSP'de helper veya genel unsafe-eval açılmadı; başlangıçta mikrofon/model yok. |
| Güvenlik/kurum izolasyonu | Önceki kapsamı içeren 811 Node testi geçti. API iş/auth/eşleştirme/hesaplama/SQL kaynakları byte eşit. Yeni gerçek DB/migration testi çalıştırılmadı; eski DB kabulü yeniden yapılmış sayılmaz. |
| SEO/marka/premium | Başlangıç hashleri korunur; VoicePanel, CSS ve mevcut öğrenci çalışma alanı değişmedi. Yıldız/gökyüzü/giriş/kampüs/K marka animasyonlarına dokunulmadı. |

## Eksik kalanlar

1. Yeni sentez adayı normal öğrenci ses akışına ve üretim statik varlık paketine bağlanmadı. Çalışan yol ayrı yerel prototiptir. Kullanıcının nihai ses seçimi beklenir.
2. Gerçek Android/iOS/düşük bellek/termal ve ağ koşulu kabulü yapılmadı. Önceki animasyon emülasyonları kendi kapsamıyla korunur; yeni ses prototipi için fiziksel mobil kabul değildir. 2 GB bildirimi olan cihazda worker açmadan sistem sesi/yazılı sohbet alternatifi sunan ön kontrol doğrulandı.
3. Fiziksel insan mikrofonu, hoparlör/yankı, sözcük doğruluğu ve doğal telaffuz kabulü açık. Otomatik tam çift yönlü söz kesme eklenmedi; mevcut Söz al korunur.
4. Bu ortamın gerçek gizli sekme geçişi önceki gibi ölçülemedi; önceki sentetik visibility olayı fiziksel arka sekme güç ölçümü sayılmaz.
5. Daha küçük/quantize BERT veya daha küçük belgeli Türkçe VITS ile yeni kalite-performans çalışması yapılmadı. Bu görev için ikinci bir ses indirilmedi.

## Canlı yayını engelleyenler

- Yaklaşık **250 MB ilk hazırlık ve masaüstünde yaklaşık 2 GB tepe toplu Chrome RSS**, düşük donanım için kabul edilmedi. Geniş öğrenci kitlesine varsayılan olarak açılmamalı. Donanım sınırı ve gerçek cihaz sonuçları olmadan “mobilde hazır” denemez.
- Yerel prototipin çalışması üretim entegrasyonu/dağıtımı değildir. Uygun cihaz algısı, açık boyut/onay, paketleme, cache sürümü ve sistem sesi/yazılı dönüş yolu normal öğrenci akışında kabul edilmeden sesli görüşme genel canlı çözüme dönüşmüş sayılmaz.
- Nihai ses ve insan dinleme/mikrofon kabulü açık. İlkiz/Fahrettin'in belirsiz zinciriyle bu engel kapatılmadı. Seda için yayımlanmış lisans/atıf belgeleri saklandı; atıflar olmadan dağıtım yapılmaz.

Uygulanabilir yol: Seda'yı yalnız seçilmiş bir masaüstü adayı olarak değerlendirmek; boyut/gecikme düşürülmeden mobilde mevcut yerel Türkçe sistem sesi veya yazılı sohbeti korumak. Klasik Piper/VITS'e uygun, tüm tabanı belgeli daha küçük Türkçe ses bulunursa ayrıca değerlendirilebilir. Ücretli API, ağır cPanel servisi veya program kurulumu bu açıkları kapatmak için eklenmedi.

Kanıt dizini `test-results/v213-final/`; kabul JSON'u `docs/v213-final-acceptance.json`. Mevcut PDF dosyasındaki eski whitespace ve eski autoprefixer uyarıları kaynak değişikliği değildir. Teknik testler kullanıcı görsel/ses tercihi veya fiziksel kabul yerine geçmez.
