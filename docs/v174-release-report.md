# KurumsalSınav v1.7.4 — geliştirme ve kabul raporu

10–11 Aralık 2026. Başlangıç: `ddaa8bb62326808c11356296aea162cd4bcfeb59` (v1.7.3). Kullanıcı v1.7.3 canlı yayınının başarılı olduğunu bildirdi. Bu çalışma v1.7.4 kapsam metnini esas alır; metinde anılan ekran görüntüleri ayrıca sağlanmadı.

**Bu oturum Git commit/push, canlı yayın, üretim migration/seed/reset veya gerçek müşteri verisi işlemi yapmadı.** Testler yalnız yerel sentetik PostgreSQL ve localhost servislerindedir. Yeni bağımlılık yoktur. Başlangıçtaki `docs/v149-page-stage.patch` korunmuştur ve sürüm manifestine dahil değildir. Kaynak commit edilmediğinden yerel build SHA'sı başlangıç HEAD'idir; üretim yayını temiz `main` ve onaylanmış sabit commit gerektirir.

## 11 Aralık ek düzenleme — kurum giriş kimliği

Kullanıcının sonraki talebiyle kurum hesapları için aşağıdaki davranışlar eklendi. Bu bölüm ilk teslimdeki e-posta/hesap hazırlama açıklamalarını günceller; v1.7.4'ün diğer özellikleri yeniden yapılmadı.

- Yeni giriş kimliği `kurumadi@kurumsalsinav.com` biçimindedir. `ABC Okulları → abcokullari@kurumsalsinav.com`; Türkçe harfler İngilizce karşılıklarına çevrilir, boşluk/noktalama kaldırılır. Yönetici ilk kısmı düzenleyebilir; alan adı arayüzde sabit ve API'de zorunludur.
- Öneri yalnız kurum seçildiğinde veya “yeni öneri al” düğmesinde istenir. Aynı isimlerde boş `...2`, `...3` adresleri, uzun adlarda 64 karakteri aşmayan seçenekler üretilir. Diğer rollerin kullandığı adresler de dolu sayılır. Öneri adres ayırmaz; kayıtta transaction/kilit ve DB unique kontrolü yeniden uygulanır. Çakışma 409 olarak gösterilir.
- “Seçilen hesapları şifresiz hazırla” yalnız açık yönetici işlemiyle, en fazla 25 kurumda çalışır. Var olan hesaplar atlanır. Eksik/tekrarlı/geçersiz toplu istekte kısmi kayıt yapılmaz; eşzamanlı ve tekrarlı istek yeni kopya oluşturmaz. Yeni hesap `active=false`, kullanılamayan parola sentinel'i ve zorunlu ilk şifre durumuyla hazırlanır. Sayfa açılması veya migration hesap oluşturmaz.
- “Şifre Oluştur” ve “Şifre Sıfırla” ayrı görünür eylemlerdir. Geçici şifreyi yönetici girer, en az 8 karakter ve mevcut yaygın parola koruması uygulanır. Mevcut scrypt/oturum iptali/ilk girişte değiştirme kuralları korunur. Boş şifre sıfırlama isteği reddedilir. Posta kutusu açılmaz ve bu işlemler SMTP gönderimi gerektirmez.
- Kurum iletişim e-postası yeni nullable **`School.contactEmail`** alanındadır; giriş kimliği mevcut benzersiz `User.email` alanında kalır. İletişim düzenlemesi kullanıcı adresini/hash'ini veya açık oturumunu değiştirmez. Kurum kullanıcılarının Hesabım ekranından giriş adresini değiştirmesi sunucuda da reddedilir; kendi kendine kurum kaydı eklenmedi.
- Mevcut aktif adres/hash/etkinlik topluca değiştirilmez. Önceki harici giriş adresleri ekranda korunur; yeni biçime geçiş yalnız yöneticinin açık “Giriş adresini değiştir” işlemiyle olur. Şifre/izin/iletişim kaydı adresi kendiliğinden dönüştürmez.

Yeni uçlar: `GET /api/admin/institution-accounts/:id/login-suggestion` (salt okunur öneri) ve `POST /api/admin/institution-accounts/prepare` (`schoolIds`, en fazla 25). Mevcut `PUT` yeni `loginLocalPart` ve bağımsız `contactEmail` alanlarını destekler. Bütün yönetim yazıları güncel MFA'lı SUPER_ADMIN gerektirir. Kurum rotaları kendi auth/rol kontrolleriyle iki genel admin router'ından önce ele alınır; gereksiz çift doğrulama kaldırıldı. Ölçülen öneri isteği **4 SQL**: normal auth'un 2 sorgusu + kurum adı ve tek toplu çakışma sorgusu; tuş başına veya her liste satırı için sorgu yoktur.

Ek migration: **`20261211090000_v174_institution_login`**, yalnız `School.contactEmail` nullable kolonu. Yeni toplam **4 migration / 48 migration zinciri**. Yeni bağımlılık veya otomatik veri/hesap backfill yoktur. Şema yalnız yerel sentetik DB'de uygulandı; üretim DB, commit/push ve canlı yayın yapılmadı. `prepare-v174-database.cjs` ve operasyon belgesi dördüncü migration için güncellendi.

Kurum kimliği ekinin önceki API/Web build’i ve yalnız localhost release doğrulaması geçti; o derlenmiş API **461/461** raporunu sundu (`final-report-check.json`). Yeni şema için Prisma validate ve **48 migration/Client** kapısı salt okunur doğrulandı.

