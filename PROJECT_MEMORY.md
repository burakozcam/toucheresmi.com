## 25 Aralık 2026 — v2.1.2 GitHub yayın hazırlığı onayı

Kullanıcı mevcut kabul edilmiş v2.1.2 kaynaklarının commit edilip GitHub main’e force kullanmadan push edilmesini açıkça onayladı; yeni özellik geliştirme durduruldu. cPanel üzerinde deploy, üretim DB backup/migration/generate henüz başlatılmayacak; yalnız komutlar hazırlanır. İşletim planı `docs/v212-cpanel-release.md`, SQL manifesti `docs/v212-migration-checksums.sha256`, hazırlık raporu `docs/v212-release-preparation.md`.

Başlangıçtaki 2.282 kaynak, uzlaştırılmış v211 `8aea7be` commitine hash eşit bulundu. GitHub main ve canlı public Web release bilgisi `3039778` heap düzeltmesini gösteriyor; API public DB-sorgusuz liveness2.1.1, Webv2.1.1. Bu ata korunarak yalnız116 kabul edilmiş v212 farkı özel yayın kopyasına taşındı; eski kirli çalışma ağacı/index/ref’ler değiştirilmez. PROJECT_MEMORY’de hem yeni v212 hem uzaktaki heap kaydı korundu. Ürün/API/Web kod kapsamı SHA256 `ab3a4921a1b7b864e8a6556e7345d5682a8b1602274dad2d3a172f41f8dbeead` ile aynı. Paketler2.1.2;64migration, önceki62SQL değişmedi. Kalıcı MFA anahtarı yeniden üretilmez veya çıktıya yazılmaz.

Güncel main’in ayrı heap özelliği zaten mevcut: `KS_BUILD_API_HEAP_MB=1536`, `KS_BUILD_WEB_HEAP_MB=1024`. Yalnız geçici derleme alt süreçlerini etkiler; varsayılan768/768 ve runtime ayarları değişmedi. Korunmuş yayın/rollback/heap paketi73/73 geçti. Önceki753 paket/624HTTP/170görünüm kabulü aynı ürün kaynağına aittir; yeni tekrar sayıları gibi toplanmaz. Son push SHA’sı kendi commitine gömülmez; GitHub geçmişi ve teslim sonucu esas alınır. Canlı migration/yayın veya hosting kapasitesi kabulü iddia edilmez.

## 25 Aralık 2026 — v2.1.2 yerel geliştirme ve kabul

Güncel teslim: `docs/v212-delivery.md`, `docs/v212-progress.md`, `docs/v212-changed-files.md`, `docs/v212-acceptance.json`; ham kanıt `test-results/v212/`. Başlangıç HEAD27f9588/paket2.1.1/134 kirli dosya korunarak çalışıldı. **Commit/push/deploy/canlı DB/BurakWeb yok.** Önceki v211 işleri kendi eski raporlarında tarihsel kalır; tamamını v212 değişikliği saymayın.

P0 kod üretimi sınırlı 250 istek/100 SQL paket, kısmi hata ve idempotent profil işlemleriyle düzeltildi. Yeni kodlarda mevcut MFA anahtarından ayrı amaçlı AES-GCM vault, kurum/yıl/tam numara AAD, hash kontrolü, yetkili tekrar gösterme/PDF/Excel indirme var. Eski hash-only kayıtlar döndürülmeden korunur. Özgün varsayılan transaction kontrollü gecikmede P2028 üretti; canlı olay logu yok. Gerçek kişisel giriş/asistan kabulü var; eski sınırlı sınav kodunun yetkisi genişletilmedi.

Asistan: 46 kök niyet, 1.152 doğal ifade, 500 yazım varyantı, 108 sohbet; kabul matrisinde tümü doğru. Yaklaşık100 bağımsız kök niyet hedefi tamamlanmış sayılmaz. Hesaplama mevcut domain servislerinden, demo aynı pure motordan gelir. `/demo/ogrenci` kurgusal Ezgi/6 sınavdır; gerçek hesap, JWT, kod, DB demo kaydı veya öğrenci API’si kullanmaz. Ana sayfa demo lazy yüklenir; korunan marka/giriş/gökyüzü/kampüs animasyonları sürer.

Ortak not defteri mevcut AdminNote üzerinde sahiplik XOR/optimistic version/soft-delete/restore/renk/görev/etiket ile geliştirildi. Yanlış defteri 10 sınavlık sayfalara ve25 DOM kartına sahip; yayın/kimlik kapılarını kullanır, kişisel notlar korunur. 75/45/80 dakika ve gerçek zaman temelli sayaç var. Fotoğraf eki ve timer sesi tamamlanmadı; Sound çıktısını özel yerel dosyaya aktaracak araç bulunmadığından imzalı kaynak shell’e taşınmadı. Yanlış/Not fotoğrafları için genel yönetici dosya deposunu öğrencilere açmayın.

PDF/belge araçlarında ortak body portalı, klavye ve dinamik alt boşluk; iframe origin/source eylem whitelist’i; kontrol diyaloğu açıkken bar gizlenir. 247/225/22 genel onay çelişkisi düzeltildi. Eşleşmeyen sayfalar ayrı PDF/manifestle korunur. Son gerçek PDF/ZIP ve tarayıcı kabulünün ayrıntısı güncel rapor/JSON’dadır; eski başarısız fixture/locator koşuları yeni kabul diye kullanılmaz.

Arama yetkili navigasyon + API kurum/öğrenci/sonuç kapsamıdır; yazım toleransı yalnız navigasyondadır, kimlik eşleştirmesine taşınmaz. İşlem merkezi token kapsamlı geçici gerçek iş geçmişidir; kalıcı daemon/kuyruk değildir. Sağlık ölçülmeyen servisleri “kontrol edilmedi” gösterir. Ana sayfa istatistikleri artık gerçek, tanımı açık DB toplamlardır: süreç başına beş dakikalık single-flight cache, üç sorgu/yenileme; eski el ile girilmiş değerler sayaç kaynağı değildir.

Son tam paket753/753; yayın/rollback66; önceki gerçekHTTP537; v212erişim36HTTP+4ölçeközeti, not/sayfalama/arama44HTTP, derlenmişAPI7HTTP. Dil alt varyantları, ekranlar ve bu HTTP sayıları tek şişirilmiş test toplamına eklenmez. Sonraki UI ince düzeltmeleri hedefli gerçek tarayıcı ve üretim build ile doğrulanır. 768MiB yerel Web type-check heap OOM’u kaydedildi; tip kapısı açık bırakılarak kabul build bütçesi1GiB’ye alındı, üretim ayarı değişmedi. Saha CWV/hosting kapasitesi iddiası yok.

İki eklemeli migration ile toplam64; başlangıçtaki62SQL ve32YKS kaynak dosyası hash eşit. Client kaynak şemayla eşleşir. Test DB yalnız `ks-v212-qa`, task etiketi `v212`, tmpfs PG18, 127.0.0.1:55438 ve sabit sentetik DSN kapısıdır. Son temizlik: ID/etiket doğrulandıktan sonra konteyner durduruldu/auto-removed;3213/4214/55438 portları kapalı. Kalan170 tarayıcı görünümü, gerçek490sayfaZIP ve225+22 gerçekOCR247sayfaZIP geçti. Ayrıntı kabul JSON’undadır. Yalnız bu konteyner/kendi test servisleri durdurulur; ortak eski test storage veya başka süreçler topluca silinmez.

## 24 Aralık 2026 — v2.1.1 Quick Publish heap düzeltmesi

Kullanıcı `8aea7be` tabanında dar deployment düzeltmesini, başarılı testlerden sonra commit ve normal main push işlemini açıkça yetkilendirdi. Asıl kirli çalışma ağacı korunarak `/tmp/ks-v211-build-heap-h6jB0K/repo` kopyasında çalışıldı; GitHub main başlangıcı `8aea7be` doğrulandı. Uygulama özellikleri/bağımlılıklar/schema/migration değişmedi.

`KS_BUILD_API_HEAP_MB` ve `KS_BUILD_WEB_HEAP_MB` bağımsız; varsayılan ikisi768 MB, geçerli128–8192 tamsayı. Heap yalnız temiz build `NODE_OPTIONS` içinde; `run()` artık sabit768 Node argümanı eklemez. API1536/Web768 cPanel komutu ve kapsam `docs/v211-operations.md` üst bölümünde. NPROC/worker sınırları, salt okunur migration/Client kapısı, kilit/yedek/rollback/aktarım kontrolleri korunur.

Node22.23.5 ile73/73 deployment/resource/DBgate/static/release testi,0fail/skip. Dört varsayılan/ayrı ayar senaryosunda gerçek sentetik Node alt süreçleri+çocuklarında V8 heap ve CLI çakışmaması; geçersiz değer retleri ve özel heap ile yayın/rollback doğrulandı. Başarılı günlük `/tmp/ks-v211-build-heap-h6jB0K/deployment-tests-approved.log`; ilk sandbox koşuları EPERM nedeniyle kabul sayılmadı. Migration/Prisma generate/gerçek uygulama build/canlı yayın/DB erişimi/BurakWeb işlemi yok. Canlı62migration ve Client doğrulaması kullanıcı bildirimiyle zaten tamamlanmış; tekrar uygulanmaz. Önceki geniş sürüm kanıtları bu dar değişikliğin yeni genel kabulü sayılmaz.

## 24 Aralık 2026 — v2.1.1 devam kabulü ve güncel teslim kaydı

Önceki çalışma ağacından devam edildi; HEAD `27f9588`, paket2.1.1. **Commit/push/deploy/canlı DB/BurakWeb yok.** Güncel belgeler `docs/v211-continuation-results.md`, `docs/v211-progress.md` üst tablosu, `docs/v211-acceptance.json` ve `docs/v211-operations.md`. Eski 22 Aralık ilk paket raporu tarihsel kalır; yapılmış bağlantı/kurum/yıl/erişim/rapor işlerini o eski açık listeye bakarak yeniden yazmayın. Bütün35 aşamanın koşulsuz tamamlandığı veya hosting yayınına onay verildiği ilan edilmez.

Son tam paket **745/745**, 42,944sn, 0fail/skip/cancel; API/Web production build geçti. Önceki118 HTTP ve yeni bağlantı59/LGS85/kota11/personel41/roster45/erişim85/rapor93: toplam537; kesintisiz iş senaryosunun12 doğrudan HTTP kontrolüyle549. Gerçek DB/API/Web eşleştirme12 + çalışma alanı67 görünüm; altı genişlik/iki tema, kodlar maskeli, auth/sonuç stub'ı yok. Son dar profil adayı yenileme düzeltmesi son Web build ve yeni13 adımlık gerçek karma API/UI koşusunda geçti; CSS matrisi sebepsiz tekrarlanmadı. Business: yeni kurum HTTP, roster olmadan çelişkili sınav HTTP değerlendirme, eşleştirmeden PDF, kurum/öğrenci gerçek parolalı giriş, UI'den ayrı profil/bağlama/kod/kart/ayırma, eski ve başka kurum aynı ad/numara erişimi reddi, kaynak snapshot eşitliği. FMT/anahtar/hesap hazırlığı sentetik fixture'dır. Kanıt `test-results/v211-final/business.json`.

Yeni yıl filtresinde eski NULL kayıtların `legacy` seçeneğiyle bulunması, karne önizleme/puan ayrıntısı/profil geçmişi yıl kapsamı düzeltildi. Aynı sınav anahtarında2026–2027/2027–2028/legacy31/1/1 sonuç ve ayrı katalog kimlikleri gerçek SQL'de geçti. Yanlış kişiden başka doğru öğrenciye açık kimlik düzeltmesi; onaysız profil yazısı rollback, eski hesabın PDF404, yeni hesap/kod PDF200 ve karşı kurum aynı kimliğin404 kabulü var. Akademik snapshot immutable kaldı. Katılım Excel'i bayi canExport ve kurum excel iznini kontrol eder; yeni3HTTP ret/izin testi roster45'e dahildir.

Yayın/rollback **66/66**. Güncel link otoritesi bulunan API'den, bu modülün doğrulanmış önceki kopyasını içermeyen yedeğe dönüş ilk dosya yazılmadan reddedilir; eski kod açık ayırma kararlarını yok sayabilir. Uyumlu çift yedeğe dönüş geçer; DB/Client/storage rollback'i değildir. Son gerçek statik build203 varlık/16 dinamik route, BUILD_ID son. Yardım1603 sabit kimlik/dört eski label review; kaynak rota envanteri451 sabit/152middleware/22sembolik bildirimdir, runtime exhaustive auth kanıtı değildir.

Beş eklemeli migration, zincir62; önceki57SQL Git HEAD'e byte eşit,62DBchecksum ve Client şeması eşit. Gereksiz generate yapılmadı. Yeni `ks-v211-final-qa`, task etiketi `v211-final`, tmpfs PG18 yalnız127.0.0.1:55438 sabit sentetik kapısında kullanıldı; etiketi/ID doğrulanıp durduruldu ve --rm ile kaldırıldı. API/Web/browser sürücülerce kapatıldı; diğer süreçlere dokunulmadı. Önceden var olan ortak sentetik `/tmp/ks-v210-continuation-storage` topluca silinmedi. Son kaynak124SHA ve kanıt kapsamı kabul JSON'undadır; sonraki kaynak değişikliklerini bu kabulün içinde varsaymayın. İlk başarısız sürücü/fixture/locator/env koşuları saklıdır; başarılı sayılmadı, assertions kaldırılmadı.

Önceki gerçek bağımsız100/500/1000, NAT90x200/10x429,10kurum/5000, dört250ZIP/1000PDF,527portal, paralel rapor/iptal/timeout ve gerçek SIGKILL/restart ölçümleri korunur; bu son dar düzeltmeler için pahalı stres yeniden çalıştırılmadı. Ham kayıtlar v211-continuation'da, tablo/ölçüm sınırları devam raporunda. LVE/hosting, native harici build, gerçek yedek/restore/migration/yayın, bütün eski uçların yeni auth matrisi ve her korunan sayfanın tam fiziksel/tarayıcı/klavye kabulü açık; önceki harici hukuk/sağlayıcı kapıları sürer.

## 23 Aralık 2026 — devam kaydı, henüz final kabul değil

