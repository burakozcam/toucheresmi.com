> **Güncel sürüm adayı: v2.1.0** — Yerel teknik kabul kullanıcı tarafından onaylandı. Genel lise, YKS öğrenci gelişimi, kurum raporları, gizlilik ve ilk açılış düzeltmeleri dahil. Google gerçek yapılandırma tamamlanana kadar kapalıdır. [Teknik kabul](docs/v210-continuation-results.md) · [Yayın hazırlığı](docs/v210-publish-preparation.md) · [cPanel komutları](docs/v210-cpanel-release.md). Canlı işlemler operatör tarafından yürütülecektir. Aşağıdaki notlar tarihseldir.

> **Güncel güvenlik sürümü adayı: v2.0.2** — PDF araçlarında zorunlu dinamik yetkilendirme, eski statik kopyaların güvenli kaldırılması ve kalıcı hosting koruması. [Sonuç raporu](docs/v202-release-report.md) · [cPanel yayın/kabul/rollback](docs/v202-cpanel-release.md). Commit, push, deploy ve canlı DB bağlantısı yapılmadı. Aşağıdaki sürüm notları tarihseldir.

> **Güncel ara sürüm adayı: v2.0.1** — tamamlanan 1, 2 ve SEO 8–12. aşamalar. [Yayın hazırlığı](docs/v201-release-report.md) · [cPanel ve kabul komutları](docs/v201-cpanel-release.md). Henüz commit/push/yayın yapılmadı. Kalan v2.1.0 işleri [ilerleme kaydında](docs/v210-progress.md) korunur. Aşağıdaki eski sürüm notları tarihseldir.

> Güncel sürüm: **v1.7.5 — ortak tasarım sistemi ve bağımsız kurum işlemleri**. [Teslim, test ve görsel kabul raporu](docs/v175-release-report.md) · [Kapsam envanteri](docs/v175-work-plan.md). Kullanıcı v1.7.4 yayınının başarılı olduğunu bildirdi. Yeni migration veya bağımlılık yok; zincir 48. 12 Aralık 2026: commit/push onaylı; Aiven yedeği yerel restore ile doğrulandı, canlı DB ayarları korundu. [cPanel yayın komutları](docs/v175-cpanel-release.md). Hosting yayını bu oturumda uygulanmadı. Aşağıdaki v1.7.4 kayıtları tarihseldir.

> 11 Aralık Neon optimizasyon eki: [kaynak/güvenlik/yedek/kapasite raporu](docs/v174-neon-report.md) · [20 akışta yerel öncesi/sonrası](docs/v174-neon-measurements.md). Yeni migration/bağımlılık yok; üretim erişimi, commit/push veya yayın yapılmadı. Ölçülen tahmini DB sonuç boyutu, gerçek Neon network tüketiminden ayrıdır.

> Güncel yerel sürüm: **v1.7.4 — kurum portalı, tek aktif oturum ve kalıcı ana sayfa istatistikleri**. [Kapsam, testler ve yayın raporu](docs/v174-release-report.md) · [cPanel işletimi](docs/cpanel-operations.md). **Dört eklemeli migration gerekir; canlıya uygulanmadı.** Üretim DB backup/restore kabulü ve kullanıcı yayın onayı gerekir. Commit/push yapılmadı. Kullanıcı v1.7.3 canlı yayınının başarılı olduğunu bildirdi. Aşağıdaki eski sürüm notları tarihseldir.

> Tarihsel yerel sürüm: **v1.7.2 — ortak asistan arayüzü ve yayın hazırlığı**. [Teslim raporu](docs/v172-release-report.md) · [Canlı yayın ve geri dönüş planı](docs/v172-live-readiness.md). Kabul edilen stabilizasyon `56b65a1` commit'inde korunur. Canlı yayın için ayrıca kullanıcı onayı gerekir.

> Tarihsel yerel sürüm: **v1.3.5**. [Sürüm raporu](docs/v135-release-report.md) ve [dağıtım prosedürü](DEPLOYMENT.md). Yeni migration hazırdır; canlıya uygulanmamıştır. Mağaza varsayılan kapalıdır. Öğrenci erişimi akademik yıl ve doğrulanmış sonuç bağlantılarıyla çalışır.

# Kurumsal Sınav v1.3.4 — Yerel geliştirme

v1.3.4; ana sayfa, ortak sınav/anahtar yönetimi, kompakt rapor ayarları, TXT öneri yüklemesi ve standart konum seçimlerini geliştirir. Mevcut puanlama ve Excel şablonları korunur. Yeni migration/bağımlılık ve canlı deployment yoktur.

- [v1.3.4 raporu](docs/v134-release-report.md) · [Dağıtım prosedürü](DEPLOYMENT.md)
- [Ayrıntılı v1.3.3 teknik raporu](docs/v133-release-report.md)
- [Kalıcı proje hafızası](PROJECT_MEMORY.md)
- [Değişiklik kaydı](CHANGELOG.md)

Node 24.22.1 ile 238/238 regresyon, gerçek HTTP/PostgreSQL 22+7 senaryo grubu, tarayıcı 9+6 grup, API/Web build ve Prisma kontrolü geçti. Güncel npm audit tamamlanamadı; dış registry'ye dependency metadata aktarımı otomatik onay denetimince reddedildi. Node 18 desteklenmez; Node 22 veya bu sürümde doğrulanan Node 24 kullanın. Kapasite ve canlı hizmet kabulünün sınırları rapordadır.

## v1.3.2 tabanı ve önceki geçiş bilgileri


Bayi izolasyonu, işlem yetkileri, yayınevi/bölge kuralları, günlük öğrenci kotası, faaliyet takibi, geri alınabilir sonuç silme, sınırlı yönetici temsil oturumu ve 2FA eklendi. Kurum sahipliği API ve veritabanında sabittir. Yönetici TOTP zorunlu, bayi TOTP isteğe bağlıdır; oturumlar ve güvenilir cihazlar iptal edilebilir.

Mevcut ve yeni bayilerde **bütün işlem yetkileri açık, bölge serbest, kota sınırsızdır**. v1.3.1 lacivert/mavi öğrenci odaklı ziyaretçi tasarımı ve A4 karne düzeni korunur; PDF'ler web sitesinin orijinal K SVG logosunu kullanır. Misafir sonuçları genel kurum listesi yerine kişisel erişim koduyla açılır. Canlı veritabanı değiştirilmedi ve otomatik dağıtım yapılmadı.

