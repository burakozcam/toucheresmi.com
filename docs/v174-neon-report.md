# KurumsalSınav v1.7.4 — Neon PostgreSQL optimizasyon raporu

11 Aralık 2026, Europe/Istanbul. Bu ek, tamamlanmış v1.7.4 ve kurum giriş kimliği çalışmasının üzerindedir. Başlangıç kodu Git HEAD/v1.7.3 değil, ek görev başlamadan alınan bağımsız v1.7.4 kaynak kopyasıdır. Önceki kurum hesapları, tek oturum, KVKK sınırları, değerlendirme motorları ve yayın altyapısı korunur.

**Üretim Neon bağlantısında sorgu, dump, migration, seed/reset veya veri değişikliği yapılmadı. Yeni servis, ücretli paket, bağımlılık, bağlantı adresi değişikliği, commit/push veya canlı yayın yoktur.** Yeni optimizasyon migration gerektirmez; v1.7.4'ün daha önce hazırlanmış dört migration/48 zinciri geçerlidir.

## 1. Bulgular ve ölçüm sınırı

Kullanıcının üretim ölçümü: 5 GB aylık aktarım sınırında 5,23 GB tüketim; 43,77 MB DB, PostgreSQL 18, 21 kullanıcı, 129 anahtarın questions alanında 6155 KB, 27 snapshot'ta 4940 KB ve tek yönetici avatarında 116 KB. En büyük snapshot 865 KB, questions 58 KB. Blog/kapak görseli bu ölçümde yoktur. Yenilenme 1 Ocak 2027; mevcut tüketim optimizasyonla geriye alınamaz.

Üretim Query Performance sayaçları (BlogPost 937, SELECT $1 882, User 433, AuthSession/TrustedDevice 427, rate bucket 392 ve diğerleri) başlangıcı bilinmeyen bir pencereye aittir. **Günlük sorgu veya kullanıcı sayısı değildir.** Küçük DB boyutu, bir JSON'un her sayfa/oturum kontrolünde tekrar indirilmesini engellemez. Aynı şekilde yüksek SELECT 1 adedi, tek başına büyük network tüketimi kanıtı değildir.

Yerel test şu nedenleri doğruladı:

- Public cevap listesi ve bayi anahtar listesi, HTTP yanıtı küçük olsa da tüm questions/ilişkileri getiriyordu. 50 public anahtar için Prisma dönüşü yaklaşık 2,7 MB idi; HTTP yanıtı yaklaşık 38 KB.
- Sonuç ve sınav listeleri yalnız isim/adet/silme bilgisi kullanırken snapshot ve bazı ilişkilerde anahtar soruları taşınıyordu. Sentetik sınav listesi yaklaşık 7,17 MB'dan 13 KB'a indi.
- Genel admin router'ları aynı HTTP isteğini tekrar doğruluyor; avatar birkaç kez taşınabiliyordu. Rutin admin örneği yaklaşık 359 KB'dan 1,3 KB'a indi. Profilin açıkça istendiği yerde avatar korunur.
- Öğrenci grant ilişkisinde snapshot, revizyon takibinde ayrı ayrı sorgular ve karşılaştırmada aynı snapshot'ın yeniden indirilmesi vardı. Zincir ve snapshot okumaları toplulaştırıldı. 400 öğrencili örnekte yaklaşık 1,04 MB → 612 KB; tam kohort hesaplamasının gereken kısmı devam eder.
- Public SSR/component çağrıları, görünür kampüs kontrolü, prefetch ve arka plandaki sonuç yenilemesi tekrar okumaları büyütebilir. Kısa süreli tek süreç Web cache'i yayın kaldırmayı bütün Passenger süreçlerine aynı anda yansıtmaz.

Bunların üretimdeki 5,23 GB'ın yüzde kaçına sebep olduğu bilinmiyor; gerçek istek karması, cache miss oranı, bağlantı/SQL protokolü ve Neon sayaç penceresi ölçülmedi. Mevcut üretim verisi kopyalanmadı.

## 2. Kaynak ve sorgu envanteri

[Satır/fonksiyon/işlem envanteri](v174-neon-query-inventory.tsv), AST ile bulunan 65 dosyadaki **1056** Prisma/raw çağrı noktasını içerir. Bu statik sayı çalışma zamanı SQL sayısı değildir; transaction yardımcıları ve yazılar da dahildir, dinamik alias'ların eksiksiz çözümü olduğu iddia edilmez. Frontend'de 140 timer/olay dinleyicisi çağrı noktası ayrıca tarandı; animasyon/saat sayaçları DB polling olarak sayılmadı. Üretim SQL parametreleri veya kimlik verileri kaydedilmez.

