# Mobil menü ve simge şeridi

## Sorunun yeniden üretimi

Mevcut üretim derlemesi localhost üzerinde 390×844 dokunmatik Chromium görünümünde açıldı. Hesap ve API yanıtları sentetikti; canlı sunucu/veritabanı kullanılmadı.

Araçlar başlığına ikinci dokunuş alt listeyi kapatıyordu. Açık kalan sol menünün tamamıydı: içeride kapatma düğmesi yoktu, menüyü açan başlık düğmesi çekmecenin altında kalıyordu. Önceki sürümde bir karartma katmanı da yoktu. Kanıtlar: `test-results/mobile-menu/before.json` ve `before-mobile.png`.

## Değişiklik

- Menü kapalıyken solda dar bir simge şeridi görünür. K veya herhangi bir bölüm simgesi tam menüyü açar; bölüm simgesi ilgili alt listeyi açıp başlığını görünür kılar. Simge listesi mevcut rol/kapsam filtresinden gelir.
- Büyük kırmızı kapatma düğmesi kaldırıldı. Logo ile aynı satırın sağındaki küçük **×** düğmesi koyu zemine uyumludur; dokunma alanı **44 × 44 px**, erişilebilir adı **“Menüyü kapat”**tır. Üst satır, menü listesi kaydırılsa da erişilebilir kalır. Dışarı dokunma ve Escape de kapatır.
- **Çerez Tercihleri** kısayolu mobil çekmece açıkken gizlenir; kapanınca geri görünür. **Güvenli çıkış** satırının üstüne gelmez.
- Mobilde kabul edilen araç seçimi menüyü kapatır ve seçilen ekranı en üstte gösterir. Kaydedilmemiş değişiklik kontrolleri korunur; reddedilen gezinme menüyü kapatmaz.
- Mobil menü açıkken arka plan kaydırması kilitlenir. Kapatma, ekran boyutu değişimi ve bileşenin kaldırılması önceki gövde stillerini geri yükler. Dış katman kapanınca dokunmaları engellemez. Kapatmada önceki sayfa kaydırma konumu korunur; araç seçiminde yeni ekranın üstüne gidilir.
- Mobilde odak menü içinde tutulur; kapatınca açan simgeye döner. Seçimden sonra içerik odaklanır. Kapalı menü ve kapalı alt listeler odak alamaz.
- Masaüstünde menü başlangıçta açıktır. Kapatınca simge şeridine iner ve içerik alanı genişler; yeniden açılınca kayıtlı genişlik korunur. Masaüstünde araç seçimi menüyü açık tutar.
- Mevcut 250 ms kayma ve alt liste animasyonları korunur. Azaltılmış hareket tercihi uygulanır. Marka/logo düzeni korunur.

## Tamamlanan doğrulama

- `npm test`: **324 test geçti, 0 hata**. Yardım envanterinin gerçek kontrollerle birebir eşleşmesi doğrulandı.
- `NEXT_PUBLIC_API_URL=http://localhost:4046 KS_LOW_RESOURCE_BUILD=1 npm run build -w @optik/web`: Web üretim derlemesi başarılı.
- `npm run build -w @optik/api`: API üretim derlemesi başarılı.
- `python3 tests/e2e/mobile-menu.py`: **7 kabul grubu geçti**, JavaScript hatası yok. 390×844 dokunmatik görünümde aç → kapat → tekrar aç → PDF aracı seçme; Araçlar başlığını tekrar dokunarak kapatma; FMT simgesi; uzun menüde üst kapatma düğmesi; gerçek touchStart/touchMove/touchEnd ile sayfanın tekrar kaydırılması doğrulandı. Logo ve × düğmesinin aynı satırda olduğu, en az 44 × 44 px dokunma alanı, açık çekmecede çerez kısayolunun gizlendiği ve çıkış düğmesinin dokunma hedefinin örtülmediği de kontrol edildi.
- 320×568, 390×844, 768×1024 ve 844×390 ekranlarda iki tema, taşma ve kapatma erişimi kontrol edildi. Escape, odak ve azaltılmış hareket kontrol edildi.
- Mobil → masaüstü → mobil geçişinde kaydırma kilidi/karartma temizlendi. 1440 px masaüstünde menü kapatılınca içerik 56 px simge şeridine kadar genişledi; yeniden açılınca kayıtlı 310 px genişlik korundu.
- Geçici hesapların yalnız izinli FMT/PDF simgelerini gördüğü doğrulandı. Test tarayıcısında localhost dışındaki bütün HTTP(S) istekleri engellendi.

