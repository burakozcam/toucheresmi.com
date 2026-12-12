# v1.7.5 yayın kabulü — 12 Aralık 2026

Kullanıcı güncel Aiven yedeği, kalıcı public cache kilit düzeltmesi, kontroller ve başarılıysa v1.7.5 commit/GitHub push işlemini onayladı. Bu bölüm son kaynak durumunu belgeler; aşağıdaki önceki yerel teslim kayıtları tarihseldir. **Hosting'e yayın bu oturumda uygulanmadı.** [cPanel yayın/doğrulama/geri dönüş komutları](v175-cpanel-release.md).

## Güncel Aiven yedeği ve korunmuş ayarlar

- Özel referans: `v175-aiven-20261212T185833Z/backup-20261212T185841Z-dfd017`. Yedek Git/HTTP kökü dışındaki mevcut özel işletim dizininde 0700/0600 izinleriyle saklanır.
- PG18 custom archive: **1,589,162 byte**, SHA-256 `d3fc7829decb7d92a1e8b4e1d6a986308ee7a3ce7f459b280a7057d10357d041`.
- Aiven'de verify-full CA/TLS ve **READ ONLY REPEATABLE READ / exported snapshot** kullanıldı. Canlı yazma, migration, bağlantı değişimi veya üretime restore yok.
- Ayrı **ağsız yerel PG18** restore: **80 tablo**, 6207 satır; bütün tablo sayımları/içerik SHA-256 özetleri, katalog, 48 migration/checksum, kısıtlar, indeks geçerliliği ve sequence arşiv durumu eşleşti. `pg_amcheck` geçti. Restore konteyneri durduruldu; özel yedek ve doğrulama kanıtı korundu.
- Aiven'e salt okunur **Prisma 6.19.3** strict CA SELECT/transaction ve mevcut release DB kapısı geçti: **48 migration**, Client/schema uyumu ve `ScoreProfile.examType`. Bu, mevcut lockfile sürümüdür; tam 6.8.2 runtime kabulü iddiası yok. Gerçek cPanel Client kapısı Quick Publish sırasında ayrıca zorunludur.
- `.env` ve altı özel Aiven bağlantı/CA dosyası başlangıç SHA-256 değerleriyle birebir aynı. Canlı DATABASE_URL/CA/DB ayarlarına dokunulmadı; **Neon silinmedi veya bu işlem için bağlanılmadı**. Prisma kaynak ağacı başlangıç HEAD ile aynı; yeni migration **0**, toplam **48**. Dependency lock yalnız 1.7.5 sürüm etiketlerinde değişti.

## Kalıcı delivery.lock düzeltmesi

`public-cache-lock.ts` kilit sahipliğini tam PID + boot/start kimliği ile önce özel dosyaya yazar ve hard link ile atomik yayınlar. Ölü delivery/fill kilidinin kurtarılması Linux Python3 `fcntl` kernel kilidi altında tekrar sahiplik/inode kontrolüyle sıralanır. PID yeniden kullanımı tanınır; eski PID-only kilitlerde yalnız kesin ölü sahip kurtarılır. Release tek seferlik ve aynı inode sahipliğine bağlıdır. Canlı sahip, `writer.lock`, symlink ve belirsiz/bozuk kilit otomatik kaldırılmaz. Python/izin yoksa güvenli kapalı kalır; Quick Deploy yeni Linux `/proc` + Python3 `fcntl` kapısıyla aktarımı engeller. Yeni npm paketi eklenmedi.

İkinci kalıcı düzeltme: **HIT veya MISS yanıtı delivery kilidini beklerken bağlantı kapanmışsa**, daha sonra alınan kilit hemen bırakılır. Daha önce kaçırılmış `finish/close` olayının canlı worker'a ait kilidi sonsuza kadar tutması önlendi. Yönetici yazısı sürerken client kopmasının yazma bariyerini kaldırmaması korunur. Cache 503 yanıtları `no-store` taşır.

## Son doğrulama

| Kontrol | Sonuç |
|---|---|
| Güncel kaynak Test Merkezi / offline Node | **468/468**, 0 hata/atlanan; **56,92 sn** |
| Quick Deploy / verify-release / DB kapısı | **55/55**; yeni runtime ön kontrolü dahil |
| Odaklı kilit senaryoları | **10/10**; gerçek worker SIGKILL, dört süreçle kurtarma/dışlama, eski kilit, PID yeniden kullanımı, canlı sahip/writer, idempotent release, belirsiz/symlink, Python yokluğu |
| Gerçek HTTP, sentetik handler / DB bağlantısız | **5/5**; ölü delivery sonrası MISS/HIT, HIT/MISS beklerken kopan istemci, eski writer'ın no-store 503 ile korunması |
| Mevcut sentetik localhost cache yazma yarışları | **3/3**; yayından kaldırma ve kopan admin yanıtında bariyer |
| Güncel API TypeScript + varlık kopyalama | Başarılı |
| Aiven salt okunur Prisma / 48 checksum / Client | Başarılı |
| Statik izinler, sürüm/dependency lock, Prisma ağacı, diff | Başarılı |