| Kaynak / fonksiyon | Endpoint veya tetikleyici | Bulgular ve karar |
|---|---|---|
| `server.ts`, public blog handler'ları; `admin-content.ts` | `/api/blog`, `/api/blog/:id`; admin blog yazıları | Yayımlanmış veri ortak cache; yazma/yayın kaldırmada generation bariyeri. Blog sözleşmesi ve sayfa sayısı korunur. |
| `server.ts`, public cevap listesi/detayı/thumbnail | `/api/answer-keys*` | questions yerine toplu metadata; listede inline cover yerine varlık bilgisi. Detayda gerekli dosya/kapak davranışı korunur. Public ID, OpticalKey ID ile ezilmez. |
| `publisher-pages.ts`, publicPublisher/listeler | `/api/publisher-pages*`, `/api/publishers/:id/logo` | Public yayınevi/logo ve anahtar metadata'sı cache; seçili kolonlar, aynı publication filtreleri ve sayfalama. |
| `optical-routes.ts`, `/keys`, `/evaluation-exams` | `/api/optical/keys`, `/api/optical/evaluation-exams` | Toplu SQL metadata; hazır olma için büyük açıklama/kaynak hücre metinlerini taşımayan küçük doğrulama projeksiyonu. Aynı `opticalQuestionsSchema` çalışır. |
| `optical-metadata.ts`, keyMetadata/coverPresence | Yukarıdaki yetkili ID kümeleri | Parameterized SQL; soru adedi, ders/kitapçık özetleri. Public okumada yalnız aggregate. Korumalı hazır olma denetiminde gereken küçük soru alanları dahildir; bütün değerlendirme içeriği değildir. |
| `catalog-routes.ts`, catalog/details | `/api/optical/evaluation-catalog/*`, `/api/document-catalog/*` | Yayınevi→sınav sayfalı seçim; detayda da full questions yerine aynı metadata/doğrulama. Arşiv ve değerlendirme görünürlüğü birbirinden bağımsız kalır. |
| `institution-routes.ts`, kurum özel sınav listesi | `/api/institution/exams` | Kendi kurum ID'si, en fazla 100 kayıt; full questions yerine metadata. POST değerlendirme tanımında tam doğrulama korunur. |
| `optical-routes.ts`, preview/evaluate/suggest-exams, key detail/edit | TXT değerlendirme, öneri, anahtar düzenleme | Tam sorular gerçekten gerekir. Algoritma/CPU işçisi ve transaction tekrar kontrolleri kaldırılmadı; öneri bütün adayları eşleştirirken büyük okuma yapmaya devam edebilir. |
| `optical-routes.ts`, `/results`; `result-routes.ts`, `/result-exams` | Kayıt/sınav listeleri | Yetkili metadata sorgusu + tek SQL JSON projeksiyonu; silme bilgisi/studentCount/keyName, tam snapshot yok. Mevcut yanıt dizisi, gruplama ve tarih sırası korunur. |
| `result-snapshot-storage.ts`, resultListMetadata/latestGrantedResults | Liste ve portal yardımcıları | Object/iki kat eski string JSON normalizasyonu; ID'ler önce yetki filtresinden gelir. Revizyon CTE'si yalnız metadata, 100 sınırında fail-closed. |
| `student-portal.ts`, authorizedPortal/portalResults | Kod oturumu, reports, welcome, insights, PDF, tools | Grant metadata; açık grant'ten başlayan toplu revizyon çözümü. Yalnız yayımlanmış/kendi kurum-dönemi snapshot'ları yüklenir. Araç izninde snapshot yok; welcome/insights kullanılmayan karşılaştırmayı tekrar hesaplamaz. |
| `institution-benchmarks.ts`, portalComparisons | Öğrenci karne ortalamaları | Zaten yüklenen kendi snapshot'ları yeniden kullanılabilir; kalan aynı kurum/yıl/anahtar kohortu toplu okunur. Öğrenciye diğer kişilerin kayıtları gönderilmez. |
| `result-routes.ts`, examView; `reader-routes.ts`, `public-results.ts`, `student-number-access.ts` | Sonuç ayrıntısı, kişisel numara/hesap, raporlar | Mevcut SQL öğrenci eşleşme/izin filtresi ve tam kohort/rank hesapları korunur. Başka kurumların kayıtları istemciye açılmaz; gereken genel karşılaştırma sunucuda yapılır. Legacy fallback ve tam karne bir miktar büyük JSON taşımaya devam eder. |
| `auth.ts`, requireAuth | Her korumalı HTTP isteği | Session/User ve gerekirse TrustedDevice her yeni istekte DB'den doğrulanır. Avatar yalnız açık profil okumasında; MFA secret/recovery rutin select'te yok. Aynı istek tekrarları WeakMap ile birleştirilir. |
| `auth-sessions.ts`, issueSession; `security-routes.ts` | Giriş, MFA, logout, şifre, temsil | Advisory/session kilidi, iptal ve MFA korunur. Başka isteğe/prosese taşınan güvenlik cache'i yok. Giriş sorgularında toplu tasarruf iddiası yoktur. |
| `credentials.ts`, credentialVersion | Oturum/şifre sürümü | `passwordHash` mevcut HMAC tabanlı credential-version kontrolü için gereklidir; rutin auth'ta bu alanı kaldırmak kontrolü zayıflatırdı. Hash DB'den okunur, istemciye/cache'e gitmez. Yeni güvenlik migration'ı çıkarılmadı. |
| `rate-limit.ts`, RequestLimiter.checkShared | Login, OTP, public arama/çıktı vb. | Atomik `SecurityRateBucket INSERT ... ON CONFLICT ... RETURNING`; çok süreçli sayaç güvenliği korunur, memory moda geçirilmedi. Sıcak anonim public cache mevcut veri okumasını tekrar çalıştırmaz; kritik auth/rate limit cache dışında. |
| `server.ts`, health/live; `system-center.ts`, health/usage | `/api/health`, `/api/live`, admin system | Yeni live DB'sizdir. Gerçek health transaction ve SELECT 1 ile anlık DB doğrulamasına devam eder; verify-release buna güvenir. Sistem ekranının var olan 60 sn health/5 dk kullanım cache'i korunur, UI yenilemesi 60 sn. |
| `analytics.ts`, flushAnalytics/analyticsSummary; `system-center.ts`, flushSystemEvents | İzinli analytics, hata kayıtları, admin izleme | Var olan sınırlı toplu yazma, boş tamponda sorgusuzluk ve kesinti cooldown'u korunur. Ziyaretçi analitiği izne bağlıdır; güvenlik kayıtları kapatılmadı. COUNT/groupBy yalnız yönetim/özet ihtiyacında; her public hit'te çalışmaz. |
| `search-history.ts`, record/cleanup; audit yardımcıları | Gerçek arama ve yönetim/çıktı işlemi | Gerekli kayıtlar/retention korunur. Arama biriktirme ve güvenlik logunu kapatarak trafik kazancı gösterilmedi. API sayaçlarında audit yazıları transaction SQL'ini etkileyebilir. |
| `db.ts`, tek PrismaClient | Her API/Passenger süreci | İstek başına Client/connect/disconnect eklenmedi. Her Passenger worker'ın ayrı havuzu vardır; toplam bağlantı bütçesi worker sayısıyla çarpılır. Üretim pool/URL değiştirilmedi. |
| `page.tsx`, BlogPreview, homePublic; answer-key library | Ana sayfa/SSR, blog ve public kartlar | Eşzamanlı çağrı birleştirme; Web/Next eski yanıt cache'inin kaldırılması. Seçili Link'lerde prefetch kapalı; tasarım/SEO sayfaları korunur. |
| `visible-polling.ts`, StudentResultPanel, OwnerArcade | Görünür sonuç/oyun/panel ekranları | 60 sn görünür-sekme polling, seri istek ve 12 sn abort; focus 5 sn debounce. Sonuç açma/çıktı isteğinde yetki yine anlık doğrulanır. |
| `session-observer.tsx`, panel notification/dealer policy | Açık kalıcı hesap sekmesi | 120 sn görünür session kontrolü `account?session=1` ile avatarsız; API çağrısındaki session iptali anında uygulanır. Panelin mevcut 60 sn denetimleri korunur. |
| `panel/schedule-import.tsx`, campus gate/callout | Aktif import, kampüs görünürlüğü | Import ilerlemesi 1→3 sn ve gizli sekmede durur. Kampüsün görünür 5 sn kontrolü işlev gereği korunur; API gate cache en fazla 15 sn, kesintide eski açık kapı sunulmaz. |