Ekran görüntüleri ve kabul kaydı `test-results/mobile-menu` altındadır. Fiziksel telefon kullanılmadı; testler gerçek Chromium’un mobil görünümü ve dokunma olaylarıyla yapıldı. Bu UI testi gerçek kullanıcı hesabı, kimlik doğrulama veya API yetki testinin yerine geçmez; önceki geçici erişim HTTP kabulü ayrı korunur.

Yeni migration veya bağımlılık yoktur. Commit, push ve canlı sunucu işlemi yapılmamıştır. İlgisiz yerel değişiklikler korunmuştur. Yerel API adresiyle üretilen test build’i canlıya taşınmaz; mevcut manuel yayın akışı kullanılır.

## Mevcut geçici kodların yetkilerini düzenleme

Süper yöneticinin **Geçici Üyeler** listesindeki aktif kayıtlara **Yetkileri Düzenle** eklendi. Mevcut kapsamlar ve bağlı bayi forma doldurulur; FMT denemesi, PDF araçları ve bayi sınav kapsamı eklenebilir veya kaldırılabilir. Bayi sınav kapsamı etkin bir bayi seçimini gerektirir. Vazgeç kaydetmez; kayıt hatasında seçimler korunur. Süresi dolmuş veya iptal edilmiş kayıtlarda düzenleme kapalıdır.

`PATCH /api/admin/temporary-access/:id` yalnız süper yöneticiye açıktır. İşlem mevcut erişim satırını kilitler; kapsamları ve bağlı bayiyi aynı veritabanı işlemi içinde günceller, açık oturumları sonlandırır ve denetim kaydı oluşturur. Kullanıcı mevcut koduyla yeniden giriş yapar. Kod/bağlantı hash’leri, kullanılmış bağlantının durumu ve bitiş zamanı korunur. Mevcut bayi izinleri, kurum sınırları, bölge ve kota denetimleri uygulanmaya devam eder.

- `node --import tsx tests/e2e/temporary-permissions-http.cjs`: **5 kabul grubu geçti**. Yeni ve yalnız localhost’a bağlı sentetik PostgreSQL veritabanında gerçek HTTP ile yönetici sınırı, geçersiz kapsam/bayi reddi, başarısız kayıtta değişiklik olmaması, yetki ekleme/kaldırma, bayi değiştirme, eski oturumların reddi, aynı kodla yeniden giriş, hash/süre/tek kullanımlık bağlantı korunması ve iptal/süre sonu kontrolleri doğrulandı.
- `python3 tests/e2e/temporary-permissions-ui.py`: **390 px ve 1440 px kontrolleri geçti**. Önceden doldurulan seçimler, boş kapsam ve bayi doğrulaması, vazgeçme, hata ve tekrar kayıt, kaydın listede görünmesi, bayi kapsamının kaldırılması ve taşma kontrol edildi. API yanıtları sentetiktir; dış HTTP(S) trafiği engellidir. JavaScript hatası yoktur. Kanıtlar `test-results/temporary-permissions` altındadır.
- Yardım envanterine beş yeni kontrol eklendi; 324 testin tamamı geçti.

## Öğrenci girişi, değerlendirme ve ana sayfa takibi

Öğrenci kartı `/login` üzerinde Geçici Giriş’in hemen altındadır. `/sonuclar` üç yöntemden yalnız seçilenin formunu açar: kişisel kod, öğrenci numarası, öğrenci/veli hesabı. Eski `/login?type=student`, `parent` ve büyük harfli rol bağlantıları `/sonuclar#ogrenci-girisi` üzerinden hesap formuna gider. Önceki sınava özel form kaldırılmıştır; eski 16 karakterli sınav kodu API’leri ve kayıtları silinmemiştir. Yeni kişisel öğrenci girişinde kurumun verdiği 24 karakterli öğrenci kodu kullanılır.

Kurum listesinin gerçek yolu `/api/student-portal/schools?city=…&district=…` idi. Önceki sorgu `studentPortals: {some: {}}` koşuluyla kod oluşturulmamış kurumları dışlıyordu. Yeni sorgu etkin kurumları il/ilçe normalizasyonuyla listeler. İstemci alt seçimleri sıfırlar; yükleniyor, boş liste ve istek hatasını ayırır. İptal edilen isteğin yanıtını uygulamaz.

