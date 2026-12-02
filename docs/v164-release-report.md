# v1.6.4 yerel kontrol ve teslim

2 Aralık 2026. Başlangıçtaki çalışma kopyası değişiklikleri korunmuştur. Commit, push, migration ve canlı yayın yapılmamıştır. Kapsam, kullanıcının son yanıtıyla önceki prompttaki panel maddelerini de içerir.

## K demosu ve Noel Baba

- “K ile kampüs turu”, “Her cevap bir iz bırakır” ve “Sentetik demo verileri” metinleri kaldırıldı. Sol alttaki yeşil/kırmızı kopya gösterge kaldırıldı.
- K'nın gözleri beyaz harfin üzerine taşındı; lacivert, yuvarlatılmış logo gövdesi, küçük ağız, beyaz eldivenler ve yürüyen ayaklarla gönderilen referansa yaklaştırıldı. Kitapçık ve kalem el gruplarına bağlıdır.
- Zemindeki A–B–C–D–E dizisi rota boyunca üç kez tekrar eder (15 optik). K üzerinden geçtikçe sabit sırayla yeşil/kırmızı yanar: Y–K–Y–Y–Y / Y–Y–K–Y–Y / K–Y–Y–K–Y (Y: yeşil, K: kırmızı). Harfler büyütülmüş yuvarlak yüzeylerde, büyük ve lacivert yazılır; ✓/× ikincil işaret olarak kalır. Geri yürümek renkleri değiştirmez. Doğru/yanlış sayıları bu diziden hesaplanır.
- İlk beş işaret okununca kitapçık “Sonuç Föyü” olur. Optik okuyucu ışığı, coğrafi sınırlardan oluşturulan Türkiye silüeti, şehir ışıkları, veri paketleri, 1.250'de sabitlenen katılım, harita yakınına taşınan el sallayan küçük K ve mevcut örnek karne korunur.
- Örnek karne penceresinde “Matematik · 12. soruyu incele” seçilince D/C cevabı ve Çarpanlar ve katlar kazanımı açılır.
- Küçük çağrı, önceki prompttaki ilk cümleyle açılır; dört cümle arasında seyrek geçiş yapar. Konuşan ağız, göz kırpma, çağıran el ve kısa çerçeve parlaması 3D motoruna gerek duymadan çalışır. Azaltılmış harekette bunlar durur.
- Klavye yalnız oyun alanı odaktayken yakalanır. Tuş bırakılınca K durur. Mobilde zemine dokunularak yürünür. Oyun ekran dışında/arka sekmedeyken çizim ve veri akışı duraklar; kapatmada döngü, dinleyiciler, geometri, malzeme, dokular ve WebGL bağlamı temizlenir. Kapatınca örnek karne ve açan düğmenin odağı geri gelir.
- Noel Baba ve araba oranları korunarak masaüstünde 186×116'dan 93×58 görsel kapsama küçültüldü. Mobil kapsama 59×37 oldu. Müzik ve kapatma kontrolleri 44×44 dokunma alanına sahiptir. Oyun açıkken mevcut yüzen karakterler sahneyi örtmez.

## Panel kontrolü ve tamamlanan eksikler