Ek kabul kanıtları: `test-results/v174/institution-accounts/http.json` (5 grup), `browser.json` (4 grup), [masaüstü](../test-results/v174/institution-accounts/admin-desktop.png) ve [390 px mobil](../test-results/v174/institution-accounts/admin-mobile.png). Gerçek Chromium'da öneri/alan adı, şifresiz hazırlama düğmesi, yönetici şifre oluşturma/sıfırlama, zorunlu ilk değişiklik, iletişim değişikliğinde açık oturumun korunması ve eski harici adresin korunması geçti. İlgili birim testleri **12/12**; mevcut kurum/oturum/kimlik gizliliği HTTP regresyonu **14/14** tekrar çalıştırıldı. Güncel toplam Node regresyon sonucu aşağıdaki tabloda; ilk teslimin diğer tarayıcı/PDF/performans kanıtları önceki kabul tarihine aittir ve bu dar ek düzenlemede tekrar çalıştırılmış sayılmaz.

## 11 Aralık ek düzenleme — Neon PostgreSQL optimizasyonu

Önceki v1.7.4 ve kurum giriş kimliği çalışması korunarak sorgu/JSON/SSR/polling optimizasyonu eklendi. Ayrıntılı kaynak envanteri, güvenlik, yedek/ücretsiz geçiş planı ve kapasite: [Neon raporu](v174-neon-report.md); her akışın SQL/API/kayıt/boyut/süre/cache tablosu: [öncesi/sonrası ölçümler](v174-neon-measurements.md).

- Public cevap listesi/detayı, yayınevi/logo, blog, takvim, mağaza/kampüs durumu için kalıcı storage'da süreçler arası kilitli/atomik cache ve admin yazılarında generation/delivery bariyeri. Yayından kaldırılan veri eski dolumdan sunulmaz; istemci bağlantı iptali devam eden yazının kilidini kaldırmaz. Kişisel/kurum/oturum/karne verisi genel cache'e girmez.
- Liste ve kataloglarda full questions/snapshot yerine toplu SQL metadata. Korumalı anahtar hazır olma denetiminde büyük açıklama/kaynak metinleri çıkarılıp aynı Zod kuralları küçük projeksiyonda çalışır; 22 geçerli/bozuk/Unicode örneğinde eşdeğerlik doğrulandı. Değerlendirme/PDF/Excel/ortalama motorları korunur.
- İstek içi tekrarlı auth birleştirilir; her yeni HTTP isteği DB'den session/rol/yetkiyi doğrular. Rutin sorguda avatar yok; açık profil okumasında mevcut avatar korunur. Credential-version için gereken passwordHash kaldırılmadı. Tek aktif oturum, MFA, rate limit ve kurum izolasyonu korunur.
- Görünür-sekme sonuç/oyun yenilemesi, prefetch ve SSR tekrarları azaltıldı. DB kesintisinde uygun public cache, 503 Türkçe uyarı, ortak 15 sn backoff ve DB'siz `/api/live`; `/api/health` gerçek DB denetimi olarak kalır. PostgreSQL kaynak/Neon askıya alma SQLSTATE'leri de geçici hata sayılır; kayıt başarılı gösterilmez.

Aynı sentetik PostgreSQL 18 veri kümesinin iki kopyasında **20 akış × 3 örnek × 2 sürüm = 120 ölçüm** tamamlandı. Önceki kaynak, Neon eki başlamadan korunmuş v1.7.4 kopyasıdır. Eşit senaryo ağırlıklı **Prisma sonuç JSON boyutu tahmini %84,51 azaldı**; bu gerçek Neon network ölçümü veya üretimde %84,51 tasarruf vaadi değildir. Sonuç sınav listesi yaklaşık 7,17 MB→13 KB; rutin admin örneği 359 KB→1,3 KB; 129 anahtarlı korumalı bayi listesi 6,97 MB→1,79 MB. Public sıcak hit 0 SQL; soğuk public sorgu adedi küçük metadata sorguları nedeniyle artabilir.

Güncel yerel kabul: **467/467 Node/Test Merkezi**, **54/54 yayın/verify/migration kapısı**; PostgreSQL 18 üzerinde mevcut **14/14 kurum/oturum/KVKK HTTP grubu**, yeni **6 cache/çok süreç/kesinti grubu**, **3 okuma/yazı/bağlantı iptali yarışı**, **22 hazır olma projeksiyonu**, **10 birebir JSON/ortalama/PDF metni/Excel hücresi karşılaştırması**. İki production Web build'inde Chromium ile altı gerçek SSR/ana sayfa ölçümü, 390 px görünüm ve DB kapalı sıcak ana sayfa/araç kataloğu kabulü yapıldı. Bu tarayıcı ölçümü bütün rollerin tam tarayıcı yolculuğu sayılmaz; rol parola/MFA/hesap akışları ayrı HTTP ölçümündedir.

Yerel **PG18.7 dump/restore**: 80 tablo/643 sentetik satır ve 48 migration; bütün canonical tablo digest'leri/kayıt sayıları ve doğrulanmış FK'ler eşleşti. Üretimden dump alınmadı; bu, gerçek müşteri DB'si restore kabulünü kapatmaz. Canlı dump network kotası tüketebileceği için ayrıca açık onay gerektirir. Yeni optimizasyon migration/bağımlılık/servis/bağlantı değişikliği getirmez; önceki dört migration/48 zinciri geçerlidir.

Ham kanıtlar `test-results/neon/` altında ve Git manifesti dışındadır. Önceki kabul rakamları aşağıda tarihsel kapsamıyla korunur. Son derlenmiş API/Web, 48 migration/Client ve güncel **467/467** Test Merkezi source-digest kontrolü yalnız **localhost:4012 / localhost:3198** hedeflerinde geçti (`test-results/neon/final.json`). Yerel Web commit etiketi ilk denemelerde mevcut 32 karakter kapısından reddedildi; tam SHA’dan programlı 32 karakter önekle yeniden build alındı, kapı değiştirilmedi. **Üretim DB, commit/push ve canlı yayın yapılmadı.**

## Kapsam durumu

