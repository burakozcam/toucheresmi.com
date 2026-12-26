> Güncel yayın hazırlığı: [v214-publish-preparation.md](v214-publish-preparation.md). Aşağıdaki yerel inceleme kaydı tarihsel kapsamıyla korunur.

# v2.1.4 — Ses yolu, boyut ve sınırlar

Türkçe sistem sesi olmadan çalışan **sınırlı standart görüşme** ve isteğe bağlı **tam dinamik Seda** yerel üretim önizlemesine bağlandı. Hiçbir ses modeli ana sayfa açılışında indirilmez. “Konuşuyor” durumu gerçek oynatma başlangıcına bağlıdır; STT, TTS, mikrofon ve hazırlık hataları ayrı ele alınır; metin değiştirilerek “çözüldü” denmez.

## v2.1.3 sorununun kaynağı

Normal akış yerel Türkçe `SpeechSynthesisVoice` istiyordu; yokluğunda VoiceConversation daha mikrofona geçmeden duruyordu. Çalışan Vosk/Piper yolu development+loopback denemesindeydi; Seda ayrı teknik prototipteydi. Tarayıcıya ait `SpeechRecognition.install()` yolu boyutu bilinmeyen bir dil paketi kurabiliyordu. Yeni varsayılan bu yolu hiç çağırmaz: sabit, doğrulanan Vosk varlıkları kullanılır.

Kullanıcının Firefox’ta bildirdiği yaklaşık **748 MB** bu ortamda yeniden üretilmedi ve kaynak izi olmadan bu indirmeye kesin köken atfedilmedi. Mevcut Firefox 162’de yeni standart yol gerçek decoder ile geçti; native tanıma paketi kurulumu sayısı 0. [Tarayıcı kurulum API’si](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/install_static) STT paketini kurar; TTS sesi sağlamaz.

## Paketler

| Parça | Doğrulanmış dosya boyutu |
| --- | ---: |
| Vosk Türkçe 0.3 sıkıştırılmış model | 36.847.598 byte |
| Vosk bootstrap | 30.708 byte |
| Ayrılmış Vosk worker/core | 4.331.695 byte |
| Standart ortak tanıma toplamı | **41.210.001 byte** |
| 26 hazır Seda MP3 kaydının tamamı | **1.423.996 byte** |
| Karşılama örneği | 39.542 byte |
| İsteğe bağlı Seda/BERT/model config | 195.130.040 byte |
| Seda için ORT 1.23.2 | 11.975.718 byte |
| Seda seçiminin ilave toplamı | **207.105.758 byte** |

Küçük worklet/arayüz/worker yardımcı dosyaları ayrıca aktarılır. Standart kayıtlar topluca indirilmez. Vosk’un eski 42,65 MB dağıtımının düşüşü model küçültme değildir: iç worker’ın dış base64 sarmalı ayrıldı. Acoustic model ve decoder değiştirilmedi. Standart/Seda aynı Vosk cache’ini kullanır. Seda seçimi gerçek boyut + açık onay, byte ilerlemesi, doğrulama, iptal/yeniden deneme, doğrulanmış cache ve silme kontrolü sunar. Model açılırken yüzde uydurulmaz.

## Standart kayıt prototipi