Genel Node raporu son kaynak özetiyle bir kez yenilendi. Web kaynakları bu ek aşamada değişmediği için önceki başarılı **Web production build / 6 Chromium grubu / kurum HTTP / PDF kabulü tekrar çalıştırılmadı**; aşağıdaki tarihsel kanıt geçerlidir, yeni kaynak özetiyle yeniden çalıştırılmış sayılmaz. Güncel Test Merkezi'nde üç gerçekten yeniden çalıştırılmış betik `passed`, diğer 260 betik `not_run` görünür; tarihsel kabul `test-results/v175/acceptance-before-lock-fix.json` içinde korunur. Yerel Web build'i localhost içindir; cPanel kendi geçici production build'ini almalıdır.

İlk sandbox denemeleri localhost dinleme/süreç izinleri nedeniyle çalışmadı; gerekli yerel kontroller izinli ortamda geçti. Eski QA konteyneri durmuş olduğundan ilk yazma yarışı testi bağlanamadı; yalnız mevcut sentetik konteyner başlatılıp test tamamlandı ve tekrar durduruldu. Başarısız hazırlık denemeleri başarı sayılarına eklenmedi. UI testleri, geniş cache/DB kesinti paketi ve fiziksel cihaz/gerçek GPS kabulü tekrarlanmadı.

[İncelenmiş release manifesti](v175-release-files.txt). `.env`, özel CA/bağlantılar, DB yedeği, test fixture'ları ve başlangıçtan kalan `docs/v149-page-stage.patch` commit kapsamı dışındadır. GitHub hedefi `burakozcam/toucheresmi.com`, bağlı kullanıcı ve depo sahibi `burakozcam` olarak doğrulandı. İlk otomatik incelemenin hedef güveni itirazı bu kanıtla giderildi. Standart HTTPS push terminal kimlik doğrulaması bulunmadığından çalışmadı; bağlı GitHub oturumunun blob yazma çağrısı da `403 Resource not accessible by integration` verdi. **Yerel release commit hazır, GitHub push tamamlanamadı; uzak main başlangıç `337639d` üzerinde kaldı.** Devam için yerel Git kimlik doğrulaması veya GitHub bağlantısına içerik yazma erişimi gerekir; yeni yayın onayı gerekmez. Main için force push yapılmaz. Hosting sonrası canlı sürüm/commit ve public API kabulü cPanel komutlarında zorunludur.

---

# KurumsalSınav v1.7.5 — yerel teslim ve kabul

11–12 Aralık 2026. Başlangıç HEAD: `337639d0bae02953f81b186fe9e8fdbfb6f3706d`. Kullanıcı v1.7.4 yayınının başarılı olduğunu bildirdi. **Commit, push, deploy ve üretim veritabanı bağlantısı yapılmadı.**

## Uygulama

