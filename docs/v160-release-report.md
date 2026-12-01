# KurumsalSınav v1.6.0 yerel teslimi

1 Aralık 2026. Başlangıç HEAD’i `7a83d59` (v1.5.9). Yeni işlevler ve bayi izin şeması nedeniyle sonraki sürüm **v1.6.0** seçildi. Kök, API, Web ve kilit dosyası eşlendi. Başlangıçtaki `docs/mobile-menu-fix.md`, `docs/v142-release-report.md` değişiklikleri ile mevcut izlenmeyen dosyalar korundu. Çalışma deposunda Git add/commit/push/pull/reset, dal değiştirme, PR, gerçek Quick deploy, Veridyen/cPanel veya canlı veritabanı işlemi yapılmadı. Yayın betiği testleri yalnız `/tmp` altındaki sahte uygulama ağaçlarında çalıştı.

## 1. Öğrenci Asistanı

Ana Sayfa ve Öğrenci Asistanı aynı `StudentWorkspace` ve mevcut oturumu kullanır. Mor/mavi/turkuaz gradient yalnız çerçeve ve başlıktadır; sohbet yüzeyi okunaklı kalır. Güvenilir mevcut addan “Merhaba, Deniz! Bugün neye bakalım?” üretilir; ad yoksa sade karşılama vardır. Karşılama ve yanıtın ilk cümlesi imleçle harf harf gelir. Oturumdaki tekrar render/sekme dönüşünde karşılama yeniden başlamaz. Azaltılmış harekette metin anında, gradient sabittir. Harfler ekran okuyucudan gizlidir; tam cümle ayrı erişilebilir metindir. Animasyon bir istek kilidi oluşturmaz; liste ve düğmeler yanıt gelir gelmez kullanılabilir.

Hızlı seçenekler: Son sınavımı göster, Yanlışlarımı izleyerek öğren, Hangi konuları tekrar etmeliyim?, Önceki sınavla karşılaştır. Serbest soru ve mevcut eylemler korunur.

Yanlış çalışma listesi yetkilendirilmiş son yayımlanmış sonuçtan çıkar. Soru bazında kaynak değerlendirme sorusu, öğrencinin kitapçığındaki gerçek konum, kayıtlı kazanım kullanılır. Ders içinde soru numarasına göre sıralanır. Boş, iptal, tüm cevapları doğru kabul edilen veya okunmamış ders soruları yanlış listesine girmez. Kazanım adı yoksa “Kazanım bilgisi yok”; sınav veya yanlış yoksa kısa durum mesajı vardır. Numara oturumundan tekrar kod istenmez.

Üretim video kataloğu **boş**, gömme **varsayılan kapalıdır**. Her satırda yalnız sınıf/ders/kazanımdan oluşturulmuş YouTube araması vardır. İncelenmiş eşleşme ve sunucu ayarı birlikte açılırsa resmî youtube-nocookie iframe’i yalnız İzle tıklanınca açılır; otomatik başlamaz. Pencere Escape ile kapanır, oynatıcı kaldırılır ve odak kaydırmadan düğmeye döner. Arama ve dışarıda açma bağlantıları pencerede de vardır. Öğrenci/sınav bilgileri dış URL’ye eklenmez. Katalog yönetim yolu, güncel resmî kaynaklar ve çocuklara yönelik site bildirimi: [video yayın notu](v160-youtube-videolari.md).

## 2. PDF Metnini Düzenle

Normal giriş: PDF ve Belge Araçları → PDF Metnini Düzenle. Mevcut PDF.js/PDF-lib ve ortak `PdfTextSelection` kullanılır; dosya cihazdan çıkmaz. Fare seçimi Seçilen metin alanına dolar; Yeni metin düzenlenir. Uygula yalnız seçili sayfadaki tekil metin gösterimini değiştirir ve önizleme yeniden oluşturulur. Birden fazla düzenleme, son 20 işleme kadar geri alma ve ayrı “Düzenlenen PDF’yi İndir” çıktısı vardır.