Hazır kayıtlar değiştirilmemiş Seda v03 ile bizim sabit metinlerimizden üretildi, 96 kbit/s mono MP3’e sıkıştırıldı. Model quantize edilmedi veya düşük kaliteli bir sesle değiştirilmedi. Yapay ses bildirimi ve model/öğretmen/veri atıfları `apps/web/public/voice-engine/NOTICE.md` ile kayıt klasöründe bulunur. [Seda model kartı](https://huggingface.co/atasoglu/seda-tts-v0.1), [önceki sabit hak zinciri](v213-final-voice-rights.md).

Günlük cevaplar, kimlik, genel netleştirme ve bazı araç cevapları birebir kayıttan okunur. Diğer metinlerde varsa yalnız `localService` Türkçe sistem sesi kullanılır. Bu ses de yoksa özgün yanıt sohbette korunur ve hazır kayıtla tam okunamadığı bildirilir. Altyazı bu bildirim kaydının gerçek metnine geçer. Dinamik öğrenci adları/puanları için kelime ve sayı birleştirme üretime alınmadı; doğallık kabulü olmadan tam TTS gibi gösterilmedi. Tam dinamik Seda mevcut sayı/eksi/ondalık/Kayı normalizer’ını kullanır.

Alternatifler: cihaz sesi ek model dağıtımı gerektirmez ama her cihazda yoktur; küçük Piper adaylarının önceki eksik hak zinciri değişmedi. [eSpeak NG](https://github.com/espeak-ng/espeak-ng) formant sentezi ve GPL-3.0 tabanlı ücretsiz bir seçenektir; Seda düzeyinde doğallık kabulü ve bu projede tarayıcı entegrasyonu yapılmadı, indirilmedi. Daha küçük ses uğruna kalite değişimi seçilmedi. Bu kısıtlarla her serbest metni kaliteli ve çok küçük standart indirmeyle okuyabilen yeni bir aday kanıtlanmadı.

## Vosk 0.0.8’de gerçekten olanlar

| Özellik | Durum |
| --- | --- |
| Kısmi ve final metin | Gerçek decoder testiyle var |
| Final kelime güveni ve zamanları | `setWords(true)` ile var; sınırlı, geçici metadata taşınır |
| Kelime bazında güven değerlendirmesi | İnternet komutunda düşük kelime güveni netleştirme ister; ortalama güven tek başına yeterli sayılmaz |
| N-best/alternatif sonuç API’si | Kullanılan JS recognizer’da yok; çalışıyormuş gibi sunulmaz |
| Kısmi kelime zamanları | Kullanılan wrapper’da yok |
| Dinamik `setGrammar` | Wrapper’da yok; constructor sabit grammar destekliyor, genel akışta kullanılmıyor |
| Native endpoint ayarı | Açılmadı; uygulamada final sonuç sonrası 700 ms tolerans, yeni kısmi sonuçta bekleyişi iptal etme ve mevcut watchdog sınırları var |

Echo cancellation, noise suppression ve automatic gain istenir; bunlar fiziksel başarı garantisi değildir. Model/worklet hazır olmadan “dinliyor” gösterilmez. Mevcut PCM bloklama/backpressure yolu korunur; yük yetişmezse sessiz veri düşürmek yerine durur. Yeni bir fiziksel ilk-kelime/preroll kabulü iddia edilmez. KAI çıkışı sırasında mikrofon kapalıdır; otomatik tam çift yönlü kesme yerine Söz al kullanılır. Ayrı bir sekmedeki müziği her koşulda ayırt etme garantisi yoktur.

On cümlelik yeni gerçek WASM deneyi: 46 referans kelimede 18 hata, birleşik sentetik WER **%39,13**. Kaynak Seda sentezi → Vosk olduğu için bu **insan WER’i değildir**. Yirmi beş dakikalık komut ve Google sorgusu doğru geldi; ABBA/Rammstein belirgin bozuldu, Emre Aydın başlığında kelime ayrımı ve Habertürk isteğinde son sözcük hatası oldu. Bu isimler tahmin edilerek onarılmadı. Ham sonuçlar yalnız sabit sentetik test metinlerine aittir; `test-results/v214/vosk-corpus.json`.

## Kaynak ve gecikme ölçümü

İlk görünür WebGL koşusunda SwiftShader minimal profili yaklaşık 12 FPS verdi. 20 saniyede standart 28,59 / Seda 32,92 Chrome CPU-s tüketti; yaklaşık 1,43/1,64 çekirdek. Seda sentezi sırasında ana thread’de kaydedilmiş >50 ms long task yoktu. Önceki 0 FPS örneği orb ekran dışındayken IntersectionObserver’ın çizimi durdurmasıydı; sentez donması değildi. Bu yüksek yazılım çizimi maliyeti nedeniyle bütünleşik KAI artık bu renderer’larda dürüst CSS fallback kullanır. Gerçek GPU shader geometrileri değişmedi.

Görünür hafif görünüm ölçümü, her modda yaklaşık 20 saniye (sonraki oynatma-durumu ve viewport izleyicisi değişiklikleri ayrıca hedefli testle doğrulandı; bu sayılar yeniden ölçülmüş gibi sunulmaz):

| Ölçüm | Standart | Seda |
| --- | ---: | ---: |
| Chrome CPU zamanı | 23,96 CPU-s | 27,96 CPU-s |
| Ortalama çekirdek karşılığı | 1,20 | 1,40 |
| Başlangıç → bitiş toplu RSS | 1495,9 → 1395,2 MiB | 2134,3 → 2100,5 MiB |
| Örneklenen tepe RSS | 1495,9 MiB | 2139,0 MiB |
| Temizleme sonrası RSS | 1214,2 MiB | 1420,8 MiB |
| Sentetik WAV bitişi → gerçek oynatma | 2,37–2,45 sn | 3,96–4,04 sn |

Gecikme örnek sayısı her modda yalnız ikidir; anlamlı bir p95 veya saha garantisi çıkarılmaz. CSS görünümünün FPS’i bu testte ölçülmedi. Standart hazırlığında 93/68 ms uzun görevler kaydedildi; Seda’nın ölçülen sentez aralığında >50 ms ana thread görevi yoktu. Her iki modda bitişte worker, track ve input context sayacı 0; uygulama ses kaynak sayaçları da 0’dır. Yazılım raster işi azalsa da CPU/bellek maliyeti düşük donanım kabulü değildir.

Son fallback ölçümü ve kapsamı `test-results/v214/voice-product-fallback.json` dosyasında; eski görünür WebGL karşılaştırması `voice-product-visible.json` olarak tutulur. Gecikme için yalnız uygulama endpoint işaretinden başlayan 80 ms benzeri değerler uçtan uca diye sunulmaz: sentetik WAV’in bitişi → gerçek AudioBufferSource başlangıcı ölçülür. Bu aralık sessizlik, uygulama toleransı ve sentezi içerir. Fiziksel mikrofon gecikmesi değildir.

Toplu Chrome RSS paylaşılan sayfaları çift sayabilir; tek model RAM’i değildir. Başlangıç/tepe ve temizleme sonrası sayılar kabul JSON’unda ayrı verilir. Worker/recognizer/input track/AudioContext temizliği doğrulandı; anında sıfır RSS veya fiziksel mobil bellek garantisi verilmez. Laboratuvar ölçümü saha CWV değildir.

## Dağıtım sınırı

26 sabit kayıt dosyası tek tek allowlist’lidir. Ham model ağırlıkları/test sesleri build kaynağına kopyalanmaz. Yerel proxy yalnız sabit Seda manifestindeki dosyaları ve mevcut Vosk arşivini loopback’te sunar. Ana dokümanın üretim CSP’sine genel `unsafe-eval` eklenmedi; doğrulanmış bellek içi modüller için izin yalnız iki sabit ses worker yanıtına aittir. Canlı model statik dağıtımı ve fiziksel/ses tercihi kabulü açıkken yayın yapılmamalıdır.