## 3. Ortak public cache ve kesinti davranışı

`public-response-cache.ts` sadece anonim GET/HEAD ve açık rota allowlist'inde çalışır. Authorization veya Cookie taşıyan istek, hesap/kurum/öğrenci/karne/özel dosya cache'e girmez. Canonical query key, query boyut sınırı ve DB host/port/database adının hash'iyle namespace vardır; bağlantı URL'si dosyaya yazılmaz.

Konum `STORAGE_DIR/public-cache-v174/<namespace>`; dizin 0700, dosya/geçici dosya 0600, atomik rename ve dosya fsync. En fazla 32 bellek girdisi ve 128 disk yanıt/retry kaydı, yanıt başına 512 KiB vardır. Bu, namespace başına cache dosyaları için yaklaşık 64 MiB + sınırlı bellek bütçesidir; eşzamanlı dolumda kısa süreli fazlalık olabilir. Aynı kullanıcı hesabındaki Passenger süreçleri aynı kalıcı STORAGE_DIR'ı görmelidir. Ayrı makineler/NFS için dağıtık kilit başarısı iddia edilmez.

Normal TTL 120 sn, negatif 404 TTL 10 sn, mağaza/kampüs durum TTL 15 sn. Sıcak hit DB'ye gitmez. Public yayımlanmış içerik aynı generation içinde bağlantı sorunu yaşarsa en çok 24 saat eski cache ile sunulabilir; **mağaza/kampüs gate'leri stale-open olmaz**. TTL geçmeden son bilinen kapı durumu en fazla 15 sn görünebilir; gerçek korumalı işlemler DB denetimine devam eder.