- **Ortak tasarım:** `design-system.css/tsx`; açık/koyu renk tokenları, boşluk/köşe/gölge, semantik butonlar, ikon kutuları, bölüm başlıkları, durum etiketleri, ayar switchleri, boş durum ve native onay penceresi. Form, tablo, modal, navigasyon, katalog, genel site, giriş ve panel yüzeyleri ortak tokenlara bağlandı. Ağır UI bağımlılığı eklenmedi. Eski dosyalardaki işlevsel stiller korunup son yüklenen ortak adaptörlerle birleştirildi; eski CSS dosyalarının tamamının silindiği iddia edilmez.
- **Kapsam:** [33 rota, 112 panel bileşeni ve bağımsız araç envanteri](v175-work-plan.md). Ana sayfa/özellikler/footer, girişler ve genel sayfalar, yönetici/bayi/kurum/öğrenci yüzeyleri, işler, kurum yönetimi, karne seçimi ve iframe araçları yeni ortak sistemi kullanır. Kampüs/oyunların mevcut canvas çizim motorları korunur; her modülün bütün alt durumları ayrı görsel testten geçirilmiş değildir.
- **Kurum yönetimi:** kompakt kayıt listesi; gerçek konum, giriş adresi, şifre ve hesap durumları. Detayda iletişim, giriş adresi, şifre, aktiflik ve 11 izin için bağımsız işlem alanları. Kurum adı/konum düzenlemesi mevcut Kurumlar ekranına hedefli geçer ve mevcut konum onay kurallarını kullanır. Listeye dönüş filtreli tek kayıtta takılmaz; dışarıdan farklı kurum seçimi önceki formu yeniden kullanmaz.
- **Switchler:** kurumun 11 izni/aktifliği, bayi aktifliği/işlem ve menü izinleri, sayaç yayın/görünürlük ayarları ve mağaza kayıt aktifliği mevcut alanlara bağlıdır. Açık/Kapalı ve kaydedilmeyen kurum değişiklikleri metinle gösterilir. Birçok diğer mevcut boolean kontrol ortak form stilini kullanır; bütün checkbox'ların switch'e çevrildiği iddia edilmez.
- **İşler:** mor/amber/turkuaz kategori seçimi, seçili kategorinin gerçek toplamı ve sayfa sayacı, kompakt kayıtlar, eksik bilgi etiketi ve boş durum. Kategori başına mevcut tek sayfalı istek korunur; diğer kategoriler için sayı uydurulmaz veya ek istek yapılmaz. Kayıttan dönüldüğünde liste yeniden okunur.
- **Asistan:** gerçek logo, mor/turkuaz koç yüzeyi, karşılama, gerçek son sonuç tarihi ve analiz açılınca mevcut kazanımlardan beslenen özet kartları. Verisi olmayan güçlü yön/tekrar alanı başarı iddiası yerine inceleme çağrısı gösterir. Mevcut yerel yanıt motoru, aşamalı metin/kartlar, durdurma, yeni sohbet, eski mesajı okurken kaydırmayı koruma ve veri sınırları sürer; yeni AI servisi yok.
- **Karne/araçlar:** yedi şablonun mevcut PDF motorundan, yalnız örnek öğrenci verisiyle üretilmiş WebP ilk sayfaları. Seçim, gerçek PDF önizlemesi ve indirme ayrı işlemlerdir. Galeri panel içinde kalır ve mobilde iki sütundur. PDF araçlarında üst/alt düğmeler aynı motoru kullanır; modern dosya/işlem yüzeyleri, mevcut ad/boyut ve gerçek durumlar korunur. İstemci işlemleri sunucuya taşınmadı.
- **Yardım sistemi:** yeni kontroller mevcut üreticiyle envantere alındı; yardım kayıtlarının JSX ile birebir eşleşmesi yeniden doğrulandı. Test Merkezi gerçek test sonuçlarını ve ayrı çalıştırılan betiklerin kanıtını gösterir.

## Şifre sorununun gerçek nedeni

Eski “Şifre Oluştur / Sıfırla” düğmesi kayıt yapmıyor, yalnız şifre alanını açıyordu. Gerçek submit uzun formun sonundaydı. Aynı submit giriş adresi, iletişim, aktiflik ve tüm izinleri birlikte gönderiyordu; adres doğrulaması da şifre işlemini engelleyebiliyordu. Üst paneldeki “Hesaplar” düğmesi ise o ekranda bulunmayan `main-action` öğesine tıklamayı deniyordu. Bu iki belirsiz etkileşim kaynakta doğrulandı. Hash/parola motorunda kanıtlanmış bir arıza bulunmadı; eski ve yeni gerçek HTTP şifre akışları geçti.

Yeni şifre düğmesi alanın hemen yanındadır. Türkçe alan hatası, göster/gizle ve mevcut 8–128 karakter/yaygın parola kontrolü kullanılır. Sıfırlama etkilenen kurumu ve oturum/cihaz iptalini açıklar. Şifre oluşturma aktifliği değiştirmez; etkinleştirme ayrı kaydedilir. İşlevsiz üst işlem kaldırıldı.

Yeni UI aynı endpoint'in **PATCH** yöntemine yalnız ilgili alanı gönderir; mevcut **PUT** uyumluluğu korunur. İzin kaydı yalnız değişen anahtarları gönderir ve mevcut transaction/advisory kilidinde güncel JSON ile birleştirir. İletişim/izin kaydı hesap oluşturmaz ve şifre, adres veya aktifliği değiştirmez. Başarıdan sonra hedef kurum sunucudan yeniden okunur; diğer bölümlerin taslakları korunur. Taze admin MFA, scrypt, tek aktif oturum, ilk şifre değişikliği, oturum/cihaz iptali ve kurum izolasyonu korunur. Şifre istemci logu/URL/kalıcı depolamasına yazılmaz.