Önceki aynı gün kaydından sonra roster/yıl merkezi ve yıl kapsamlı hesap bağı (`StudentYearIdentity.userId`, `StudentPortal.yearProfileId`) eklendi; geçmiş `StudentEnrollment` yılı değiştirilmez. `ExpectedExamRoster` yalnız onaylı beklenen listeyle katılım/inceleme/katılmadı raporu üretir. Yeni eklemeli migration toplamı **5, zincir 62**; yalnız aynı izole tmpfs PG18'e uygulandı. Kurumun kendi Excel önizleme/onay, güncel sınıf/şube, arşiv, sınıf yükseltme/şube değiştirme ve açık hesap taşımalı yeni yıl işlemleri var. Gerçek roster 39 HTTP, erişim yaşam döngüsü 75 HTTP, rapor kataloğu/kaynak Excel/kurum analizi 85 HTTP kabulü geçti. Aynı kaynağın eski/new yıl ve aynı numara/farklı kişi testleri var.

LGS'de beş çalışma alanı; çoklu kurum/sınav/şube/rapor paketi, favori kurum/sınav/paket ve son seçimler UI'si eklendi. Yeni Web production build geçti; bu geniş UI'nin gerçek tarayıcı kabulü henüz yapılmadı. Eski 12 gerçek eşleştirme görünümü önceki UI sürümü içindir. Personel ve roster ekranları da yeni gerçek tarayıcı kabulüne alınmalı. Öğrenci numarası girişinin eski UI seçenekleri temizlendi. API korumaları korunur.

Ağır kabul **gerçek 5.000 öğrenci/10 kurum** kaydetti: ilk 10 eşzamanlı önizleme 2x200/8x429, değerlendirme 2x201/8x429; kontrollü tekrarlar tamamladı (ilk dalga süreleri tüm tekrar süresi değildir). Dört ayrı 250 ZIP ile **1.000 gerçek PDF 71,32 sn**, API RSS azami yaklaşık 496 MiB; süreç içi ölçümdür. Aynı sırada ayrı istemci sürecinden **527/527 bağımsız portal GET200**, p95 672,55 ms/p99 739,44 ms. İki kurum paralel rapor üretirken üçüncü 429 CPU_CAPACITY; iptal sonrası lease/temp temizliği geçti. DB sayacı tüm pg_stat_activity satırlarını saydığı için 4 gördüğü örnek arka plan süreçlerini de içerebilir; pool=3 yapılandırmasıyla aynı metrik diye sunmayın. Kaynak: `test-results/v211-continuation/heavy.json`. Test IPC'sinin error listener'ı birikiyordu; sürücüde temizlendi, uygulama sızıntısı diye sunulmaz. Yerel ölçüm/hosting garantisi değildir.

5.000 yükünün gösterdiği satır başı SQL'ler daha sonra 250'lik batch yazılarına ve salt aday daraltma indeksine dönüştürüldü; kesin eşleştirme predikatı korunur. Otomatik aynı profilin aynı kaynağa ikinci satırını REVIEW yapar; tüm link aşamasını SQL uniqueness hatasına düşürmez. Kota başarılı güncel yıl otoritesinden hesaplanır; hata halinde konservatif kapı sürer. Sonrasında kota11, bağlantı41, LGS62, roster39, personel39 ve rapor85 gerçek HTTP matrisleri sırayla yeniden geçti (`*-batch-accepted.log`). Batch sonrası tüm 5.000 yükün karşılaştırmalı ölçümü henüz yapılmadı. Birim hedef13 geçti; tam regresyonun önceki ara sonucu734/734, ek testlerle yeni final sayı daha yüksek olacak.

CPU lease kurtarması boş `.reap` dizini bırakmayan kernel flock kilidine geçirildi; normal kapasite reddinde Python başlatılmaz. Aktif PID/boot/start sahibi çalınmaz. Kurtarıcı süreç SIGKILL dahil **5 gerçek ayrı süreç kontrolü** geçti. Eski sürümden sahipliği bilinmeyen `.reap` dizini varsa güvenli kapalı kalır; canlıda otomatik silme yok. Runtime bellek bütçeleri sınırlı env değerleriyle yapılandırılabilir; varsayılan4096MiB/tam2 ortak iş korunur, hostingde otomatik artırılmadı. Boştaki mevcut worker unref edildi; aktif işi ref eder, 30sn idle termination politikası sürer.

Şu an: eski YKS portal/grant uyumluluk uçları da güncel link otoritesine taşındı; grant yazısı aynı kurum/kaynak/yıl kilitleriyle bağ/ayır yarışından korunur. Yeni tip kontrolü temiz. Bu son dar değişikliğin ve yeni kaynak bütçe testinin hedef/final kabulü bekliyor. Final API/Web build, gerçek tüm yeni UI tarayıcıları, migration/checksum/dağıtım-rollback ve 35 aşama/kanıt raporunun güncellenmesi henüz yapılmalı. Commit/push/deploy/canlı DB/BurakWeb yok; çalışma devam ediyor.

## 23 Aralık 2026 — v2.1.1 devam geliştirmesi sürüyor

**Çalışma bitmedi; yayın/commit/push/canlı DB/BurakWeb işlemi yok. Önceki 22 Aralık kaydı ilk paketin tarihsel durumudur.** Kurum/yıl kapsamında `StudentYearIdentity`, `ResultStudentLink` ve immutable olay geçmişi uygulandı. Açık kaldırma eski snapshot ID fallback'ini keser. Ortak otorite YKS/LGS portal, hesap, geçmiş/gelişim, yönetici raporu ve eski 16 karakterli kod yoluna bağlandı; düzeltme akademik birleştirme/sıralamadan sonra metadata kopyasına uygulanır. Eşleştirme UI, sürüm/idempotency, kaynak dry-run/toplu onay, kurumun kendi hesabıyla bağlantı/kod/PDF kartı/XLSX işlemleri var. Gerçek 41 bağlantı HTTP + 12 PostgreSQL/API/Web tarayıcı görünümü, 62 LGS HTTP, 11 kota HTTP, 39 öğretmen/davet HTTP geçti. Bunlar tüm sürüm kabulü değildir.

Yeni eklemeli migration sayısı dört (toplam 61); yalnız `ks-v211-links` adlı tmpfs PG18, 127.0.0.1:55438 üzerindeki sabit sentetik DSN'ye uygulandı. Mevcut 57 SQL değiştirilmedi. TEACHER varsayılan olarak yönetim uçlarına giremez; ayrı sınıf/şube/yıl ve öğrenci/sonuç/PDF izinleri DB'de denetlenir. Süreli, e-posta bağlı, tek kullanımlık davet ve iptal/izin geçmişi var; Google öğretmen girişi ayrıca kapalıdır. Personel UI'nin son tarayıcı/build kabulü açık.

LGS çalışma alanı artık DB'de cevap içermeyen türetilmiş indeks kullanır; sıcak sorgu en çok 25 öğrenci metadata satırı döndürür. Soğuk ilk hazırlık mevcut toplu hesaplama motorunu kullanır, sınırlı lease alır; karşılaştırma kapsamı/kaynak/kimlik değişiklikleri indeksi geçersizleştirir. 31 kayıt 25+6 SQL/HTTP ve özgün puan/sıra eşitliğiyle geçti. 1.000 karne için dört 250 ZIP seçimi eklendi; gerçek 1.000 karne kabulü henüz yapılmadı. Kurum başına bir ve ortak iki ağır iş sınırı ayrı süreçlerde dört kontrolde geçti.

Yeni yük yöntemi ayrı istemci süreci, 1.000 ayrı hesap/oturum, 10 sentetik okul, gerçek DB rate limitleri ve pool=3 kullanır. Bağımsız 100/500/1.000 istek tamamen 200; tek NAT100 için 90x200/10x429. p95 yaklaşık 1.132/3.044/7.185 ms, API tepe RSS 250/307/360 MiB; 1.000'de event loop azami 2.273 ms. Yerel sonuçtur; ağır işlerle birlikte kabul ve hosting kalibrasyonu açık. Kanıtlar `test-results/v211-continuation/`; token/kodlar yalnız bellekte, ekran görüntüsünde kodlar maskeli. Başarısız keşif koşuları saklıdır. Güncel tam regresyon çalışıyor; önceki 727 testi korumak zorunlu.

Sırada: roster/yıl/hesap ilişkisini yeni otoriteye bağlama, beklenen katılımcı, erişim yaşam döngüsü UI, çoklu seçim/favori/rapor çalışma alanı, kalan ağır işlem matrisi ve final kabul. Son değişiklikleri okuyup devam edin; önceki ilk paketin açık işler listesini güncel uygulanmış işleri yok sayarak yeniden uygulamayın.

## 22 Aralık 2026 — v2.1.1 geliştirmesi, tam sürüm tamamlanmadı

Başlangıç HEAD `27f9588`, ağaç temizdi. Paketler kullanıcı isteğiyle 2.1.1 geliştirme sürümünde; **35 aşamalı talep tamamlanmadı, yayın adayı değildir**. [Gerçek sonuçlar](docs/v211-results.md), [aşama/açık işler](docs/v211-progress.md), [işletim/ca6cfe0 uzlaştırması](docs/v211-operations.md). YKS akademik durum/kimlik eşleştirmesi ayrıldı; isteğe bağlı kimlik/portal aşamasına savepoint eklendi. Eksik/geçersiz/çelişkili kimlikte yetkili karne alınır, otomatik öğrenci erişimi açılmaz. Bağlama/ayırma için immutable snapshot'tan bağımsız yıl/kurum ilişki modeli henüz yapılmadı; bunu sonraki öncelik sayın.

Sonuç tablosu sayfalama/arama, iki ondalık puan, kapsamı doğru uyarı ve masaüstü üç sütun kaydırma eklendi. Retained-static gerçek dinamik route'ları kabul eder; traversal/encoding/hash/symlink kapıları korunur. Yayın NPROC tanısı/rezerv kapısı eklendi; saha kalibrasyonu yok. 727/727 Node, 118 mevcut + 41 yeni gerçek izole DB HTTP, 42 yayın/rollback + 3 DB kapısı, 12 tarayıcı görünümü (sonuç verisi stub, auth gerçek), API/Web production build başarılı. 57 migration/schema/bağımlılıklar aynı. Tek öğrenci/IP yükünde 100 isteğin 90'ı 200, 10'u 429; güvenli durdu, 500/1000 çalışmadı, kapasite garantisi değil. Commit/push/deploy/canlı DB/BurakWeb işlemi yok. Yeni öğretmen/davet/yıl geçişi/toplu paket/1000 karne akışları açık; mevcut 250 ZIP sınırı kaldırılmadı. Yeni testler tokenları yalnız bellekte tutar; eski v210 HTTP sürücüsünün kendi sabit kanıt/fixture dosyalarını yeniden ürettiği raporda belirtilir.

## 21 Aralık 2026 — bütünleşik v2.1.0 hedefi, yerel kabul ve açık kapsam

[Sonuç raporu](docs/v210-release-results.md) 23 aşamayı ayrı statülerle listeler. TC/telefon minimizasyonu, kurum+tam numara+normalize tam ad eşleştirmesi, gizlilik başvuru merkezi ve 10 hukuki taslak, TYT/AYT PDF/ZIP ve açık TYT kaynak sayfalaması, 25'lik yönetim listesi/isteğe bağlı soru detayı, katalog tarih filtresi, sentetik demo ve yalnız ana sayfa kilidi eklendi. Mevcut SEO/25 URL, motorlar, auth/MFA/CSRF/araç yetkileri ve animasyonlar korundu. Son 712/712 test, API/Web build, 25+8 HTTP grubu, 48+16 görünüm ve 45 yayın/rollback testi; gerçek DB ve hosting kabulü değildir.

Paket sürümü **2.0.2** bırakıldı. Genel lise değerlendirmesi, YKS öğrenci hesabı tarihçe/grant modeli, YDT/özel rapor ve tüm UX kabulleri açık. Google OAuth kaynakta zaten preparation-only/kapalı; çalışır diye sunulmamalı. KVKK/Aiven/saklama/VERBİS, gerçek sağlayıcı/hosting ve Search Console kabulleri insan/harici doğrulama ister. Yeni bağımlılık/migration yok; 54 migration, şema ve korunan 36 dosya eşit. Eski TC/telefon/öğrenci verisi silinmedi. Commit/push/deploy/canlı DB/BurakWeb işlemi yapılmadı; [uygulanmamış yayın planı](docs/v210-release-cpanel.md). Önceki kayıtlar aşağıda tarihseldir.

## 18 Aralık 2026 — v2.0.2 PDF güvenlik düzeltmesi

Kullanıcı PDF güvenlik yerel sonuçlarını kabul etti; commit öncesi çıkış toast'ı aynı sürüme eklendi. `LogoutToast` body portalı ve CSS Module ile navbarı kaydırmayan sağ üst yeşil onay bildirimi sunar; 3,66 saniyede kapanır. Sadece eski bildirim ayrıldı, diğer ana sayfa effect'leri/arka plan/yıldız/campus kodu ve kabul edilen PDF güvenliği değişmedi. 8 ekran/tema senaryosu, başarısız/başarılı gerçek yerel logout, iptal edilmiş oturum, yeniden giriş UI'si ve Web CSRF/origin denetimleri geçti. Sonuçlar v202 raporundadır; commit/push/deploy onayı yoktur.

Kullanıcı v2.0.1 canlı Passenger/LiteSpeed ortamında statik PDF dosyalarının middleware'i atladığını bildirdi. Altı dosya `apps/web/server-assets/pdf-tools` altına byte eşitliğiyle taşındı; eski `/araclar/...` URL'lerinde Node rotası her istekte gerçek API yetkisi doğrular. Hesap/kurum ve portal çerezleri/izinleri korunur. API erişimsizliği/yönlendirmesi/bozuk yanıtı erişimi açmaz. Quick Publish eski kopyaları yedekleyip kaldırır; hosting bloğu kaynak/yedek erişimini kapatır ve HTTPS/Passenger kuralları korunur. [Rapor](docs/v202-release-report.md), [yayın talimatı](docs/v202-cpanel-release.md), [dosya listesi](docs/v202-commit-files.txt). 54 migration, schema, motorlar, animasyonlar ve SEO değişmedi. Canlıda yalnız anonim sitemap okundu: v201 betiğinin aynı parser'ıyla 1343 URL; önceki sıfır sayımı yeniden üretilemedi, betik değiştirilmedi. Commit/push/deploy/canlı DB bağlantısı yapılmadı; ayrı yayın onayı gerekir. Eski işletim notları aşağıda tarihseldir.

