> Güncel son teknik aşama: [v2.1.3 yayın hazırlığı](v213-final-release-review.md), [hak zinciri](v213-final-voice-rights.md), [kabul JSON](v213-final-acceptance.json). Önceki aşağıdaki kayıtlar tarihsel kapsamlarıyla korunur.

> 26 Aralık 2026 güncel devam: [KAI premium tasarım/perf teslimi](v213-kai-premium-review.md), [kabul JSON](v213-kai-premium-acceptance.json), [Türkçe cihaz TTS araştırması](v213-device-turkish-tts.md). Önceki kayıtlar kapsamlarıyla korunur.

# Kurumsal Sınav v2.1.3 — yerel teslim ve kabul

> Güncel devam: [KAI karakteri ve gerçek sese duyarlı animasyon](v213-kai-character-review.md). Bu belgedeki önceki aşama sonuçları kendi kaynak kapsamıyla korunur.


> **Görsel kabul BAŞARISIZ — kullanıcı kararı, 25 Aralık 2026.** Önceki AI Orb tasarımı reddedildi. Bu rapordaki teknik test sonuçları görsel onay değildir. Üç yeni aday ayrı yerel tasarım odasında hazırlandı; kullanıcı seçimi yapılmadan ürüne bağlanmaz. Güncel çalışma: [AI tasarım incelemesi](v213-ai-design-review.md).

> **26 Aralık — KAI ve konuşma odaklı görünüm:** [Güncel KAI incelemesi](v213-kai-voice-review.md). Ham öğrenci metni gizli, KAI altyazısı isteğe bağlı; üç animasyonun dokuz durumu yalnız yerel önizleme. Nihai animasyon/ses ve fiziksel ses kabulü açık.

> **26 Aralık — Türkçe ses güncellemesi:** [Dinlenebilir yerel ses incelemesi ve sınırlar](v213-turkish-voice-review.md). Onaylı Vosk tarayıcı modeli kuruldu; iki gerçek TTS adayıyla sentetik girişli gerçek uçtan uca akış çalıştı. [Vosk / SODA doğruluk, CPU/RAM ve canlı ürün farkları](v213-vosk-comparison.md). Fiziksel görüşme ve insan ses kalitesi kabulü açık. Önceki mock sonuçları gerçek ses kabulü değildir.

25 Aralık 2026, Europe/Istanbul. **Yerel inceleme adayıdır; commit, push, deploy, migration veya Prisma generate yapılmadı.** Üretim Aiven DB'sine bağlanılmadı; gerçek öğrenci verisi kullanılmadı. Fiziksel mikrofon/hoparlör, Edge/Firefox/Safari çalıştırması ve hukuki yayın onayı bu teslimin kabulü değildir.

## 1. Temel sürüm ve uzlaştırma

GitHub main salt karşılaştırma kopyasında `72b3787f8a71689996b3f60c1fcbe320e8edc577` olarak doğrulandı. Asıl çalışma alanının HEAD'i `27f95885e72afef14895cbb2d712a6e0d902abfb` olarak korundu; checkout/reset/stash/clean/pull/commit/push yapılmadı. İlk 2.342 kaynak hash kaydı `../test-results/v213/baseline.json` içindedir. Main karşılaştırması `main-comparison.json` içindedir; `.env.example` bu hash taramasına alınmadı.

Başlangıçta 2.338 dosya main ile eşitti. Dört fark bellek/işletim/Quick Publish kaynaklarındaydı; üç yayın belgesi yerelde yoktu. Main'deki bağımsız API/Web heap düzeltmesi, testi ve yayın belgeleri yerel tabana taşındı. Proje belleğine hem yayın hazırlığı hem uzak heap geçmişi eklendi; yerel eski kayıtlar korundu. Bunlar v2.1.3 ürün geliştirmesi olarak sayılmaz. Orijinal fark dosyaları ignore edilen `baseline-files/` dizininde korunur.