Kod tek başına sunucudaki benzersiz hash üzerinden öğrenciyi ve kurum/yıl kapsamını çözer. Oturum `/sonuclarim` içinde yalnız o öğrenciye açılmış yayımlanmış sonuçları, PDF tasarım seçimini ve mevcut Öğrenci Asistanı’nı gösterir. Numara sorgusu kişisel kod istemez; mevcut erişim politikasında numara tek başına karne/asistan yetkisi vermediği için kod veya hesapla devam ettirir. Öğrenci varlığı, adı veya puanı numara sorgusundan dönmez. Akademik yıl kişisel kodun kaydından belirlenir; doğrulama isteyen numara adımında tekrar istenmez.

Değerlendirmede kurum/sınav kapsamı ve mevcut kimlik eşleştirme kuralları korunur. Sonraki yüklemenin geçerli bütün oturumu önceki cevapları değiştirir; tamamlayıcı oturumlar birleşir, yüklemede bulunmayan öğrenciler kalır. TXT içindeki yinelenen satırlar için mevcut en dolu kayıt seçimi korunur. Farklı kimlikleri yalnız öğrenci numarasıyla birleştirmez. Aynı geçerli cevapların tekrarında mevcut sonuç sürümü kullanılır; yayın durumu ve hesap bağlantıları değişmez. Gerçek cevap değişikliğinde mevcut revizyon ve açık yayımlama kontrolü devam eder. Eklenen/güncellenen/değişmeyen sayıları güncel sonuç kümesi üzerinden döner. Yeni veya değişen öğrenci olmadığı hâlde anahtar sürümü değişmişse yeni sonuç revizyonu gerekir.

Canlıdaki `22c7283e-3c57-4c28-808b-363f3dabf2fa` takip kodunun ham günlükleri bu çalışma alanında yoktur. Bildirilen üretim HTTP 500’ünün kök nedeni doğrulanmamıştır; Tokio mesajıyla bağlantısı kurulmamıştır. Güvenli tanılama aynı takip koduna Prisma hata kodunu ve sabit işlem adımını ekler; ham hata/sorgu/öğrenci/bağlantı bilgisi loglanmaz. TOKIO_WORKER_THREADS değiştirilmemiştir.

Ana sayfanın ilk iki özellik gösterimi Açık Uçlu Soru Değerlendirme ve Öğrenci Asistanı’dır. Tanıtımlar öğrenci API’sini çağırmaz. Yeni sahneler görünür olduğunda bir kez oynar; sonuç kalır ve Yeniden oynat çalışır. Azaltılmış harekette son durum doğrudan gösterilir. Başlıklar/açıklamalar sabittir. Optik değerlendirme, mevcut sınav özelliklerinin yanına taşınmıştır. Mobil çıkış/menü kontrolleri mevcut SVG ikon ailesindedir; küçük × ve çekmece davranışı korunmuştur.

Gelecekteki açık uçlu ürün akışı: öğretmen ideal cevabı girer; sistem ölçütleri ve puan ağırlıklarını önerir; öğretmen onaylar. Dijital veya taranmış yanıt onaylı ölçütlerle değerlendirilir. Okunması ya da puanlanması belirsiz yanıtlar öğretmenin inceleme havuzuna gider. Bu çalışma gerçek OCR/HTR veya yapay zekâ puanlama servisi içermez; tarih, MEB uyumu veya güven yüzdesi iddiası kullanılmaz.

Doğrulama: `npm test` **324/324**, API ve Web üretim derlemeleri başarılı. `node --import tsx tests/e2e/student-evaluation-http.cjs` **5 kabul grubu**, `python3 tests/e2e/student-evaluation-ui.py` **8 kabul grubu** geçti. Gerçek yerel PostgreSQL ve Chromium kullanıldı. Geç transaction hatası yeni sonuç oluşturulduktan sonra TXT arşivi güncellenirken üretildi; sonuç ve arşiv birlikte geri alındı. 555’in yeni neti ve kurum sırası, diğer öğrencilerin korunması, aynı TXT/cevap tekrarında sürüm oluşmaması, iki öğrenci/veli sınırları, gerçek PDF, asistan ve boş durum doğrulandı. Mobil 320/390 ve masaüstü 1440, iki tema ve iki hareket tercihi denetlendi; JavaScript hatası yok. Hesap bilgisi uyarısı tekrar üretilemedi; doğrulanmış bir arıza olarak kaydedilmedi. Kanıtlar `test-results/student-evaluation` altındadır.