## 18 Aralık 2026 — v2.0.1 ara sürüm hazırlığı

Kullanıcı 1,2,8–12 yerel kabulünü onayladı; bunların v2.0.1 ara sürüm olarak hazırlanmasını istedi. Commit, push ve canlı yayın hâlâ yasak; rapordan sonra onay beklenir. Yeni migration yok, 54 dosya korunur. Paket sürümleri 2.0.1'e hazırlandı. [Ara sürüm raporu](docs/v201-release-report.md), [işletim talimatı](docs/v201-cpanel-release.md), [kalan v2.1.0 işleri](docs/v210-progress.md). Gerçek API nodevenv üzerinde Prisma Client üretimi gerekliliği korunur; Quick Publish otomatik generate/migration yapmaz. outputs, test-results, gerçek oturum/token ve öğrenci kaynakları commit kapsamı dışıdır.

# Kurumsal Sınav — Proje hafızası

Güncel çalışma **v1.7.5**, 12 Aralık 2026. Başlangıç HEAD `337639d0bae02953f81b186fe9e8fdbfb6f3706d`; kullanıcı v1.7.4 canlı yayınının başarılı olduğunu bildirdi. [Teslim ve güncel kabul](docs/v175-release-report.md), [rota/panel/araç envanteri](docs/v175-work-plan.md). Ortak `design-system.css/tsx`, semantik ActionButton ve gerçek alanlarına bağlı switchler; kurum ekranı bağımsız bölüm kayıtlarına, asistan koç yüzeyine geçti. 12 Aralık 2026 kullanıcı onayıyla v1.7.5 commit/push kapsamına alındı. Güncel Aiven yedeği ayrı ağsız PG18 restore ve pg_amcheck ile doğrulandı; bağlantı/CA/canlı DB ayarları korundu, Neon silinmedi. Hosting yayını uygulanmadı. Yeni migration/npm bağımlılığı yok, 48 zinciri korunur. [cPanel komutları](docs/v175-cpanel-release.md).

v1.7.5 public cache: delivery/fill kilitleri tam sahiplik kaydıyla atomik hard link olarak yayınlanır; Linux Python3 fcntl ile sıralı ölü sahip kurtarma ve boot/start kimliği PID yeniden kullanımını kapsar. Canlı sahip, writer.lock ve belirsiz kilit kırılmaz. Kapanan HTTP yanıtı kilidi beklemişse devraldığı kilidi bırakır; HIT/MISS bağlantı kopması testlidir. Quick Deploy Linux /proc + Python3 fcntl kapısı içerir. Eski işletim belgesindeki delivery kilidinin asla otomatik kurtarılmadığı kural v1.7.4 içindir.

v1.7.5 kalıcı ekler: Kurum UI **PATCH** kullanır; şifre oluşturma etkinleştirmez, aktiflik ayrı kaydedilir. Yalnız değişen izin anahtarları gönderilir ve mevcut kurum hesap yönetim kilidinde güncel JSON ile birleştirilir; eski PUT uyumluluğu korunur. Şifreler yalnız geçici React state ve TLS istek gövdesindedir. Konum yalnız `/sonuclar` öğrenci numarası girişinde, iki aşamalı bilgilendirme/izinle doğrudan BigDataCloud tarayıcı API'sine gider; IP tahmini ve belirsiz ilçeler otomatik seçilmez, koordinat uygulama API/DB/log/depolamasına gitmez. CSP yalnız gereken servis origin'ini ekler; Geolocation Permissions-Policy yalnız `/sonuclar` için self. Konum servisi testte simüle edilir; gerçek cihaz konumuyla kabul ayrıca gerekir. Yardım kontrolleri eklenince `node scripts/help-inventory.cjs` çalıştırılmalı; kimlikler korunur.

Aşağıdaki v1.7.4 ve önceki teslim notları tarihseldir; güncel kabul rakamları v1.7.5 raporundadır.

Güncel yerel çalışma: **v1.7.4**, 10–11 Aralık 2026. Başlangıç `ddaa8bb62326808c11356296aea162cd4bcfeb59`. Kullanıcı v1.7.3 canlı yayınının başarılı olduğunu bildirdi. Kurum portalı/11 izin, özel sınav/FMT, kalıcı hesap tek oturum, gerçek iş listesi, atomik seri kaldırma, dosya istatistiği ve ortak arayüz/karne düzeltmeleri uygulandı. [Tam rapor](docs/v174-release-report.md) · [Kalıcı cPanel işletimi](docs/cpanel-operations.md). **Commit/push/canlı DB/yayın yapılmadı. Dört eklemeli migration ve gerçek üretim backup/restore kabulü gerekir.**

İlk teslim kabulü: 458/458 Node; 54/54 Quick Deploy/kapı ve 39/39 eski manuel yayın testi; 14 yeni kurum HTTP + 14 platform HTTP + 8 SMTP/üyelik grubu; 13 Chromium grubu; yedi karne şablonunda 14 sayfa render. Son üretim build ve yalnız localhost verify-release geçti. Gerçek hosting/Neon/restore/harici SMTP/fiziksel telefon klavyesi test edilmedi.

11 Aralık kurum giriş kimliği eki: güncel 461/461 Node, 12/12 ilgili birim testi, 14/14 mevcut kurum HTTP + 5/5 yeni hesap HTTP grubu ve 4/4 hedefli Chromium grubu geçti. İletişim e-postası migration’ıyla zincir 48 oldu. İlk teslimin diğer tarayıcı/PDF/benchmark sonuçları bu dar ek için yeniden çalıştırılmadı.

11 Aralık Neon eki: [ayrıntılı rapor](docs/v174-neon-report.md), [20 akış/120 ölçüm](docs/v174-neon-measurements.md), [statik sorgu envanteri](docs/v174-neon-query-inventory.tsv). Aynı sentetik veriyle Prisma sonuç baytı tahmini %84,51 azaldı; gerçek Neon egress ölçülmedi. Güncel Node 467/467; PG18'de 14 kurum HTTP grubu, cache/kesinti/yarış ve PDF/XLSX eşdeğerliği; 80 tablo/48 migration sentetik restore. Yeni optimizasyon migration/bağımlılık getirmez. Üretim dump'ı veya ücretsiz sağlayıcıya geçiş yapılmadı; ayrıca açık onay gerekir.

## v1.7.4 kalıcı kurallar

- Public cache yalnız anonim allowlist GET/HEAD: `STORAGE_DIR/public-cache-v174/<DB-namespace>` 0700/0600, 120 sn TTL (gate 15 sn), atomik dosya ve writer/delivery bariyeri. Auth/Cookie/kurum/öğrenci özel veri cache dışı. Korumalı her istek DB geçerliliği kontrol eder. Zorla ölen işçinin writer/delivery kilidi otomatik kırılmaz; API’ler durmuşken ölü PID ve işlem sonu doğrulanarak kurtarılır. STORAGE_DIR deploy/rollback’te korunur.

- Kalıcı oturumlar kullanıcı başına; SUPER_ADMIN sistem genelinde tek. `issueSession` DB advisory kilidi + transaction kullanır. TEMPORARY, hesapsız portal ve bağımlı temsil oturumları ayrı erişim modelindedir. Korumalı API DB geçerliliğini önbelleksiz denetler; eski oturum `SESSION_REPLACED` alır.
- SCHOOL_ADMIN kurum ID kapsamı `AND:[{id:schoolId}]` biçimindedir; `{id:istenen,...scope}` istenen ID'yi ezmemelidir. Kurum JSON/çıktılarında T.C./kimlik hash/ham TXT gizlidir; `hideIdentity=false` aşamaz.
- Kurum şifre alt sınırı 8, SUPER_ADMIN 15, diğer normal hesaplar 6; 128 üst sınır/scrypt/MFA korunur. Kurum giriş kimliği `kurumadi@kurumsalsinav.com`; Türkçe transliterasyon/benzersiz öneri, sabit suffix ve adminin düzenlediği yerel kısım vardır. İletişim e-postası ayrı `School.contactEmail` alanındadır. Admin en fazla 25 seçili hesapsız kurumu şifresiz/pasif hazırlayabilir; otomatik migration backfill yoktur. Mevcut aktif giriş adresi/parola açık yönetici işlemi olmadan değişmez; ilk şifre değişimi zorunludur.
- Özel sınavlar `OpticalKey.schoolId`; özel FMT `ownerSchoolId` ile sınırlı. Kurum FMT genel `active=false` kalır; `institutionEnabled` kurum kullanılabilirliğidir. Genel kataloğa yazma izni yoktur.
- İstatistik yalnız `STORAGE_DIR/settings/home-statistics.json`: taslak/yayın, atomik rename/fsync, wx kilidi/revision; public okuma 0 SQL, admin auth DB'dir. Deploy/rollback storage'a dokunmamalıdır. Uydurma başlangıç sayısı eklenmez.
- 48 migration/Client salt okunur kapısı atlanmaz. `prepare-v174-database.cjs` ayrı onaylanmış backup/restore sonrası bakım komutudur; Quick Publish bunu otomatik çalıştırmaz.
- Kullanıcının başarılı yayın yöntemi: onaylı push → API/Web STOP → yalnız ilgili kalmış lsnode kontrol/temizleme → pull → ayrı DB hazırlığı gerekiyorsa açık bakım → Quick Publish → START → verify. Dosya aktarılmışken STOP kaynaklı 404 için yeniden build başlatmayın. Genel Node kill kullanmayın.
- `docs/v149-page-stage.patch` başlangıçtan kalma kullanıcı dosyasıdır; sürüm manifesti/stage dışında kalır. Test fixture/SMTP/token kanıtları `test-results/` altında ignored kalır.

Aşağıdaki v1.7.3/v1.7.2 notları tarihseldir; çelişki halinde üstteki güncel kurallar geçerlidir.

## Kalıcı canlı ortam — kullanıcının v1.7.2 yayın bildirimi

- cPanel / Metis, Passenger, Node.js 22; repo `burakozcam/toucheresmi.com`, dal `main`.
- Kaynak `/home/kurums22/github-deploy`; API `/home/kurums22/api`; Web `/home/kurums22/web`.
- Node: `/home/kurums22/nodevenv/api/22/bin/node` ve `/home/kurums22/nodevenv/web/22/bin/node`.
- Adresler `https://api.kurumsalsinav.com` ve `https://kurumsalsinav.com`; PostgreSQL/Prisma. DB’nin halen Neon’da olduğu bu çalışmada teyit edilmedi.
- Ortam cPanel Setup Node.js App üzerinden; canlı API `.env` dosyası yok. cPanel değişkenleri normal terminale otomatik gelmez. `.env` aramak/yazmak yayın ön koşulu değildir. Storage mevcut; gerçek yapılandırma cPanel’de korunmalı.
- Kullanıcının v1.7.2 yayın commit’i `63492714bdbc17b9e909e83d3f2fa9505e8aa682`; 44 migration doğrulanmış. Önceki yayının `verify-release` başarılı çıktısı kaydedilmemiş.
- Önceki API/Web/nodevenv/storage yedeği `/home/kurums22/release-backups/pre-v172-20261208-233245`. **DB yedeği alınamamış; pg_dump/pg_restore yok; restore provası yapılmamış.** Bu eksiklik yeni uygulama yedeğiyle kapanmaz. Sırları hafızaya/loga/Git’e yazmayın.

## v1.7.3 devam ve yayın kuralları

- Portal/numara oturumları genel hesap JWT’sinden farklıdır. Araç erişimi `/api/student-portal/tools/authorize` üzerinden mevcut portal kapsamıyla doğrulanır. `ks-tool-kind` yalnız hangi doğrulayıcının kullanılacağını seçer; tek başına yetki vermez. `requireAuth` genel endpoint’lerde portal token kabul etmez.
- Normal hesap şifresi 6–128; SUPER_ADMIN/SCHOOL_ADMIN 15–128. `apps/api/lib/password-policy.ts` ortak kural/gösterge; güçlü eski `newPasswordSchema` korunur, normal giriş akışları `normalPasswordSchema` kullanır. Rol yazım transaction’ında da kontrol edilir; geçmiş şifreleri değiştirmeyin.
- Asistan yerel kural motorudur, ücretli LLM çağrısı yok. 30/dakika IP+yol limiter, 500 karakter, son beş sonuç ve 12 mesaj korunur. İstemci isteği 20 saniye; iptal sunucu DB işinin iptali sayılmaz. Tek scroll/820 px, FMT action-spinner “Düşünüyor…”, shared logo/demo. Eski `.student-panel-v158 .assistant-form` önemli marj kuralına dikkat edin.
- İleti tercihleri mevcut AuditLog’daki `EMAIL_MARKETING_PREFERENCE` iş geçmişiyle saklanır; bu aksiyon retention dışında kalmalı. Varsayılan izin yoktur; opt-in yetişkin beyanıyla. İmzalı çıkış bağlantısı URL fragment’indedir. Marketing gönderim kategorisi hukuki/İYS hazırlığına kadar kodda kapalı; işlemsel mail etkilenmez. Yeni migration/bağımlılık yok.
- Ortak e-posta şablonu CID tek logo, HTML+text. “Company logo” kaynağı ve Outlook spam nedeni ham gerçek mail/header olmadan kanıtlanmadı. DNS SPF/DKIM ve DMARC p=none var; kayıt değişikliği yapılmadı. Tam hukuki aydınlatma/işletme kimliği ve çocuk/yasal temsilci süreçleri sahibi tarafından tamamlanmalı.
- Sunucuda siteyi durdurmadan 3 komut: `cd /home/kurums22/github-deploy`, `git pull --ff-only`, `/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs`. Gerekirse DATABASE_URL’yi gizli etkileşimli girişle ister; diske yazmaz. Main temizliği, disk/Node/lock/DB kapısı, staging build, API/Web dosya yedeği, restart ve JS/CSS/commit/health doğrulaması dahildir.
- Quick Deploy `.env`/storage/nodevenv’yi değiştirmez; migration/generate/install/seed/reset otomatik yapmaz. Uygulama yedekleri özel `release-backups/quick-*`; son kayıt `latest-quick.json`. Geri dönüş `quick-publish.cjs rollback`, iki uygulamayı birlikte geri yükler; DB veya kullanıcı dosyalarını restore/silmez. Sıfır kesinti/atomik release garantisi yok.
- Yerel 449 Node regresyonu ve 54 yayın testi; 8 üyelik/SMTP/MFA + 14 platform/kurum + 6 yeni HTTP grubu geçti. API/Web build, Prisma/44 checksum, yerel release doğrulaması geçti. Son tarayıcı kanıtı `test-results/v173/browser.json`, e-posta HTML görünüm kanıtı `mail-browser.json`; bunlar canlı, gerçek Google CAPTCHA, Gmail/Outlook veya telefon klavyesi kanıtı değildir.
- Bu hesapta kurulu Playwright: `/home/burak/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright`; yeni browser betiği `KS_PLAYWRIGHT_MODULE` alır. Node 22.23.5. İzole test DB yalnız `tests/e2e/stabilization-env.cjs` sözleşmesindeki localhost’tur; canlı bağlantıyı testlere vermeyin.
- Başlangıçtaki `docs/v149-page-stage.patch` ayrı kullanıcı dosyasıdır; uygulamayın/silmeyin ve bu release’e otomatik eklemeyin.