“TAMAMLANDI” yerel uygulama ve belirtilen kabul kapsamıdır; gerçek hosting kabulü anlamına gelmez.

| Madde | Durum | Sonuç / kalan sınır |
|---|---|---|
| 0 · Çalışma kuralları | TAMAMLANDI | Mevcut mimari ve ortak motorlar kullanıldı; üretim ve eski kullanıcı dosyaları korunur. |
| 1 · Sınav rehberleri | TAMAMLANDI | Lacivert/mor/turkuaz paletli, içeriğe özel yeni SVG'ler; hizalı kartlar, ölçülü hover, mevcut blog bağlantıları. Masaüstü/mobil görüntüler incelendi. |
| 2 · Tanıtım animasyonları | TAMAMLANDI | Optik akış sekiz aşama, gerçekçi örnek kayıt/FMT/cevap/grafik/karne/çıktı; asistan sorusu, yanıtı ve önerisi sıralı yazılır. Ortak oynatıcı ekran dışında durur, tekrar başlatmada temizlenir, azaltılmış harekette son sahneyi gösterir. Demo için asistan API çağrısı yapılmaz. |
| 3 · Marka | TAMAMLANDI | Depodaki gerçek SVG ve mail PNG'si ortak kaynak oldu. Girişler, portallar, asistan, küçük demo/karne görselleri ve marka maskotlarındaki font K yer tutucuları değişti. E-posta mevcut CID motorunu korur. Yeni public adresin canlı erişimi ve harici posta istemcileri ayrıca kabul edilmelidir. |
| 4 · Giriş tasarımı | TAMAMLANDI | Bayi/Kurum/Üye/Geçici/Öğrenci/Yönetici sırası; role özel metin/renkler ve gerçek giriş akışları. Öğrenci seçimi kendi mevcut sonuç girişine gider; MFA korunur. |
| 5 · Giriş performansı | KISMEN TAMAMLANDI | Sabit v1.7.3 ve v1.7.4 API süre/sorgu ölçümleri, gerçek kurum tarayıcı açılışı ve profil sorgusu azaltımı yapıldı. Her rolün önce/sonra tam tarayıcı yolculuğu, Neon bağlantısı ve Passenger soğuk başlangıcı ölçülmedi. |
| 6 · Tek aktif oturum | TAMAMLANDI | DB kilidiyle kalıcı hesap başına; SUPER_ADMIN için sistem genelinde tek oturum. Eski token reddi, global/yatay izolasyon, eşzamanlı giriş, ayrı süreçler ve eski tarayıcı bildirimi test edildi. |
| 7 · Kurum portalı | TAMAMLANDI | Yönetici hesap hazırlama, zorunlu ilk şifre, yetkiler, kendi öğrenci/sonuçları, özel sınav/FMT, gerçek TXT değerlendirme ve izinli çıktılar mevcut motorla çalışır. İki kurumla doğrudan erişim reddi doğrulandı. |
| 8 · Yapılacak İşler | TAMAMLANDI | Gerçek eksik hesap/profil ve katalog durumlarından sayfalı işler; ayrı görev tablosu yoktur. Hedef kurum/anahtar/kullanıcı düzenleme ekranına geçiş. |
| 9 · Toplu kaldırma | TAMAMLANDI | Kaydedilmemiş satır kaldırma; kayıtlı sonuç serileri için kapsamlı önizleme, digest onayı ve tek transaction ile mevcut yumuşak silme. Global sınav ve diğer kurum korunur. |
| 10 · Seçim kutuları | TAMAMLANDI | Ortak tetikleyici/label olayları ve portal odağı düzeltildi; açık native dialog içinde doğru portal hedefi. Yayınevi/sınıf/FMT ve il/ilçe/kurum fare/klavye/dokunma testleri geçti. Bütün formların her cihaz kombinasyonu ayrı ayrı sınanmadı. |
| 11 · Üst işlem düğmesi | TAMAMLANDI | Sekiz uygun dönüşüm aracında tek motoru çağıran üst/alt düğme; eksik dosya, ortak yükleme ve çift tıklama kilidi. Gerçek birleştirme ve bozuk dosyadan toparlanma geçti. |
| 12 · Geçiş göstergesi | TAMAMLANDI | App Router/geri-ileri/araç hazır olaylarıyla ortak ince belirsiz ilerleme çubuğu; gecikmeli görünme, hata ve süre sınırı, kesin yüzde yoktur. |
| 13 · Öğrenci Asistanı | TAMAMLANDI | Özgün logo, renkli soru balonu, daha az üst boşluk; tam yanıt ve mevcut detaylar sıralı yazılır. Tek yanıt, uzun içerik, eski mesajı okuma, sonraki soru/yeni sohbet/durdurma ve küçültülmüş viewport kontrol edildi. Fiziksel telefon klavyesi testi açık. |
| 14 · İsimlendirme | TAMAMLANDI | Sunum yardımcısı yayınevi/sınıf/uzantı tekrarını temizler; sınav kodu, ID, URL ve sonuç ilişkileri korunur. Belirsiz üretim isimlerine toplu veri müdahalesi yapılmadı. |
| 15 · Rakamlarla KurumsalSınav | TAMAMLANDI | Kalıcı JSON, taslak/yayın, kart/alan/sayaç tercihleri, atomik yazma, dosya kilidi/revision, süreçler arası cache tutarlılığı. Public okuma gerçek SQL sayacıyla sıfır sorgu. Başlangıçta gizli; örnek 17 yalnız test storage'ındadır. |
| 16 · Karne karşılaştırması | TAMAMLANDI | Tam kurum kohortu, ders bazında karşılaştırılabilir yüzde, eksik/iptal soru ve tek öğrenci durumu; lacivert/kehribar ve desen. Yedi karne şablonu üretildi, 14 sayfa render edilip incelendi. |
| 17 · Neon ve yedek | KISMEN TAMAMLANDI | Tek Prisma Client, sorgu azaltımı, sayfalama ve düşük frekanslı görünür-sekme kontrolleri; güvenli backup/restore planı hazır. Gerçek Neon planı, trafik/kota/bağlantı gecikmesi ve üretim restore kanıtına erişilmedi. |
| 18 · Kabul testleri | KISMEN TAMAMLANDI | Aşağıdaki yerel işlevsel/regresyon/build kontrolleri tamamlandı. Gerçek hosting, fiziksel klavye, Firefox/Safari ve geniş yük kabulü yapılmadı. |
| 19 · cPanel akışı | KISMEN TAMAMLANDI | Mevcut Quick Publish motoru ve salt okunur kapıları korunur. Kullanıcının başarılı STOP/süreç/pull/yayın/START/doğrulama akışı kalıcı belgeye alındı. Gerçek cPanel çalıştırması ve rollback provası yapılmadı. |
| 20 · Sürüm/rapor | TAMAMLANDI | API/Web/root/lock v1.7.4; bu rapor, dosya manifesti ve operasyon belgesi hazır. |