YKS/lise adı taşıyan 44 başlangıç yolu, 64 migration SQL'i ve Prisma şeması başlangıç hashlerine eşittir. Hiçbir başlangıç dosyası silinmedi. Kullanıcının SEO, giriş, gökyüzü, yıldız, kampüs ve K marka kaynakları korunur. Kök/API/Web paketleri ve statik sürüm etiketi 2.1.3'tür. Kullanıcının canlıda 64 migration uygulandığı bildirimi esas alınmış; canlı durum ayrıca sorgulanmamıştır.

## 2. PDF titremesinin doğrulanmış kök nedeni

v2.1.2 kaynağı gerçek yerel Chrome'da sentetik PDF ile ölçüldü. `ResizeObserver`/`MutationObserver`, kök belgenin viewport'a bağlı `scrollHeight` değerini hosta gönderiyordu. Host iframe yüksekliğini değiştiriyor; iframe `resize` olayı 150 ms sonra `renderSplitTextPage` çağırıyordu. Çizim sırasında canvas/metin katmanı gizlenip yeniden oluşturuluyor, yükseklik tekrar bildiriliyordu. Böylece yükseklik bildirimi → iframe resize → sayfa çizimi → yükseklik bildirimi döngüsü oluşuyordu.

Bu olayda PDF dosyası veya iframe belgesi sürekli yeniden açılmıyordu: belge ve worker birer defa açıldı. Titreme, aynı sayfanın gereksiz tekrar çizilmesiydi. Canlı sunucu olay logu veya gerçek öğrenci belgesi alınmadı; bu sonuç eşleşen v2.1.2 kaynağının kontrollü yerel yeniden üretimidir.

Aynı 1440×900 Chrome ve üç sayfalık sentetik PDF, yükleme sonrası altı saniye:

| Ölçüm | Önce | Son kaynak |
| --- | ---: | ---: |
| PDF.js belge açılışı | 1 | 1 |
| Sayfa çizimi | 33 | 1 |
| Worker oluşturma | 1 | 1 |
| iframe resize | 73 | 8 |
| Yükseklik mesajı | 390 | 15 |
| Tek JS heap örneği | 54.15 MiB | 54.64 MiB |

`pdf-before.json`, `pdf-final.json`, probe sürücüsü ve PNG'ler kanıttır. Heap değerleri tek örnektir; RAM iyileşmesi iddia edilmez. Worker sayısı test sayacıdır; toplam sunucu süreç sayısı değildir. Ölçüm için test yanıtına sayaç eklenmiştir; sayaçlar ürün kodunda yoktur. Yetki yanıtları sentetik UI fixture'ıdır; PDF.js gerçektir.

## 3. PDF düzeltmeleri ve çalışma alanı

- Ortak `tool-theme.js` yalnız doğal body yüksekliğini, değiştiğinde ve frame başına en çok bir kez bildirir. Kök viewport ölçülmez. Üç ayrı editördeki yinelenen yükseklik gözlemcileri kaldırıldı.
- Gömülü kökün viewport min-height/scrollbar geri beslemesi kapatıldı. Host aynı yüksekliği tekrar yazmaz. Önizleme yalnız gerçek genişlik değişiminde uyarlanır; ilk çizimin ölçtüğü genişlik, bekleyen aynı resize işini iptal eder.
- Normal araç/state/tema mesajları belgeyi yeniden açmaz. Yeni dosyada eski PDF.js document/render task bırakılır. PDF → görsel ve PDF → Excel dönüşümleri hata/başarıda document'i `finally` ile bırakır.
- Gerçek zoom/sığdırma eklendi. Yakınlaştırma, ikinci sayfa, iç scroll konumu, seçim ve düzenlemeler ilgisiz height/state mesajlarında korunur. Araçlar arası açık iframe'ler kararlı anahtarla saklanır; yalnız açık onaylı sıfırlama yeniden kurar.
- Dosya yüklendiğinde yükleme alanı “Dosyayı değiştir / Dosya ekle” olur. İpuçları açılır; büyük yinelenen başlık/boşluk ve hostta boş kalan eski işlem şeridi kaldırıldı. Belge iç kaydırma alanı mobilde sınırlandırıldı.
- PDF/Excel çıktıları önce hazırlanır; kullanıcı ortak çubuktan indirir. Otomatik indirme ile ikinci kez tıklamanın oluşturduğu yinelenen indirme kaldırıldı. Excel → PDF ve PDF → Excel de ortak sonuç akışındadır.
- Toolbar, body portalı nedeniyle fullscreen dışında kalmasın diye tam ekran kapsayıcısı HTML'dir. Giriş/çıkış düğmesi gerçek Fullscreen API durumunu gösterir. Tarayıcıda çubuğun ve belgenin korunması doğrulandı.