Güncel yerel çalışma: **v1.7.2**, 8 Aralık 2026. Asistanın metin/API/yetki altyapısı korunarak karşılama, mesaj alanı, kopyalama/durdurma ve ortak ana sayfa tanıtımı yenilendi. Kabul edilen stabilizasyon `56b65a1` commit'inde. [Teslim raporu](docs/v172-release-report.md) ve [yayın/geri dönüş hazırlığı](docs/v172-live-readiness.md). Canlı yayın, push ve canlı DB işlemi yapılmadı; CAPTCHA takip kodu açık. Aşağıdaki eski sürüm notları tarihseldir.

Son güncelleme: 23 Kasım 2026 · v1.4.2 yerel çalışma · **READY FOR STAGING**, üretim yayını yapılmadı. Son rapor: `docs/v142-release-report.md`; dağıtım kontrolü: `DEPLOYMENT.md` v1.4.2 bölümü. 1. maddedeki işaretli renk alanı referanssız olduğundan KISMEN; v1.4.1 bağımlılık uyarıları ve canlı ortam kabulü açıktır. Bu dosya sır içermez. Yeni oturumda önce bu dosyayı, `git status` çıktısını ve son sürüm raporunu okuyun.

## Amaç ve mimari

Ticari eğitim/sınav platformu: yayınevi cevap anahtarları ve kazanımları, kurum/bayi yönetimi, TXT/FMT optik okuma, sınav değerlendirme, öğrenci/veli erişimi, karne/PDF ve Excel raporları. Kurumsal lacivert/mavi tasarım ve mevcut puanlama kuralları korunur.

npm workspaces: `apps/web` Next.js App Router/React/TypeScript; `apps/api` Express/TypeScript; PostgreSQL/Prisma. Web istemcileri `/api` REST uçlarını kullanır. Genel tarayıcı araçları dosyaları cihazda işler; yetkili panelin TXT/sonuç akışı API ve özel depoda kalıcıdır. Bu iki akışı birbirine karıştırmayın.

## Teknolojiler ve çalıştırma

- Next.js 15, React 19, Express 5, Prisma 6, Zod, SheetJS, PDFKit, Sharp, yerel Tesseract WASM/OCR.
- JWT HS256 + DB oturumu; yeni parolalar scrypt, eski bcrypt uyumluluğu; TOTP, şifreli MFA sırrı, tek kullanımlık kurtarma, güvenilir cihaz.
- Testler: `node:test`/tsx, gerçek localhost PostgreSQL/HTTP, Python Playwright/Chromium, PDF.js/Poppler.
- Kurulum sözleşmesi Node >=20.9; önerilen Node 22. v1.3.3 bu ortamda Node 24.22.1 ile doğrulandı. Eski oturumun Node 18.19.1 sürümü desteklenmez; Sharp testleri bu sürümde başarısız olur. v1.3.8 son kabulü Node 22.23.5 ile yapıldı.
- Bu oturumdaki hedef Node 22 dizini: `/home/burak/.nvm/versions/node/v22.23.5/bin`. Cache runtime dizini artık Node 24 içerebilir; önce `node -v` doğrulayın. Gerektiğinde PATH başına ekleyin; uygulama koduna makineye özgü yol sabitlemeyin.
- Temel komutlar: `npm test`, `npm run test:report`, `npm run build`, `npm run db:generate`; `prisma validate --schema apps/api/prisma/schema.prisma`.
- `.env`, API `.env`, Web `.env.local` ve hosting ortamı desteklenir. Sırları okumadan/yazdırmadan mevcut örnek değişken adlarını `.env.example` üzerinden inceleyin. `NEXT_PUBLIC_*` değişkenlerine sır koymayın.

## Modüller ve gerçek roller

Prisma Role enum: **SUPER_ADMIN, DEALER, SCHOOL_ADMIN, STUDENT, PARENT**. Ayrı PUBLISHER veya REGION rolü/paneli yoktur. Yayınevi bir katalog/içerik nesnesidir; bölge yayınevi/il/ilçe bazlı bayi yetki kuralıdır. Yeni rol varmış gibi yetki genişletmeyin.

- Yönetici: kullanıcı/bayi, içerik, sınav/anahtar/FMT, log ve Sistem Merkezi; TOTP zorunlu; kritik bayi/temsil işlemlerinde son 5 dakika MFA gerekir.
- Bayi ve çalışanları: aynı bayi sahipliği altında kurumlar; yedi işlem izni, bölge kuralları ve Türkiye gününe göre öğrenci kotası. Varsayılan yetkiler açık, bölge serbest, kota sınırsızdır.
- Kurum yöneticisi: kendi kurumunun eski `/api/exams` akışı; bayi optik/yönetici uçlarına erişmez. Aktif kuruma bağlı olmalıdır. Bu sürümde yeni kurum optik paneli eklenmedi.
- Öğrenci/veli: açıkça verilmiş öğrenci sonuç bağlantıları; aktif kurum, yayımlanmış/güncel/silinmemiş sonuç şartı. Öğrenci tek kimlik; veli birden fazla çocuk bağlantısı kullanabilir.
- Misafir: kişisel erişim koduyla sonuç; herkese açık kurum/sınıf dizini yoktur.
- Paylaşım/davet, TXT arşivi, sınav takvimi, cevap anahtarı arşivi, PDF araçları, blog, başvuru ve iletişim, denetim/Test Merkezi ayrı modüllerdir.

## Veritabanı ve özel depolama

`apps/api/prisma/schema.prisma` kaynak otoritesidir. Ana ilişkiler: Dealer → School → Exam/OpticalResult; Publisher → PublishedAnswerKey → OpticalKey/AnswerKeyFile; FmtTemplate; User → AuthSession/TrustedDevice/StudentResultAccess; FmtShare; OpticalTxtFile; DealerRegion/DealerDailyUsage/DealerQuotaStudent/DealerActivity; AuditLog/SystemEvent/Analytics*/SecurityRateBucket.

Sonuçlarda snapshot JSON, anahtar fingerprint'i, kaynak/sonraki revizyon ilişkisi, yayın durumu ve soft delete bulunur. Kimlikler şifrelenir/hashlenir. Bayi kurum sahipliği ve parola değişikliği iptali v1.3.2 DB trigger'larıyla da korunur. Mevcut puan katsayılarını, yanlış götürme, iptal/herkese doğru ve eksik oturum davranışını onaysız değiştirmeyin.

TXT dosyaları `STORAGE_DIR` altındaki özel, şifreli arşivdedir. Kök `.env`, `storage/`, gerçek kullanıcı belgeleri ve `test-results/` dağıtım/Git içeriği değildir. JWT/TXT/MFA anahtarlarını değiştirmek eski şifreli kayıtların erişimini etkileyebilir; koruyun.

## Hosting ve deployment

Mevcut plan/kurulum: Veridyen cPanel + Passenger, Neon PostgreSQL, ayrı Next Web/API ve özel dosya deposu; gerçek hesap yapılandırması bu çalışmada doğrulanmadı. Sağlayıcı/depo adı değiştirilmez. `apps/api/passenger.cjs` giriş sözleşmesi korunur; derlenmiş API font/lib/şablon varlıklarını içermelidir.

Üretimde HTTPS API URL'si Web build öncesi gerekir. `RATE_LIMIT_STORE=database`, ayrı MFA anahtarı, CAPTCHA ve doğrulanmış Origin/proxy ayarları mevcut sözleşmedir. `DIRECT_URL` Prisma tarafından otomatik okunmaz. Worker başına ağır iş koruması vardır; dağıtık kuyruk değildir. Ayrıntı: `docs/infrastructure-roadmap.md` ve son sürüm raporları.

**Canlı deploy, migration, seed/reset, veri silme, Git push bu çalışmada yapılmadı.** v1.3.3 yeni migration/bağımlılık gerektirmez. v1.3.2'den eski kurulumda bekleyen migration ve eski kişisel kod indeksi adımları hâlâ geçerlidir; `docs/v132-release-report.md` okunmalıdır.

## v1.3.3 teknik kararları

- Temsil oturumu ana yöneticinin rol/MFA kanıtı ve güvenilir cihazının geçerliliğini de doğrular; cihaz iptali iki oturumu da kapatır.
- Aktif kuruma bağlı olmayan SCHOOL_ADMIN oturumu reddedilir. Sınav oluştururken istenen kurum ve yetki kapsamı Prisma AND ile birleşir; başka kurum isteği sessizce kendi kurumuna çevrilmez.
- Sıralama indeksleri öğrenci/sınıf/kurum/il/ilçe/genel gruplarıyla kurulur. Rekabet sırası, null puan katılımı, anahtar fingerprint'i ve `1e-8` toleransı korunur. Diğer kurumların ham öğrencileri istemciye çıkmaz.
- PDF/Excel sonuç erişimleri Map indekslidir. PDF kart sayfaları öğrenci tamamlanınca flush edilir; öğrenci içi sayfa numarası korunur. Son çıktı hâlâ Buffer'dır, uçtan uca streaming yoktur.
- Excel sınırları: 10 MB giriş, ZIP girdisi 20 MB/toplam 40 MB açılma, sayfa başına başlık dahil 10.001 satır ve 256 sütun, en fazla 64 sayfa ve toplam 2 milyon dikdörtgen hücre alanı. Bir ek satır sentinel olarak okunur; aşımda kısmi veri döndürülmez. Şablon sütun/anlamları değişmez.
- Analitik hem Web hem API'de sabit public yol listesi kullanır; listelerin eşitliği test edilir.
- v1.3.3 sürümü paketler, favicon/OG, footer, statik önizleme ve Sistem Merkezi/Test Merkezi raporunda tutarlıdır. Eski `/release-candidate` adresi yer imleri için çalışır; görünür aday etiketi yoktur.

## Sürüm geçmişi ve kanıtlar

- v1.2.5–v1.2.9: Özdebir ayrı oturumlar/merge, puan profilleri, paylaşım/parola, pano/Excel, yerel OCR ve gerçek anonim kaynak kabulü.
- v1.3.0: A4 kartlar, 1/2 sayfa, tam kazanım metinleri ve genel katılım seçenekleri.
- v1.3.1: öğrenci odaklı ziyaretçi tasarımı.
- v1.3.2: bayi sahipliği/politika/kota, oturum/TOTP/temsil, özel sonuç kodu ve güvenlik migration'ı.
- v1.3.3: mevcut sistemi sağlamlaştırma; ayrıntı `docs/v133-release-report.md`, geçmiş `CHANGELOG.md`.
- v1.3.3: 238 regresyon; gerçek HTTP/PostgreSQL 22 mevcut + 7 ek grup; gerçek Web/API 9 mevcut + 6 ek ekran/tema grubu; API/Web build, Prisma validate/generate ve temiz yerel DB migration zinciri başarılı.
- Sentetik mikrobenchmark: 100.000 toplam / 1.000 kurum öğrencisi sıralaması yaklaşık 225 ms. Gerçek kapasite garantisi değildir. Toplu PDF: 150 öğrenci/300 sayfa, en çok 2 tampon sayfa; çıktı Buffer/font belleği devam eder. Ölçümler rapordadır.
- Kanıtlar `test-results/v133/`, önceki betiklerin güncel çıktıları `test-results/v132/`; bunlar sahte hesap token'ları/QR içerebilir, Git'e eklenmez. PDF görsel QA yerel yapıldı. Depodaki eski PDF klasörleri başlangıçta untracked idi; kullanıcı belgelerini silmeyin.

## Bilinen sınırlar ve sonraki işler

- Bu çalışmada güncel `npm audit` tamamlanamadı: ağ erişimi yoktu; ayrı deneme dependency metadata dış aktarımı nedeniyle otomatik onay denetimince reddedildi. v1.3.2'nin eski temiz sonucu güncel güvenlik kanıtı değildir. İzin sonrası resmî npm audit gerekir.
- Yüz binlerce öğrenci için motor/sorgu/HTTP uçtan uca yük testi yok. `examView` aynı sınavın güncel snapshot'larını belleğe alır; öğrenci merge/yeniden değerlendirme JSON işlemleri hâlâ maliyetlidir. Asenkron rapor kuyruğu, normalize sonuç/ölçülü özet indeksleri, iş idempotency ve revizyonlu cache ayrı staging projesidir.
- Ağır iş sınırı worker bazlıdır. Birçok Passenger worker/ortak depo ve havuz limitleri ölçülmeden ölçek artışı yapılmaz.
- SheetJS ayrıştırması/ZIP açılması senkron; sınırlar risk azaltır, CPU izolasyonu sağlamaz. Excel dev dosyası parçalara bölünmelidir. CSV indirme akışlarında kullanıcı metni/formül güvenliği ayrıca korunmalıdır.
- Gerçek Windows, Microsoft Excel uygulaması, canlı Google/SMTP, TLS/proxy/Neon/cPanel ve gerçek yedek geri yükleme testi yapılmadı. Bağımsız pentest değildir.
- Gerçek Limit PDF kabulü ve bazı resmi puan profili/0,001 gösterim farkı tarihsel raporlarda açık: `docs/v126-release-report.md`, `docs/v128-release-report.md`.
- Test Merkezi sourceDigest değişince eski kabul kanıtını kullanmamalıdır. Yeni testleri `tests/run.ts` içine ekleyin; `npm run test:report` kaynakla tutarlı raporu üretir.

## Sonraki oturum kontrol listesi