## Konum

Yalnız `/sonuclar` öğrenci numarası girişinde **Konumumu Kullan** vardır. İlk tık paylaşım açıklamasını açar; ikinci açık eylem tarayıcı iznini ister. İzin verilirse güncel koordinatlar doğrudan tarayıcıdan BigDataCloud'a gider. Koordinat/IP paylaşımı ve servisin anonim konum eşleştirmesini iyileştirme amacı kullanıcıya açıklanır. Uygulama API'sine koordinat gönderilmez, DB/log/depolamaya yazılmaz; sürekli takip veya IP tabanlı konum yedeği yoktur.

Türkiye il/ilçe kaynağı kullanılır. İl kodu/adı ve yalnız açık idari ilçe sınırı eşleştirilir; belirsiz veya düşük doğruluklu ilçede manuel seçim kalır. Ret, zaman aşımı ve servis hatası Türkçe açıklanır. Konum özelliği adminin başka kurumu düzenlediği formlarda gösterilmez. CSP gereken servis origin'ini ekler; konum Permissions-Policy izni yalnız `/sonuclar` için `self` olur.

Servis anahtar/hesap gerektirmeyen ücretsiz tarayıcı endpoint'idir. Ticari kullanım ve güncel cihaz koordinatlarıyla doğrudan istemci çağrısı şartları incelendi: [ticari kullanım](https://www.bigdatacloud.com/docs/article/can-i-use-your-free-api-on-my-commercial-website), [adil kullanım](https://www.bigdatacloud.com/docs/article/fair-use-policy-for-free-client-side-reverse-geocoding-api), [veri işleme modeli](https://www.bigdatacloud.com/docs/article/why-is-reverse-geocoding-api-free). Canlı GPS/üçüncü taraf yanıtı ayrıca ölçülmedi; tarayıcı kabulünde izin ve servis yanıtı kontrollü simüle edildi.

## Son kabul

Bütün DB/HTTP testleri mevcut, atılabilir localhost PostgreSQL ortamlarında yapıldı. Yeni DB kopyası oluşturulmadı. Sayılar test/assertion ve betik grubu olarak ayrıdır.

| Kontrol | Sonuç | Süre |
|---|---|---|
| Node/Test Merkezi | **468/468**, 0 başarısız/atlanan/çalıştırılmayan | **58,69 sn** |
| Quick Publish / verify / DB kapısı testleri | **51 + 3 = 54/54** | **3,77 + 0,03 sn** |
| Mevcut kurum/platform HTTP | **14/14** grup | Ayrı kronometre kaydı yok |
| Mevcut kurum giriş kimliği HTTP | **5/5** grup | Ayrı kronometre kaydı yok |
| Yeni bağımsız işlem/MFA/eşzamanlı izin HTTP | **5/5** grup | Yaklaşık 2 sn, log zaman damgaları |
| Chromium üretim kabulü | **6/6** grup, 0 pageerror | **17,33 sn** |
| Mevcut Neon cache/çok süreç/DB kesintisi | **6/6** grup | Yaklaşık 20 sn, log zaman damgaları |
| Gerçek PDF kabulü / örnek önizleme üretimi | **9/9** kontrol; yedi şablon | Ayrı kronometre kaydı yok |
| Web production build | Başarılı | Son build yaklaşık **42 sn** |
| API TypeScript / varlık kopyalama | Başarılı | Ayrı kronometre kaydı yok |
| Prisma validate / salt okunur DB kapısı | Başarılı; **48 migration/Client uyumu** | — |
| Statik dosya izinleri / diff kontrolü | Başarılı | — |
| Derlenmiş API/Web localhost release kontrolü | **1.7.5**, JS/CSS/başlangıç HEAD etiketi eşleşti; derlenmiş Test Merkezi **468/468** | — |

Geliştirmede hedefli kontroller kullanıldı. İlk tam regresyonda yardım envanteri testi başarısızdı; üreticiyle düzeltildi, ilgili test ve son tam regresyon geçti. Web için toplam üç build alındı (yaklaşık 45/44/42 sn); sonraki build'ler kurum geçişi ve zorunlu yardım envanteri kabul düzeltmeleri içindir. Başarısız ilk denemeler final başarı sayısına eklenmedi.

Test Merkezi arşivindeki **254 diğer/eski/alternatif e2e betiği tekrar çalıştırılmadı**, `not_run` kalır. Aynı kaynak özetiyle gerçekten çalıştırılan yedi betik ayrıca kanıtlandı. Bu, 468 Node testinde çalıştırılmayan test olduğu anlamına gelmez. reCAPTCHA'nın mevcut istemci/sunucu kodu ve anahtar yapılandırması korunur; doğrulayıcı regresyonları Node paketindedir. Gerçek Google challenge, fiziksel telefon klavyesi, Safari/Firefox, hosting ve yük kabulü yapılmadı.