- [v1.3.2 yayın, migration ve kontrollü geçiş raporu](docs/v132-release-report.md)
- [Güvenlik denetimi, bulgular ve kalan riskler](docs/v132-security-audit.md)
- [195 yöntem/yol çiftinin API envanteri](docs/v132-endpoint-inventory.md)
- Önceki tasarım raporları: [v1.3.1](docs/v131-release-report.md), [v1.3.0](docs/v130-release-report.md).

Node 22'de 232 regresyon testi, gerçek yerel PostgreSQL/HTTP üzerinden 22 güvenlik senaryo grubu ve gerçek Web/API üzerinden 9 tarayıcı senaryo grubu geçti. Tam ve production npm audit sonucu 0 bildirilen açıktır; bu sonuç bütün saldırılara karşı garanti değildir. Hosting/TLS, canlı Neon yetkileri, SMTP ve canlı yedeğin geri yüklenmesi ayrıca operatör doğrulaması gerektirir.

**Mevcut kurulumdan geçiş:** Önce DB/dosya/anahtar yedeği ve staging doğrulaması yapın. Mevcut `JWT_SECRET` ve TXT anahtarını koruyun; ayrı `MFA_ENCRYPTION_KEY` (64 hex), production `RATE_LIMIT_STORE=database` ayarlayın. Kontrollü migration sonrasında eski yayımlanmış sonuçlar için `npm run security:index-public-codes -w @optik/api` elle çalıştırılmalıdır. Eski oturumlar yeniden giriş yapar; yönetici ilk girişte TOTP kurar. Tam sıra ve geri dönüş sınırları yayın raporundadır. Bu komutları bu çalışma canlıda çalıştırmadı.

Yerel güvenlik testleri yalnız sentetik veriye ayrılmış PostgreSQL `127.0.0.1:55442/ks_v132` ve ayrı migration DB'siyle çalışır. `tests/e2e/v132-security.cjs` çalışırken API port 4000'i kullanır; `V132_KEEP_SERVER=true` tarayıcı testi için açık bırakır. Web'i `localhost:3110` ile açıp `python3 tests/e2e/v132-ui.py` çalıştırın. `test-results/v132/` sahte hesaplar, token'lar ve kurtarma ekranları içerir, Git dışında kalmalıdır. Bunları canlı DB'ye yönlendirmeyin veya GitHub'a yüklemeyin. Eski ziyaretçi mock testi `tests/e2e/v131-public.py` ayrıca korunur.

## Windows 11 ve Linux: kısa kurulum

Node.js 22 (doğrulanan 22.16.0), npm 10 ve Git kurun. VS Code'da depo kökünü açın. Windows PowerShell:

```powershell
npm ci
Copy-Item .env.example .env
# .env: yerel PostgreSQL DATABASE_URL, 32+ karakter JWT_SECRET ve yerel STORAGE_DIR ayarlayın.
# Yönetici TOTP kurulumu için ayrıca MFA_ENCRYPTION_KEY: 32 rastgele byte / 64 hex karakter.
npm run db:generate
npm test
npm run build
# Ayrı iki terminalde:
npm run dev:api
npm run dev:web
```

Linux'ta kopyalama komutu `cp .env.example .env`; diğer npm komutları aynıdır. `npm ci` mevcut kilit dosyasını kullanır. Özel SheetJS paket kaynağına ve yerel OCR bağımlılıklarına erişim gerekir. API'nin `apps/api/.env` ve Web'in `apps/web/.env.local` dosyaları da desteklenir; kabuk/cPanel değişkenleri önceliklidir. Ortak kök `.env`, her iki uygulamada okunur. Derlemede `NEXT_PUBLIC_API_URL` gerekir; örnekte `http://localhost:4000` yerel geliştirme için verilmiştir. Canlıda gerçek HTTPS API adresini **build öncesinde** ayarlayın; NEXT_PUBLIC değişkenleri bundle'a gömülür. Secret key'in başına NEXT_PUBLIC eklemeyin.

Sitemap hatasının nedeni Windows dosya yolu değildir: eski örnekte olmayan API URL'si, sitemap modülü yüklenirken hata veriyordu. Eksik değişken artık derlemenin başında açık mesaj verir. Kök örnekle Linux/Node 22 derlemesi doğrulandı; gerçek Windows işletim sistemi testi bu ortamda yapılmadı.

`db:generate` migration uygulamaz. Yalnız yeni ve boş **yerel** PostgreSQL için adresi kontrol ettikten sonra `npm run db:migrate:deploy` çalıştırılabilir. Kullanıcıları korumak için otomatik seed/reset çalıştırılmaz. `npm test` gerçek DB kullanmaz; yerel/test API localhost dışını reddeder. `ALLOW_REMOTE_DATABASE=true` yalnız ayrı test DB'si için bilinçli bir istisnadır. Üretim bağlantısını yerel .env'ye kopyalamayın. Canlıda mutlak STORAGE_DIR ve mevcut şifreleme anahtarını koruyun.

## reCAPTCHA v2/v3 ve Google değişkenleri

API: `NODE_ENV=production`, `RECAPTCHA_ENABLED=true`, `RECAPTCHA_SECRET_KEY`, `WEB_ORIGIN=https://kurumsalsinav.com`; `RECAPTCHA_HOSTNAME` boşsa WEB_ORIGIN hostname'i alınır. Varsayılan risk eşiği `RECAPTCHA_MIN_SCORE=0.5` (0–1). `www` kullanılıyorsa tam browser hostname'ini tanımlayın. Web build: `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` ve gerçek `NEXT_PUBLIC_API_URL`. API'de `RECAPTCHA_SITE_KEY` opsiyonel public fallback'tir; ayrı Web anahtarı normal kurulumdur. Yerel geliştirmede RECAPTCHA_ENABLED=false kullanılabilir; üretimde anahtarsız veya iki sağlayıcının da kapalı olduğu API başlamaz. Turnstile gerekiyorsa tek sağlayıcı kuralı geçerlidir.