1. Kullanıcının yeni talebini ve `git status` ile mevcut değişiklikleri okuyun. Kullanıcı değişikliklerini geri almayın.
2. Node sürümünü doğrulayın; production DB adresini test komutlarına vermeyin. Dosya/DB silme ve deployment için açık yetki gerekir.
3. Son rapordaki test komutlarını seçin. API güvenlik betikleri yalnız `127.0.0.1:55442/ks_v132` kabul eder; aynı portta kullanıcı DB'si varsa yeniden kullanmayın.
4. v1.3.3 testleri yerel `ks-v133-test` isimli Docker PostgreSQL 16 geçici konteyneriyle çalıştırıldı. Konteyner ve test sunucuları iş sonunda durduruldu; canlı servisler etkilenmedi. Docker imajını/sistemi değiştirmeyin.
5. Yeni değişiklikleri CHANGELOG ve bu dosyaya, doğrulama sınırlarıyla birlikte yazın; asla sır eklemeyin.

## v1.3.4 deneyim ve iş akışı

- Ayrıntı ve doğrulama sınırları: `docs/v134-release-report.md`; işletim prosedürü `DEPLOYMENT.md`. Yeni DB migration/bağımlılık yok; canlıya işlem yapılmadı.
- Ortak `ExamWorkspace` mevcut Excel/PDF/manuel/toplu bileşenlerini korur. Eski section bağlantıları güvenli sabit bölüm listesiyle açılır. Yeni ayrı rol/uç yoktur.
- Katılım seçenekleri `showGeneralParticipation` ve `showSchoolParticipation`, varsayılan true. Bütün öğrenci karneleri referans üreticiye gider; flags PDF/Excel görünümüne etkir, sonuç verisine etki etmez. Liste PDF'leri eski görünümü korur.
- Yerel TXT önerisi önce arşive yüklenir; dosya nesnesi tekrar kullanımı ve API sahip/checksum transaction kilidi tekrar kaydı önler. Aynı sahip/aynı içerik aktif kayıt ID'sini tekrar alır. Uploader limit/şifreleme/yetki korunur.
- Konum kaynağı `apps/api/lib/turkey-locations.json`, ortak helper `.ts`, kaynak doğrulaması `docs/turkey-locations-source.md`. DB metin kolonları korunur; yeni yazımlar kanonik. `scripts/audit-school-locations.ts` salt okunur; canlıda otomatik normalizasyon/birleştirme yapılmaz. İl/ilçe dinamik sıralamaları bilinen eski ASCII yazımları birleştirir, geçmiş puan değişmez.
- Ana sayfa `home-report.webp` sentetik PDF'den üretilir; yeniden üretim `scripts/generate-home-report.ts` + Poppler/Sharp. Otomatik sınavlar arası kazanım/gelişim motoru yok; tanıtım bunu açıklar. Yeni animasyon paketi yok.
- Yerel kabul için bu oturumda yeni `ks-v134-test` PostgreSQL konteyneri kullanıldı; 55442/ks_v132 adresi eski test yardımcılarının sabit sözleşmesidir. Kullanıcı/önceki DB tekrar kullanılmadı. Son test sayıları sürüm raporu ve Test Merkezi JSON'da tutulur. Üretim Google/cPanel/Neon/backup restore kabulü açık kalır.

- v1.3.4 son yerel kabul: 245/245 regresyon; API/Web build ve Prisma validate/generate; HTTP 22+7+5 ve tarayıcı 9+6 grup, PDF/ZIP içerik kontrolleri. Test Merkezi digest artık yeni işletim betikleri, paket/lock ve anonim hero görselini de kapsar.

- İş bitiminde bu oturuma ait Web/API test servisleri ve `ks-v134-test` konteyneri durduruldu; sentetik DB/dosyalar silinmedi. Önizleme son kontrolde yerel PDF.js ile gerçek canvas olarak doğrulandı (yerleşik PDF eklentisindeki boş görünüm giderildi).

## v1.3.5 katalog ve öğrenci kodları

- Kaynak rapor `docs/v135-release-report.md`. Yeni migration `20261117220000_v135_catalog_student_portal`: nullable publisher iletişim/açıklama ve 6 yeni katalog/öğrenci erişim tablosu. Eski veriye backfill/silme yok. Production'a uygulanmadı.
- TXT kayıt/öğrenci üst sınırı 5.000; dosya 2 MB, satır 4.000 karakter. FMT puanlama ve tüm satırları inceleme korunur. Ayrı eski 500 öğrenci tavanı da güncellendi.
- Publisher transfer ayrı endpoint, önizleme/confirm, stale guard, takvim/isim çakışması, SUPER_ADMIN, transaction. Genel multipart edit bu yolu atlayamaz; içerik/snapshot değişmez. Bayi bölge izinleri yeni yayıneviyle değerlendirilir.
- StudentPortal akademik yıl+kurum+öğrenci no; 24 karakter/192 bit code, DB yalnız HMAC; JWT purpose/version, yenilemede iptal. Manuel doğrulanmış sonuç grant'leri; numara ile otomatik geçmiş eşleme yok. Revizyonlar kimlik özetiyle izlenir. Kurum yöneticisi, bayi kapsamı ve admin; XLSX dışa aktarım kodları yeniler, bir kez verir. Kurum kodları PDF/XLSX olarak tek seferlik alınır.
- Mağaza varsayılan kapalı. Status dışında public API/SSR kapalıyken 404; admin hazırlığı açık. Kategori/marka/ürün, tek kategori/ürün; HTTPS görsel URL. Ödeme/sipariş yok. Import tam doğrulama+actor-bound önizleme token+snapshot digest; Serializable transaction, stale/DB hatasında rollback; SIL silmez.
- Mevcut JSON yayınevi sunum mapper'ı Decimal prototipini kaldırır; mağaza yanıtları mapper'dan önce JSON-native biçime çevrilir, fiyat string kalır. Bu davranışı silmeyin.
- Yeni tests/e2e/v135-http.cjs ve serve harness yalnız 127.0.0.1:55445/ks_v135 kabul eder; bu çalışma için yeni ks-v135-test konteyneri. Eski test DB'lerini veya production'ı bu scriptlere vermeyin. Sentetik seed/token kanıtları test-results/v135 içinde Git dışındadır.
- 251/251 offline test ve 14 gerçek HTTP/DB grup. 5.000 sentetik 10 soruluk TXT: tek-aday FMT ~360 ms, parse ~3,13 saniye; gerçek 90/120 soruluk üretim kapasitesi değildir. Mevcut PDF regresyonları korunur. Yeni kaynak/migration/fixture digest'e dahildir.
- Canlı deployment, production migration, seed/reset, commit/push yapılmadı. Yeni npm bağımlılığı yok; sürüm bump lock dosyasında yalnız root/API/Web manifest alanlarını değiştirir (libvips 1.3.4 bağımlılıkları korunur).

- v1.3.5 son tarayıcı kabulü: 14/14 grup, altı genişlik/tema kombinasyonu, mağaza kapalı/açık, kurum seçimi ve yeni admin ekranları; hareket açık mobilde sonlu oynatma ve yeniden oynatma. Kod PDF A4 çıktısı ayrıca render edilip incelendi.

- İş sonunda bu oturumun 4015 API / 3115 Web test servisleri ve ks-v135-test konteyneri durduruldu. Sentetik DB/dosyalar ve kullanıcı PDF klasörleri silinmedi. Test Merkezi 251/251 ve 14 HTTP + 14 UI kabulünü güncel kaynak özetiyle gösterir.

## v1.3.7 yerel değişiklik ve kabul

- Rapor: `docs/v137-release-report.md`. Başlangıç commit’i `0a85371` v1.3.6; manifestlerdeki eski 1.3.5 alanları root/API/Web/lock ile 1.3.7’ye hizalandı. Production, commit ve push işlemi yok.
- Admin sonuç editörünün kök nedeni audit `summary` düz metinken JSON.parse çağrılmasıydı. `auditSummaryText` sunum katmanında metin/JSON ayrımı yapar. Sonuç okuma `readResultSnapshot` ile nesne/string-JSON’u doğrular; bozuk veri boşlaştırılmaz, 422 döner. Edit revizyonları da metin snapshot yazımıyla aynı Serializable transaction içindedir.
- CPU işleri en fazla iki process-local lazy worker; kullanıcı başına bir ağır HTTP iş, worker heap 256 MB, 30 sn idle kapanma/60 sn iş üst sınırı. Redis/daemon yok, dağıtık kuyruk değil. Worker arızasında ana thread fallback yok. Gerçek lsnode desteği ve toplam hosting RAM/bağlantı sayısı staging kabulü gerektirir.
- `SearchHistory` gün/ifade sayımı, yalnız gerçek submit; hassas ifade filtresi, rate limit, 30 gün, SUPER_ADMIN liste/temizleme. Yeni `QuestionArchive` yalnız temel; tüm booklet API kapalı. Session/version/booklet/source/answer/rights tam eşleşir, boş politika UNDECIDED.
- Member audit mevcut AuditLog üzerinden; CLIENT_NAVIGATION güvenilir sunucu işlemi değildir. Fiziksel audit saklama/temizleme uygulaması eklenmedi: otomatik onay denetimi bu silme adımını reddetti. Mevcut loglar korunuyor.
- Oyun sahibi kullanıcı tarafından `admin@kurumsalsinav.com` olarak belirlendi. Aktif/doğrudan SUPER_ADMIN oturumu server capability kontrolünden geçer; diğer admin/temsil/bayi/ziyaretçi reddedilir. 404 oyunları izin sonrası mount edilir.
- Altın SVG kilidin dönüş/oturma/ışığı `--scene-progress` saatiyle; panel ActionButton paleti yalnız `.dashboard[data-management=true]`. FMT dönüştürücü araçlar sonunda; yeni bayi FMT yönetim yetkisi yok.
- Yeni migration’lar `20261118180000_v137_search_question_archive` ve `20261118183000_v137_archive_index_name`. Yeni boş `ks-v137-test` PostgreSQL 16 konteynerinde 23 migration, son şema diff’i boş. Önceki migration’lar değiştirilmedi.
- Son regresyon 263/263; yeni HTTP 10 grup, önceki HTTP 14 grup; 4.995 HTTP/rollback ve 5.000 worker hesabı. Gerçek Chromium kanıtları `test-results/v137/ui`; seed/token dosyaları paylaşılmaz. Yerel kapasite koşulları ve sınırlamalar raporda; canlı hosting rakamı değildir.
- Özgün canlı merge hatasının dosyası/anahtar-parent sürümü sağlanmadı; kesin canlı kök neden bulunmuş sayılmaz. Yerel Web build http://localhost:4015 içerir; canlı HTTPS adresiyle yeniden build gerekir. Test süreçleri/konteyneri iş sonunda durdurulur; sentetik veriler ve kullanıcının PDF’leri silinmez.

- v1.3.7 son durum: 263/263 kaynakla eşleşen Test Merkezi; 11/11 Chromium grubu, disabled geçiş kontrastı dahil. Web/API yerel servisleri ve yalnız ks-v137-test durduruldu; test verileri silinmedi. Özgün TXT/cPanel ve fiziksel audit saklama kabul sınırları raporda açık.

- v1.3.7 PDF footer ek talebi: `showSiteAddress` varsayılan true. Panel export, public-result PDF ve reader PDF doğrulanmış seçenek alır; tüm öğrenci karneleri referenceReportPdf footer’ında yalnız domain metnini atlar, sayfa numarası kalır. Panel/public/reader mevcut karne ayarlarına checkbox ve web karne önizlemesine aynı flag eklendi. Altı şablon × tekli/toplu PDF regresyonu ve Poppler görsel QA, `tests/v134.test.ts` ve `test-results/v137/pdf-footer`. Migration/üretim işlemi yok.

- Sınava özel logo ek talebi: `ExamReportLogo` okul+anahtar unique kaydı, `20261118193000_v137_exam_report_logo` ek migration (yerelde toplam24; production’a uygulanmadı). Admin/bayi `canEditResult` ile PUT, kendi okulunda canExport ile GET; raster2MB/4MP doğrulama ve1200×240pxPNG normalizasyonu (512KB üstünde640×128 fallback) `report-logo-image.ts`. Metadata zenginleştirme yalnız ilgili okul/sınav logosunu PDF’ye yükler; yeni student-portal PDF akışında da okul/anahtar bağlamı taşınır (public JSON’a eklenmez).
- `ExamReportLogo` panel bileşeni checkbox/file/save/preview; PDF başlığı sabit53pt, customlogo300×31pt alana oranlı sığar. Özel logoda üst platform kilitlenmesi kaldırılır; her sayfanın sağ altında orijinal K+Kurumsal Sınav kalır, .com yok. Pageno altortada; showSiteAddress bağımsız solaltURL. Web karne önizlemesi de panelde bu görseli kullanır.
- Logo HTTP8/8, gerçek bayi UI4/4, öncekiportalHTTP14/14; geniş/dik/kare PDF renderQA ve Node266/266. Kanıt test-results/v137/report-logo. Başka bayi/kurum/sınavın logosu okunup değiştirilemez; snapshotrevizyonları değişmez. Logo motoru lazy import: modül yoksa API boot’u yerine yükleme503 alır.


## v1.3.8 çalışma alanı ve kabul sözleşmesi

