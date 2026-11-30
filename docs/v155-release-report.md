# KurumsalSınav v1.5.5 yerel teslimi

30 Kasım 2026. Temel yayın commit’i `3d7501c` (v1.5.4). Değişiklikler çalışma ağacındadır.

## Otomatik öğrenci erişimi

Başarılı normal TXT kaydı kurumun seçilmiş aktif yılını, seçim yoksa ortak İstanbul akademik takvimini kullanır. Eylül başlangıcına göre mevcut yıl 2026–2027’dir. Önizleme portal, yıl ayarı veya yayın kaydı oluşturmaz. Yeni kurumun erişim yöntemi öğrenci numarasıdır. Mevcut kurumların erişim tercihleri migration ile değiştirilmez.

Gerçek kayıt transaction’ında öğrenci portalları ve sonuç bağlantıları hazırlanır. Numarayla erişilen kurumda mevcut önizleme, anahtar güncelliği, kurum yetkisi ve yayın kontrolleri tamamlanmış sonuç otomatik yayımlanır. Kodlu kurumda numarayla sorgu açılmaz. Kapatılmış yıl yeniden açılmaz; kaydedilen sonuçta neden bildirilir. Tekrar yükleme aynı sonucu kullanır; revizyon aynı portalda son sonucu gösterir. Kod hash’leri korunur. Kimlik çelişkisi yönetici uyarısı oluşturur; ilgili öğrenci numarayla sonuçtan dışlanır, diğer öğrenciler devam eder.

Numarayla giriş varsayılan ilk yöntemdir. İl, ilçe, kurum ve numara yeterlidir. Yanıt yalnız sınav adı, öğrenci özeti, yıl, net ve puanı içerir; ayrıntılı ders analizi, cevaplar, PDF yetkisi veya oturum vermez. Aynı anahtar farklı yıllarda kullanıldığında özetler yıl bazında ayrı değerlendirilir. Karşılaştırma katılımında başka akademik yıllar kullanılmaz. Kişisel kodla açılan öğrenci paneli, asistan ve oyun bileşenleri korunur.

Öğrenci erişim yönetiminde kurum seçimi etkin yılı, yöntemi, öğrencileri ve bağlı sonuç sayılarını hemen getirir. Yıl serbest metin/örnek yazı yerine seçilebilir gerçek değerdir. Yıl, yöntem ve kapatma işlemleri Ayarlar bölümündedir. Toplu kod üretimi yalnız eksik ve erişimi kapatılmamış kodları üretir. Geçmiş sonuçlar kurum/yıl kapsamında tek toplu önizlemeye alınır; dönen açık sonuç listesi onaylanır. Eski kayda tarihinden yıl atanmaz.

## Toplu katsayı ve kayıt

Profil listesinin altındaki “Uygun profil bulunmayan dosyaların katsayılarını 500 puana göre otomatik hesapla” tiki, mevcut Eksik katsayıları otomatik ekle düğmesinin davranışını tamamlar. Ayrı birleşik işlem düğmesi yoktur. Uygun 8. sınıflar LGS profilini alır; diğer dosyalar kendi soru sayılarına göre hesaplanır. Tik kapalıyken profil seçme/düzeltme ve manuel 500 hesabı kullanılabilir.

500 tamamlama hesabı başlangıç puanını ve mevcut katsayıların tam doğru karşılığını düşer, kalan puanı yalnız eksik puanlanan sorulara dağıtır. X iptaller dışarıda, H sorular motorun tümü doğru kuralındadır. Geçersiz kalan pay ve çelişkili başlangıç puanı ilgili satırda düzeltme gerekçesi verir. Var olan katsayıların korunabilmesi için aynı derste soru başına farklı katsayılar hem API hem Web puan motorunda desteklenir; eski eşit katsayı hesapları aynı sonucu verir. Soru/kitapçık eşleme doğrulamaları korunur.

Profil, tik ve işlemler dosya tablosundan önce; yayın onayı ve Toplu Kaydet tablonun altındadır. Gerçek işlem yöntemlerinden üretilen özet, hazır/bekleyen/kaydedilen/hatalı sayıları ve bağımsız dosya kaydı korunur. Başarıyla 500 tamamlanan dosyalar LGS uyumsuzluğu olarak gösterilmez.

## Dashboard ve Sonuç Alma