Yeni migration veya bağımlılık yoktur. Yalnız yeni, silinebilir localhost PostgreSQL’e mevcut migration’lar uygulandı. Commit, push, canlı dağıtım ve Neon işlemi yapılmadı; manuel GitHub → cPanel akışı korundu.

Eski API ile karşılaştırma: görevin başlangıcındaki API (`HEAD`), `/tmp` altında ayrı kaynak kopyasıyla aynı yeni localhost DB üzerinde çalıştırıldı. İlk 3 öğrenci, yalnız yeni öğrenci ve ardından 555/678 karışık yüklemeleri HTTP 500 vermedi; öğrenci sayıları 3 → 4 → 5 oldu. Karışık yüklemede 555’in eski A cevaplarının korunduğu doğrudan yeniden üretildi. Düzeltilmiş kod aynı senaryoda yeni B cevaplarını kullanıyor. Bu karşılaştırma `baseline.json` içindedir; bildirilen canlı 500’ünü çözülmüş saymak için yeterli kanıt değildir.

Bu görevde değişen dosyalar:

- API: `apps/api/src/student-portal.ts`, `optical-routes.ts`, `evaluation-changes.ts` (yeni), `cpu-jobs.ts`, `cpu-worker.ts`, `result-data.ts`, `server.ts`.
- Öğrenci girişi ve sonuç: `apps/web/app/login/page.tsx`, `sonuclar/page.tsx`, `sonuclarim/page.tsx`, `student-login.tsx`, `student-portal.tsx`.
- Ana sayfa: `apps/web/app/page.tsx`, `home-demos.tsx`, `home-motion.tsx`, `use-home-scene.tsx`, `study-plan-discovery.tsx`, `styles.css`.
- Panel: `apps/web/app/panel/page.tsx`, `panel/optical-evaluation.tsx`, `panel-navigation.css`, `ui-icon.tsx`.
- Kabul ve belgeler: `tests/v116-upload.test.ts`, `tests/e2e/student-evaluation-env.cjs`, `student-evaluation-http.cjs`, `student-evaluation-serve.cjs`, `student-evaluation-ui.py`, `tests/e2e/README.md`, bu belge.

Başlangıçta mevcut olan FMT/PDF düzenleyici, ana sayfa karne görseli/cache sürümü, sürüm raporları ve PDF çıktı klasörleri korunmuştur. Web derlemesindeki mevcut `styles.css:850` Autoprefixer `start` uyarısı derlemeyi engellemez; yeni kontrol/animasyonlarla ilgili derleme hatası yoktur.

### Açık uçlu gösterimde gerçek el yazısı fotoğrafı

Kullanıcının masaüstündeki `mathQuestion1.01344d44.jpg` görseli, dosya içeriği değiştirilmeden `apps/web/public/open-ended-equations.jpg` olarak alındı (904 × 1122, yaklaşık 36 KB). Görünüm, fotoğrafın denklemleri içeren alanını CSS ile gösterir. Yeşil tarama çizgisi ilerlerken geçtiği alanda aynı fotoğrafın boş üst kâğıt dokusu üzerinde basılı denklemler açılır. İlk denklem `2x + y = 8`, ardından `2x − y = 12` ve ilgili bilinmeyenler taramayla eşzamanlı olarak metin alanında görünür. Fotoğrafta öğrenci çözümü bulunmadığından, `4x = 20`, `x = 5`, `y = −2` adımları ayrıca **Örnek çözüm** olarak etiketlenir; örnek puan bu çözümü gösterir.

Web üretim derlemesi geçti. Yerel Chromium’da gerçek fotoğraf yüklemesi, iki satırın taramayla eşzamanı, durdurma, sonuç durumunun korunması ve yeniden oynatma doğrulandı. 320/390/1440 px ve iki temada taşma yok; azaltılmış harekette son durum doğrudan görünür. JavaScript hatası yok. Görsel kanıtlar `test-results/open-ended-photo` altındadır. Bu ek yalnız `home-demos.tsx`, `styles.css` ve yeni fotoğraf dosyasını değiştirir; OCR/HTR servisi çağırmaz.