## Oturumlar ve güvenlik

`issueSession` transaction içinde PostgreSQL advisory kilidi alır. SUPER_ADMIN kilidi bütün yöneticiler için ortaktır; diğer kalıcı hesaplarda kullanıcı ID'sine bağlıdır. Önceki normal oturumlar `SESSION_REPLACED` nedeniyle iptal edilip yenisi oluşturulur. Kullanıcı başka bir hesabı veya rolü düşüremez. JWT süresi tek başına erişim sağlamaz: korumalı her istek kalıcı session, kullanıcı/rol/kimlik bilgisi sürümü, etkinlik ve mevcut MFA/cihaz durumunu doğrular. İptal edilmiş token API'de hemen reddedilir; bu mimaride ayrı refresh token ucu yoktur, eski tokenla refresh yapıp oturum diriltme yolu eklenmedi.

Geçici erişim kodları ve hesap gerektirmeyen öğrenci numara/kişisel kod oturumları bu kalıcı hesap kuralının dışındadır. Yönetici bayi temsil oturumu temsil edilen bayinin normal girişini düşürmez; bağlı yönetici ana oturumu sona ererse temsil de kullanılamaz. Geçici şifreyle kalıcı hesaba giriş ise normal tek oturum kuralına dahildir.

Mevcut sonuç yazma/silme kritik transaction'ları session satırlarını kilitler; yeni giriş, kilitli işlemin tutarlı tamamlanmasını bekler. Bu mekanizma iş transaction'larının yerine geçmez. Mevcut parola scrypt maliyeti, OTP ve zorunlu yönetici MFA'sı azaltılmadı. Yalnız başarısız normal bayi parolasında geçici şifre araması yapılır.

Global Web gözlemcisi API/iframe'den `SESSION_REPLACED` alırsa yalnız oturum durumunu temizler, bildirimi saklayıp bir kez `/login?reason=session-replaced` adresine gider. Şifre yöneticisi veya kullanıcı şifresi değişmez. Görünür/odaklanan kalıcı sekme kontrolü 120 saniyedir; mevcut panel bildirim/bayi kontrolleri 15 yerine 60 saniyeye çıktı. Açık menü değişikliği sonraki profil güncellemesinde yansır; sunucu yetki reddi sonraki korumalı istekte hemen uygulanır.

## Kurum hesapları, veri kaynağı ve yetki matrisi

Yönetici **Kurum Hesapları** ekranında mevcut kurumu seçer. Benzersiz `@kurumsalsinav.com` giriş kimliği, bağımsız isteğe bağlı iletişim e-postası ve her kuruma ayrı geçici şifre, aktiflik ve izinler kaydedilir. Şifre boşsa mevcut hash korunur. Yeni hesap şifresiz hazırlanabilir fakat kullanılabilir parola oluşana kadar giriş yapamaz. İlk geçici şifre ve sonraki yönetici sıfırlaması zorunlu şifre değişikliği doğurur; diğer işlemler sunucuda da kapalıdır. Kurum alt sınırı 8, SUPER_ADMIN 15, diğer normal hesaplar 6; üst sınır 128. Yaygın kurum parolaları reddedilir. Ortak geçici parola, posta kutusu oluşturma veya mevcut aktif girişlerin toplu değişimi yoktur. Yalnız yöneticinin seçtiği hesapsız kurumlar şifresiz/pasif hazırlanabilir; migration backfill yoktur. Mevcut birden fazla kurum hesabı çakışması otomatik birleştirilmez.

İzinler `School.capabilityOverrides` üzerinde varsayılan açık, açıkça `false` ise kapalıdır. Genel yönetim uçları fail-closed rota matrisiyle kurumlara kapalıdır.

| İzin | Arayüz/işlem | Sunucu koşulu |
|---|---|---|
| `addExam` | Kuruma özel sınav | Kendi kalıcı kurum ID'si; global yayın yazılmaz |
| `readTxt` | TXT arşivi/yükleme/okuma | Kendi yükleyici ve kurum kapsamı; ham kaynak indirme kapalı |
| `fmt` | Seçim/tahmin/test/kopyalayarak düzenleme | Ortak şablon okunur; yalnız kendi özel FMT'si yazılır/etkinleştirilir |
| `evaluate` | Önizleme/değerlendirme | TXT+FMT ve kendi kurumu; kayıtta tekrar yetki kontrolü |
| `saveResults` | Değerlendirme kaydı | Yazım transaction'ında ayrıca kontrol |
| `viewResults` | Geçmiş sonuç/katalog | Kendi kurumu; mevcut yayın/sonuç kuralları |
| `report` | Öğrenci karnesi | Sonuç görüntüleme ve uygun PDF izni |
| `pdf` | PDF/ZIP | Kendi kurumunun sonuçları; kimlik gizleme zorunlu |
| `excel` | Excel çıktısı | Kendi kurumunun sonuçları; kimlik gizleme zorunlu |
| `tools` | PDF/görsel araçları | Mevcut araç kimliği ve iframe oturumu ayrıca doğrulanır |
| `students` | Öğrenci listesi | Sonuç görüntüleme + sayfalı kendi kurum roster'ı |