- Rapor: `docs/v138-release-report.md`; başlangıç/canlı referans `43330b7`. Root/API/Web/lock sürümleri 1.3.8. Yeni migration yok, mevcut 24 dosya değişmedi. Production/commit/push yok; kullanıcının önceden untracked PDF'leri korunuyor.
- Tema varsayılan light, root head betiği yalnız kayıtlı dark uygular; sistem tercihi kullanılmaz. PDF iframe aynı origin parent'tan tema ve görünür yükseklik alır; modal açılışı araç alanını görünür yapar. CSP gevşetilmedi. PDF.js mevcut yerel 4.10.38, jsPDF 2.5.1/AutoTable 3.8.4 yerel aynı sürümler; Tailwind 3.4.17 statik utility CSS. Lisanslar vendor altında.
- `fmt-share` ve `fmt-download` aynı bileşen. `fmt-display-library.ts` byte/layout/active/publisher/grade/validation eşliğiyle muhafazakâr sunum tekilleştirir; DB referansları değişmez. Aynı FMT adları birleştirme gerekçesi değildir. Yazım yolları advisory lock 1387108 kullanır. Tekli tekrar kontrolü yayınevi/sınıf/kaynak, özgün bayt, yerleşim ve doğrulama bağlamını korur; farklı kapsam/okuyucu/kodlama yeni kaydı engellemez. İndirme ortak helper, paylaşım mevcut bileşen.
- `/deletion-browser`: yetkili okul ID'lerinden DB agregasyonu, 25 kayıt/düzey; snapshot öğrenci dizisi uygulamaya çekilmez. JSON string/bozuk veriyi ayırır. `pg_input_is_valid` nedeniyle PostgreSQL 16+ staging kontrolü gerekir. `/api/shares/browser`: DB filtreleme/sayfalama; eski API ve public tokenlar korunur.
- CPU `readParse` normalde okuyucu+parse tek aktarım; eşleşme eksikse parse alternatif liste sonrasına ertelenir. Çekirdek algoritma değişmedi. `resource-admission.ts`: ortak özel storage/same host altında hard-link tabanlı iki yuva, PID/start-time ile ölü süreç kurtarma; 1 GiB süreç RSS kabul tavanı. `CPU_ACCOUNT_PROC_MEMORY=true` ancak `/proc` UID'nin gerçek CloudLinux hesabını temsil ettiği doğrulanınca açılır; varsayılan kapalı. Host RAM/CPU hesabın kotası sayılmaz. Kalıcı kuyruk/job-resume yok.
- 5.000 satır/TXT, 2 MB, 4.000 karakter korunur. Büyük ayrı oturum karşılaştırması iki dosyanın mevcut sıralı parse/merge akışıdır; tek istekte >5.000 ham satır destekleniyor denmez. 10.000 PDF kontrol kaydı arayüz testidir, gerçek PDF kapasitesi değildir.
- 150 özgün söz/10 kategori; eski 50 kaynaklı ifade `verified-quotes.json` arşivinde. Kayıtlı sıra ilerler, API yok; saat 30 sn güncellenir. Ana sayfa 9 modülü kullanıcı işlevlerine göre sayar, servis/process sayısı değildir; akademik gelişim motoru ve kapalı kitapçık sayılmaz.
- Yeni izole konteyner `ks-v138-test`, eski harness uyumu için localhost 55445/ks_v135. Önceki konteynerler kullanılmadı. Tarayıcı koşucu `v138-browser-acceptance.cjs` kendi 4015 API/3115 Web servislerini açıp kapatır. Kaynak digest yeni web/data ve jsPDF varlıklarını kapsar; v138 acceptance kanıtı yalnız aynı digest'te kullanılabilir.
- Ölçüm ve doğrulamanın son sayıları raporda ve Test Merkezi JSON'dadır. Worker benchmark'ı gerçek 43330b7 havuzuyla aynı çekirdeği karşılaştırır; 24 sonuç hash'i eşliği zorunlu. HTTP sorgu sayıları eşzamanlı normal probe/audit'i de içeren süreç farkıdır. Yerel kapasite hosting taahhüdü değildir.

- v1.3.8 kaynak sınırı aktif CPU işleri içindir. Süreç başına 30 sn idle havuz devam eder; toplam resident worker sayısı global iki sanılmamalı. LVE belleği ve Passenger process sayısı staging kabulünde birlikte ölçülür.
- Son yerel kabul: Node 22.23.5 ile 269/269 regresyon, 24 birebir performans karşılaştırması, güncel HTTP/tarayıcı grupları, 62 ekran/tema kontrast görünümü (0 bulgu), gerçek PDF/XLSX/ZIP ve derlenmiş worker/paket kontrolleri geçti. Ayrıntılar `docs/v138-release-report.md` içinde. Test Merkezi ve derlenmiş kopyası güncel kaynak özetiyle eşleşir. Yalnız `ks-v138-test` durduruldu; sentetik DB ve kullanıcının önceki PDF dosyaları silinmedi. Commit/push/dağıtım ve production DB işlemi yapılmadı.


## v1.3.9 kesinti sonrası durum

- Başlangıç `eee6727`; ayrıntılı denetim/teslim kaydı `docs/v139-release-report.md`, devam noktası `docs/v139-progress.md`. **Yardım sistemi eksiksiz kabul edilmedi; canlıya hazır denmemeli.** Mevcut kullanıcı PDF dosyaları korunur.
- Duyuru modeli/API/yönetim/ana sayfa, açık onaylı idempotent geçmiş importu; zamanlanmış FMT/PDF paylaşımı, kategori bazlı SQL listeler; yalnız ana sayfada karşılama, birleşik PDF merkezi ve 200–380 px menü kaynakta var.
- Yeni migration `20261119210000_v139_announcements_scheduled_shares`: eklemeli duyuru tabloları + nullable FmtShare.startsAt. Yalnız sentetik `ks-v139-test`, 127.0.0.1:55449/ks_v139 üzerinde kullanıldı. Canlıya uygulanmadı; prod migration/seed/reset/db push/migrate dev/deploy yasak talimatı sürer.
- ZIP tek istek/ortak view, değişmez font baytları ve istek kapsamlı özet/öğrenci indeksleri kullanır. Özel diske STORE ZIP, bir PDF tamponu, v138 ortak CPU lease, iptalde temizlik. İlerleme ham ikili çerçeve; terminal boyut doğrulaması olmadan başarı yok. Tarayıcı tamamlanan ZIP'i Blob olarak tutar. Kurum/sonuç/logo için global cache yok.
- Kaydedilmiş 22 sentetik performans örneğinde 6 öğrenci iki sayfa 0,886 → 0,670 sn, 60 → 10 sorgu; 500 öğrenci 80,495 → 38,163 sn, 5.010 → 10 sorgu. Özgün canlı dakikalar süren vaka yeniden üretilemedi. Alt aşamaların tamamı ve kontrollü paralellik henüz ölçülmedi. Gerçek hosting kapasitesi iddiası değildir.
- Kesinti sonrası 278/278 çevrimdışı regresyon (269 eski + 9 yeni), 20 gerçek yerel HTTP grubu, 8 Chromium grubu, Prisma validate, API/Web production build başarılı. Test kaynak digest'i eşleşir. Node 22.23.5, test runner heap 512 MB; uygulamanın RSS/CPU kabul eşikleri azaltılmadı. Çalıştırılmayan eski entegrasyon betikleri başarılı işaretlenmez.
- Yardım motoru lazy yüklenir; sentetik animasyon ve gerçek tur kayıt başlatmaz. 84 dosyada 709 JSX/Link kontrol şablonu envantere kayıtlı, 21 etiket incelemesi bekler. Bu rakam tekil ayrıntılı açıklama tamamlanma sayısı değildir. PDF HTML/JS ve sandbox Sınav Listesi Düzenleyici iç kontrolleri, her koşullu/rol durumunun anlamlı anlatımı ve özel animasyon kabulü eksiktir. Bayi yardımında admin kontrollerinin çıkmaması test edildi.
- Yardım geliştirme kuralı: yeni kullanıcı kontrolünde kararlı yardım hedefi, işleme özel açıklama/önkoşul/uyarı ve ilgili rol/akış güncellenir; `scripts/help-inventory.cjs` açıkça çalıştırılır. Envanter eşleşmesi, içerik kalitesi testinin yerine geçmez.
- Bu oturum commit/push/deploy veya canlı veri işlemi yapmadı. Localhost API ile Web build canlıya kopyalanmaz. Sonraki adım raporun açık kabul maddeleri, özellikle eksiksiz yardım ve tam performans ölçüm matrisidir.


## v1.3.9 ana sayfa denetimi eki

- Tüm gerçek ana sayfa sahneleri v139 kaynaklarıyla denetlendi; ayrıntı `docs/v139-release-report.md` → “Ana Sayfa Tanıtım ve Animasyon Denetimi”. Yanlış otomatik sınavlar arası kazanım anlatımı tek sınav analizine çevrildi; 2.000 kişilik kapasite sayacı kaldırıldı.
- 12 işlevsel alan, 10 ürün sahnesi; kompakt PDF kartı mevcut araç satırındadır. Duyuru 7 gün/geçmiş, paylaşım başlangıç/aktif/bitiş, güvenli yardım akışı tamamlandı. Bu, bütün panel yardımının eksiksiz olduğu anlamına gelmez.
- Altın kilit ve bayrak kaynakları değişmedi. Teknik test/kaynak/kapasite sayıları müşteriye pazarlanmaz. ZIP karne tanıtımı eklenmez. `v139-home.cjs/.py` gerçek Chromium + sentetik public API kullanır, DB gerektirmez.

- Ana sayfa ekinin son kabulü: 27/27 Chromium grubu temiz çıkış, 278/278 regresyon, Web build; 10 sahne/12 işlevsel alan. Görünüm başına 99 kontrast örneği geçti. Manifest gzip +1.202 bayt (%1,02); gerçek hosting performans vaadi değil. Detay ve kanıtlar sürüm raporundadır.


## v1.4.0 — yerel uygulama ve önemli devam kuralları

- Kaynak rapor `docs/v140-release-report.md`; çalışma kaydı yeni kopya yerine `docs/v139-progress.md` içine eklendi. Başlangıçta tracked kullanıcı değişikliği yoktu. Canlı DB/deploy/duyuru/commit/push yok.
- Duyuruların 30 belgeli sürüm/RC kataloğu `sourceEvent` ile idempotent arşivlenir; pasif/silinmiş kayıtlar ve doğrulanmamış tarih korunur. Yeni release1.4.0 yalnız ayrı admin onayıyla yayımlanır.
- Rehber canlı kayıt etiketini okumaz; kaynak metadata ID/varyantına göre tekilleştirir. Envanter etiketi sıfır boş olabilir; bu bütün koşullu işlev açıklamalarının kabul edildiği anlamına gelmez.
- Admin/bayi FMT listesi ortak; PDF üç çalışma alanı+sekiz araç aynı kart grid'inde. Gömülü PDF kartları çiftlenmez; açılan alan korunur. Öğrenci PDF ZIP tanıtımı yok.
- Yeni additive migration `20261120120000_v140_exam_structures`: değişmez kişisel soru yapıları. FMT fiziksel yerleşiminden ayrıdır. Eski sınavlar yeni şablona bağlanmaz. Yalnız yeni `ks-v140-test`, localhost55450/ks_v140 üzerinde uygulandı; diğer test/production DB'leri kullanılmadı.
- Optik editör 30 satır/memo, 3/4/5 seçenek, A–D çapraz/görünüm ve mevcut Excel modelini kullanır. İlk dokuz kolon sabit; opsiyonel metadata kolonları scoreBase/multipleMark/optionCount/özgün ders/source'ı korur. Eski anahtarların satır toleransı korunur; yeni açık optik yapılarda FMT kapasitesi aşılamaz.
- Anahtar revision AuditLog'a eski/yeni JSON/fingerprint+gerekçe olarak transaction içinde yazılır; temizlenmez. Değerlendirilmiş anahtarda ONAYLA zorunlu, multipart bypass engelli. Eski boş anahtar güvenle tamamlanabilir.
- Batch re-evaluate mevcut motor/worker ile en fazla100 yükleme/5000 öğrenci kaydı; bütün kapsam tek transaction, hata tümünü geri alır. Eski sürümler/öğrenci düzenlemeleri/TXT kullanımları korunur. Yeni öğrenci yayını kapalıdır. Sonuçlara stale anahtar durumu eklenir; eski revizyon raporu başlığında belirtilir.
- Merkezî exports SUPER_ADMIN; CSV/XLSX güvenliği, imzalı kapsam+digest, özgün TXT/FMT ve manifest. Audit önizlemesi asOf ile kendi loglarından korunur. Tam audit arşivi mevcut TXT anahtarıyla özel dizinde şifrelenir; indirme SHA ve ONAYLA olmadan temizlik olmaz, süresi dolan en çok100 kayıt. Anahtar revision/cleanup süresiz korunur. Audit cron'u yok; mevcut teknik SystemEvent/analytics timer'ı korunur.
- Eski PDF testleri ilk koşumda output/pdf/v126 ve v130 örneklerini yeniden yazdı. Başlangıç yedeği bulunamadı; önceki baytlar korunmuş/geri yüklenmiş sayılmaz. Kullanıcı bilgilendirildi. Bu üç test artık test-results/regression-pdfs kullanır. Bundan sonra output altına yazan testleri çalıştırmadan hedef yollarını inceleyin. Özgün TXT/FMT ve canlı veriler etkilenmedi.
- Şablonda keyfi oturum dağılımı/TYT/AYT, bazı isimle seçiciler, yıl alanı olmayan katalog yıl filtreleri, sınırsız streaming, bütün koşullu yardım/tema kabulü ve canlı hosting performansı açık. Yedekleme merkezi yalnız hazırlık sayfasıdır. Son test sayıları ve süreç kapanışı rapor teslim ekindedir.


## v1.4.1 — öğrenci, anonim analiz ve kabul