Kabul: üç sayfa, 19,883,103 byte (**18.96 MiB**) / 100 sayfa gerçek belge, 100 sayfası korunmuş ZIP; sayfa ekleme/metin/PDF çıktısı; konumlu metin değiştirme; birleştirme, aralık bölme, PDF/görsel ve Excel dönüşümleri. Ek kabulde soru kesicinin gerçek Türkçe OCR'si, kullanıcı kutusu ve PNG ZIP'i; tarayıcı tarama → PDF ve görsel dönüştürme gerçek motorlarla geçti. Optik TXT'de bilinmeyen yerleşimden öğrenci uydurulmadığı doğrulandı; mevcut geçerli okuyucu hesaplamaları tam regresyonda korunur.

Ayrı OCR: yalnız görüntü içeren iki sentetik sayfa gerçek Tesseract ile 21.12 sn içinde işlendi. `00001` ve `00002`, iki eşleşme ve sıfır kayıp sayfayla ZIP'e girdi. Bu dar korpus genel OCR doğruluk garantisi değildir. `ocr-browser.json`, `other-tools-browser.json`, `pdf-browser.json` ayrıdır; eski v2.1.2'nin 490/247 sayfa kabulü yeni koşu olarak sayılmaz.

## 4. Premium kayan araç çubuğu

Yeni yapı kaydırılabilir görünüm/düzenleme grupları ve ayrı sabit çıktı grubundan oluşur. İnce ayırıcılar, cam yüzey, kontrollü gölge, tek tip ikonlar, aktif durum, native tooltip, görünür klavye odağı ve ok/Home/End gezinmesi vardır. Mobilde ana indirme kaybolmaz; diğer gerçek kontroller yatay kaydırılır. Kendi ölçülen yüksekliği kadar alt boşluk ayırır, safe-area uygular. Desteklenmeyen geri alma/yineleme eylemleri eklenmedi. PDF editörleri, görsel araçları ve tarama aynı bileşeni kullanır.

Örnekler: [PDF masaüstü](../test-results/v213/pdf-toolbar-1440-light.png), [PDF mobil koyu](../test-results/v213/pdf-toolbar-390-dark.png), [metin editörü](../test-results/v213/pdf-text-editor-1440-light.png), [görsel çubuğu](../test-results/v213/image-toolbar-390-dark.png), [tarama çubuğu](../test-results/v213/scanner-toolbar-390-dark.png).

## 5. LGS toplu yükleme ve değerlendirme anahtarı

Üstte toplam/işlenen/hazır/kontrol gereken/hatalı/kaydedilen sayımları vardır. Dosya listesi en çok 20 satırdır. Aynı anda yalnız seçilen dosyanın ayrıntısı, listenin dışında tam genişlikte düzenlenir. Altı ders katsayısı masaüstünde 3×2, mobilde iki sütundur. Yayınevi, sınıf, sınav adı, mevcut kayda bağlama ve yayın seçimleri korunur. Excel indirme ile kaydetme ayrıdır. Gelişmiş profil ayarları kapalı başlar; kayıt onayı ve ana işlem kompakt sticky alandadır. Hatalı dosyayı düzeltme/yeniden okuma ayrı işlemdir.