Dolum `wx` dosya kilidiyle süreçler arasında paylaşılır. Adminin ilgili yazıları önce güncel auth/rol kontrolünden geçer; writer/delivery bariyeri ve önce/sonra generation yenilemesi kullanır. Blog, cevap/görünürlük/kapak/toplu sınav, yayınevi/logo/transfer, takvim/toplu takvim/import, mağaza ve kampüs değişiklikleri kapsanır. Yayınevi ve optik anahtar değişiklikleri de public metadata'yı düşürür. Harici script/doğrudan SQL ile içerik değiştirmek bu HTTP invalidation akışının dışındadır; bakım sırasında API süreçleri durdurulmalı ve cache kontrollü temizlenmelidir.

Eski bir dolum yayın kaldırmadan önce başladıysa, kaldırmadan sonra eski cevabı gönderemez. Yönetici tarayıcısının bağlantıyı kesmesi, henüz tamamlanmamış DB yazısının bariyerini kaldırmaz. Aktif writer/delivery kilidi zaman doldu diye kırılmaz. İşçi zorla ölürken bu iki kilitten biri kalırsa sistem fail-closed 503 verir; uygulamalar durdurulup ölü PID/işlem sonu doğrulanarak yalnız ilgili kilitler operatörce temizlenmelidir. Canlı PID kilidi elle silinmez. Bu sınır güvenli veri tutarlılığı için kabul edilmiştir.

Public yükleme son tarihi 6,5 sn; kilit beklemeleri 2–2,5 sn ile sınırlıdır. Hata sonrası aynı DB namespace'inde 15 sn ortak retry dosyası yeni ve farklı soğuk URL'lerin DB'yi tekrar zorlamasını engeller. HTTP yanıtı zaman aşımına uğrasa da başlamış Prisma sorgusunu bu katman iptal edemez; DB/pool timeout'u ayrıca önemlidir. Üretim URL ayarı izinsiz değiştirilmedi.

DB hatası kişisel/yazma akışında 503 ve Türkçe uyarıdır; sahte veri veya başarılı kayıt yanıtı oluşturulmaz. İstemci kayıt durumunu doğrulamadan otomatik yazı tekrarına girmez. DB yeniden açılınca bağlantı havuzu toparlanması ve public 15 sn backoff'u kadar bekleme olabilir. Liveness, sıcak ana sayfa ve public araç kataloğu DB olmadan açılır. Önceden açılmış yerel dosya motorlarının hesaplaması DB'den bağımsızdır; **kesintide yeni yetkili araç oturumu açılması vaat edilmez**, auth fail-closed kalır.

## 4. Avatar ve veri bütünlüğü

Mevcut avatar silinmedi/taşınmadı. Rutin yetki/session sorgusunda yoktur; profil gerektiğinde aynı alanı okumaya devam eder. İlk admin girişindeki mevcut kullanıcı/MFA/profil okumalarında geniş alanlar hâlâ bulunabilir; ölçümde giriş kazancı sıfıra yakındır. Bunu değiştirmek için mevcut kimlik/profil sözleşmesini kıran bir veri taşıması yapılmadı.

Gerekirse ayrı, açık onaylı avatar geçişi: özel kalıcı `STORAGE_DIR/avatars`, 0700/0600; gerçek resim decode/type/boyut kontrolü, opaque UUID dosya adı ve atomik dosya yazma; auth'lu sahip/SUPER_ADMIN indirme ucu; hash/byte karşılaştırması; DB referansına transaction ile geçiş; eski inline değer ayrı şifreli geri dönüş kaydı olarak tutulur. Okuma çift formatı desteklemeden eski değer silinmez. Dosya yayına/public dizine konmaz; deploy/rollback storage'ı silmez. Şema/referans alanı, geri alma ve storage yedeği bu ayrı geçişte tasarlanıp doğrulanmalıdır. Bu ekin uygulaması için gerekli değildir ve çalıştırılmadı.

Hiçbir mevcut öğrenci/sonuç/revizyon silinmedi. Liste ve grant ID'leri önce mevcut kurum/yıl/rol kapsamından geçer. Parametreli SQL bu ID'lere uygulanır; isimle kurum eşleştirme yapılmaz. Karne ortalaması/net/yanlış cezası/rank/snapshot revizyonu aynı motoru kullanır. Rapor karşılaştırması, PDF metni ve Excel hücreleri önceki sürümle birebir doğrulandı. Hazır olma projeksiyonu geçersiz/sıralaması bozuk/Unicode sınırını aşan anahtarları da aynı Zod kurallarıyla reddeder; 22 gerçek SQL örneği transaction içinde test edilip yalnız test yazıları geri alındı.