Metnin üstünü kutuyla örtmez. Kaynak içerik akışının ilgili metin işleneni yeniden kodlanır; kullanılmayan eski akış/nesneler çıktıya yazılmaz. Diğer metin gösterimlerinin konumu korunur. Kabulde iki sayfadaki aynı başlığın yalnız ilk örneği değiştirildi; PDF yeniden açılıp metin çıkarımıyla yeni başlık, ikinci sayfadaki eski örnek ve yan metin doğrulandı. Kısmi seçim ve fontta olmayan karakter reddi de test edildi.

İlk sürüm sınırı: tek satırdan, aynı sayfada tekil olarak çözülen metin gösterimi; desteklenen Type0/Identity-H ToUnicode veya uygun Type1/TrueType kodlaması. Yeni karakter kaynak fontta bulunmalıdır. Türkçe karakterler bu kapsamdaki gömülü fontla doğrulandı. Aynı sayfada belirsiz tekrarlar, birden fazla metin işlenenini birleştiren seçim, özel kodlama, Type3, imzalı/şifreli veya döndürülmüş sayfalar güvenli düzenleme diye kabul edilmez. Taranmış sayfada metin katmanı sınırı açıklanır. Yeni metin alanı aşabilecekse uyarı verilir; otomatik küçültülmez. Bu bir genel amaçlı masaüstü PDF düzenleyici değildir.

Kabul dosyaları: [kaynak](../test-results/v160/text-source.pdf), [içerik testi çıktısı](../test-results/v160/text-edited.pdf), [normal tarayıcı akışı çıktısı](../test-results/v160/browser-text-edited.pdf).

## 3. Metne Göre Böl

Geçerli PDF açılınca dosya satırında turuncu **Metin Seç**, seçimden sonra **PDF’yi Böl** görünür. Gömülü panelde aynı eylem üst çalışma çubuğunda kaydırırken görünür kalır. Metin Seç önizlemeye kaydırıp odaklar. Mevcut metin ve kutu seçimi, sayfa okuma/OCR, sonuç onayı ve ZIP indirme kullanılır. İşlem sırasında hem dosya satırı hem üst eylem kilitlenir. Yeni dosya önceki belge/seçimi temizler. Aynı aracı tekrar bildiren iframe açılış mesajı mevcut dosyayı artık temizlemez; yükleme alanı araç hazır olana kadar kapalıdır.

Masaüstünde gerçek fareyle satır seçimi ve kontrol penceresinden ZIP indirme; mobilde kutu çizimi, turuncu üst eylem ve dosya değişiminde sıfırlama geçti. OCR modeli/ayarları değiştirilmedi; bu kabulde OCR motoru zorla çalıştırılmadı.

## 4. Hesap güvenliği

Hesap Ayarları → Güvenlik → İki Adımlı Doğrulama, mevcut hesaplarda isteğe bağlı TOTP kurulumunu açar. Bayi ve normal kurum kullanıcısı ile QR, manuel anahtar, ilk altı haneli doğrulama ve yalnız bir kez gösterilen kurtarma kodları gerçek arayüzde denendi. Öğrenci/veli hesabının mevcut hesap ayarlarına da aynı güvenlik bileşeni bağlandı. Numara veya kişisel kodla açılan portal bu hesap akışına dahil edilmedi; SMS/ayrı öğrenci hesabı eklenmedi.

Mevcut şifre yeniden doğrulaması, şifreli TOTP saklama, tek kullanımlık faktör tüketimi, seri transaction, hesap/IP deneme sınırı ve oturum iptalleri kullanılır. Kurtarma kodu yenileme şifre ve geçerli faktör ister; eski kodları geçersiz kılar. Kapatma bütün oturum/güvenilir cihaz izinlerini sonlandırır. Süper Admin’de kapatma normal oturum vermez, zorunlu yeniden kuruluma döner. Kurulum challenge’ı uygulama oturumu değildir.

Gerçek HTTP ile bayi, SCHOOL_ADMIN ve Süper Admin için kurulum, yanlış kod, sonraki şifre girişinde ikinci adım, kurtarma kodunun tekrar kullanım reddi, yenilemede eski kod reddi ve kapatma/sıfırlama geçti. TOTP anahtarları/kurtarma kodları kanıt JSON’larına, ekran görüntülerine veya rapora yazılmadı.