- Rapor: `docs/v141-release-report.md`, 82 maddelik başlangıç/son durum tablosu. Canlı DB/deploy/restart/izin/duyuru/commit/push yok; başlangıçtaki untracked kullanıcı PDF klasörleri korunur. Yeni bağımlılık ve migration yok.
- `student-insights.ts` mevcut opticalSummary/merge motorunu; `student-assistant.ts` 18 niyet/126 kaynak ifade, normalizasyon ve sınırlı ders/sınav bağlamını kullanır. Yalnız STUDENT; PARENT/admin/bayi dışlanır. İki öğrenci girişinde ortak StudentWorkspace. Sohbet yalnız bileşen belleğinde en fazla 12 soru; salt okunur POST’lar mutasyon audit’i üretmez. Karşılama student-welcome.ts ile en fazla beş kaydın yalnız kendi satır/özetini SQL’de ayırır; sınıf JSON’u uygulamaya taşınmaz, puan yeniden hesaplanmaz. Kişisel kod yolunda identityKey doğrulanır. Kanıtlı aynı içerik/kuralda puan rekoru ve anlamlı net artışı ortak welcomeHighlights ile hesaplanır. Oturumda aynı sonuç bildirimi yinelenmez; ağır analiz isteğe bağlıdır.
- Hesap analizi en son 100 açık grant metadata’sından en fazla beş uygun sınavı seçer; içerik/kural eşdeğerliği yoksa sayısal gelişim/gerileme iddiası üretmez. Tek sorudan kesin kazanım sonucu çıkarılmaz. Kişisel kodda mevcut açık grant ve revizyon çözümleme kullanılır; yeni numarayla otomatik ilişki yok.
- `exam-quality.ts` mevcut canonical A sırası ve soru analizine eklenir. <5 ve küçük tamamlayıcı şube gizlenir; sınıf kırılımı/kimlik metadata’sı DTO’ya girmez. Korelasyon en az20 tam katılım, KR-20 ayrıca en az5 tanısal soru; sıfır varyansta null. Şüpheli işaret otomatik hata kararı değildir. Okul önerisi ≥2 sınav/≥3 uygun soruyla, anormal sorular çıkarıldıktan sonra yeniden hesaplanır.
- `/api/exam-analytics` kendi rol/kapsamlı okul listesine sahiptir; SCHOOL_ADMIN eski genel `/api/schools` engelini aşarak tüm kurumları göremez. Analiz en fazla5.000 kaynak öğrenci/100 yükleme, worker2 ve kullanıcı1 etkin iş sınırındadır; dağıtık kuyruk değildir. İnceleme AuditLog’da kurum+sınav+fingerprint ile saklanır; bayi canEditResult ve PDF canExport kuralları uygulanır. EXAM_QUESTION_REVIEW fiziksel temizlik dışında kalır.
- Genel analizde mevcut çoklu işaret=boş politikası düzeltildi. Eski `/results/:id/analysis` küçük grupta artık null count/suppressed alır; eski UI açık mesaj verir. İki sayfalık şablonda ders içinde anahtar/öğrenci çifti ve tam kazanımlar; 87 Özdebir kazanımı iki A4’te korunur, çok uzun içerik devam eder.
- Kompakt listeler mevcut işlemleri korur. FMT önerileri isim/içerik/yerleşim/katalog kapasitesiyle ihtiyatlıdır; FMT sınava otomatik bağlanmaz. Paylaşımda tek kategori seçimi; yayınevi native modal ve arama; oyun motorları aynı, menü Mola Alanı.
- Son yerel kabul: 308/308 çevrimdışı test, 19 gerçek HTTP/DB ve 16 Chromium grubu; API/Web build, Prisma validate, yeni boş DB’de mevcut26 migration. Test Merkezi kaynak digest’i ve kabul JSON’u son kaynakla eşleşir. Önceki ayrı e2e betikleri bu sürümde not_run kalır.
- Yerel test DB yalnız bu oturumun ks-v141-test, 127.0.0.1:55451/ks_v141. Test harness sabit bu DB’yi ister; eski/production DB kullanılmaz. Kanıtlar test-results/v141 içinde Git dışı; ui-seed.json sentetik erişim tokenı/kodu içerir, dağıtılmaz.
- Güncel npm audit gerçekten çalıştı: effect/Prisma zincirinde3 yüksek, Next15.5.28’de1 orta paket kaydı. Kullanıcı otomatik paket yükseltmesini yasakladığı için değiştirilmedi. Yeni canlı 403 kök nedeni doğrulanmadı; yerel public varlıklar200 ve izinler okunabilir. Güvenlik/gerçek veri hazırlığı belgesi hukuki uygunluk ilanı değildir.
- Yerel saf hesap benchmark’ı5.000×90 için genel analiz yaklaşık81ms, süreç RSS yaklaşık121MB; DB/ağ/Passenger/eşzamanlı toplu PDF kapasitesi değildir. Gerçek düşük güçlü cihaz ve bütün koşullu ekran/tema kabulü açık.

- Teslimde 4021 API/3121 Web portları kapalı; yalnız ks-v141-test durduruldu. Sentetik kayıtlar/kanıtlar ve kullanıcının önceki PDF klasörleri silinmedi.


## v1.4.2 yerel teslim notu

Başlangıç commit'i `45c3013aaa2484991c3218993cddf2875284f961`; commit/push/deploy yok. Ana sayfa sıralaması ve animasyon boyutları, ortak tema/işlem stilleri, açılır kategori menüsü ve URL geçmişi, rapor çalışma alanı, birleşik FMT, Son Giriş ve bayi temsil dönüşü yerelde tamamlandı. Eski FMT adresleri `fmt-upload` alanına açılır. Okul yöneticisinin yalnız anonim analiz yetkisi korunur. Rapor kataloğu 1.000 kurum/5.000 ilişki sınırını açık hatayla bildirir; öğrenci snapshot'larını katalogda taşımaz.

Temsil tokenı artık URL'ye verilmez; imzalı bayi kimliği içerir ve her istekte asıl/çocuk AuthSession doğrulanır. Asıl oturum sekmeye özel sessionStorage'da tutulur. `/api/security/impersonation/end` yalnız asıl yöneticiyle çocukları iptal eder. Normal çıkış asıl oturum/çocukları sonlandırır. Mevcut bayi iş yetkileri korunur; temsil sırasında şifre/MFA/hesap sahibinin güvenlik ayarları değiştirilemez.

Yeni migration veya paket yükseltmesi yok. Mevcut 26 migration yalnız yeni geçici localhost PostgreSQL'de doğrulandı. 312/312 birim/regresyon, 21/21 yeni HTTP, 22/22 kapsamlı güvenlik, 19/19 öğrenci/analiz ve 25/25 Chromium kontrolü geçti. Test çıktıları `test-results/v142` altında; sentetik oturum fixture'ı paylaşılmaz. Kaynak public ve `.next/static` izin kontrolü `npm run check:static -- --with-build`; canlı izin ve HTTP 200 kontrolü ayrıca operatör tarafından yapılır. Yerel build localhost:4022 içindir, canlıya kopyalanmaz. Ayrıntılar `docs/v142-release-report.md` içindedir.


## v1.6.5 yerel uygulama

Kullanıcının ayrıntılı v1.6.5 görev dosyasına göre mevcut rol/kurum sınırları korunarak uygulandı. Kaynak ve kabul kanıtları docs/v165-release-report.md içinde. Canlıya dağıtım, commit/push ve üretim DB işlemi yok. Kullanıcının başlangıçtaki belge/PDF değişiklikleri korundu. Yeni migration'lar 20261205010000_result_lookup_index ve 20261205020000_v165_year_scoped_roster; deployment öncesi standart yedekli migration süreci gerekir. Belirsiz eski dönemler legacy kalır; toplu kimlik birleştirme yok. TemporaryAccess'teki migration karşılığı olmayan dört yanlış StudentPortal alanı modelden çıkarıldı; gerçek giriş 500 ve FMT önizleme 403 hataları sentetik HTTP ile yeniden üretildi.


## v1.6.6 yerel uygulama

- Kaynak başlangıcı `910e9cb` v1.6.5. Kullanıcının belge/PDF değişiklikleri korundu; commit/push/dağıtım yok. Güncel kabul ve sınırlar: `docs/v166-release-report.md`, `docs/v166-acceptance.json`.
- SessionGate temel CSS kök layout’tan, v160 tema stillerinden önce yüklenir. SecurityLock varsayılan 144×164 SVG ölçüsüne sahiptir; geçişte ortak CSS 110×128 kullanır. Panel CSS’sine ve prefetch’e güvenilmez. Giriş/MFA mantığı korunur.
- Ana sayfa kampüs motorunu içe aktarmaz. K bağlantısı native `/kampus` yeni sekme bağlantısıdır. `home-deferred.tsx` görünüm altındaki etkileşimleri yakın viewport’ta yükler; açık uçlu demo kapalı details içinde mount edilmez.
- Kampüs dünya ve durum kuralları `campus-model.ts`, tek render döngüsü `k-campus-scene.ts`, rota arayüzü `/kampus` altındadır. Eski `k-campus-navigation.ts` tarihsel yardımcıdır; yeni haritanın kaynağı değildir. Görevler yakınlığa ve sıraya bağlıdır; NPC’ler oyuncunun karne penceresini tetiklemez.
- Bloglar mevcut `/api/blog` ve `/blog/[id]` akışına eklendi. `apps/api/src/content/v166-blog.json` yayın paketi içeriğidir; aynı ID’de yönetilen kayıt varsa taslak dahil o kayıt kazanır. `scripts/import-v166-blog.cjs` varsayılan offline dry-run; yalnız açık DATABASE_URL ve `--apply --actor-id` ile ekleme yapar, mevcut ID’leri değiştirmez. Üretimde çalıştırılmadı. Aktarılan kayıtlar mevcut yönetici panelinden düzenlenebilir.
- Sözlük 42 kavramdır; blog kaynakları 2026 MEB/ÖSYM ve belirtilen ölçme kaynaklarıdır. 2027 kılavuzları varsayılmaz. Okuma süresi gerçek gövdeden 200 kelime/dk; ilerleme yalnız makale gövdesi/viewport hesabıdır.
- Yeni migration veya npm paketi yok. Test DB’si yalnız `ks-v166-acceptance` / 127.0.0.1:55486 / ks_v166; sentetik sırlar rapora veya görsellere taşınmaz. Son ölçümler ve çalıştırılan betikler kabul raporundan okunmalıdır; fiziksel cihaz veya canlı performans kabulü varsayılmaz.

## v1.6.7 — bayi kurtarma ve güvenlik e-postaları

- Yerel teslim: `docs/v167-release-report.md`, temiz kabul: `docs/v167-acceptance.json`. v1.6.6 bekleyen işleri ve kullanıcı belge/PDF dosyaları korundu; HEAD `910e9cb`, commit/push/deploy yok.
- Yeni additive migration `20261207010000_v167_password_operations`; yalnız atılabilir localhost55487/ks_v167 üzerinde önceki şemadan sınandı. User/MFA/oturum/cihaz verileri korunur. Üretime uygulanmadı.
- OTP 10 dk/5 yanlış/60 sn; mevcut MFA anahtarıyla domain-separated HMAC. E-posta/bayi/parola bağlamı değişirse izin geçersiz. Kullanıcı satır kilidi: rezervasyon, doğrulama, tüketim, parola ve oturum iptali aynı bağlamda sıralanır. Asenkron kamusal gönderim talebi SMTP sonucuyla hesap varlığını zamanlama üzerinden ifşa etmez; PENDING/ACCEPTED/FAILED kayıtları gerçek sonuçtur.
- Geçici parola ayrı scrypt hash, 30 dk ve başarılı MFA dahil tek tüketim; AuthSession.passwordOperationId sunucuda sınırlı API allowlist uygular. Eski kalıcı parola gönderimde değiştirilmez; kalıcı değişimde tüm eski izinler/oturumlar/cihazlar iptal edilir. MFA sırrı/kurtarma kodları silinmez. Elle admin yolu da fresh MFA/audit/zorunlu değişim uygular.
- Ortak mail-service mevcut SMTP_FROM/SMTP_USER/support ayarlarını kullanır; iletişim formu aynı servis üzerinden gider. HTML/düz metin + gerçek PNG/CID, fixed WEB_ORIGIN; başarı bildirimi parola içermez. SMTP kabulü alıcı teslimi değildir. Yeni anahtar gerekmiyor.
- Bu görevde toplam 4 görüntü alındı; bütçe tamamen kullanıldı. Önceki görsel matrisleri çalıştırılmadı. Son tam genişlik arka plan düzeltmesi yeniden görüntü alınmadan iki genişlikte DOM ile doğrulandı. Hız için yalnız üç yeni koşum: LCP 452/216/212 ms, ortanca transfer510348 bayt; üretim garantisi değil.
- Genel birim paketi bir kez 417/418; eski test taklidi satır kilidi için düzeltildi, ilgili dosya4/4 ve son v167 dosyası5/5. Birleşik419 kontrol, gerçek20 HTTP güvenlik grubu, migration3 koruma grubu, hedefli7 tarayıcı grubu, API/Web build/Prisma/static başarılı. Test Merkezi tam koşum ve hedefli tekrarları açık ayrı metadata ile saklar; eski e2e betikleri başarılı sayılmadı.


## v1.6.8 — otomatik ana sayfa ve kampüs yayını

- Yerel teslim: `docs/v168-release-report.md` / `docs/v168-acceptance.json`. Kullanıcının önceki belge/PDF değişiklikleri korunur; commit/push/deploy/üretim DB yok.
- Ana sayfanın üç sahnesi sunucu HTML’i + küçük `home-scene-player` WAAPI zaman çizelgesidir; bir kez, görünürlük/sekme duraklatmalı. Eski form demoları vitrinden kaldırıldı; gerçek araçlar/öğrenci paneli korunur. Yeni CSS yalnız home kapsamındadır. Ortak eski `report-score` sınıfıyla çakışmamak için `story-score` kullanılır.
- `CampusSettings` mağazadan bağımsızdır; varsayılan/eksik/hata kapalı. Yönetim → Kampüs Yayını; `/api/admin/campus/settings` ve mevcut oturumlu `/preview`. Public no-store durum 5 saniyede denetlenir; kapalı doğrudan rota motor yüklemez, sitemap’te yoktur. Yeni additive migration `20261207020000_v168_campus_publication`, yalnız atılabilir localhost55488 üzerinde doğrulandı. Yeni sır yok.
- `checkedAccount` yalnız devam eden canlı isteği eşzamanlı effect’lerle paylaşır; kalıcı güven cache’i yok. İlk effect iptali ikinci doğrulamayı engellemez; sonlu timeout ve tekrar vardır. Geri dönüşte account 2→1. MFA/sınırlı parola ve iptal sınırları gerçek akışta geçti. Numeric Server-Timing ve istemci performance ölçüleri kimlik/sır içermez.
- 8 hedefli birim, 9 gerçek HTTP, 17 Chromium, 5 SEO ve 3 migration koruma grubu geçti. Eski bütün test matrisi yeniden çalıştırılmadı. API/Web son build/tip, validate/static/diff geçti. Tam 2 görüntü / 2 girişim kullanıldı; bu görevin görüntü bütçesi doludur.
- Giriş ms: soğuk270→265, geri142/130→118/80. Ana sayfa LCP ortanca248→424; aktarım510348→519887: hız iyileşmesi iddia edilmez. Ham kayıtlar test-results/v168; canlı CAPTCHA/hosting/cihaz kabulü açık. Yerel servisler ve ks-v168-acceptance konteyneri durduruldu.


### v1.6.8 performans takibi — aynı sürüm