Tek Bugün / Son 7 gün seçimi sekiz kartın ilk sayısını değiştirir. Her kart dönem / toplam ve açık açıklama gösterir. Dönem İstanbul gece yarısından başlar. Destek, üyelik ve yayın bekleme zamanları ilgili duruma girişte tutulur; başka bir düzenleme bu zamanı değiştirmez. Yayındaki anahtarlar publishedAt ile; sınav ve TXT’ler oluşturulma zamanı ile sayılır. Öğrenci sayısı her iki tarafta aynı kuralla, silinmemiş son sonuç revizyonlarındaki kayıtların PostgreSQL toplamıdır. Tarayıcıya öğrenci anlık kopyaları gönderilmez. Süper Admin yetkisi ve kart bağlantıları korunur.

Eski yayımlanmamış bir kaydın oluşturulduktan sonra düzenlenmiş olması, beklemeye yeniden giriş zamanını kanıtlamaz. Migration bu durumda tarih uydurmaz: dönem alanı null olur, kart “Dönem bilinmiyor / gerçek toplam” gösterir. Bundan sonraki yayın geçişleri kesin zamanla izlenir. İstek hatasında “Veri alınamadı” gösterilir. Bu eski veri sınırı canlı kayıt üzerinde geriye dönük doğrulanmış sayılmamıştır.

Sonuç Alma çalışma alanı mavi Sınav Seç, turkuaz Kurum Seç ve mor Rapor Seç sütunlarından oluşur. İlk açılışta yayınevi grupları kapalıdır; sayıları görünür, arama eşleşmeleri doğrudan açar. Yayınevi/sınıf filtreleri, kurum araması, seçili kurum kartı ve gerçek şube düğmeleri vardır. Üst özet ve PDF Oluştur / Excel İndir düğmeleri aynı seçimi kullanır. Şablon, sıralama, öğrenci, gizlilik, katılım, logo ve ZIP seçenekleri Belge Seçenekleri ve mevcut çıktı alanında korunur. Mobilde sütunlar sırayla alt alta gelir.

## Ana sayfa ve oturum

Beş alt demo masaüstünde sağ → sol → sağ → sol → sağ düzeninde, üst demolarla ortak genişlik ve boşluklara getirildi. Her birinde kendi renkli üst çubuk, ikon, dış çerçeve ve aktif kutu vurgusu bulunur. İkinci ve dördüncü bölümde hafif renkli yuvarlatılmış fon vardır. Yardım demosunun düğmesi beyaz yazılı koyu mavi renktedir. Mobilde metin önce, demo altındadır.

Panel oturum ekranı kilit ve durum metninin altında yeşil, eş aralıklı rastgele harf/rakam satırı gösterir. Değişim 80 ms aralıkla tek karakterdedir. Gerçek parola, belirteç veya erişim kodu kullanılmaz. Azaltılmış harekette sabit görsel satır gösterilir. Oturum doğrulanınca panel doğrudan açılır; efekt süresini bekleten kod eklenmedi.

## Yerel doğrulama

Testler yalnız 127.0.0.1 üzerindeki ayrılmış PostgreSQL 16 `ks155 / v155_verified` şemasında, gerçek Express API, üretim Next derlemesi ve Chromium ile çalıştırıldı. Talimatta gerçek yeni sınav dosyası verilmediği için temsili öğrenci, kurum, TXT ve XLSX kullanıldı. Canlı veri üzerinde kabul yapılmadı. Tarayıcı kabulü yerel adresler dışındaki istekleri engeller.

- Tam test paketi: 346/346 başarılı.
- API ve Web üretim derlemeleri başarılı. Mevcut styles.css autoprefixer ve Prisma package.json yapılandırma uyarıları derlemeyi engellemiyor.
- Bütün migration zinciri boş yerel test şemasında uygulandı.
- API kabulü: ayarsız yeni kurumda iki otomatik özet; önizlemede yazmama; tekrar/revizyon; kimlik çelişkisi; kodlu kurum ve sabit kod; kapatılmış yıl; aynı anahtarla farklı yıllar; toplu geçmiş onayı; sekiz dönem/toplam kartı; yeniden açılan destek; bilinmeyen eski bekleme zamanı; Süper Admin yetkisi.
- Tarayıcı: tik kapalı/açık karışık LGS/500 işlemi; üç geçerli dosyanın gerçek kaydı ve bozuk dosyanın yalıtılması; katsayıları yeniden okuma; 73 soruluk TXT ve PDF’de 500,000 puan.
- Tarayıcı: kurum seçilince erişim özeti ve öğrenci listesi; sekiz dashboard kartı ve iki dönem; kapalı yayınevi grupları, aç/kapat, yayınevi/sınıf filtreleri ve arama; seçili 8-B şubesiyle PDF ve Excel’de aynı öğrenci kapsamı.
- Tarayıcı: yeni kuruma ayar ekranını açmadan iki normal TXT yükleme, tek portal/iki sonuç ve doğrudan numara sorgusu. Elle eşleştirme veya Yayımla adımı kullanılmadı.
- Beş demo, rapor sütunları ve sabit Matrix satırı 1440/390 piksel açık/koyu temada kontrol edildi; yatay taşma yok. Hareket açıkken karakter değişimi ve doğrulamadan sonra panelin açılması ayrıca doğrulandı.
- Statik dosya denetimi ve `git diff --check` başarılı.