Sonuçlar aynı `OpticalResult` kaynağından okunur. Yönetici/bayi adına eklenen sonuçlar kuruma kopyalanmaz veya yeniden okutulmaz. Sentetik aynı kurumda hem admin hem bayi kaynaklı kayıt ID'lerinin görünmesi ve diğer kurumun ID'sinin görünmemesi doğrulandı. Özel sınav `OpticalKey.schoolId`, özel FMT `ownerSchoolId` ile bağlıdır. Özel FMT veritabanında genel `active=false`, kuruma ait kullanılabilirlik ayrı `institutionEnabled` alanındadır; eski uygulamanın aktif ortak listelemesine sızmaz.

Bulunan önemli izolasyon hatası: `{id:istenen, ...schoolScope}` birleşimindeki eski doğrudan `id` kapsamı istenen ID'yi değiştirebiliyordu. Kurum kapsamı `AND:[{id:kendiKurum}]` haline getirildi; değiştirilmiş URL/query ve sonuç/PDF/dosya istekleriyle reddi test edildi.

Kurum JSON sınırı kimlik hash/şifreli kimlik, ham TXT/satır ve parola hash alanlarını kaldırır; gömülü 11 haneli metni de gizler. PDF/Excel/ZIP'te istemci `hideIdentity=false` gönderse bile kurum için gizleme zorlanır. Gerçek oluşturulmuş PDF metni, XLSX hücreleri ve ZIP içindeki PDF'ler sentetik T.C. ile tarandı. Depodaki asıl admin verisi değiştirilmez. Kurum arayüzündeki sarı açıklama öğrenci numarasını esas alır.

## Yeni API uçları

| Yöntem ve yol | Erişim / işlev |
|---|---|
| `GET /api/admin/institution-accounts` | SUPER_ADMIN; arama/ID filtresi, 25 kayıt/sayfa, hesap hazırlık durumu |
| `PUT /api/admin/institution-accounts/:id` | Güncel MFA'lı SUPER_ADMIN; hesap/şifre/izin hazırlama |
| `GET /api/institution` | Kendi kurum özeti ve izinleri |
| `GET /api/institution/students` | Kendi öğrencileri, 25 kayıt/sayfa |
| `GET /api/institution/exams` | Kendi özel sınavları (en fazla 100) |
| `POST /api/institution/exams` | Kendi özel sınav tanımı; ortak motor |
| `GET /api/admin/action-items` | SUPER_ADMIN; kategori ve sayfa, gerçek bekleyen durumlar |
| `GET /api/home-statistics` | Yalnız yayımlanmış/görünür dosya verisi |
| `GET /api/admin/home-statistics` | SUPER_ADMIN; dosya taslağı/yayını ve revision |
| `PUT /api/admin/home-statistics` | SUPER_ADMIN; doğrulanmış taslak veya yayın |
| `POST /api/optical/result-groups/remove` | Yetkili admin/bayi; önizleme veya digest onaylı seri kaldırma |

Kurum TXT/FMT/değerlendirme/sonuç/rapor işlemleri mevcut `/api/optical/*` uçlarını kullanır. İkinci değerlendirme motoru veya global katalog yönetim yetkisi eklenmedi.

## Karne ortalaması ve isimlendirme

v1.7.3 portalı bazı yollarda ortalamayı öğrenci filtresinden önce zaten hazırlıyordu; bütün eşit sütunların tek bir hatadan geldiği kanıtlanmış değildir. Tek öğrencide eşitlik doğaldır. Düzeltme, rapor hazırlığı/ZIP yolunun mevcut tam-kohort bilgisini ezmesini önler; ayrı yüklemeleri aynı kurum, akademik yıl, anahtar/fingerprint ve uygun yayın kapsamıyla birleştirir. Eş öğrenciler mevcut aggregation ile tekilleştirilir. Öğrenciye diğer öğrencilerin kayıtları gönderilmez, yalnız ortalamalar eklenir.

Ders yüzdesi öğrencinin neti / o öğrencinin aktif soru sayısı × 100; kurum yüzdesi uygun ders yüzdelerinin ortalamasıdır. Eksik ders/sonlu olmayan değer dışarıda, iptal soru paydada değildir. Mevcut net, yanlış cezası, geçmiş snapshot ve varsayılan LGS katsayıları değiştirilmedi. Kurum ortalaması yoksa öğrenci kopyalanmaz. Lacivert öğrenci ve kehribar taralı kurum sütunları, kendi yüzde etiketleri ve göstergeyle ayrılır. Siyah beyaz tablo şablonu ayrı metin/tablo tasarımını korur.

Yeni sunum yardımcısı dosya uzantısı/alt çizgi ve açık bağlamdaki yayınevi/sınıf tekrarını ayırır; `KOD-042` gibi sınav kodlarını korur. Üretilen indirme adları okunur, yüklenmiş özgün dosya adı korunur. Üretim katalog verisi incelenmediğinden belirsiz sınav adları topluca yeniden adlandırılmadı; gerçek katalog için yayınevi · sınıf · özgün sınav adı/kodu gösterimi önerilir.

## Kalıcı istatistik dosyası ve sorgu maliyeti

Konum: **`STORAGE_DIR/settings/home-statistics.json`**. Varsayılan canlı storage `/home/kurums22/api/storage` ise tam yol `/home/kurums22/api/storage/settings/home-statistics.json`; gerçek cPanel ortamı esas alınır. Quick Publish storage'ı değiştirmez; Git/build/.next dosyası değildir. Storage ayrıca yedeklenmelidir.