## 5. Bayi menü ve araç izinleri

Sistem Kullanıcıları → Bayiler → Yönet, Hesap Bilgileri / Kullanıcı Yetkileri / Bölge ve Kotalar olarak ayrıldı. Renkli gruplar, arama, grupta tümünü aç/kapat, menü önizlemesi ve PDF araçlarının ayrı ayrı seçimi vardır. Sonuçlarda görüntüleme, düzenleme, yayımlama ve indirme; kurum düzenleme ve mevcut yedi işlem izni birlikte kullanılır. Rolün zaten açamadığı Süper Admin sayfaları bu katalogla verilemez. Bölge/yayınevi ve kota kontrolleri korunur.

Yeni nullable `Dealer.capabilityOverrides` alanı yalnız seçilen bayiyi etkiler. Boş/null alan mevcut erişimi korur; mevcut boolean işlem izinleri ayrıca uygulanır. `requireAuth` güncel bayi kaydını her istekte okur. Korumalı değerlendirme/sonuç/düzenleme/yayın/indirme, kurum, öğrenci kodları ve ilgili yönetim API’lerinde ek kontroller vardır. Menü ve doğrudan panel seçimi aynı kayıtla süzülür. Açık panel odağa dönünce ve 15 saniyede bir görünümü tazeler; sunucu ilk sonraki korumalı istekte güncel izni uygular.

PDF araçları artık hesapla açılır. Aynı kaynaklı, HttpOnly oturum çereziyle Next middleware korunan HTML/JS girişini; `/api/tools/authorize` ise her işlem başlangıcını güncel kimlik ve bayi izniyle kontrol eder. Panelden ve `/pdf-duzenleyici` normal girişinden kullanılabilir. Böylece doğrudan iframe adresi izin denetimini atlayamaz. Bu nedenle eski anonim PDF araç kullanımı bu sürümde giriş gerektirir. Kamusal yayımlanmış cevap anahtarı/yayınevi içerikleri kamusal kalır; kişisel sonuç API’leri kurum/rol sınırlarını korur.

İki bayide farklı araç ve sonuç menüsü izinleri, doğrudan API/iframe retleri, seçili bayi dışındaki kaydın korunması ve açık oturumdaki anlık uygulama geçti. Yönet ekranından gerçekten değiştir/kaydet/yeniden aç senaryosu masaüstü ve mobilde geçti; sentetik deneme anahtarı sonunda geri açıldı.

## 6. Tablolu Karne · Siyah-Beyaz

Normal giriş: Sınav Sonuçları → Öğrenci Karnesi → **Karne tasarımı**, İndirme ve dışa aktarma alanının hemen üstündedir. Yeni şablon **varsayılan değildir**. Arayüz ilk açılışında ve şablonsuz API/PDF isteğinde `detailed-card` (Kazanımlı Karne) devam eder. Seçim genel varsayılanı değiştirmez.

Ayrı vektör A4 şablonu yalnız siyah metin ve ince siyah çizgiler kullanır; grafik, renkli ok/dolgu yoktur. Öğrenci/sınav/kurum bilgileri, mevcutsa yayınevi/tarih, puan, izin verilen sıralama ve katılımlar, ders D/Y/B/net ve mevcut kurum ortalamaları; doğru kitapçığın gerçek soru sırasıyla öğrenci/anahtar cevapları; ders kazanım tabloları vardır. Eksik değer “—” veya Hesaplanmadı’dır. Kimlik ve katılım görünürlükleri uygulanır. Uzun kazanım satırı bölünerek devam eder; devam sayfasında marka, öğrenci ve tablo başlıkları tekrarlanır, yazı küçültülmez.