Özgün üç sekmeli Özdebir LGS okuyucusu 90 soru/altı ders/çapraz doğrulamasından aldığı sınıf ve yayıneviyle beraber dört seçenek bilgisini taşır. Dosya adından bulunan sınıf/yayınevi, güvenilir içerikle çelişirse seçim boşaltılır ve açıklama gösterilir. Kaynakta seçenek sayısı yoksa “5” varsayımı gösterilmez; kullanıcı doğrular. A–D cevap bulunması tek başına dört seçenek kanıtı sayılmaz. Katsayılar tasarım için değiştirilmedi. Mevcut dokuz Excel sütunu ve ek metadata roundtrip'i korunur.

1/10/50/100 dosya senaryoları, manuel katsayı/Excel/yerel kayıt akışı, eksik seçenek sayısını açıkça seçme, bozuk dosyayı düzeltme ve başarılı satırı tekrar göndermeme geçti. Bu tarayıcı testinde **API taşıma/persistence yanıtları mock**; gerçek workbook parser ve Excel indirme kullanılır. Yeni gerçek DB kaydı veya sunucu kapasite testi olarak sunulmaz. JSON'daki `scenarioWithScreenshotsMs`, ekran görüntüleri dahil bütün senaryonun süresidir; dosya ayrıştırma/üretim yükleme gecikmesi değildir.

[LGS masaüstü](../test-results/v213/lgs-10-1440-light.png) · [LGS mobil](../test-results/v213/lgs-10-360-dark.png). Son karar ve doğrulama motorları yeniden yazılmadı; sunucu yetki, idempotency ve kayıt kontrolü korunur.

## 6. Analizim ve sohbet çalışma alanı

Sohbet, analiz ve sesli görünüm aynı sabit yükseklikli çalışma alanının kontrollü görünümleridir. Analiz artık altına yeni sayfa bölümü eklemez, `scrollIntoView` ile kullanıcıyı aşağı taşımaz. Grafik/tablo çalışma alanı içinde kayar. Sohbet DOM'u ve mesajları korunur; “Sohbete dön” doğrudandır. Ana sayfanın sonraki promo bölümünün Y konumu ve çalışma alanı yüksekliği altı genişlikte iki temada değişmedi. Aynı ortak bileşen gerçek öğrenci panelinde ve demoda kullanılır.

[Analiz masaüstü](../test-results/v213/home-analysis-1440-light.png) · [Analiz mobil](../test-results/v213/home-analysis-390-dark.png).

## 7. Fluid AI Orb

**Aşağıdaki tasarım kullanıcı tarafından reddedilmiştir; açıklama tarihsel kayıttır.**

Küçük/büyük ortak Canvas bileşeni, cam hacmi içinde bağımsız kıvrılan yarı saydam ışık şeritleri ve inci/buz mavisi/lacivert/mor kırılmalar çizer. Küreyi mekanik olarak döndürmez; parçacık veya 3D motoru yoktur. İlk keskin şerit tasarımı ekran görüntüsünde incelenip daha yumuşak, katmanlı iç akışla değiştirildi. Marka logosu değiştirilmedi.

Idle yavaş iç akış; listening gerçek Web Audio RMS seviyesi varsa hacim tepkisi; processing daha yoğun iç hareket; speaking konuşma durumuna bağlı ritim; muted düşük yoğunluk; error hafif kenar rengi kullanır. Tarayıcı SpeechSynthesis çıkışını analiz edemediği için speaking hareketi gerçek ses dalgası olarak sunulmaz. Mikrofon seviyesi fiziksel olarak kabul edilmedi.

Görüş alanı dışında, CSS ile gizlendiğinde, sekme arka plandayken ve reduced-motion'da sürekli çizim durur. Canvas piksel yoğunluğu 1,5× ile sınırlıdır; büyükte en çok yaklaşık 30, küçükte 15 çizim/sn hedeflenir. Ölçülen aralık aşağıdadır; düşük donanımda 60 FPS iddiası yoktur.

[Orb masaüstü](../test-results/v213/assistant-voice-1440-light.png) · [Orb mobil/koyu](../test-results/v213/home-voice-390-dark.png).