## 5. Ölçümler ve kapasite

[Tüm 20 senaryonun tablo ve yöntemi](v174-neon-measurements.md). Her sürümde 60 örnek; 120 toplam. Gerçek Chromium/production SSR ana sayfası ayrıca altı örnekle ölçüldü. Sentetik hacim: mevcut anonim test altyapısı üzerine 129 büyük anahtar, 27 snapshot, 116 KiB avatar ve tek 400 öğrencili portal; üretim boyutlarıyla birebir aynı müşteri kopyası değildir. Öncesi ve sonrası DB kopyalarının başlangıcı aynıdır; giriş, MFA ve yeni kurum kaydı testleri birbirini kirletmez.

Eşit senaryo ağırlıklı bu ölçümlerde toplam **Prisma sonuç JSON baytı tahmini %84,51 azaldı**. Public sıcak okuma 0 SQL'dir. Public soğuk okumada küçük metadata sorguları eklendiği için SQL adedi artabilir. Korumalı 129 anahtarlık bayi listesinde yaklaşık 6,97 MB → 1,79 MB; mevcut hazır olma doğrulamasının küçük soru alanları okunmaya devam eder. Giriş/MFA ve yeni sonuç kaydı sorgularını güvenliği kaldırarak azaltma yapılmadı. Gerçek aylık Neon network transfer yüzdesi ölçülmedi; %80–95 üretim sonucu iddia edilmez.

5 GB bütçe için doğrudan kullanıcı sayısı hesaplanamaz. Kullanım modeli:

`aylık aktarım ≈ H × Σ(akış adedi × ölçülen Prisma sonuç B) + public soğuk dolum + bağlantı/sağlık/log/yedek/diğer trafik`

`H` protokol/JSON farkı için gerçek sayaçla kalibre edilmelidir. Aşağıdaki **H=2 varsayımı ölçüm değil**, emniyet payıdır; decimal GB kullanılır.

| Aylık örnek işlem karması | Adet | Bir işlem tahmini DB B | Toplam tahmini B |
|---|---:|---:|---:|
| Rutin admin yetki isteği | 50.000 | 1.256 | 62.800.000 |
| 129 anahtarlı bayi paneli | 300 | 1.791.035 | 537.310.500 |
| Sonuç kayıt listesi | 10.000 | 15.190 | 151.900.000 |
| Sonuç sınav listesi | 10.000 | 13.095 | 130.950.000 |
| 400 kişilik kohortta kişisel rapor | 500 | 612.308 | 306.154.000 |
| Yeni kurumda sonuç kaydı | 500 | 43.151 | 21.575.500 |

Bu örnek 1,211 GB Prisma tahmini, H=2 ile 2,421 GB; public soğuk doluma 0,5 GB ve login/sağlık/log/yedek/diğere 0,5 GB **ayrılmış bütçe** eklenirse 3,421 GB/ay olur. Bu adedi gerçek kullanıcı kotası olarak kullanmayın: tek kişi bir oturumda çok sayıda akış çalıştırabilir; polling görünür kaldıkça tekrarlanır. Aynı karmanın yaklaşık 1,65 katı 5 GB model sınırına ulaşır. H=3 varsayımında aynı karma yaklaşık 4,632 GB olur ve çok az pay kalır.

Diğerleri hariç 4 GB bütçe, H=2 ile yaklaşık 1.116 ağır bayi-paneli açılışı veya 3.266 büyük öğrenci raporuna yeter. Bu iki sınır **birbirine eklenemez**. 129 anahtarlı listeyi saatte çok kez yeniden okumak hâlâ pahalıdır; gerçek kullanımda önce yayınevi seçimi/sayfalı katalog tercih edilmelidir. Mevcut eski istemci liste sözleşmesi kaldırılmadı.

Public cache sınırsız ziyaretçi garantisi vermez. Bir hot URL 120 sn'de bir dolabilir; çok farklı URL/query ve bot taraması cache miss/eviction üretir. Public dolum adedi ve H bilinmeden 5 GB garantisi yoktur. Üretim yayınından sonra saatlik/günlük delta ile 3,5 GB'da gözden geçirme, 4 GB'da ağır işler/yedek/import planlama eşiği önerilir; otomatik özellik kapatma eklenmedi. 1 Ocak'a kadar yeni kod eski 5,23 GB tüketimi azaltmaz; bağlantı kesilmişse optimizasyon DB'yi kendiliğinden açamaz. [Neon plan/kota tanımı](https://neon.com/docs/introduction/plans) egress'i proje bazında tanımlar ve free limit dolumunda askıya alma belirtir. Kullanıcının hâlen aktif olduğunu bildirdiği hesapta fiilî durum panelden doğrulanmalıdır; ücretli geçiş yapılmadı.

## 6. PostgreSQL 18 yedek / restore