Varsayılan `RECAPTCHA_VERSION=v3`; token yalnız gönderimde üretilir. v2 checkbox için API’de `RECAPTCHA_VERSION=v2` ve ayrı `RECAPTCHA_V2_SECRET_KEY`, Web build sırasında `NEXT_PUBLIC_RECAPTCHA_V2_SITE_KEY` ayarlayın. Opsiyonel API public fallback `RECAPTCHA_V2_SITE_KEY` değeridir. v2 anahtarları v3 anahtarlarıyla değiştirilemez. Dar ekranlarda gerçek Google compact widget kullanılır. Giriş, kayıt/kurum başvurusu, iletişim, sonuç sorgusu ve özel kodla PDF alma sunucuda doğrulanır. Davetle hesap kurma, hesap şifresi değiştirme ve yetkili yönetici şifre sıfırlaması da backend CAPTCHA doğrulamasından geçer. Güvenlik metni güncellendi; hukuki işletim kararları [yayın raporunda](docs/v127-release-report.md) ayrıca belirtilir. Gerçek Google anahtarıyla canlı kabul testi yapılmadı.

Search Console: `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`. GA4: `NEXT_PUBLIC_GA4_ID`, hesapta otomatik ölçümleri kapattıktan sonra `NEXT_PUBLIC_GA4_APPROVED=true` ve kullanıcı analitik izni gerekir. Varsayılan durumda Google analitiği çalışmaz. GTM için `NEXT_PUBLIC_GTM_ID`, denetimden sonra `NEXT_PUBLIC_GTM_APPROVED=true` ve aynı analitik izni gerekir. GTM etkinse doğrudan GA4 yüklenmez. Container yalnız temizlenmiş `ks_public_page_view` olayını kullanmalı; DOM/form/otomatik history etiketleri açılmamalıdır. Search Console/GTM hesapları kurulmuş veya doğrulanmış sayılmaz.

## v1.2.9 doğrulama