## 8. Sesli görüşme mimarisi ve durumlar

Sesli mod ilk kullanımda lazy-load olur. Mevcut deterministik `ask`/AssistantContext ve yetkili gerçek veya kurgusal demo veri sağlayıcısı kullanılır; harici LLM yoktur. `tr-TR` SpeechRecognition → mevcut asistan → yerel Türkçe SpeechSynthesis → otomatik yeniden dinleme sırası vardır. Her tur yazılı geçmişe de eklenir. Altyazı aç/kapat, mikrofonu kapat/aç, görüşmeyi bitir ve sohbet dönüşü vardır.

`idle`, `requesting-permission`, `listening`, `processing`, `speaking`, `muted`, `reconnecting`, `ended`, `error` açıkça yönetilir. Bir anda tek recognizer/yanıt kuyruğu çalışır. Epoch/turn kimlikleri eski callback ve geç çözülen izin/yanıtları reddeder. Sessizlik, ağ hatası ve tanımanın beklenmedik bitişinde en çok iki otomatik tekrar vardır; sonra kullanıcıya kontrol verilir.

Asistan konuşurken tanıma kapatılır ve uygulamanın ölçüm stream'i bırakılır. Böylece güvenilir otomatik sıra değişimi sağlanır. Tam çift yönlü/barge-in iddiası yoktur; “Söz al” konuşmayı kesip dinlemeye döner. Unmount, oturum kapsamı değişimi, pagehide, bitirme ve öğrenci panelinin yalnız `hidden` yaptığı sekme geçişi de mikrofon/sentez/timer/istek kaynaklarını temizler. Arka plan sekmesi dinlemeyi duraklatır. Ham ses kaydı, yeni ses arşivi, WebSocket veya sürekli sunucu ses servisi yoktur.

## 9. Türkçe ses kabulü ve sınırlar

Sekiz motor testi; izin reddi, yerel Türkçe/voice yokluğu, geç izin sonucu, eski callback, iptal edilen yanıt, sınırlı tekrar, mikrofon kopması, söz alma ve idempotent bitirmeyi kapsar. Tarayıcıda üç turlu “Son sınavım kaç puan? → Peki matematik? → Öncekiyle kıyasla.”, 475 puanla tutarlı gerçek demo motorundan döndü. Türkçe recognition/synthesis API'leri bu testte mock'tur; ham sesi tanıma veya hoparlör doğruluğu değildir. Gizli üst sekme altında recognizer/track kalmadığı da tarayıcı DOM testiyle doğrulandı.

Gerçek Chrome 159.0.8154.112 özellik incelemesinde recognition, `available`, `processLocally`, SpeechSynthesis ve mikrofon API'si var. `tr-TR` cihaz paketi **downloadable**, yerel Türkçe ses sayısı **0** bulundu. Bu ortamda dil paketi indirilmedi, fiziksel mikrofon/hoparlörle Türkçe tanıma/okuma yapılmadı. Türkçe yerel ses bulunmazsa ürün açık mesajla yazılı sohbete döner; başka dilde ses seçmez.

## 10. Tarayıcı uyumluluğu

| Tarayıcı | Bu ortamda gerçek çalıştırma | Değerlendirme |
| --- | --- | --- |
| Chrome 159.0.8154.112 Linux | Arayüz/PDF/özellik algılama gerçek; ses API akışı mock | Cihaz Türkçe paketi ve yerel Türkçe ses burada hazır değil; fiziksel görüşme kabulü açık |
| Edge | Kurulu değil | MDN Chromium desteğini aynalar; servis/cihaz dil paketi ayrıca feature-detect edilir. Çalıştı diye raporlanmaz |
| Firefox | Kurulu değil | MDN verisi masaüstü 160 için tanıma desteği kaydeder; sürüm/platforma göre kontrol gerekir. Çalıştırılmadı |
| Safari / iOS Safari | Kurulu değil | MDN `webkitSpeechRecognition` kaydeder; cihaz üstü `available` API kaydı yok. Mevcut üretim kapısı bu durumda harici işlemeyi açmaz |