Kanıt dizini `test-results/v155/`: `http.json`, `browser.json`, `visual.json`, `upload.json`, masaüstü/mobil açık/koyu PNG’ler ve gerçek değerlendirmeden `bulk73.pdf`. Kişisel erişim kodları görsellere veya rapora alınmaz. Geçici yönetici oturumu yalnız 0600 izinli `/tmp/ks155-fixture.json` dosyasındadır.

Tekrarlanabilir yerel kabul: `tests/e2e/v155-env.cjs`, `v155-http.cjs --serve`, `v155-browser.cjs`, `v155-upload.cjs` ve ilk veri hazırlandıktan sonra üretim API’sini açan `v155-serve.cjs`. Env dosyası yalnız ayrılmış yerel test bağlantısını kabul eder. Web kabul derlemesi `NEXT_PUBLIC_API_URL=http://127.0.0.1:4156` ile hazırlanır ve 3156 portunda açılır. Bu URL yerel test derlemesine aittir; yayın derlemesinde projenin mevcut yayın ortamı değişkenleri kullanılmalıdır.

## Migration ve sınırlar

- `20261130030000_number_access_default`: yalnız yeni kurumların veritabanı varsayılanını numarayla erişim yapar. Mevcut kurum satırlarını değiştirmez.
- `20261130040000_dashboard_pending_periods`: üç bekleme zaman alanını ve durum geçiş tetikleyicilerini ekler. Mevcut destek geçmişindeki yeniden açılma izlerini kullanır; kanıtlanamayan eski anahtar bekleme zamanını bilinmiyor bırakır.

Yayın öncesi migration deploy, Prisma generate ve API/Web üretim derlemeleri mevcut yayın süreciyle uygulanmalıdır. Canlı veri, canlı dosyalar, cPanel ve Veridyen doğrulanmadı veya değiştirilmedi. Git add/commit/push/pull/reset/rebase, dal değişimi, PR ve Quick deploy yapılmadı. Çalışma başındaki kullanıcı dosyaları korundu.

## Değişen dosyalar

- `CHANGELOG.md`
- `apps/api/lib/academic-year.ts`
- `apps/api/lib/bulk-coefficients.ts`
- `apps/api/lib/score-adjustment.ts`
- `apps/api/package.json`
- `apps/api/prisma/migrations/20261130030000_number_access_default/migration.sql`
- `apps/api/prisma/migrations/20261130040000_dashboard_pending_periods/migration.sql`
- `apps/api/prisma/schema.prisma`
- `apps/api/src/admin-workspace.ts`
- `apps/api/src/automatic-portals.ts`
- `apps/api/src/optical-core.ts`
- `apps/api/src/optical-routes.ts`
- `apps/api/src/public-results.ts`
- `apps/api/src/result-routes.ts`
- `apps/api/src/student-portal.ts`
- `apps/web/app/feature-discovery.tsx`
- `apps/web/app/home-demos.tsx`
- `apps/web/app/layout.tsx`
- `apps/web/app/panel/admin-dashboard.tsx`
- `apps/web/app/panel/bulk-answer-keys.tsx`
- `apps/web/app/panel/exam-results.tsx`
- `apps/web/app/panel/help-controls.json`
- `apps/web/app/panel/page.tsx`
- `apps/web/app/panel/session-gate.tsx`
- `apps/web/app/panel/student-code-management.tsx`
- `apps/web/app/sonuclarim/page.tsx`
- `apps/web/app/sinav-degerlendir/report-card.tsx`
- `apps/web/app/student-portal.tsx`
- `apps/web/app/system-architecture.tsx`
- `apps/web/app/v155.css`
- `apps/web/lib/evaluation.ts`
- `apps/web/lib/optical-admin-validation.ts`
- `apps/web/package.json`
- `docs/v139-help-inventory.json`
- `docs/v155-release-report.md`
- `index.html`
- `package-lock.json`
- `package.json`
- `tests/e2e/v155-browser.cjs`
- `tests/e2e/v155-env.cjs`
- `tests/e2e/v155-http.cjs`
- `tests/e2e/v155-serve.cjs`
- `tests/e2e/v155-upload.cjs`
- `tests/optical.test.ts`
- `tests/run.ts`
- `tests/unit-security-fixtures.ts`
- `tests/v155.test.ts`