## Görsel kanıtlar

`test-results/v175/` Git dışında kalır. Temsilî 320/390/768/1366/1440/1920 genişlikleri, açık/koyu tema ve azaltılmış hareket kullanıldı. Ana sayfa, giriş, admin, işler, kurum detay/şifre/izinler, bayi/kurum/öğrenci portalları, asistan, karne seçimi/gerçek PDF, PDF aracı ve konum incelendi. Diğer 15 genel/form/hata rotasında yükleme/taşma kontrolü var; her rota ve alt akış için ayrı görsel onay iddiası yoktur.

- [Kurum masaüstü](../test-results/v175/institutions-desktop.png) · [mobil/koyu](../test-results/v175/institutions-mobile-dark.png)
- [Asistan masaüstü](../test-results/v175/assistant-desktop.png) · [mobil/koyu](../test-results/v175/assistant-mobile-dark.png)
- [Ana sayfa](../test-results/v175/home-desktop.png) · [İşler](../test-results/v175/tasks-desktop.png)
- [Karne seçimi](../test-results/v175/report-selection-mobile.png) · [Gerçek PDF](../test-results/v175/report-preview-mobile.png)
- [PDF aracı](../test-results/v175/pdf-tools-mobile-dark.png) · [Konum](../test-results/v175/location-mobile.png)

## Performans, sürüm ve sınırlar

Public cache, süreçler arası tutarlılık, auth geçerliliği, küçük liste projeksiyonları, sayfalama ve görünür-sekme polling kodları korunur. Her kart/switch/tuş vuruşu için yeni istek yoktur. Kurum kaydından sonra doğru durumu almak için tek hedefli yeniden okuma vardır. Ana sayfa sayaçları mevcut JSON mimarisindedir; public okuma DB sorgusu üretmez. Altı gerçek cache/kesinti grubu geçti; üretim Neon egress/latency ölçümü yapılmadı, sayısal üretim tasarrufu iddiası yoktur.

**Yeni migration: 0. Yeni npm bağımlılığı: 0.** Zincir 48'dir. Google reCAPTCHA, MFA, DNS/SSL/domain/proxy, DATABASE_URL ve Quick Publish motoru değiştirilmedi. Cloudflare/Turnstile kurulmadı. Kök/API/Web/lock/statik sürüm etiketi 1.7.5 oldu.

[Dosya manifesti](v175-release-files.txt). `.env`, sırlar, fixture oturumları, gerçek kullanıcı verisi ve DB yedekleri manifest dışındadır. Başlangıçtan kalan `docs/v149-page-stage.patch` korunur ve manifest dışındadır. Yerel build localhost API adresine göre üretilmiştir; üretim artefaktı olarak taşınmamalıdır. Kaynak henüz commit edilmediğinden yerel HEAD etiketi başlangıç commit'ini gösterir, yeni bir yayın commit'i değildir.

Açık kalan kabul: gerçek GPS/harici servis, fiziksel cihaz klavyesi, diğer tarayıcılar, bütün modaller/alt akışların tek tek görsel kabulü ve gerçek hosting. Commit/push/yayın kullanıcı onayı olmadan yapılmadı.


### Aiven geçişi sonrası public cache kilidi düzeltmesi

Canlı v1.7.4 public API, ölü PID sahibi delivery.lock nedeniyle503 verirken aynı Prisma sorgusu cache dışından200 verdi. v1.7.5 için tam sahiplik kaydının atomik yayınlanması, Linux/Python3 fcntl ile eşzamanlı ölü kilit kurtarmanın sıralanması, PID yeniden kullanım kontrolü ve sahipliğe bağlı tek seferlik release eklendi. Canlı sahip ve writer.lock otomatik kaldırılmaz; Python3 yoksa belirsiz kilit güvenli biçimde kapalı kalır. Cache503 yanıtları no-store olur.

Yalnız `node --import tsx tests/public-cache-lock.cjs` ile5 odaklı senaryo geçti: ölü delivery kurtarma/eşzamanlı dışlama, canlı sahip koruması, ölü writer bariyerini koruma, eski release'in yeni kilidi silememesi ve PID yeniden kullanımı. DB, uygulama build'i ve genel regresyon çalıştırılmadı; önceki genel test sonuçları bu ekten önceki duruma aittir. Canlıya kod aktarımı yapılmadı.