Bu tablo [MDN uyumluluk verisi](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/SpeechRecognition.json) ve [Web Speech açıklaması](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) ile 25 Aralık 2026'da kontrol edildi. API'nin varlığı Türkçe sağlayıcı erişimi, ses kalitesi veya uçtan uca görüşme kanıtı değildir. Desteklenmeyen tarayıcı kısa mesajla yazılı sohbete döner.

## 11. Mikrofon, sağlayıcı ve KVKK değerlendirmesi

Mikrofon ancak kullanıcı sesli görüşmeyi seçip ilk bilgilendirmeden sonra başlatınca açılır. Ortak HTTP politikası mikrofonu kapalı tutar; yalnız `/`, `/demo/ogrenci`, `/sonuclar`, `/sonuclarim` sayfalarına `microphone=(self)` verilir. Diğer sayfalar ve kurum/yetki kuralları genişletilmez. Bu ayrım ayrı testle doğrulandı.

Üretimde yalnız hazır cihaz üstü Türkçe tanıma ve yerel Türkçe sentez kullanılabilir. **Harici tanıma üretimde kapalıdır.** Yalnız loopback geliştirme ortamında, ilk kullanım bilgilendirmesi sonrası denenebilir. Kurumsal Sınav ham sesi alıp saklamaz; tarayıcı sağlayıcısının saklama davranışını kontrol ettiği iddia edilmez. Öğrenci sonucu/adı/context'i recognition sözlüğüne veya başka bir LLM'ye gönderilmez. Konuşulan metin mevcut yazılı asistan API'sinin aynı yetki kapsamındadır.