Yerel kabul `tests/e2e/neon-restore.cjs`: resmi PostgreSQL **18.7** sunucu ve pg_dump/pg_restore; yalnız `ks-neon-qa` konteynerindeki sentetik kaynak, yeni ayrı restore DB'si. Web/Git dışında özel `/tmp/ks-neon-backup-*` dizini 0700, dump 0600. 592.231 B sıkıştırılmış test dump'ı; 80 tablo, toplam 643 satır, 48 başarılı migration; her tablonun kayıt adedi ve sıralı canonical JSON satır digest'i birebir eşleşti. FK constraint'leri doğrulanmış halde yüklendi. Bu tekrar eden sentetik içeriğin iyi sıkışması üretim dump boyutu değildir. Kaynak ve restore DB/test kanıtları tutulur.

PostgreSQL 18 dump'ını 17 istemcisi alamaz; pg_dump sunucudan eski major olmamalı. 18→18 en düşük sürprizli yoldur; daha eski hedefe restore genel olarak garanti edilmez. Restore sürümü/extension/collation/rol izinleri ayrıca kontrol edilir. [PostgreSQL 18 pg_dump belgesi](https://www.postgresql.org/docs/18/app-pgdump.html).

Canlı yedek **ayrı kullanıcı onayı olmadan çalıştırılmaz**. `pg_dump -Fc` veriyi istemci aldıktan sonra sıkıştırır; dump dosyası küçüklüğü Neon egress'in aynı miktar olduğu anlamına gelmez. 43,77 MB fiziksel DB boyutu da network dump boyutu değildir. Bir defalık dump için örneğin 50–100 MB planlama payı ayrılabilir; bu ölçülmüş üst sınır değildir. Her gün böyle bir bütçeyle full dump almak aylık 1,5–3 GB pay tüketebilir. Geçerli erişim/sağlayıcı restore olanağı ve kota kontrol edilmeli; network limitinde bağlantı kapanmışsa pg_dump da çalışmayabilir. Ücretli paket alıp kapatma yoluyla sınır aşma uygulanmadı.

Onay sonrası işletim sırası:

1. Uygun PostgreSQL 18 araçları ve üretim sertifikası doğrulanır; gerçek binary yolu varsayılmaz. Kaynak read-only backup yetkisi ve ayrı restore hedefi belirlenir. Gerekli yazma dondurma/bakım penceresi planlanır. Kaynak database'de restore/reset/drop yoktur.
2. Public web kökü dışında `private-db-backups/<tarih>` 0700 hazırlanır. Credentials yalnız izinli ortam/gizli libpq service/passfile üzerinden; `.pgpass` 0600, TLS verify-full/CA doğrulaması; URL/şifre argv, Git, CI logu veya rapora yazılmaz.
3. Kullanıcının onayladığı `PGSERVICE` kaydıyla `pg_dump --format=custom --no-owner --no-acl --file <özel-dump>` alınır. stderr incelenir; SHA-256 ve sır içermeyen zaman/sürüm/backup referansı tutulur; dump ayrıca şifreli özel yedekte saklanır. Storage ayrı yedeklenir.
4. `pg_restore --list` ile içerik incelenir. İnternete kapalı, ayrı boş PostgreSQL 18 üzerinde `pg_restore --no-owner --no-acl --exit-on-error` çalıştırılır; gerçek kaynak adı hedef diye kullanılmaz. Önceki dolu DB'ye `--clean` uygulanmaz.
5. Bütün public tablo sayıları/digest'leri, FK'ler, Prisma migration adları/checksum'ları, kullanıcı/kurum/sonuç/grant/revizyon ilişkileri ve storage dosyaları doğrulanır. Kişisel veriyi çıktılayan audit/dump logları paylaşılmaz. Sonra yerel uygulamayla MFA/ilk şifre/iki kurum izolasyonu/TXT/PDF/Excel kabulü yapılır.
6. Kaynak yazmaya devam ettiyse dump anı ile kesim arasındaki yeni veriler ayrıca uzlaştırılmadan bağlantı değiştirilmez. Veri kaybı riski olan iki yönlü yazma yapılmaz. Üretim backup/restore kabulü bu sentetik testle kapatılmış sayılmaz.

## 7. Ücretsiz alternatifler ve geçiş planı

11 Aralık 2026'da resmî kaynaklar tarandı; servis açılmadı, belirli ücretsiz hesabın bölge/kapasite uygunluğu denenmedi.