Node 22/npm 10 ile `npm test` ve `npm run build` çalıştırın. [Yerel kabul rehberi](tests/e2e/README.md#v129-uçtan-uca-sınav-ve-pano-kabulü) gerçek PostgreSQL/API, admin ve bayi girişleri, Calc panosu, 7108/Özdebir değerlendirmesi ve Excel/PDF çıktılarının doğrulamasını açıklar. Microsoft Excel uygulaması ve gerçek Google anahtarlarıyla test bu Linux ortamındaki kabul kapsamına dahil değildir.

## v1.2.8 doğrulama

Node 22 ve npm 10 ile `npm test` ve `npm run build` çalıştırın. Gerçek PostgreSQL/HTTP ve tarayıcı kabulünün kurulum ve çalıştırma adımları [tarayıcı testleri rehberinde](tests/e2e/README.md#v128-gerçek-postgresql-ve-tarayıcı-kabulü) bulunur. Bu yerel test derlemesi üretime doğrudan taşınmaz; canlı API adresi ve gerçek public CAPTCHA anahtarıyla yeniden derlenir. Resmî Ankara puan profili ile gerçek Google/cPanel/Neon kabulünün sınırları [yayın raporunda](docs/v128-release-report.md) açıklanır.

## v1.2.7 doğrulama komutları

`npm test` anonim regresyonları çalıştırır; `npm run test:report` salt okunur Test Merkezi raporunu günceller. Yerel gerçek kaynaklar için aşağıdaki komut yalnız bellekte DB taklidi kullanır, dosyaları Git'e kopyalamaz ve kimlik bilgisi yazdırmaz:

```powershell
node --import tsx tests/verify-local-ozdebir.cjs "C:/özel/optik.txt" "C:/özel/anahtar.xlsx" "C:/özel/özdebir.bldm"
```

Tarayıcı kabulünü ayrı terminallerde çalıştırın: `node --import tsx tests/e2e/v127-api.cjs` (yalnız test API'si, 127.0.0.1:4000), `npm run start -w @optik/web -- --hostname 127.0.0.1 --port 3100` (önce build) ve Playwright/Chromium kurulu Python ile `python tests/e2e/v127-ui.py`. Test API'sini canlıya dağıtmayın. Bu test anonim kaynakları gerçek önizleme/onay/kayıt handler'larına verir; veritabanı yöntemleri bellektedir, gerçek PostgreSQL kabulü değildir.

**v1.2.6:** Özdebir sözel/tek optik ders konumları, ayrı yüklemelerde oturum birleştirme, başlangıç puanlı sınav profilleri ve gerçek O8126 karne regresyonları. Ortak paylaşım yönetimi, korumalı PDF bağlantıları, davet sonrası oturum, yeni parola politikası, kampüs aktarımı ve yerel tarayıcı OCR eklendi.

[Detaylı sürüm ve kabul raporu](docs/v126-release-report.md) · [Değişiklik kaydı](CHANGELOG.md). **Yeni additive Prisma migration gerekir; canlıya uygulanmadı.** Gerçek Limit PDF kabulü bekliyor. O8126'da altı hedef puan eşleşir; verilen katsayıların beş karnedeki 0,001 gösterim farkı raporda açıklanır.

Node.js 22 üzerinde `npm ci`, `npm run db:generate`, `npm test`, `npm run test:report` ve `NEXT_PUBLIC_API_URL=https://GERCEK-API-ADRESI npm run build` kullanın. Web prebuild yerel OCR varlıklarını üretir; `public/vendor/ocr/` dağıtıma dahil edilmelidir. Canlı DB için migration yalnız yetkili yayın adımında çalıştırılır. Root/Tesseract sistem kurulumu gerekmez.

**v1.2.1 RC:** Katsayısız değerlendirme, hesap açmadan kişisel kodla sorgu, belirgin karne türleri, ayrı sınav tanımı/anahtar akışı, avatar düzeltmesi ve salt okunur Test Merkezi. [RC raporu](docs/v121-release-report.md) · [Hosting/taşınabilirlik](docs/v121-hosting-portability.md). ProBook ve CAPTCHA çalışmaları kapsam dışıdır; push/deploy yapılmadı.

**v1.2.0:** Sistem 7108 yerleşiminin eski kayıttan etkilenmesi düzeltildi; tüm kayıtlar üzerinden tahmin, bağımsız hesaplı gerçek PostgreSQL kabul testi, profesyonel varsayılan PDF’ler, öğrenciye özel erişim, belirgin arama ve Google reCAPTCHA v2 hazırlığı. Canlı değiştirilmedi. [15 başlıklı kabul raporu ve örnek PDF’ler](docs/v1.2.0-kritik-kabul-raporu.md).

**v1.1.9:** Bağımsız karne/liste şablonları, kademe filtresi, Sonuçlar ekranında öğrenci girişi, FMT tahmini/dönüştürücü ve isteğe bağlı sunucu doğrulamalı Turnstile. Testler, yapılandırma ve 7108 ortam farkı incelemesi [sürüm raporunda](docs/v1.1.9-release.md).

**v1.1.8 RC:** FMT kütüphane ve arama akışı, TXT/FMT/sınav seçimi, panel metinleri, karşılama alanı ve profil görünümü sadeleştirildi. Değerlendirme motoru ve kurum erişim kapsamı korunmuştur. Doğrulama kapsamı [v1.1.8 RC raporunda](docs/v1.1.8-rc-release.md).

**v1.1.4:** Satır bazında sınıf/yayınevi/kaynak içeren toplu FMT kuyruğu; bağımsız hata/tekrar deneme; A/B/C/D PDF seçenekleri ve yalnızca Kurumsal Sınav logosu; SUPER_ADMIN toplu yayınevi logoları (yalnızca web Cevap Anahtarları), sabit login arka planı ve gerçek 404 üzerinde mevcut kuş oyunu. Yeni migration hazırlanmıştır, uygulanmadı. Node >=20.9 ve API için görsel çözümleme/optimizasyon bağımlılığı sharp 0.35.5 gerekir. [Teslim ve dağıtım raporu](docs/v1.1.4-release.md).

**v1.1.3:** Kazanım kodu olmadan onaylı cevap anahtarı/PDF; SUPER_ADMIN Sistem Merkezi (IP izleme modu), özel klasör/dosya ve zamanlanmış paylaşım, görselli blog/profil, sayfa/metin/resim eklenebilen PDF Editörü, takvim ve mobil arayüz düzenlemeleri. Yeni geriye uyumlu migration hazırlanmıştır; uygulanmadı. [Teslim, testler, sınırlar ve canlıya geçiş sırası](docs/v1.1.3-release.md).

**v1.1.1:** F / Fernus ve O / Okulizyon kazanım dosyasından tek yüklemeyle cevap anahtarı ve arşiv kaydı; tam düzenlenebilir önizleme ve açık onay; çoklu FMT kuyruğu, koordinat/TXT/okuyucu doğrulaması ve toplu kayıt. Son kritik ek için `20261109010000_fmt_validation` migration'ı hazırlanmıştır; canlıda çalıştırılmadı. [Kullanım ve doğrulama](docs/v1.1.1-release.md).

**Yeni sınav akışı:** Ayrı yükleme/sonuç ekranları, sınıf listeleri ve analiz, kontrol özeti ve anahtar düzeltmelerinde sonuç sürümleri. `20261108210000_result_revisions` migration'ı gerekir; [kullanım ve dağıtım notları](docs/7108-optical-evaluation.md#ayrı-yükleme-ve-sonuç-akışı).

**v1.0.6:** Gerçek örneklerle doğrulanan [Palme 8050 hazır yerleşimi](docs/8050-layout.md), kaynak/hedef FMT arasında TXT dönüştürme, indirilebilir kontrol raporu, genişletilmiş FMT alan/sabit tanımları ve gerçek giriş sayfasında kurumsal hareketli gradient. [Sürüm ve doğrulama notları](docs/v1.0.6-release.md).

**Öğrenci / veli erişimi:** Bayi hesap ve açık sonuç bağlantısı oluşturur, sonucu yayımlar; öğrenci/veli `/sonuclarim` ekranında yalnızca kendi karnelerini görür. Bayilere **FMT İndir** menüsü eklendi. Yeni migration ve kullanım: [öğrenci/veli portalı](docs/student-parent-portal.md).

**7108 optik değerlendirme:** Tek sınav kaydı üzerinden bağımsız ana sayfa/değerlendirme görünürlüğü, yayınevi → sınıf → sınav seçimi; admin FMT ve soru bazında cevap anahtarı ekleme; bayi TXT yükleme/önizleme, oturum birleştirme, A/B kitapçık eşleştirme, kayıtlı sonuç geçmişi, Excel listesi ve PDF karne akışı eklendi. Kurulum ve yeni migration bilgisi: [7108 kullanım ve doğrulama notları](docs/7108-optical-evaluation.md).

Next.js Web, Node.js API ve PostgreSQL/Prisma tabanlı sınav yönetim uygulaması.

v1.0.5: 2.500 satırlık düzenlenebilir Excel takvimi, onaylı yayınevi/seri eşleştirme, yükleme geçmişi ve güvenli geri alma; derslik düzeltmeleri, mobil oyunlar, tek kullanımlık hesap kurulumu ve kurumsal OG görseli. Ayrıntılı değişiklikler, test sınırları ve GitHub/cPanel adımları [sürüm raporunda](docs/v1.0.5-release.md), özet [changelog dosyasında](CHANGELOG.md).

## Kullanılan teknoloji seti

- **Backend:** Node.js 20+, TypeScript, Express, Zod. REST API ve modüler Express router yapısı.
- **Frontend:** Next.js App Router ve React. Yönetim panelleri ve herkese açık başvuru sayfaları aynı uygulamada.
- **Veritabanı:** PostgreSQL ve Prisma ORM. Kurum/bayi ilişkileri ve veritabanı migrasyonları için uygundur.
- **Kimlik doğrulama:** bcrypt parola özeti ve imzalı JWT. Rol seçimi arayüz kolaylığıdır; yetki API tarafında kullanıcı kaydından doğrulanır.
- **Dosya yükleme:** API'de Multer ve özel dosya deposu; TXT arşivi şifrelidir ve public web kökünde tutulmaz.
- **PDF:** Sunucuda PDFKit, metin doğrulamada PDF.js; tarayıcı araçlarında pdf-lib/PDF.js.
- **Test ve kalite:** node:test/tsx regresyonları, gerçek localhost PostgreSQL/HTTP ve Playwright tarayıcı kabulü. CI/deployment önerileri altyapı yol haritasındadır.

## Başlangıç

1. Node.js 20+ ve PostgreSQL 16+ kurun.
2. `cp .env.example apps/api/.env` komutuyla API ortam dosyasını oluşturup bağlantı, güçlü JWT anahtarı ve `ADMIN_EMAIL` / `ADMIN_PASSWORD` değerlerini düzenleyin. Admin parolası en az 12 karakter ve en fazla 72 UTF-8 bayt olmalıdır.
3. `npm install`
4. `npm run db:generate`
5. `npm run db:migrate`
6. `npm run db:seed` (ilk süper yöneticiyi oluşturur; admin bilgileri `.env` içindeki `ADMIN_EMAIL` ve `ADMIN_PASSWORD` değerlerinden alınır ve parola bcrypt ile hash'lenir.)
7. Ayrı terminallerde `npm run dev:api` ve `npm run dev:web`.

API varsayılan olarak `http://localhost:4000`, web uygulaması `http://localhost:3000` adresindedir. Web'in API adresini farklı bir ortamda `NEXT_PUBLIC_API_URL` ile belirtin. Giriş sayfasındaki **Üye ol** formuyla gönderilen üyelik talepleri varsayılan olarak `PENDING` durumundadır; yönetici onayı olmadan kullanıcı hesabı oluşturulmaz ve giriş yapılamaz. Süper yönetici panelindeki **Sistem Kullanıcıları → Üyeler** bölümünden talepler ve kayıtlı kullanıcılar listelenebilir, onaylanabilir, erişimleri kapatılabilir veya ilişkili kayıtlar izin verdiğinde silinebilir. Yönetici mevcut şifreleri göremez; yeni şifre belirleme isteği API'de bcrypt ile hash'lenerek kaydedilir. İncelenmiş başvuruların parola özetleri tutulmaz; bekleyen başvuruların parola özeti onay sırasında kullanıcı hesabına aktarılır. Admin e-posta ve ilk şifre yalnızca API `.env` dosyasındaki `ADMIN_EMAIL` ve `ADMIN_PASSWORD` değerlerinden seed edilir; gerçek değerleri kaynak koduna veya depoya eklemeyin. Yönetici tarafından kapatılan veya silinen hesapların mevcut JWT oturumları da sonraki API isteğinde geçersiz kılınır.
İletişim formunun otomatik e-posta gönderebilmesi için API `.env` dosyasında SMTP sağlayıcınızın `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` ve sağlayıcınızda doğrulanmış `SMTP_FROM` değerlerini ayarlayın. `CONTACT_EMAIL` varsayılanı `destek@kurumsalsinav.com` adresidir. SMTP parolalarını kod deposuna eklemeyin. Web farklı bir port veya domaindeyse API'deki `WEB_ORIGIN` değerini o adrese ayarlayın.

## v1.0.2 geliştirmeleri

v1.0.2; süper yönetici için yayınevi ve cevap anahtarı yönetimini, bayi kapsamlı kurum ekleme/listelemeyi ve sınav kayıt ekranını içerir. Kurum tekrarları normalize edilmiş kurum adı, il ve ilçe birlikte değerlendirilerek engellenir; aynı isim farklı il veya ilçelerde kullanılabilir. Benzer kayıt girişimleri otomatik hesap askıya alma yerine yönetici inceleme listesine alınır. Cevap anahtarlarının görünen yayın tarihi `publishedAt` alanında tutulur; kayıt oluşturulma zamanı korunur. Herkese açık cevap anahtarı detayları yalnızca yayımlanmış kayıtlardan üretilir.

`apps/api/prisma/migrations/20261106220000_v1_0_2_management` migration'ı mevcut kayıtları silmez veya sıfırlamaz. Eski kurumlara mevcut satırları korumak için benzersiz geçiş anahtarı verilir; cevap anahtarı yayın tarihi başlangıçta `createdAt` değerinden doldurulur. Üretim ortamında migration uygulanmadan önce yedek alınmalı, migration çıktısı incelenmeli ve ayrıca açık onay alınmalıdır. `migrate reset`, `db push` veya seed bu özellikleri yayımlamak için kullanılmamalıdır.

Web tarafında sürüm `apps/web/config/site.ts` üzerinden yönetilir. Yayımlanmış cevap anahtarı detay sayfaları, canonical/meta verileri, `robots.txt` ve `sitemap.xml` desteklenir. Yönetim ve giriş sayfaları indekslemeye kapalıdır. Doğrulanamayan kişi atıflı motivasyon alıntıları kullanılmamıştır; panel mesajları ayrı bir JSON dosyasında proje adına yazılmış özgün metinlerdir. Mevcut gizlilik politikası sayfası bulunmadığından footer'a böyle bir bağlantı eklenmemiştir.

## v1.0.3 geliştirmeleri

### Yönetici hesapları, takvim ve değerlendirme şablonu v2

Yönetici **Üyeler → Kullanıcı ekle** üzerinden bayi hesabı açabilir. Geçici şifre yalnızca oluşturma yanıtında gösterilir; veritabanında bcrypt özeti tutulur. `mustChangePassword` işaretli kullanıcılar yalnızca hesap bilgisini okuyabilir ve `/api/account/password` üzerinden kendi şifresini belirleyebilir. Diğer korunan API uçları bu işlem bitene kadar 403 döner. Yeni şifre belirlenince önceki token geçersiz olur ve yeni oturum verilir.

`/sinav-takvimi`, sınıf (1–12 / TYT / AYT) ve ay filtreli herkese açık takvimdir. Aynı güne birden fazla yayınevi sınavı eklenebilir; gün kutusunda ilk dört sınav ve tümünü açan bağlantı bulunur. Kapsam ve eşleşen yayımlanmış cevap anahtarı detay sayfasındadır. Yönetici panelinde açılır sınıf/yayınevi listeleri içeren Excel şablonu, yükleme önizlemesi, tek kayıt ekleme/düzenleme ve toplu silme bulunur. Excel yeni kayıt ekler; aynı yayınevi/sınıf/deneme/tarih tekrarları transaction ile reddedilir. Yayınevi sistemde önceden bulunmalıdır. Excel'de tarih sütunu metin biçimindedir: YYYY-AA-GG.

**Bu özellikler için `20261108000000_account_setup_exam_schedule` migration'ı gerekir.** Mevcut kullanıcılara `mustChangePassword=false` eklenir; mevcut kayıtlar silinmez. Yeni takvim tablosu eklenir. API'nin yeni sürümü yayımlanmadan önce yedek, gerçek migration geçmişi ve SQL incelenerek migration uygulanmalıdır; bu çalışma canlı migration çalıştırmaz. Önceden bildirilmiş başarısız migration konusu için aşağıdaki dağıtım uyarıları geçerlidir.

Değerlendirme şablonu v2'de öğrenci cevapları ders başına tek hücrede yazılır (örn. 8 soru: `ABCD--EA`; boş soru `-`). Eski soru-sütunlu v1 şablonlar da okunur. İsteğe bağlı Kazanım Kodu / Kazanım Adı sütunları Cevap Anahtarı sayfasına eklenir. Karne; 100/500 yerel ölçek, renkli/siyah beyaz çıktı, ders grafikleri, dosyadaki okul/şube sırası, kazanım analizi ve isteğe bağlı soru bazında aynı okulun diğer öğrencilerinin doğru oranını içerir. Karşılaştırmaya yalnızca aynı dosyadaki aynı okul öğrencileri dahildir; Türkiye geneli karşılaştırma yapılmaz. İptal sorular puandan ve soru oranlarından çıkarılır.

LGS ve YKS soru sayıları/ağırlıkları 2026 MEB/ÖSYM kılavuzlarından `apps/web/config/exam-presets.ts` içine kaynaklarıyla eklenmiştir. TYT %33/%17/%33/%17; AYT SAY/EA/SÖZ alanları ve tüm 160 soruluk kitapçık için ayrı seçenekler vardır. YKS yüzdeleri yerel net hesabında soru sayısına bölünür. Resmî puanlar standart puan ve yıllık sınav istatistikleri gerektirdiğinden burada üretilmez. 500 ölçeği resmî LGS/YKS puanı değildir. Yeni kılavuz çıktığında kaynaklar ve yapılandırma güncellenmelidir.

Cevap Anahtarları'nda **Toplu ekle**, en fazla 100 dosyayı ayrı sınav satırları olarak hazırlar; her satırın yayınevi/sınıf/adı düzenlenebilir ve kazanım dosyası eşlenebilir. Yüklemeler sırayla ve ayrı işlemlerle yapılır; başarılı satırlar tekrar gönderilmez. Bağlantı hatası sonrası tekrar denemeden önce kayıt listesini kontrol edin. Dosyalar hem herkese açık hem yönetici indirmelerinde yayın adı/yayınevi/sınıf ve dosya türüne göre yeniden adlandırılır.

**K ile Uçma Zamanı** ve **Kıvrıla Kıvrıla K** ayrı menü öğeleridir. Karşılama ile özlü sözler tek kutudadır; 50 farklı kaynaklı söz arasında ileri/geri gidilir. Yabancı eserlerden kısa alıntılar Türkçe çeviri olarak işaretlidir. Bildirim lambası kaldırılmış, menü yatay taşması ve yayınevi durum hizaları düzenlenmiştir.

`/pdf-duzenleyici`, mevcut araçların yanında kamera/dosya ile belge tarama sunar. Kamera yalnızca kullanıcı isteğiyle ve HTTPS/localhost ortamında izin verilirse açılır; kapanışta medya izleri durdurulur. Tarama; siyah beyaz, gri veya renkli görünüm, kontrast/eşik, 90° dönüş ve kenar kırpma içerir. PDF/PNG/JPG/JPEG/WebP çıktıları desteklenir; çoklu görseller ZIP olur. OCR ve perspektif düzeltme yapılmaz. PDF'den görsele dönüşüm ve görseller arası dönüşümde PNG/JPEG/WebP seçilebilir. `/verilerinizin-guvenligi` gerçek uygulama önlemlerini, dış kaynakları ve sertifika doğrulama sınırlarını açıklar; bağımsız güvenlik sertifikası iddiası içermez.

### Önceki arayüz geliştirmeleri

- `/sinav-degerlendir`: Düzenlenebilir ders/soru/katsayılarla Excel şablonu indirme; doldurulmuş XLSX dosyasını doğrulama; öğrenci, toplu karne ve okul/şube listeleri. En fazla 500 öğrenci, 300 soru ve 10 MB desteklenir. Dosyalar tarayıcıda işlenir; öğrenci verisi API'ye gönderilmez. PDF çıktısı yazdırma penceresindeki **PDF olarak kaydet** seçeneğiyle alınır. İptal sorular hesap dışıdır. Katsayılı net resmî LGS/YKS puanı değildir.
- Cevap anahtarları dizini sunucuda oluşturulur; yayınlar ilk HTML'de, sayfalama bağlantıları ve CollectionPage/ItemList verisiyle sunulur. Filtreli sayfalar yinelenen indeksleri önlemek için noindex/follow kullanır. Yeni değerlendirme sayfası site haritasına eklenmiştir.
- Ana sayfada cevap anahtarı talep formu, değerlendirme bağlantısı, hareketli kurumsal gradient ve LGS/YKS sayaçları; footer'da v1.0.3. Tarihlerin resmî kaynakları sayaçlarda bağlantılıdır. Talep mesajları mevcut yönetici gelen kutusuna etiketli metin olarak gider; otomatik yayımlama yapılmaz.
- Mola alanında K logosuyla rastgele kuleli uçuş ve yılan oyunları; klavye/dokunmatik kontroller, duraklatma ve cihazda en iyi skor. Sözlerin gerçek kişi atıfları ve kaynak bağlantıları bulunur.
- Liste düzenleyicide sayısal oturum doğrudan eklenir; düğme Excel indirme alanında da bulunur. Derslik düzenleme/silme diyalogları iframe içinde çalışabilen sayfa içi diyaloglardır. Okul Adı ve Sınıf/Şube sütunları tanınır; öğrenci numarası okul bazında, TC ayrı kimlik türü olarak kontrol edilir.
- SheetJS CE 0.20.3, lisansıyla birlikte `apps/web/public/vendor` içinde tutulur. Excel işlevleri çalışma anında dış CDN istemez. PDF araçlarının diğer kütüphaneleri ve mevcut Tailwind/font kaynakları dış bağlantı kullanmayı sürdürür.

Hesap ayarları `/api/account` üzerinden veritabanına kaydedilir. Şifre değişince önceki JWT geçersiz olur; bu sürüme geçişte eski token biçimini kullananların yeniden giriş yapması gerekir. Cevap anahtarı yüklemeleri dosya doğrulamasından sonra ilişkili kayıtları tek işlemle oluşturur; başarısız yüklemeler temizlenir. Girişte 10 dakikada 20, kayıtta 30 dakikada 8 istek/IP sınırı vardır. Sınırlar tek API sürecinin belleğinde tutulur; birden çok API süreci arasında paylaşılmaz. Ters proxy arkasında gerçek istemci IP'si için barındırma yapılandırması ayrıca doğrulanmalıdır; uygulama doğrulanmamış forwarded başlıklarına güvenmez.

Bu değişiklikler yeni migration gerektirmez. FMT/öğrenci modüllerinin eksik özellikleri ve okul yöneticisinin sınav ekranı kapsamı değiştirilmemiştir. `npm test` hesaplama, XLSX geri okuma, oturum iptali, hız sınırı ve liste dağıtım senaryolarını çalıştırır. Tarayıcı içi yazdırma ve mobil etkileşimler için canlı öncesi tarayıcı kontrolü gerekir.

v1.0.3; sınav listesinde kampüs alanı olmadan derslik tanımlamayı, esnek Excel sütun eşleştirmeyi, kampüs/seans bazında kapasiteyi, sırayla veya dengeli dağıtımı, sabit/aynı/farklı derslik kurallarını ve yazdırılabilir yoklama çizelgelerini ekler. Yoklama çıktısı tarayıcının yazdırma ekranından **PDF olarak kaydedilir**; sunucu tarafında PDF dosyası saklanmaz. Excel ve öğrenci listeleri tarayıcıda işlenir.

İletişim mesajları artık SMTP yapılandırması olmasa da veritabanındaki yönetici gelen kutusuna kaydedilir. `SUPER_ADMIN` için `/api/admin/contact-messages`, `/api/admin/contact-messages/:id`, `/api/admin/audit-logs` ve `/api/admin/audit-log-users` API'leri eklendi. Başarılı yönetim değişiklikleri ve giriş denemeleri hassas istek gövdeleri kaydedilmeden denetim kayıtlarına alınır. Yayınevi silme ilişkili sınav, cevap anahtarı veya talep bulunursa engellenir.

Yeni veritabanı tabloları için `apps/api/prisma/migrations/20261107190000_v1_0_3_contact_audit` migration'ı eklendi. Migration mevcut tabloları veya kayıtları silmez. Üretime geçmeden önce yedek alın, migration SQL'ini ve gerçek veritabanı migration durumunu inceleyin; bu geliştirme kapsamında canlı migration veya deployment çalıştırılmamıştır. Optik TXT dönüşümü için örnek FMT/TXT kayıt dosyaları depoda bulunmadığından herhangi bir optik kayıt konumu/formatı tahmin edilmemiş ve dönüşüm desteği tamamlandı olarak sunulmamıştır.

## cPanel production dağıtımı

v1.1.2 için güncel bağımlılıklar, Passenger başlangıcı, migration sırası ve doğrulama sınırları: [v1.1.2 dağıtım raporu](docs/v1.1.2-release.md). Aşağıdaki tarihsel genel notları uygulamadan önce bu raporu izleyin.

Web uygulamasındaki API istekleri `NEXT_PUBLIC_API_URL` üzerinden yapılır (giriş/kayıt, yönetici üyelik/kullanıcı işlemleri ve iletişim formu). Bu değişken Next.js build sırasında derlemeye gömüldüğünden canlı değeri build'den önce ayarlayın:

```sh
NEXT_PUBLIC_API_URL=https://api.kurumsalsinav.com npm run build
```

cPanel uygulama ortamında API için `WEB_ORIGIN=https://kurumsalsinav.com` ayarlayın. Değerde sondaki `/` olmamalıdır; API CORS yalnızca bu origin'e izin verir. API başlangıçta cPanel'in verdiği `PORT` değerini, yoksa `API_PORT` değerini (varsayılan `4000`) kullanır.

API ortamında en azından `DATABASE_URL`, `JWT_SECRET` (rastgele, en az 32 karakter), `WEB_ORIGIN` ve cPanel `PORT` sağlanmıyorsa `API_PORT` ayarlayın. Neon PostgreSQL bağlantı URL'sini sır olarak saklayın ve SSL kullanın (`sslmode=require`). Migration çalıştırırken Neon'un doğrudan (pooled olmayan) bağlantı URL'si tercih edilir. Web uygulamasına build esnasında `NEXT_PUBLIC_API_URL` verin. İsteğe bağlı e-posta değişkenleri için yukarıdaki SMTP bölümüne bakın. `.env` dosyalarını repoya yüklemeyin.

Monorepo kök dizininde (Node.js 20+, Linux/cPanel) temel dağıtım sırası:

**Üretim için bu örneği mevcut Neon ortamında doğrudan çalıştırmayın.** `20261106000000_publisher_answer_key_support` migration'ının geçmişte başarısız olduğu bildirildi. Önce `_prisma_migrations` ile tablo/enum durumunu salt okunur inceleyin; migration resolve veya deploy kararı için veritabanı sahibinin açık onayı gerekir. Canlıya yazan hiçbir komut bu çalışma kapsamında çalıştırılmamıştır.

```sh
npm ci
npm run db:generate
# Yalnızca yedekleme, migration durumu incelemesi ve açık onaydan sonra:
npm run db:migrate:deploy
# Seed yalnızca ilk yönetici hesabının ilk kurulumu için, ayrı onayla:
npm run db:seed
NEXT_PUBLIC_API_URL=https://api.kurumsalsinav.com npm run build
```

`npm run db:seed` yalnızca ilk yönetici hesabı için bir kez çalıştırılmalıdır; API ortamında `ADMIN_EMAIL` ve `ADMIN_PASSWORD` tanımlı olmalıdır. Parola en az 12 karakter ve en fazla 72 UTF-8 bayt olmalıdır. Seed mevcut e-posta kaydının parolasını değiştirmez. cPanel API uygulamasının başlangıç komutu `npm run start -w @optik/api` (`apps/api/dist/src/server.js`), Next.js web uygulamasının başlangıç komutu `npm run start -w @optik/web` (`next start`) olabilir; uygulama kök dizini, startup yöntemi ve port yönlendirmesi cPanel sağlayıcısının Node.js uygulama modeline göre ayarlanmalıdır. İki uygulama aynı monorepo kökünü kullanamıyorsa yalnızca `apps/api` veya `apps/web` klasörlerini ayırıp kopyalamak yerine workspace bağımlılıklarını ve build çıktısını birlikte dağıtacak bir düzen kurun.

Canlıya çıkış checklist'i:

- [ ] cPanel Node.js sürümü 20 veya üstü ve web uygulaması için Next.js SSR desteği doğrulandı.
- [ ] `api.kurumsalsinav.com` ve `kurumsalsinav.com` DNS/SSL sertifikaları etkin ve HTTPS üzerinden erişilebilir.
- [ ] Neon üretim veritabanı oluşturuldu; `DATABASE_URL` API uygulama ortamına eklendi, bağlantıda SSL etkin.
- [ ] API ortamında güçlü `JWT_SECRET`, `WEB_ORIGIN=https://kurumsalsinav.com` ve cPanel'in verdiği `PORT` ayarlandı.
- [ ] Web build'inde `NEXT_PUBLIC_API_URL=https://api.kurumsalsinav.com` kullanıldı.
- [ ] `npm ci`, `npm run db:generate`, `npm run db:migrate:deploy` ve `npm run build` başarıyla tamamlandı.
- [ ] İlk `npm run db:seed` API ortamındaki `ADMIN_EMAIL` / `ADMIN_PASSWORD` ile bir kez çalıştırıldı; sırlar loglarda veya repoda paylaşılmadı.
- [ ] API `https://api.kurumsalsinav.com/api/health` üzerinden `{"status":"ok"}` döndürüyor.
- [ ] Giriş, üyelik başvurusu, yönetici onayı ve panelde kullanıcı listesi canlı ortamda kontrol edildi.
- [ ] Tarayıcı geliştirici konsolunda CORS/HTTPS hatası yok; izin verilmeyen origin'lerden gelen istekler engelleniyor.
- [ ] SMTP kullanılacaksa canlı e-posta gönderimi doğrulandı; yedekleme ve log inceleme yöntemi belirlendi.

## Tek dosyalık önizleme

Ana dizindeki `index.html` dosyasını dosya yöneticisinden çift tıklayarak açabilirsiniz. Bu, giriş gerektirmeyen bağımsız bir arayüz önizlemesidir; kimlik doğrulama ve panel erişimi kapalıdır. Gerçek kayıt ve giriş için Next.js uygulamasını kullanın.

Next.js iletişim formu API'deki `/api/contact` ucuyla SMTP üzerinden destek adresine e-posta gönderir; bunun çalışması için yukarıdaki SMTP ayarları gerekir. Tek dosyalık statik HTML demosu backend olmadan e-posta gönderemez; formu e-posta uygulamasında gönderime hazır bir taslak açar. Harita ve e-posta uygulaması için internet/açılış uygulaması gerekir.

Panel demosunda hesap ayarları, hafta sonları/resmî tatil işaretleri bulunan gezilebilir takvim, görsel arka planlı küçük bir kuş oyunu ve giriş sonrası Araçlar menüsünde Sınav Listesi Düzenleyici ile PDF/Excel araçları bulunur. Sınav listesi ve PDF/Excel araçları dosyaları tarayıcıda işler; Excel/PDF işlevleri için internet bağlantısı ve ilgili kütüphanelerin yüklenmesi gerekir. Kuş oyunu özgün ve hafif bir mini oyundur. Dini bayram tarihleri takvimde 2025–2030 aralığı için sabitlenmiştir; resmî tatil tarihleri üretim kullanımından önce doğrulanmalıdır.

## Mevcut temel

- Rol tabanlı oturum açma ve JWT ile korunan yönetici başvuru listesi.
- Bayi/okul başvurularının API üzerinden kaydedilmesi.
- Kullanıcı, bayi, okul, FMT alan eşlemesi, TXT yükleme işi, sınav, ders/cevap anahtarı ve optik kayıt Prisma modelleri.
- Ana sayfa, rol seçimi/oturum formu ve bayi/kurum başvuru formu.

7108 için FMT eşleme, TXT doğrulama, oturum birleştirme, değerlendirme, sonuç arşivi ve liste/karne akışı [optik değerlendirme modülünde](docs/7108-optical-evaluation.md) uygulanmıştır. FMT’ler arası TXT dönüşümü [v1.0.6’da](docs/v1.0.6-release.md) eklenmiştir. Diğer optik formatlar için gerçek, doğrulanmış TXT yerleşimleri ve üretim dağıtım doğrulaması gerekir.

## Çok kiracılı erişim kuralı

İsteklerde tenant kimliği istemciden gelen değere göre yetkilendirilmemeli; doğrulanmış kullanıcının rolü ve `dealerId`/`schoolId` ilişkileri üzerinden kapsam belirlenmelidir. Süper yönetici tüm kurumlara erişebilir; bayi kendi okullarıyla, okul kullanıcısı yalnızca kendi okuluyla sınırlandırılmalıdır. Dosya işleme ve rapor uçları da aynı kapsam kontrollerini uygulamalıdır.


## v1.3.0 doğrulama

Node.js 22 ile `npm test` ve `npm run build` çalıştırın. PDF testleri anonim örnekleri `output/pdf/v130/` altında üretir. `tests/e2e/v130-ui.py`, Web 127.0.0.1:3110 üzerinde açıkken mobil/masaüstü yayınevi araması, seçim, ESC, dışarı tıklama ve genel katılım seçeneğinin PDF isteğine aktarılmasını denetler. Bu tarayıcı testi API yanıtlarını taklit eder, veritabanına bağlanmaz. Önce `node --import tsx tests/v130.test.ts` çalıştırılmalıdır.