[MDN](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/processLocally), cihaz üstü zorunluluk verilmezse tarayıcının uzaktan işleyebileceğini açıklar. [Google gizlilik politikası](https://policies.google.com/privacy?hl=tr) ve [Apple Siri/Dikte gizlilik bildirimi](https://www.apple.com/legal/privacy/data/tr/ask-siri-dictation/) incelendi; sağlayıcı işleme/saklama tercihleri cihaz ve hizmet ayarlarına bağlıdır. Bunlar tarayıcı Web Speech kullanımına özel bir kurum sözleşmesi veya çocuk verileri için hukuki onay yerine geçmez.

[KVKK aydınlatma açıklaması](https://www.kvkk.gov.tr/Icerik/2033/Aydinlatma-Yukumlulugu-) ve [aydınlatma/rızanın ayrılması duyurusu](https://www.kvkk.gov.tr/Icerik/8710/veri-sorumlulari-tarafindan-acik-riza-ve-aydinlatma-metinlerinin-ayri-ayri-duzenlenmesi-gerektigi-hakkinda-kisisel-verileri-koruma-kurulunun-18-02-2026-tarihli-ve-2026-347-sayili-ilke-kararina-iliskin-kamuoyu-duyurusu) dikkate alındı. Kısa ilk kullanım metni hukuki uygunluk sertifikası değildir. Harici üretim işlemesi için sağlayıcı, veri sorumlusu, amaç/hukuki sebep, aktarım/saklama, çocuk/veli süreci ve gerekli metinler ayrıca yetkili değerlendirmeden geçmelidir. Bu dış kapı tamamlanmadı; bu nedenle harici modun üretim varsayılanı kapalıdır.

## 12. Performans, paket ve kaynaklar

| Üretim demo rotası | Büyük Orb çizimi | Ana thread işi | JS heap | Yerel LCP | CLS |
| --- | ---: | ---: | ---: | ---: | ---: |
| 390 px | 90 / 3 sn | 0.321 sn / 3 sn | 8.21 MiB | 216 ms | 0.00235 |
| 1440 px | 62 / 3 sn | 0.231 sn / 3 sn | 8.19 MiB | 244 ms | 0.00017 |

CSS görünmezlik, layout dışı ve reduced-motion kontrollerinde ölçüm aralığı boyunca **0** yeni büyük Orb çizimi var. Diğer küçük Orb sayacı iki küçük bileşenin toplamıdır; tek bileşen FPS'si değildir. Ana thread süresi CDP `TaskDuration` farkıdır, makinenin toplam CPU ölçümü değildir. JS heap tarayıcı heap'idir; API veya toplam RSS değildir. Sesli görünüme girilmesi dahil indirilen JS 212,676 byte'tır; ana sayfanın ilk yükü olarak sunulmaz. Yerel loopback/headless Chrome, CPU/ağ kısıtlaması yok; video ve QA işleri aynı makinede çalışmıştır. Saha CWV veya cPanel kapasite sonucu değildir. Önceki aynı koşul CPU/LCP ölçümü yok; bu alanlarda hızlanma yüzdesi üretilmedi.

Sesli modun ayrı lazy JS parçası 12,461 byte (gzip 4,081); CSS 1,962 byte (gzip 758). Tüm route JS toplamı 4,588,492 byte, gzip 1,329,450, 203 dosya. Next raporu paylaşılan ilk JS yaklaşık 105 kB ve demo rotası yaklaşık 142 kB'dır; toplam route paketiyle aynı metrik değildir. Yeni npm bağımlılığı yoktur; package-lock yalnız sürüm alanları değişmiştir.

API build 21.64 sn / heap 1536 MiB; Web build 46.88 sn / heap 1024 MiB. 250 ms süreç ağacı örneklemesinde tepe toplam RSS API 1.08 GiB, Web 1.73 GiB; en çok 36 thread. Paylaşılan sayfalar RSS toplamında iki sayılabilir. Heap toplam RAM değildir. Runtime Passenger ayarları değiştirilmedi. Build çocuklarına DB/JWT/MFA sırları aktarılmadı; bağımlılık kurulmadı, Client üretilmedi. API/Web build'leri seri, tek worker/UV/Rayon kabul profiliyle yapıldı. Mevcut Autoprefixer `end/flex-end` uyarıları başarılı build günlüklerinde korunur.

## 13. Test sonuçları, hata kayıtları ve kaynak kapsamı

- Tam mevcut + yeni test paketi: **766/766**, 0 başarısız/atlanan. Yeni 8 ses motoru, 4 metadata/Excel ve 1 izin politikası kontrolü bu sayıya dahildir.
- Yayın/rollback/DB gate/static/build kontrolleri: **112/112**; canlı yayın çalıştırılmadı.
- Asistan tarayıcı sürücüsü: 28 kontrol; analiz/voice için 48 matrix PNG. SpeechRecognition/Synthesis ve medya izinleri mock.
- LGS sürücüsü: 54 kontrol; 48 matrix PNG. API taşıma/persistence mock, parser ve indirilen Excel gerçek.
- PDF sürücüsü: 47 kontrol; 36 matrix PNG. Gerçek PDF/ZIP/Excel; auth/session fixture'ı mock.
- Ek araçlar: 28 kontrol; 24 matrix PNG. Görsel/tarama ve soru kesici gerçek motor/OCR/ZIP; bilinmeyen optik yerleşim güvenli davranışı.
- Görüntü tabanlı OCR/ZIP ayrı iki sayfalık gerçek kabul. Bu alt kontroller, 766'ya eklenerek şişirilmiş tek test toplamı oluşturulmaz.

360, 390, 768, 1024, 1440, 1920 px ve açık/koyu tema kullanıldı. **156 matrix PNG** vardır; keşif/başarısızlık/probe PNG'leri ve video kareleri bu sayıya dahil değildir. Seçilmiş masaüstü/mobil ekranlar gerçekten açılıp incelendi; Orb şeritleri, mobil kayıt alanı, başlık/iframe boşluğu ve belge yükleme alanı düzeltilip yeniden görüntülendi. Bütün PNG'lerin insan tarafından tek tek incelendiği iddia edilmez.

İlk keşif koşuları kabul değildir: sandbox EPERM, eksik uygulama bağımlılığı symlink'i, fixture bildirim sözleşmesi, native utterance/mock nesne uyuşmazlığı, henüz hazır olmayan iframe aracı ve sticky başlığın altına yapılan test sürüklemesi ayrı nedenlerle düzeltildi. Tam pakette yeni yardım kimlikleri/envanteri ve sürüm etiketi eksikleri giderildi; assertion silinmedi. 143 ile biten ara regresyon koşusu tamamlanmış sayılmadı. Son başarı JSON/günlükleri esas alınır. Son Fullscreen portal düzeltmesi de gerçek tarayıcı, tam paket ve üretim build ile doğrulanır.

Eski 753/624 HTTP/170 görünüm v2.1.2 kabulü yeniden çalıştırılmış gibi sayılmaz. Yeni gerçek Aiven/DB yükü veya gerçek öğrenci oturumu üzerinden fiziksel ses kabulü yapılmadı. Bu teslim yeni DB tablosu veya auth endpoint'i eklemez; mevcut güvenlik/kimlik testleri tam pakette korunur.

## 14. Dosyalar, migration ve teslim sınırları

Tam v2.1.3 farkı [değişen dosyalar](v213-changed-files.md), ilerleme [durum tablosu](v213-progress.md), makine kaydı [kabul JSON](v213-acceptance.json). Farklar eski kirli HEAD'e göre değil, bu çalışmanın başlangıç manifestine göre sınıflanır. Ürün build kopyası kaynak hashleriyle karşılaştırılır. Migration sayısı **64**, yeni migration **0**, değiştirilmiş SQL **0**; schema/Client üretimi yok. Quick Publish ve rollback kapıları korundu.

Kod/yerel otomatik kabul tamamlandı. **Açık dış kabul:** fiziksel Türkçe mikrofon/hoparlör, gerçek Edge/Firefox/Safari cihazları, çocuk verisi/sağlayıcı/hukuki üretim onayı, hedef cPanel/LVE/Aiven ölçümü ve kullanıcının görsel incelemesi. Bu sınırlar için sahte başarı veya önceden hazırlanmış tanıma sonucu UI'ye eklenmedi.

## 15. Yerel inceleme ve kısa kayıt

- Üretim build önizlemesi: http://127.0.0.1:3217/ ve http://127.0.0.1:3217/demo/ogrenci.
- Kaynak geliştirme görünümü: http://127.0.0.1:3215/ ve http://127.0.0.1:3215/demo/ogrenci. Yalnız loopback geliştirmede bilgilendirme sonrası harici tanıma denenebilir; Türkçe yerel TTS yine gereklidir.
- Demo Ezgi ve altı sınav tamamen kurgusaldır; üyelik/parola yoktur. Gerçek veya sentetik kalıcı DB hesabı oluşturulmadı. Yönetim/PDF ekranlarının otomatik UI fixture'ı `synthetic@example.invalid`/Sentetik Yönetici'dir; bu gerçek giriş hesabı veya üretim kimlik bilgisi değildir. Bu ekranlar teslim PNG'lerinden ve sürücülerden incelenir. Yerel API 4216 üretim DB'ye bağlanan bir servis olarak açılmadı.
- [6 saniyelik sessiz Orb/görüşme ekran kaydı](../test-results/v213/voice-flow-mock-silent.mp4). Gerçek tarayıcı kareleridir; **ses API'leri mock, ses kanalı yok**. Fiziksel görüşme kaydı değildir.
- [Seçili görsel galeri](../test-results/v213/review.html). PNG ve JSON kanıtları `test-results/v213/` içindedir. Bu dizin Git tarafından ignore edilir.

Kendi tarayıcı kabul sürücüleri kapandı. Yalnız bu işe ait iki loopback Web önizlemesi inceleme için bırakılır; başka proje, DB, storage veya süreç durdurulmadı. BurakWeb'e dokunulmadı. Yayın veya commit onayı istenmedi ve uygulanmadı.