| Aday | Doğrulanan ücretsiz sınır | Sürüm / bağlantı / bölge | Bu proje açısından karar |
|---|---|---|---|
| Aiven PostgreSQL Free | 1 GB disk, 1 CPU, 1 GB RAM, ağ maliyeti dahil; tek node, SLA/destek yok | Yeni servislerde PG18 varsayılanı duyurulmuş. Free 20 bağlantı, pooling yok. Free'de kesin cloud/region seçilemez; sağlayıcı bölgeyi değiştirebilir. | 43,77 MB veri için boyut uygundur. Trafik açısından güçlü aday; bölge/KVKK gereksinimi ve 20 bağlantı sınırı kabul edilmeden üretim hedefi değildir. |
| Supabase Free | 500 MB DB, 5 GB normal egress + ayrı 5 GB cached egress, iki aktif proje, bir hafta hareketsizlikte pause | Nano 60 doğrudan/200 pooler client, varsayılan pool 15; direct IPv6, shared session pooler IPv4. Avrupa/Frankfurt seçenekleri var, fiilî kapasite değişebilir. Resmî güncel sürüm belgeleri PG17'yi doğruluyor; bu taramada hosted Free için PG18 garantisi doğrulanamadı. | Salt Prisma DB trafiği normal egress'tir; cached egress ek bir doğrudan DB kotası değildir. Aynı 5 GB sorununu tek başına çözmez. PG18 kaynağını otomatik 17'ye restore ederek geçiş önerilmez. |

Aiven belgeleri ağ maliyetinin dahil olduğunu bildirir; ayrı sayısal aylık egress/throughput sınırı bu kaynaklarda verilmez. Bu, sınırsız bant genişliği veya her trafik düzeyinde üretim garantisi olarak yorumlanmamalıdır.