PDF önizleme ile indirme aynı `binary` isteği ve şablon parametresini kullanır. HTTP kabulünde tek öğrenci PDF’si ile ZIP içindeki o öğrencinin PDF metni aynı; birleşik seçili PDF’de diğer öğrenci de var, tekli belgede yok. Normal sonuç ekranından siyah-beyaz önizleme çizimi, PDF/ZIP indirme ve sayfa yeniden açılınca Kazanımlı Karne’ye dönüş de gerçek tarayıcıda geçti. Varsayılan renkli PDF ve Excel de geçti. Örnek: [siyah-beyaz karne](../output/pdf/v160/tablolu-siyah-beyaz.pdf). Poppler ile render edilip görsel kontrol edildi.

## 7. Toplu ölçme görünürlüğü

v1.5.8’den gelen toplu **Ölçme Değerlendirme’de Göster** eylemi zaten tamamlanmıştı. Mevcut dar kapsamlı visibility endpoint’i korundu. Geçerli kayıt, zaten görünür kayıt ve anahtarı eksik kayıt için HTTP kabulü yapıldı. Normal liste arayüzünde iki kayıt seçilip toplu eylem çalıştırıldı: 1 güncellendi / 0 zaten görünür / 1 güncellenemedi sayacı ve başarısız kaydın adı doğrulandı. Seçim temizlenip eylem kapandı; yalnız iki istek gönderildi. Mevcut testler korundu. Başarılı işlemden sonra seçim temizlenir, başarılı satırlar yeniden gönderilmez. Ana sayfa cevap anahtarı yayını değiştirilmez. Hava durumu eklenmedi.

## Kabul sonuçları ve ortam

- `npm test`: **370/370** başarılı (önceki 361 + yeni 9).
- Yayın paketi regresyonu: `tests/v143-deployment.test.cjs`, `tests/quick-deploy.test.cjs`, `tests/quick-deploy-db-check.test.cjs`: **73/73** başarılı. Tamamı sentetik yerel dosya ağaçlarıdır. Yayın doğrulama aracının ayrıca **7/7** sentetik regresyonu geçti.
- Prisma Client üretimi, API TypeScript/asset üretim derlemesi ve son Web Next üretim derlemesi başarılı. Web `tsc --noEmit` başarılı. İlk denemelerde yakalanan yardım kimlikleri, hazırlık/seçim ve stil sırası sorunları düzeltilip ilgili kontroller tekrarlandı.
- `check:static`, derlenmiş static ağacı ve PDF asset ön kontrolleri; `git diff --check` başarılı.
- [HTTP kabulü](../test-results/v160/http.json), [ana Chrome kabulü](../test-results/v160/browser.json), [ek arayüz kabulü](../test-results/v160/extras.json), [karne/toplu liste arayüz kabulü](../test-results/v160/report-ui.json). Toplam **16 tarayıcı senaryo grubu** geçti. Masaüstü 1440, mobil 390; asistan açık/koyu tema ve hareket tercihleri; oyuncu penceresi, PDF düzenleme/bölme, bayi izinleri ve 2FA akışları.
- Yerel release doğrulaması API v1.6.0, `/panel` HTML ve derlenmiş panel JS içeriğinin eşleştiğini denetledi. Bu canlı yayın doğrulaması değildir.

Bütün veriler sentetiktir. Mevcut yerel PostgreSQL test konteynerinde yalnız `127.0.0.1:55455 / ks155 / v160` ayrı şeması kullanıldı. 38 migration boş v160 şemasına uygulandı; yeni migration da bu kapsamdadır. Fixture token’ları yalnız `/tmp/ks160-*.json` içinde 0600 izinle tutuldu. Test dosyaları farklı DATABASE_URL değerini reddeder. API 4160/Web 3160 yerel portlarındadır. Chrome’da dış HTTP(S) ağı kapalıdır. Deneme sınırları gevşetilmedi; uzun tekrar koşularında sentetik API süreci yeniden başlatıldı ve HTTP’de bağımsız yerel istemci adresleri kullanıldı.