Sabit dört kart ID'si, tamsayı 0–9.000.000.000.000 sınırı, tekrar ID reddi, optimistic revision, süreçler arası `wx` kilidi, 0600 geçici dosya/fsync/atomik rename ve dizin fsync vardır. Cache inode/mtime/ctime/boyut imzasıyla yenilenir. Bozuk veya eksik dosya sayfayı düşürmez; bölüm gizlenir. Kilit otomatik zorla kırılmaz. Public HTTP cache 30 sn + 60 sn stale; mevcut Web public cache'i de kullanılır, yayın görünürlüğü anlık DB yayını gibi sunulmaz.

Public istatistik GET isteği gerçek Prisma SQL sayacıyla **0 sorgu** üretti; admin kimlik doğrulaması normal DB kullanır. Ortak Prisma Client korunur. Yeni hesap/öğrenci/iş listeleri sayfalı ve seçili kolonlarla gelir; katalog ayrıntıları seçimde yüklenir, kurum modülleri dinamik import edilir. Session geçerliliği güvenlik için DB'den okunur, süreç içi yetki cache'i eklenmedi. Portal kurum ortalaması gerektiğinde ilgili kohortu tek toplu sorgu setiyle okur; bu ek çalışma sıfır sorgu olarak sunulmaz.

Neon planı/ücret/pooling adresi değiştirilmedi. Gerçek pooled connection ve bağlantı limitleri mevcut hesap/cPanel yapılandırmasında ayrıca doğrulanmalıdır; bu depoda üretim gecikme veya kota tüketimi ölçülmedi.

## Performans ölçümü

`tests/e2e/v174-login-benchmark.cjs`, sabit `ddaa8bb` auth/session/dealer-policy/server/security kaynaklarını ve v1.7.4'ü aynı yerel PostgreSQL üzerinde ayrı süreçlerde karşılaştırır. Rol başına üç örneğin medyanı; ilk örnek işaretlidir. Tam v1.7.3 dağıtımının yeniden kurulması değildir. SUPER_ADMIN satırı parola→MFA challenge süresidir; faktör girme süresi dahil değildir. SQL sayıları transaction/kilit SQL'ini de kapsar. Parola scrypt süresi bu yerel örneklerde yaklaşık 75–90 ms ile temel maliyettir.

| Rol | Login ms önce → sonra | Login SQL önce → sonra | Hesap ms önce → sonra | Hesap SQL önce → sonra |
|---|---:|---:|---:|---:|
| SUPER_ADMIN | 88.8 → 85.8 | 3.0 → 3.0 | — → — | — → — |
| DEALER | 92.1 → 93.9 | 12.0 → 13.0 | 5.6 → 6.5 | 6.0 → 4.0 |
| SCHOOL_ADMIN | 86.9 → 93.0 | 10.0 → 13.0 | 3.5 → 3.2 | 4.0 → 3.0 |
| MEMBER | 86.3 → 87.9 | 10.0 → 12.0 | 3.1 → 2.6 | 3.0 → 2.0 |
| STUDENT | 85.3 → 88.2 | 10.0 → 12.0 | 2.8 → 2.6 | 3.0 → 2.0 |
| PARENT | 84.8 → 91.0 | 10.0 → 12.0 | 3.1 → 2.9 | 3.0 → 2.0 |
| TEMPORARY | 7.6 → 9.0 | 7.0 → 7.0 | 3.7 → 4.0 | 4.0 → 3.0 |

Yeni tek oturum işlemi login SQL sayısını artırırken `/account?panel=1` için doğrulanmış kullanıcı/dealer projection yeniden kullanılır. Küçük yerel süre farkları hosting hız garantisi değildir. Son kurum tarayıcı örneğinde düğme→kullanılabilir ekran **383 ms**, ilk navigation DOMContentLoaded **364 ms** ölçüldü (`test-results/v174/browser-performance.json`). Gerçek CAPTCHA, SMTP, Neon uzak bağlantısı, Passenger açılışı ve bütün rollerin önce/sonra tam ilk-ekran/bundle yükleme zaman çizelgesi henüz ölçülmedi.

## Testler ve görsel kanıt (ilk kabul ve güncel ek)

| Kontrol | Sonuç |
|---|---|
| Node regresyon | Güncel Neon eki 467/467; 0 başarısız, 0 atlanan. Tarihsel ilk kabul 458, kurum kimliği eki 461 idi. |
| Quick Deploy / verify / migration kapısı | 51 + 3 = 54/54 geçti; 0 başarısız |
| Önceki manuel yayın motoru regresyonu | 39/39 geçti; 0 başarısız |
| Gerçek localhost PostgreSQL/HTTP, v1.7.4 | 14/14 senaryo grubu geçti |
| Mevcut platform/bayi izolasyonu HTTP regresyonu | 14/14 grup geçti |
| Mevcut üyelik/SMTP/MFA/şifre kurtarma | 8/8 grup geçti; SMTP yalnız localhost |
| İlk teslim Chromium kabulü | 13/13 grup; ek düzenleme öncesi |
| Kurum giriş kimliği ek Chromium kabulü | 4/4 grup; 0 çalışma zamanı hatası |
| Kurum giriş kimliği ek HTTP kabulü | 5/5 grup |
| Karne üretimi/veri kontrolü | 9 kontrol geçti; 7 şablon + eksik ortalama PDF, 14 sayfa görsel inceleme |
| API ve Web production build | Geçti; API tsc, Next type/build kontrolleri |
| Prisma validate / migration-Client kapısı | Geçti; 48 migration |
| Statik varlık preflight / diff whitespace | Geçti |