Aiven kaynakları: [Free sınırları](https://aiven.io/docs/products/postgresql/concepts/pg-free-tier), [network dahil kapsam](https://aiven.io/free-postgresql-database), [PG18 varsayılan duyurusu](https://aiven.io/changelog/d5a0877d-f713-44e6-acc2-42e90ccc982a), [Free bölge seçimi kısıtı](https://aiven.io/docs/products/postgresql/get-started). Belgede bölge seçilemediği için tanıtım sayfasındaki genel “bölge seçin” anlatımı Free taahhüdü olarak alınmadı.

Supabase kaynakları: [fiyat/kota](https://supabase.com/pricing), [normal/cached egress](https://supabase.com/docs/guides/platform/manage-your-usage/egress), [Nano bağlantıları](https://supabase.com/docs/guides/platform/compute-and-disk), [IPv4/IPv6 bağlantı modları](https://supabase.com/docs/guides/database/connecting-to-postgres), [bölgeler](https://supabase.com/docs/guides/platform/regions), [PG17 sürüm açıklaması](https://supabase.com/changelog/45827-deprecation-notice-support-for-postgres-14-ending-on-1st-july-2026), [Prisma bağlantı belgesi](https://supabase.com/docs/guides/database/prisma).

Her iki aday da standart PostgreSQL bağlantısı sunar; mevcut Prisma PostgreSQL veri katmanı kullanılabilir. Uygulamaya Supabase Auth/SDK veya yeni Node sürücüsü eklemek gerekmez. TLS/CA, transaction/advisory kilitler, extension/collation, Prisma Client ve migration kapısı **seçilen gerçek hizmette** yeniden test edilmelidir. CPanel IPv4-only ise Supabase direct IPv6 yerine resmî session pooler seçeneğinin transaction/kilit davranışı doğrulanmalıdır; migration/dump için uygun direkt/session bağlantı ayrıca gerekir.

Aiven 20 bağlantıda örnek bütçe: en fazla dört API worker × `connection_limit=3` = 12, bakım/backup için 2, yönetim ve reserve için 6. Bu sadece taslak bütçedir; çalışan cPanel worker sayısı ve sağlayıcının ayırdığı slotlar doğrulanmadan URL'ye uygulanmaz. Tek Prisma Client **süreç başına** birdir; dört worker dört havuz demektir. Daha çok bağlantı düşük trafik garantisi vermez. Neon pooled endpoint veya Passenger worker adedi de izinsiz değiştirilmedi.

Ücretsiz geçiş ancak kullanıcı aday/bölgeyi onayladıktan sonra: yeni hizmet → ayrı PG18 hedefte sentetik restore+Prisma/kilit/MFA/karneler → onaylı canlı dump ve yazma dondurma → doğrulanmış son restore → sayaç/digest/storage kabulü → ayrıca onaylı bağlantı değişimi → kontrollü smoke ve izleme. Eski Neon branch'i silinmez. Hedefte yeni yazı başladıktan sonra yalnız eski URL'ye dönmek veri geri alma değildir; kesim sonrası kayıtları uzlaştırmadan rollback yapılmaz. Veridyen'de mevcut PostgreSQL hizmetinin olup olmadığı hosting desteğiyle ayrıca doğrulanmalıdır; bu oturum yeni sunucu açmadı.

## 8. Değişen dosyalar

Neon başlangıç kopyasına göre uygulama değişiklikleri: API `auth.ts`, `catalog-routes.ts`, `institution-benchmarks.ts`, `institution-routes.ts`, `optical-catalog.ts`, yeni `optical-metadata.ts`, `optical-routes.ts`, yeni `public-response-cache.ts`, `publisher-pages.ts`, `result-routes.ts`, `result-snapshot-storage.ts`, `security-errors.ts`, `server.ts`, `student-portal.ts`. Web `blog-preview.tsx`, `cevap-anahtarlari/library.tsx`, `owner-arcade.tsx`, `page.tsx`, `panel/schedule-import.tsx`, `panel/system-center.tsx`, `session-observer.tsx`, `student-result-panel.tsx`; lib `blog-posts.ts`, `home-public-cache.ts`, `visible-polling.ts`.

Regresyon ve yerel QA: `tests/neon.test.ts`, `tests/optical.test.ts`, `tests/unified-catalog.test.ts`, `tests/run.ts`, `tests/e2e/neon-*.cjs`; Test Merkezi JSON'u, bu rapor/ölçüm/TSV/plan, ana sürüm raporu/manifest ve README/CHANGELOG/PROJECT_MEMORY/cPanel belgesi güncellendi. Bütün sürümün incelenebilir path manifesti [v174-release-files.txt](v174-release-files.txt) içindedir. Önceden var olan `docs/v149-page-stage.patch` korunur ve manifestte değildir. `test-results`, özel dump, env veya müşteri storage'ı manifestte yoktur.

## 9. Test kanıtı ve kalan kabul

Güncel test sayıları ve son build doğrulaması [sürüm raporundaki Neon eki](v174-release-report.md) ile birlikte okunmalıdır. Ham Test Merkezi E2E satırları, rapor üreticisinin kendisi o betikleri çalıştırmadığında `not_run` kalır; burada belirtilen ayrı yürütmelerin kanıtları kendi JSON dosyalarındadır. Ham kanıt `test-results/neon/` altındadır ve manifest dışında kalır. Önceki v1.7.4 kabulü yeni optimizasyon için otomatik çalışmış sayılmaz.

Node/Test Merkezi **467/467**, yayın/verify/migration kapısı **54/54**, Prisma validate ve statik varlık preflight başarılıdır. Başlıca yeni kabul: 20 akış/120 HTTP ölçümü; altı gerçek Chromium/production SSR ölçümü ve 390 px görünüm; DB kapalı ana sayfa/araç kataloğu; çok süreçli cache/invalidation/session iptali/kesinti; okuma-yayın kaldırma/istemci iptali yarışları; 22 hazır olma projeksiyonu; 10 birebir JSON/ortalama/PDF/XLSX karşılaştırması; PG18 80 tablo/48 migration restore. Mevcut 14 kurum/tek oturum/izolasyon HTTP grubu yeni PG18 ortamında tekrar çalıştırıldı. Node/Test Merkezi'nin son sonucu sürüm raporunda belirtilir.

Kalan dış kabul: gerçek Neon transfer delta'sı ve kota kapanma davranışı; cPanel/LiteSpeed/Passenger ortak dizin kilidi, worker/connection/disk bütçesi ve ani işçi ölümü kurtarması; gerçek üretim dump/izole restore; seçilecek sağlayıcının gerçek PG18/bölge/bağlantı uygunluğu; bütün rollerin uçtan uca tarayıcı zaman çizelgesi, CAPTCHA/SMTP ve fiziksel cihazlar. Geniş yük/chaos testi yapılmış sayılmaz.

Yayın öncesi kullanıcı onayı, üretim backup/restore ve v1.7.4'ün mevcut 48 migration/Client kapısı gerekir. Yeni optimizasyon için migration/seed/backfill yoktur. Quick Publish/verify/rollback motorları değiştirilmedi. Kalıcı `STORAGE_DIR` korunur; public cache gerekirse yalnız API'ler durmuşken temizlenir, `settings/home-statistics.json`, TXT, PDF/özel dosya ve mevcut kullanıcı storage'ı silinmez. Yayın sonrası gerçek sayaçlarla H ve cache miss karması kalibre edilmeden 5 GB kapasitesi kesinleştirilemez.


Son üretim build kabulü: API tsc ve Web build, Prisma validate, 48 migration checksum/Client kapısı ve statik preflight başarılı. `neon-final.cjs` yalnız **localhost:4012 / localhost:3198** üzerinde gerçek DB sağlığı, API/Web commit/sürüm ve panel JS/CSS byte eşleşmesini; derlenmiş API'nin güncel source digest ile **467/467** Test Merkezi raporunu sunmasını doğruladı (`test-results/neon/final.json`). İlk yerel build etiketi denemeleri mevcut 32 karakter kapısından reddedildi; tam SHA'dan programlı önekle build alınarak kapı geçildi. Yayın motoru değiştirilmedi.

İş sonunda yalnız bu görevin localhost API/Web süreçleri ve `ks-neon-qa` konteyneri durduruldu. Sentetik kaynak/kopya/restore verileri, özel yerel dump ve görsel/ham kanıtlar korundu; üretim dump'ı alınmadı. Üretim backup/restore, yeni sağlayıcı ve bağlantı/yayın işlemleri açık onay bekleyen dış işlerdir.