Yerel tekrar: `npm run db:generate`, API build, `node tests/e2e/v160-serve.cjs`; Web’i `NEXT_PUBLIC_API_URL=http://127.0.0.1:4160 KS_LOW_RESOURCE_BUILD=1` ile derleyip 3160’da başlatın. Sonra sırayla `v160-http.cjs`, `v160-browser.cjs`; 2FA arayüz kabulünü bağımsız sayaçlarla denemek için API’yi `--reuse` ile yeniden açıp `v160-extras.cjs` ve `v160-reports-browser.cjs` çalıştırın. `--reuse` yalnız mevcut sentetik fixture ile API’yi yeniden açar. Bu localhost Web derlemesi **canlıya gönderilecek artifact değildir**; yayın ortamında gerçek API kökeniyle yeniden derlenmelidir. Kök `.env` değiştirilmedi. Kabul sonunda açılan API/Web süreçleri ve başlangıçta kapalı olan test PostgreSQL konteyneri durduruldu; sentetik şema ve kanıtlar korundu.

## Migration ve yayın öncesi dış adımlar

Yeni migration: `apps/api/prisma/migrations/20261201030000_v160_dealer_capabilities/migration.sql` — yalnız nullable JSONB sütunu, backfill yok. Yeni npm/Python bağımlılığı yok; mevcut PDF.js/PDF-lib/PDFKit/fontlar ve qrcode/2FA servisleri kullanıldı.

1. Mevcut yayın düzeninde yedek ve staging kabulünden sonra migration/Prisma Client uyumu hazırlanmalıdır. Yerelden canlıya uygulanmadı. Mevcut yayın betiği şema/client uyumu yoksa yayını durdurur; nodevenv otomatik değiştirilmedi.
2. `middleware.ts` kaynak paketine ve runtime planına, yeni PDF dosyaları asset kontrollerine eklendi. **Apache/cPanel korunan `/araclar/pdf-*.html` ve ilgili düzenleyici JS isteklerini doğrudan statik sunmamalı; Next middleware’den geçirmelidir.** Anonim HTML isteği 401/403 olmalıdır. Manuel yayın HTTP kontrolü v1.6+ için bunu zorunlu denetler. Gerçek sunucunun `.htaccess`/Passenger/WAF yönlendirmesi ve tarayıcı çerezi davranışı yerelden doğrulanamadı; canlıda ayar değiştirilmedi. Özel Next yapılandırmasının yeni CSP ve middleware ile birleşimi staging’de denetlenmelidir.
3. YouTube çocuklara yönelik site/uygulama bildirimi ve incelemesi dışarıdan tamamlanmalıdır. Doğrulanmış video kataloğu hazırlanmadı. Tamamlanana kadar `YOUTUBE_EMBED_ENABLED=false` kalmalıdır; arama bağlantıları çalışır. Resmî gereklilikler ve katalog yönetimi [ayrı notta](v160-youtube-videolari.md). Dış ağ kapalı kabul gerçek video akışını doğrulamış sayılmaz.
4. Üretimde mevcut `MFA_ENCRYPTION_KEY`, HTTPS, ortak veritabanı deneme sınırı ve insan doğrulama ayarları korunmalıdır. QR/kurtarma kodları yayın kanıtına kaydedilmemelidir.

Yerel kabul Chrome/Linux’tadır. Gerçek iOS/Safari dokunarak metin seçimi, dış YouTube oynatımı ve yayın sunucusu davranışı bu teslimde doğrulanmadı.

## Görseller

[Asistan masaüstü](v160-gorseller/asistan-1440-light.png), [asistan telefon koyu](v160-gorseller/asistan-390-dark.png), [oynatıcı test penceresi](v160-gorseller/oynatici-telefon.png), [PDF metin düzenleme](v160-gorseller/pdf-metin-duzenleme.png), [turuncu bölme eylemi](v160-gorseller/metne-gore-bol-dugmesi.png), [mobil kutu seçimi](v160-gorseller/metne-gore-bol-telefon.png), [bayi yetkileri masaüstü](v160-gorseller/bayi-yetkileri-1440.png), [bayi yetkileri telefon](v160-gorseller/bayi-yetkileri-390.png), [normal karne önizlemesi](v160-gorseller/siyah-beyaz-onizleme.png), [toplu işlem kısmi hata](v160-gorseller/toplu-olcme-gorunurlugu.png).