Depoda ayrı Web lint komutu veya ESLint yapılandırması bulunmaz; bağımsız bir lint çalıştırıldığı iddia edilmez. Önceden var olan autoprefixer uyarıları üretim build logunda korunur. Son Test Merkezi raporu kaynak digest'iyle üretilir; eski ve çalıştırılmayan E2E betikleri `not_run` olarak kalır. `verify-release` son build üzerinde yalnız **http://localhost:4000 / http://localhost:3198** hedeflerinde API/DB/Web/commit/panel/JS/CSS kontrolünü geçti. Betiğin “Canlı yayın doğrulandı” çıktısı bu çalışmada canlı alan adını ifade etmez. İlk etiketsiz yerel build commit kapısından reddedildi; mevcut yayın betiğinin kullandığı `NEXT_PUBLIC_BUILD_COMMIT` ile yeniden build alınarak kapı geçildi.

- Kurum hesabı/ilk şifre/çakışma/izin; iki kurum arasında sonuç/dosya/PDF reddi; gerçek TXT parser/CPU değerlendirme/kalıcılık/mükerrer gönderim; özel sınav/FMT sahipliği test edildi.
- Kalıcı beş normal rol, global yöneticiler, beş eşzamanlı giriş ve üç bağımsız Node süreci; eski token reddi, logout ve MFA kurtarma kodunun tek kullanımı test edildi. HTTP sentetik oturum kurulumunda bazı fixture'lar doğrudan `issueSession` kullanır; gerçek parola/MFA akışı ayrıca test edilir.
- Üst/alt düğme ortaklığı sekiz araçta; gerçek merge/download, bozuk PDF toparlanması ve art arda iki click'in tek çıktı üretmesi test edildi. Her format için tüm başarılı dönüşüm kombinasyonlarının yeni uçtan uca testi yapılmış sayılmaz.
- Uzun yanıt/durdurma yarış testlerinde açıkça sentetik API yanıtı kullanılır; gerçek öğrenci sonuç yanıtı ayrı testten geçer. Mobil dokunma ve 520 px viewport fiziksel iOS/Android klavyesi değildir.
- Seçim kutusu click-release, klavye arama/Enter/Escape/dışarı tıklama ve gerçek il/ilçe/kurum seçenekleri test edildi. Native modal portal hedefi kodda düzeltildi; bütün modal/form kombinasyonlarının ayrı cihaz kabulü yapılmadı.
- E-posta değişmedi; mevcut CID/text şablonu, üyelik ve şifre kurtarma localhost SMTP konuşmasıyla regresyondan geçti. Gmail/Outlook teslimatı veya yeni public logonun canlı erişimi test edilmedi.

İlk teslimin commit etiketli build'inde gerçek kurum girişi, derlenmiş API’den 458 başarılı testi içeren Test Merkezi raporunun sunulması ve azaltılmış hareket demosu ayrıca geçti (`test-results/v174/final-smoke.json`).

Yerel ekran görüntüleri (yalnız sentetik veri): [Giriş](../test-results/v174/login-desktop.png), [mobil giriş](../test-results/v174/login-institution-mobile.png), [rehberler](../test-results/v174/guides-desktop.png), [mobil rehberler](../test-results/v174/guides-mobile.png), [kurum](../test-results/v174/institution-desktop.png), [mobil koyu kurum](../test-results/v174/institution-mobile-dark.png), [asistan](../test-results/v174/assistant-desktop.png), [mobil koyu asistan](../test-results/v174/assistant-mobile-dark.png), [optik demo](../test-results/v174/optical-demo.png), [mobil asistan demosu](../test-results/v174/assistant-demo-mobile.png), [istatistik yönetimi](../test-results/v174/statistics-admin.png), [üst/alt işlem](../test-results/v174/pdf-actions.png), [karne render](../test-results/v174/pdf/render/summary-card-1.png).

Ham kanıtlar `test-results/v174/` ve `test-results/stabilization/` altındadır; sentetik token/SMTP fixture içerdiğinden Git'e eklenmez. Başlangıçta test araçlarında bulunan yanlış beklentiler düzeltildi: eski MFA regresyonu yeni girişten sonra eski tokenı kullanıyordu; artık son girişin tokenıyla aynı MFA doğrulaması yapılır. Geliştirme sırasında bulunan CSS özgüllüğü, 320 px grid taşması ve query scope hataları düzeltildikten sonra ilgili kabul yeniden çalıştırıldı. İlk başarısız denemeler son başarılı kabul sayısına katılmaz.

## Migration, yedek ve yayın

**Dört yeni eklemeli migration gerekir; zincir 44→48'dir.** Yeni tablo veya veri silme yoktur:

1. `20261210120000_v174_institution_sessions`: kurum izin JSON'u, session iptal nedeni ve rol/iptal indeksi.
2. `20261210130000_v174_institution_exams`: özel sınav kurum FK/sınıf/görünen ad ve kapsam indeksi.
3. `20261210140000_v174_institution_fmt`: özel FMT kurum FK, kuruma ait etkinlik ve indeks.
4. `20261211090000_v174_institution_login`: kurum iletişim e-postası; login kimliğinden bağımsız nullable alan.

48 migration checksum ve üretilmiş Client yerel DB'de salt okunur doğrulandı. Quick Publish otomatik migration/generate/install yapmaz; mevcut kapı atlanmadı. Yeni ayrı `prepare-v174-database.cjs` yalnız açık bakım komutuyla çalışır; varsayılan çağrı bilgi verir. Node 22/bilinen cPanel kökü, aynı yayın kilidi, eski 44 checksum, özel şema/Client yedeği ve ardından migration/generate/salt okunur kapı koşulları vardır. Betik sentetik dosya/komut testiyle doğrulandı; gerçek cPanel nodevenv üzerinde çalıştırılmadı.

