# v2.1.3 — AI görsel kimliği tasarım incelemesi

**26 Aralık güncellemesi:** Marka adı kullanıcı tarafından KAI olarak belirlendi. Üç aday ayrıca [yerel KAI sesli görünümünde](v213-kai-voice-review.md) dinleme/düşünme/konuşma durumlarında seçilebilir. Bu önizleme nihai seçim değildir. Shader geometrisi korunur; tasarım odasının varsayılan ritmi değişmedi.

25 Aralık 2026, Europe/Istanbul. Önceki AI Orb **kullanıcı tarafından reddedildi**. Üç yeni aday hazırlanmıştır; **seçilen aday yoktur ve hiçbiri ürünün nihai tasarımı olarak uygulanmamıştır**. Teknik kontroller görsel kalite kabulü değildir.

## Hareketli yerel inceleme

[Tasarım odasını aç](http://127.0.0.1:3219/). Sayfa yalnız loopback üzerinde çalışır; yayına veya Next ürün rotalarına eklenmedi. Üstten aday ve açık/koyu tema değiştirilebilir. Büyük çizim alanında aynı anda tek aday çalışır. Hareketi duraklatma ve “İnce ayrıntı” kontrolleri vardır. Mobilde de kullanılabilir.

| Aday | Hareket ve biçim | İnceleme |
| --- | --- | --- |
| Gelgit | Açık merkez etrafında birbiri içinden geçen asimetrik ışık zarları; kıvrım ve dış hat birlikte değişir. Buz mavisi/inci katmanları. | [Hareketli](http://127.0.0.1:3219/#gelgit) · [Koyu PNG](../test-results/v213-visual-review/concept-0-dark.png) · [Açık PNG](../test-results/v213-visual-review/concept-0-light.png) |
| İpek | Üç ayrı ışık şeridi açılır, birbirini keser ve bükülür; uçları incelir, kapalı küre kabuğu yoktur. İnci/lila/şafak geçişleri. | [Hareketli](http://127.0.0.1:3219/#ipek) · [Koyu PNG](../test-results/v213-visual-review/concept-1-dark.png) · [Açık PNG](../test-results/v213-visual-review/concept-1-light.png) |
| Nefes | Yumuşak birleşen loblar ve farklı yönlerde akan iç katmanlar; dış siluet genişleyip daralır. Su yeşili/gümüş. | [Hareketli](http://127.0.0.1:3219/#nefes) · [Koyu PNG](../test-results/v213-visual-review/concept-2-dark.png) · [Açık PNG](../test-results/v213-visual-review/concept-2-light.png) |

PNG'ler yalnız anlık karelerdir. Hareket ve görsel karar, çalışan sayfa üzerinden incelenmelidir. Tab değiştirmek yalnız inceleme adayını değiştirir; ürüne uygulama veya nihai onay oluşturmaz.

Sunucu kapanırsa proje kökünde `node design-reviews/v213-ai/serve.cjs --background` çalıştırılabilir. Kaynaklar `design-reviews/v213-ai/` içindedir. Ek bağımlılık kurulmaz.

## Çizim yöntemi ve sınırlar

Özel WebGL 2 / GLSL fragment shader; tutarlı noise, üç oktav alan, domain warping, akışla değişen geometriler, türevlerden yüzey normalleri ve alfa ile birleşen üç ışık katmanı kullanır. Bu, prosedürel 2.5D yüzey/hacim hissi veren bir çizimdir; fiziksel akışkan simülasyonu veya tam 3D hacim çözücüsü olduğu iddia edilmez. Basit Canvas gradient ve sabit dairesel maske kullanılmaz. Üç aday yalnız renk/hız varyasyonu değildir; geometri ve hareket alanları ayrıdır.

Tek shader geçişi ve tek çizim alanı vardır. Dengeli çözünürlük en uzun kenarda 640, ince ayrıntı 960 çizim pikselidir; DPR üst sınırı 1,5'tir. Hedef çizim aralığı yaklaşık 32 ms; gerçek hız donanıma bağlıdır. Görüş dışı/gizli alanda ve arka plan sekmesinde sürekli çizim durur. Reduced-motion başlangıçta hareketi durdurur; kullanıcı isterse başlatabilir. Grafik bağlamı kaybı hata mesajı gösterir ve geri dönüşte yeniden kurulur. WebGL 2 yoksa açıklama gösterilir.

İlk hacim çalışmasındaki dumanlı çizgilenme ve yavaş yazılım çizimi nedeniyle o yöntem teslim adayı yapılmadı. Güncel yüzey çalışması yeniden çizildi; açısal dikiş ve şerit uçları düzeltildi. İlk çalışma yalnız ignore edilen kanıt dizininde saklanır.

## Ürün tarafında yapılan temizlik

Eski K robotu öğrenci asistanının karşılama alanından kaldırıldı. Reddedilen Orb başlık, demo yan menüsü, bekleme/yanıt ve ses görünümünden kaldırıldı. Yeni adaylar ürün ekranlarına bağlanmadı; seçim beklerken mevcut yazı, durum ve kontroller çalışır. Ana BrandMark, K maskot kaynağı ve giriş/gökyüzü/yıldız/kampüs animasyonları değiştirilmedi.

PDF düzeltmeleri, araç çubuğu, sınav yükleme/katsayı/Excel akışı, analiz görünümü ve sesli sohbet motoru korunur. Beş TSX bileşeni önceki kabul build kopyasıyla karşılaştırıldı: yalnız avatar düğümleri ve artık kullanılmayan importlar çıkarılmıştır. Ses/analiz işlevlerinde ek fark yoktur. `component-source-proof.json` bunu kaydeder. Başlangıç manifestine göre API, PDF/araçlar, sınav yükleme/anahtar ve diğer korunan 416 dosyanın hash'i aynıdır (`preservation.json`).

## Teknik doğrulama ve görsel karar

Web tip kontrolü ve üretim build başarılı. Sekiz ses motoru testi ve 28 asistan tarayıcı kontrolü geçti. Analiz yüksekliği, ana sayfanın sonraki bölüm konumu, sohbet geçmişi ve üç turlu ses akışı korunur. Ses tanıma/sentez API'leri bu regresyonda mock'tur; fiziksel mikrofon/hoparlör kabulü değildir. Ürün ekranlarında eski robot/Orb'un bulunmaması ayrıca kontrol edildi.

Tasarım odasının altı aday/tema görünümü; 360, 390, 768, 1024, 1440, 1920 px düzenleri; gerçek shader hareketi, duraklatma, görünmezlik, reduced-motion ve grafik bağlamı geri dönüşü ayrı tarayıcı sürücüsünde denetlenir. 10 kayıtlı hareket/yaşam döngüsü senaryosu ve 36 düzen ekranı tamamlandı; JS/WebGL hatası yok. Headless Chrome, SwiftShader yazılım çizicisinde 1,6 saniyelik aralıklarda 21–22 çizim yaptı; cihaz GPU hızı veya saha performansı iddiası değildir. Ham sonuçlar `test-results/v213-visual-review/review-browser.json`; durum özeti `acceptance.json` içindedir. Teknik geçiş, adaylardan herhangi birinin kullanıcı tarafından beğenildiği anlamına gelmez.

Önceki 766/766 ve 112/112 sonuçları tarihsel v2.1.3 teknik kanıtlarıdır; bu görsel değişiklik için yeniden çalıştırılmış veya görsel kabul verilmiş gibi sayılmaz. Bu dar değişiklikte API/DB/migration/yayın alanlarına dokunulmadı; pahalı testler sebepsiz tekrarlanmadı.

**Açık karar:** kullanıcı üç hareketli adayı inceler ve seçim/yönlendirme verir. Hiçbir aday otomatik seçilmez. Commit, push, deploy, canlı DB erişimi, migration, Prisma generate ve bağımlılık kurulumu yapılmadı. BurakWeb'e dokunulmadı.