| İstek | Sonuç |
| --- | --- |
| TXT ilk kayıtlarını ağır kataloglardan bağımsız göster | Mevcut bağımsız, imleçle 10 kayıtlık yükleme korundu. API sorgusu yalnız arşiv metadatasını seçer; snapshot taşımaz. Üç saniye geciktirilen katalogla ilk TXT satırı 1.120 ms'de görünür oldu. |
| Yayın tiki tek kayıt isteği, satır durumu, hata geri alma | Tek PATCH; liste GET'i yok. Yalnız ilgili satır kilitlenir ve hata gösterir. İstek yalnız değişen bayrağı gönderir. API güncel bayrak ve küçük optik anahtar bilgisini aynı işlemde döndürür. Toplu işlem de listeyi yeniden çekmez. |
| Yayınevi düzenlemesinden dönüşte konum | Düzenlenen kayıt yerinde güncellenir; mevcut sayfa/arama korunur. İlk arama zamanlayıcısının sayfa seçimini geri alabildiği yarış düzeltildi. Üçüncü sayfa senaryosu doğrulandı. |
| FMT liste durumu | Etkinlik yerinde güncellenir. Kitaplık, sekme veya yükleme sonrası anahtar değiştirerek yeniden bağlanmaz; arama/filtre bileşen durumu korunur. |
| Sınav sonuçlarının açılışta yığılmaması | Liste yalnız arama, filtre veya “Seçim listesini aç” ile gösterilir. Kurum ve sınav seçilmeden rapor istenmez. Yalnız seçilen sınavın uçları çağrılır. |
| Giriş ve selamlama | Gerçek başarılı oturum adları mevcut kilit bileşenine verilir. Saat Europe/Istanbul ile hesaplanır. Panel hazır olduktan sonra açılan ikinci karşılama katmanı kaldırıldı. Türlerin seçilmemiş ikonları da renkli, Giriş Yap düğmesi türe göre renklidir. |
| İstanbul kısayolu | İlk ve alfabetik İstanbul seçenekleri ayrı arayüz kimliklerine, aynı il değerine ve ilçe kaynağına sahiptir. Klavye seçimi tek seçili seçenek tutar. |
| Öğrenci asistanı | Üstte üç ana eylem; yanıt altında sabit sıranın kopyası yok. Üç çalışma sorusu ortak öneri akışını kullanır; ders başlığı bir kez, soru numarası ve ilk adım görünür. Video devamı seçili sınavı korur; doğrulanmış video yoksa mevcut yokluk açıklaması kullanılır. 100 soru penceresi ve sohbetin iç kaydırması korunur. |
| Öğrenci duyuruları | Tümü, Yeni Eklenen Cevap Anahtarları ve Yeni Eklenen Sonuçlar filtreleri; en yeni tarih üstte, liste yerinde değişir. |
| Veri Silme / FMT / Paylaşım / Yayınevleri / E-Sınav | Renkli çalışma girişleri ve aşamalar eklendi. Silme kapsamı ve öğrenci sayıları ile mevcut onay/geri alma korunur. Paylaşımda ilk FMT sekmesi ve bağlantı eylemleri açık gelir. Yayınevleri geniş satır düzenindedir. E-Sınav durumları mevcut atama/teslim/yayın verisinden türetilir ve mevcut alt işlemlere giriş verir. |
| Görsel araçları | Mevcut PDF ve Belge Araçları merkezinde Görsel Araçları bölümü: kırpıcı, boyutlandırıcı ve format dönüştürücü. Eski format kartı aynı yeni aracı açar. PNG/JPG/WebP gerçek Canvas çıktıları, serbest/1:1/4:3/16:9 kırpma, piksel oran kilidi, KB/MB hedefi, gerçek boyut ve JPG arka plan seçimi vardır. Dosyalar yüklenmez. Hedefe ulaşılamazsa başarı gösterilmez. |
| Mobil oyun ilk dokunuşu | Kuş/yılan ve blok oyunu alanı ilk dokunuşla başlar. Başlat düğmeleri korunur; başlangıç dokunuşu hareket olarak ikinci kez işlenmez. |
| Ana sayfa / menü / tanıtım sahneleri | Mevcut kısaltılmış ilk bölüm ve menü akışı korundu. Tanıtım süreleri 4,6–6,8 saniye aralığına indirildi; mevcut ekran dışı ve azaltılmış hareket davranışları korunur. Üretimde 1440×900 ilk bölümün ekran içinde bitmesi ve kaydırmada menü yüksekliğinin sabitliği doğrulandı. |
| Metne Göre Böl siyah kutu | Yeniden üretilemedi. Dosyasızken boş canvas görünmez; PDF yüklenince tek gerçek önizleme ve beklenen metin çizilir. Açık/koyu tema kontrol edildi. PDF önizlemesi gizlenmedi. |

## Doğrulama

- `npm test`: **378/378 geçti**. Sürüm etiketleri ve yardım envanteri dahil. Önceki çalışma/konu takip önerileri ve kanıt yokluğu açıklamaları korundu.
- Web ve API TypeScript kontrolleri geçti.
- `KS_LOW_RESOURCE_BUILD=1 NEXT_PUBLIC_API_URL=http://localhost:4000 npm run build -w @optik/web`: **tek üretim derlemesi geçti**.
- `tests/e2e/k-campus.py`: masaüstü klavyesi, tekrarlanan A–E dizileri, sabit renkler ve sayı tutarlılığı, ekran dışı duraklama, sayaç, soru/kazanım, karne, odak, azaltılmış hareket ve 390 px dokunma akışı geçti.
- `tests/e2e/v164-workflows.py`: 12 tarayıcı senaryosu, sıfır sayfa hatası. 400×400 PNG kırpma, 300×200 piksel çıktı, yeşil arka planlı gerçek JPEG ve **12.186 bayt WebP** bağımsız Pillow kontrolünden geçti. Mobil gerçek dokunma olaylarıyla kırpma çıktı üretti.
- `tests/e2e/v164-extras.py`: E-Sınav durumları/girişleri, silme kapsamı, giriş renkleri/taşma ve PDF önizlemesi; dört senaryo, sıfır sayfa hatası.
- `tests/e2e/v164-production.py`: üretim paketinin gerçek ağ isteklerinde 3D motorunun tıklama öncesinde indirilmediği, tıklayınca indirildiği; masaüstü ve mobil yürüyüş, karneye dönüş ve menü kontrolü geçti.
- `git diff --check` temiz. Yeni kontroller mevcut yardım envanterine eklendi; 981 kaynak kontrolü kararlı kimliklerle eşleşir.

Panel ağ testleri sentetik API yanıtlarını kullanır; gerçek kullanıcı/öğrenci kayıtları değiştirilmedi. Gerçek API/PostgreSQL yükü ve üretim sorgu gecikmesi ölçülmedi; TXT süresi kontrollü katalog gecikmesine karşı istemci bağımsızlığını doğrular. Fiziksel telefon yerine Chromium dokunma emülasyonu kullanıldı. Uygulama erişim/yetki kuralları korunmuştur; yeni rol veya yetki verilmemiştir.

Kanıtlar: `test-results/v164/unit-final.log`, `build.log`, `browser-acceptance.json`, `extras.json`, `production.json` ve `test-results/k-campus/acceptance.json`.

İki üretim tarayıcısı önizlemesi: `test-results/v164/desktop-optik.png`, `test-results/v164/mobile-turkiye.png`.

Son optik düzenlemesi: üç A–E grubu ve büyük harfler yerel geliştirme önizlemesinde kontrol edildi; bu dar değişiklik için üretim derlemesi tekrar çalıştırılmadı. Harfleri örten öndeki ağaçlar yolun dış kenarına taşındı. Son harf görünümü `test-results/k-campus/04-buyuk-harfler.png`, mobil yürüyüş kontrolü `03-mobil-turkiye.png` altındadır.