Üretim yedeği/ayrı boş DB restore kabulü **yayın ön koşuludur ve bu oturumda sağlanmadı**. Kullanıcının eski API/Web/nodevenv/storage yedeği PostgreSQL yedeği değildir. Neon hesabının gerçek restore penceresi ve harici mantıksal yedek yöntemi hesap/sağlayıcı üzerinden doğrulanmalıdır. [Neon yedekleme belgesi](https://neon.com/docs/postgres/backup-restore/backups). cPanel'in SQL backup seçeneği PostgreSQL'i kapsamaz. [Resmî cPanel belgesi](https://docs.cpanel.net/whm/backup/backup-configuration/). Uydurma pg_dump yolu, sağlayıcı planı veya restore başarısı belirtilmez.

Kesin sıra ve kurtarma ayrıntıları: [cPanel operasyon belgesi](cpanel-operations.md). Kullanıcı kod/commit/push ve canlı bakım/yayını onayladıktan sonra yerelde:

```sh
git --literal-pathspecs add --pathspec-from-file=docs/v174-release-files.txt
git diff --cached --stat
git diff --cached --check
git commit -m "Release v1.7.4: institution portal and single active sessions"
git push origin main
```

Gerçek DB backup/restore kabulü, runtime/storage korunması ve bakım penceresinden sonra cPanel API/Web **STOP**. Yalnız kendi durmuş uygulamalarının lsnode süreçleri kontrol/temizlenir; komutların güvenli kullanım koşulları operasyon belgesindedir. Terminalde:

```sh
cd /home/kurums22/github-deploy
git pull --ff-only
/home/kurums22/nodevenv/web/22/bin/node scripts/prepare-v174-database.cjs --apply --restore-tested --backup-reference DOGRULANMIS-YEDEK-REFERANSI
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs
```

`DOGRULANMIS-YEDEK-REFERANSI` sır içermeyen gerçek işletim referansıyla değiştirilmelidir. `--restore-tested` gerçek restore testinin yerine geçmez. DB URL ortamda yoksa görünmeyen giriş istenir; komut geçmişi/argv/dosyaya yazılmaz. Uygulamalar kapalıyken dosya aktarımı sonrası HTTP kontrolü 404 verebilir; yalnız bunun için tekrar build başlatılmaz. cPanel API/Web **START**, sonra:

```sh
/home/kurums22/nodevenv/web/22/bin/node /home/kurums22/github-deploy/scripts/verify-release.cjs --api https://api.kurumsalsinav.com --web https://kurumsalsinav.com --build-dir /home/kurums22/web/.next --version 1.7.4 --attempts 6
```

Gerekirse son eşleşen API/Web dosyaları:

```sh
cd /home/kurums22/github-deploy
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs rollback
```

Dosya rollback DB restore değildir. Eklemeli alanlar yerinde bırakılır; yeni kurum/sonuç kayıtları veya kolonlar otomatik silinmez. Üretilmiş yeni Client eski alanları destekler; eski uygulamanın kurum portalı ve yeni özellikleri sunacağı varsayılmaz. Şema hazırlığının `v174-schema-*` yedeği ile uygulamanın `quick-*` yedeği ayrı tutulur. Gerçek DB restore ancak yazma dondurması, ayrı onay ve doğrulanmış yedekle yapılmalıdır.

Canlıda açık kabul: backup/restore kanıtı, cPanel süreç/disk/thread kotaları ve nodevenv üretimi, gerçek yönetici MFA/CAPTCHA/SMTP, kurum ilk şifre/izin/çıktı, öğrenci portalı ve istatistik storage kalıcılığı. Önceki hukuki/İYS ve e-posta teslimat maddeleri kendiliğinden kapanmış sayılmaz; pazarlama gönderim engeli korunur.

## Önemli dosyalar

- Oturum/yetki: `auth-sessions.ts`, `auth.ts`, `dealer-policy.ts`, `security-routes.ts`, `institution-capabilities.ts`, `session-observer.tsx`.
- Kurum: `institution-routes.ts`, `institution-privacy.ts`, `institution-benchmarks.ts`, `optical-routes.ts`, `optical-catalog.ts`, `fmt-authoring.ts`, `fmt-display-library.ts`, `fmt-share.ts`; Web `panel/institution-*` ve mevcut değerlendirme/sonuç ekranları.
- Yönetim/kalıcılık: `action-items.ts`, `home-statistics*.ts`, `result-group-removal.ts`, karşılık gelen panel bileşenleri.
- Ortak arayüz: `brand-mark.tsx`, `public/branding/`, `v174.css`, `home-scenes.tsx`, `home-scene-player.tsx`, `blog-preview.tsx`, `assistant-progressive.tsx`, `navigation-progress.tsx`, ortak seçim bileşenleri ve araç HTML'i.
- Karne/isim: `report-benchmarks.ts`, `report-resources.ts`, `result-reference-pdf.ts`, `result-professional-pdf.ts`, `student-portal.ts`, `reader-core.ts`, `student-lesson-comparison.tsx`, `exam-display.ts`.
- İşletim/test: dört migration, `scripts/prepare-v174-database.cjs`, `tests/v174.test.ts`, `tests/e2e/v174-*`, Test Merkezi raporu, [operasyon belgesi](cpanel-operations.md).

Tam incelenebilir sürüm dosya listesi [v174-release-files.txt](v174-release-files.txt) içindedir; mevcut Quick Publish/verify motoru değiştirilmedi.

İş sonunda yalnız bu oturumun localhost API/Web servisleri ve `ks-v174-test` PostgreSQL konteyneri durduruldu. Sentetik test verileri ve görsel/ham kanıtlar silinmedi.

Neon eki sonunda yalnız bu çalışmanın localhost servisleri ve **`ks-neon-qa`** PostgreSQL 18 konteyneri durduruldu. Sentetik veri/restore DB/özel dump ve test kanıtları korunur; üretimden dump alınmadı.