- `docs/v168-performance-followup.json` ve release report son eki günceldir. Eski 248→424 ms üçlüler korunur; eski ham kayıtlarda kaynak requestStart/responseEnd yoktur, kesin tarihsel faz ayrımı çıkarılamaz. Yeni dar probe dış Google Fonts CSS @import’ının render kritik yolunu beklettiğini doğruladı. Aynı font dosyaları/ağırlıkları Türkçe/Latin alt kümeleri ve OFL lisanslarıyla public/fonts altında yerelleştirildi; hero tasarımı korunur. Normal teşhiste render305,7→154,3ms, LCP592→392ms; bu yeni bir üçlü ortanca veya canlı garanti değildir.
- Panel `checkedAccount` artık `/api/account?panel=1` ister. `panel-access.ts` kritik bayi yetki/bölge bilgisini verir; profil ile paralel okunur. mustChangePassword/parola işlemi oturumuna bu veri verilmez. Ayrıntılı günlük politika/kota panelden sonra yenilenir; ilk frame’i bloklamaz. API ve Web birlikte yeniden derlenmeli; sürüm aynı1.6.8, migration yok.
- CAPTCHA ve parola POST’u aynı gönderim sonrası15sn bütçesindedir. awaitWithSignal geç sonucu engeller, otomatik credential/MFA tekrarı yok. Canlı uzun beklemenin kök nedeni ölçülmedi; kullanıcıdan F12/HAR/konsol/teknik kayıt istenmeyecek, engel sayılmayacak.
- Dar doğrulama: 3 mevcut bootstrap +2 yeni deadline unit, 4 HTTP, 4 Chromium; API/Web build, son Web tsc, static/diff geçti. CSS build’de eski align-items:start uyarısı vardır. Yeni screenshot0; önceki2 kare bütçesi dolu kalır. Geniş matris yok. Yerel API/Web ve DB durduruldu; commit/push/deploy yok.

## v1.6.9 — ana sayfa ve öğrenci asistanı

- Hero/optik/asistan/güvenlik/kurum/yeni sınavlar sırası; ortak mavi cam, CSS değişkenli tek-rAF mürekkep etkisi, daha geçirgen menü. `v169.css` home seçicilerinde `.landing.next-generation` kullanılır: page düzeyindeki `home-campus.css` sonradan yüklendiği için daha düşük öncelik gerçek karne boyutunu eziyordu.
- `HeroReport` gerçek rasterın 720×1018 koordinatlarında (696,612) öncelik ve (696,555) sıralama satırından SVG oklar çizer; notlar ayrılmış alt alanda, sıralı/tek oynatma/tekrar/reduced-motion. Telefonlar preview kaynağında kalır. Kaynak resim, ilk hero ve küçük Noel Baba korunur.
- `AssistantSurface` hem gerçek `StudentWorkspace` hem demo için ortaktır. `student-conversation` UUID/12 mesaj/intro-rest/Türkçe grapheme yardımcıları; module-global seen/token kimliği yok. `TypedSentence` yalnız yeni girişi yazar, devam/tablolar sonra görünür. Clear/context/session/unmount abort+generation kullanır; video/son beş sonuç kuralları API'de değişmedi.
- Login erken hoş geldiniz overlay'i ve afterGreetingPaint beklemesini kullanmaz. `panel-preparation` yalnız 30sn görsel ipucu (kimlik/token/yetki taşımaz); panel yine canlı `checkedAccount` yapar. Kalıcı selam kullanılabilir paneldedir. `panelGreeting` İstanbul saat/gününe göre yönetici/öğrenci selamıdır.
- Ticari paylaşım yasağı teknik hosting/DB/mail/CAPTCHA/isteğe bağlı kamusal analitik/kullanıcı video aramasıyla karıştırılmaz. Güncel YouTube ikon kılavuzunun 100px minimum yüksekliği nedeniyle kompakt eyleme logo eklenmedi, mevcut yazılı arama bağlantısı korundu.
- 4 birim ve son üretim build üzerinde 9 hedefli Chromium grubu, API/Web tip/build, static/diff geçti. Son privacy etiket/çizgi ekleri 1440/390 DOM kontrolünden geçti; test stub’ının hatalı üç blog cache kaydı yerelden çıkarıldı. Yeni görüntü0/çekim0. Bir önce/sonra LCP404→1064ms, transfer525174→532805; hız kazancı iddia edilmez. Ham kayıtlar `test-results/v169`. API/Web ve mevcut atılabilir DB durduruldu. Yeni migration/sır/paket yok.

## v1.7.0 — ayrı sinematik Biz Kimiz rotası

- `app/biz-kimiz`: server HTML altı bölüm + yerel statik SVG; `atelier-client` dinamik scene/audio, `timeline` deterministik scrub/foley gate, `atelier-scene` tek demand-render WebGL atölyesi, `atelier-audio` özgün filtrelenmiş noise. Hazırlık gerçek texture/shader işine bağlı, yapay süre/yüzde yok. Reduced/no-JS/no-WebGL/context-loss sade anlatımı korur.
- Türkiye silueti mevcut kampüs koordinatlarından `lib/turkey-outline` içine alındı, K konturu/yaşam döngüsü yaklaşımı yeniden kullanılır. Eski kampüs motoru/fiziği ve yayını değiştirilmez. `ExploreCampus` final yakınında ve sekmeye dönünce no-store durum kontrol eder; eksik/hata/kapalıda link yok, hedefin kendi kapısı korunur. Özel öğrenci/API oturumu kullanılmaz.
- Ana sayfadaki `AboutLink` yalnız CSS/SVG; tüm yeni girişlerde `prefetch={false}`. Ağ/bundle kontrolünde engine, audio, ortak Three ve rota özel dosyaları home/hover’da 0. Route dışına çıkış rAF/observer/renderer/material/texture/audio temizler. Ses ilk açık eylemden önce context üretmez; pending açılma seri, en fazla4 kaynak, cooldown/ileri yön/seek/sekme kapısı vardır. Ses sentezdir; işitsel kalite dinlenerek doğrulanmadı.
- v169 report/hero player/CSS/asistan/login/panel kaynak hash’leri korunur. Eski auth matrisleri yeni çalıştırılmış sayılmaz. Yeni 4 birim ve hedefli rota/ses/fallback/nav kontrolleri, Web tip/build/static/diff geçti. Toplam4 kare/4 girişim (bütçe5), yalnız iki son kare saklandı; galeri/video yok.
- Performans: her tarafta1 hazırlık +2 ölçülen, sıcak sunucu/soğuk tarayıcı. LCP176/184→192/184ms; aktarım531876→532791/532805bayt. Eski v169 tek soğuk çiftiyle eşdeğer değildir; tarihsel neden kesinleşmedi, hız/sıfır etki iddiası yok. Ham kayıtlar `test-results/v170`. Son küçük rota-özel kampüs/ses koruması ölçümden sonra eklendi; final bundle yalıtımı ayrıca kontrol edildi.
- Yeni bağımlılık/migration/sır yok; commit/push/merge/deploy/üretim DB/SMTP yok. Yerel görev servisleri durduruldu.

## v1.7.0 yön değişikliği — kampüs ve kullanıcı müziği

- `/biz-kimiz`, about-link ve o denemenin test/görselleri kaldırıldı; v170-release-report tarihsel, güncel not `docs/v170-campus-update.md`. Ortak K/asistan ve v169 hero/login/panel korunur. Sürüm1.7.0; yeni görüntü0, bu görev bütçesi2.
- `campus-world.ts` bounds ±50, yollar, duraklar, bina/curb ve gerçek gövde ağaç çarpışma alanlarının tek kaynağı; scene/model/minimap aynı config. `campus-model.ts` 2birim grid+heap A*4096 sınırı, yol maliyeti, NPC planı frame başına en fazla1, süpürülen araç-lastik/yaprak izi, cooldown/darbe olayları, kinematik yumuşak araç ve güvenli exit içerir. Eski v166 kampüs regresyonları yeni `campus-world.test.ts` içine taşındı; içerik/öğrenci testleri korunur.
- `campus-nature.ts` instancing, gövdeye bağlı bend/taç tepki ve sınırlı yaprak pool’u; 220/80 üst sınırı, düşük kalitede100/60. Renderer tek context, oyuncu çevresinde1024 gölge, far180, hızlı sabit açı takip; wheel kamera dönüşü yok. Hint yalnız erişilebilir/önünde/ekranda araçta görünür.
- `campus-audio.ts` yalnız açık kullanıcı eylemiyle AudioContext kurar. Tek loop MP3 + ayrı music/effects gain, master, kalıcı çift harmonik motor/noise, en fazla4 kısa malzeme efekt kanalı. MP3 `public/campus/audio/background.mp3` 5.122.560bayt kullanıcı dosyasıyla hash eşit; src yalnız enable+active iken atanır. Pause/help/report/hidden susturur; unmount stop/disconnect/close/src temizler. Öznel dinleme yapılmadı.
- Kapı ve süper admin preview API değişmedi. `npm run preview:campus` loopback API4147 + Next dev3147 başlatır; yalnız sentetik public status açık, üretim guard/env/DB bypass yok. Kontrol URL http://127.0.0.1:3147/kampus; Ctrl+C kendi iki servisini kapatır. Prod test matrisi/DB/SMTP kullanılmaz.

- Son durumda yerel önizleme açık bırakıldı: Web127.0.0.1:3147, sentetik public API127.0.0.1:4147. Gerçek tarayıcıda tek canvas/sessiz başlangıç/binme doğrulandı. Üretim servisleri değildir.

## v2.1.0 kalan geliştirmeler — 22 Aralık 2026 yerel son kabul

- Güncel teslim `docs/v210-continuation-results.md`; plan, işletim, veri envanteri eki ve `docs/v210-opening-errors.md`. Önceki 712 kabulü, `v210-release-results.md`, SEO raporu/kanıtları ve on KVKK taslağı korundu. HEAD e457ebc, paketler **2.0.2**; commit/push/deploy/canlı DB/gerçek imha/BurakWeb yok.
- Genel lise açık FMT/net kuralı; öğrenci mevcut hesap/kod + süreli YKS grant, 3/5/10/ders grafikleri/kazanım/geçmiş PDF; çoklu kurum raporu üç ayrı ortalama/PDF/sekiz sayfalı Excel; gizlilik yanıt/durum/kurum audit/paylaşım iptali; dry-run ve yalnız sentetik MFA yetkili eski veri aracı tamamlandı. Kurum+tam numara+normalize ad kuralı ve eski ID/kod/ilişkiler korunur.
- Google OIDC/PKCE/state/nonce/JWKS ve açık şifreli hesap bağlama mevcut MFA ile tamamlandı. Gerçek config eksikken kapalı; scope openid email, otomatik email bağlama/rol verme yok. Gerçek Console/sağlayıcı harici. Üç yeni additive migration 20261221010000/020000/030000; eski 54 SQL aynı. Schema tek korunan dosya istisnası; 57 yalnız görev DB’sinde uygulandı.
- P0: storage reddinde LogoutToast SecurityError ve kamusal SESSION_REPLACED yönlendirmesi kontrollü üretildi/düzeltildi; geç eski bearer yeni oturuma dokunmaz. Public GET sonlu retry/durum ayrımı; 52 SEO URL; iki gerçek build geçişi ve yönetilen statiklerde iki build koruması. Canlı olayların kesin nedeni, Passenger atomik yayın veya NoFallbackError giderildiği iddia edilmez.
- Son güvenlik kabulü: geçmiş enrollment kurumu portal kurumundan ayrılınca YKS hesap erişimi reddedilir; geçerli kod ve restore hesap korunur. Eski FK/ID değişmedi.
- Son 723/723,62,63sn;API/Web build;118 gerçek PG HTTP +36 Google/dokuz claim +altı FMT/Excel/legacy scope;47 yayın/rollback;14 PDF ve belirtilen tarayıcı matrisleri. Gerçek üç bağlantılı pool503/RetryAfter15→200,dört plan; gelişim SQL592→285 (son kurum kontrolü dahil; hız artışı iddiası yok).25/100/250 ZIP2,16/7,89/20,16sn;250 RSS178MiB,iptal/hata temizliği. Hosting/saha/KVKK garantisi değil. Kanıt `test-results/v210-continuation/`; sentetik oturum fixture’ını log/Git’e taşımayın.
- Açık B/C: Aiven/KVKK/roller/saklama/VERBİS/temsil;GoogleConsole,SMTP/CAPTCHA/GA;hostingCGI/TLS/cache/NodePassenger/yedek/gerçekyük;SearchConsole/CWV;kilit görsel onayı,sürüm,migration canlı uygulama,commit/push/deploy. Yerel teknik kabul sürüm onayına hazır; üretim kapıları ayrı.
- Kabul sonunda yalnız görev servisleri ve ks.task etiketi doğrulanmış `ks-v210-continuation-pg` durduruldu; tmpfs DB kalıcı değildir. Kanıtlar saklandı; yeniden kabul yeni sentetik fixture gerektirir. Diğer servisler değiştirilmedi.

## v2.1.0 — onaylı sürüm ve Git yayın hazırlığı

- Kullanıcı yerel kabulü onayladı; sürümü2.1.0 yapmayı, mevcut tüm geliştirmeleri commit edip main’e push etmeyi açıkça istedi. Canlı işlemleri kendisi yapacak. Güncel belge `docs/v210-publish-preparation.md`, sıra `docs/v210-cpanel-release.md`, SQL incelemesi ve57hash `docs/v210-migration-review.md` / `v210-migration-checksums.sha256`. Önceki2.0.2 raporları tarihsel; yeni sürüm package/lock2.1.0.
- Başarılı723 tam paket tekrarlanmadı. API/Web düşük kaynaklı özel staging build,10 yerel HTTP,60 deploy/DBgate/verify/rollback,56 etkilenen fixture testi geçti. İki yeni ham testTXT Git dışında; aynı veri mevcut anonim fixture’dan bellekte üretilir. Kaynak test üreticileri ve ürün/demo sentetikPDF korunur. Yeni dependencies yok; eski54 SQL aynı, üç yeni SQL değişmedi.
- Google varsayılan false ve örnek config false; gerçek config/kabul tamamlanana kadar canlıda da kalıcı false tutulmalı. Gerçek imha/hukuk yayını yok. KVKK taslakları yerelde docs/kvkk-drafts altında ve .gitignore kapsamında; herkese açık GitHub deposuna veya uygulamaya alınmaz. Secret/runtime/test çıktıları Git dışı; stage dosya taraması yayın tesliminin parçası.
- Canlı DB/migration/generate/backup/deploy bu hazırlıkta yapılmadı. Operatör komutları önce aynıDB yedeği/restore kanıtı, sonra üç migration/API Client/Quick Publish/sağlık ve Google kapalı doğrulaması içerir. EAGAIN için tekworker/heap768MiB korunur, otomatik tekrar yok. Uygulama rollback’i schema/Client/storage rollback’i değildir. BurakWeb’e dokunulmadı. Tam release SHA Git main geçmişinden ve teslim yanıtından alınır.
