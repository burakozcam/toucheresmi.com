# v1.8.0 sonuç notu

14 Aralık 2026. v1.7.9 temel alındı; Ana/API/Web, lockfile ve HTML etiketi 1.8.0.

- TXT okul kodu engeli kaldırıldı; yetkili seçili kurum esas. Öğrenci eşleştirme, rol, bölge, kota ve işlem içi erişim kontrolleri korundu. Karakter kodları HTML çalıştırmadan düz metne çözülüyor.
- Tekrar sınav kartı kaldırıldı; arşiv indirmeleri korundu. Karne gridine tam genişlik verildi. Yayınevi formları ve kurum seçim/logo/ad sütunları hizalandı.
- Yayınevi ekleme/düzenlemede seçme, sürükle-bırak, önizleme, değiştirme/kaldırma mevcut PublisherLogo/publisherId API’sini, çakışma kontrolünü ve özel depolamayı kullanıyor. SchoolLogo değişmedi. Logo kaydı başarısızlığı ayrıca bildirilir ve yeniden denenebilir.
- Login: özgün yerel SVG gökyüzü, bağımsız parıltılar, aralıklı kayan yıldızlar, altı cam kartta kenar ışığı ve ortak alan odağı. Mevcut illüstrasyonlar, hover/Tab önizlemesi, sabit masaüstü kutusu, altı giriş akışı korundu. Mobil/reduced-motion destekli. Referansın lisansı doğrulanamadı; görsel kullanılmadı. Doğrulama yüzeyleri mavi; altın kilit ve süreler korundu.
- Öğrenci fixed kabuğu normal grid akışına alındı. Footer, logo oranı, üst kontroller ve asistan boşluğu düzeltildi. Çerez işlevi korundu; ortak yedek düğme de akışta. Footer’ın otomatik ay/yıl render’ı kaldırıldı; diğer bilgiler korundu.

**Sınıf:** Katalog ad/sınıfı aynı PublishedAnswerKey kaydından okuyor. Giriş formunda başlangıçta ve kayıt sonrasında `grade: "8"` varsayılan; sınav adı bağımsız. Bu, 5. sınıf adlı kaydın 8 olarak girilmesine izin veriyor. Belirli canlı kayıtların giriş/ithalat kökeni DB yasağı nedeniyle kesinleştirilemedi; veri değiştirilmedi.

**Test:** `node --max-old-space-size=512 --import tsx tests/v180.test.ts`: 3 test geçti. Gerçek değerlendirme işleyicisi ve yerel DB taklitleriyle farklı/boş kod, kod alanı olmayan FMT, seçilen kuruma kayıt, yetkisiz kurum/erişim kaybında engelleme doğrulandı. Logo rol, boyut/tür/imza/bozuk içerik kontrolleri geçti. Chromium yerel HTTP fixture’larıyla altı form isteği, öğrenci yöntemleri, MFA hata akışı, hover/Tab, sabit kutu, hareket azaltma, logo işlemleri ve düzenler geçti. JavaScript pageerror yok. Web/API TypeScript ve git diff --check geçti. Canlı başarılı giriş, gerçek DB/depolama commit’i ve production build denenmedi.

**Tam 5 görüntü/5 deneme:** `test-results/v180/01-login-sky.png`, `02-login-institution.png`, `03-publisher-edit-logo.png`, `04-report-designs.png`, `05-student-footer.png`. Galeri/video yok. Reduced-motion/sentetik içerik kullanıldı. Son çerez/login footer düzeltmesi görüntü sınırı nedeniyle yeniden çekilmedi; masaüstü/mobil DOM kontrolü geçti.

**Dosyalar:** `apps/api/src/{optical-routes.ts,server.ts}`; `apps/web/app/{layout.tsx,login/page.tsx,login-sky.tsx,release-mark.tsx,student-result-panel.tsx,v180.css,panel/catalog-browser.tsx,panel/institution-accounts.tsx,panel/publisher-management.tsx,panel/publisher-logo-field.tsx}`; `apps/web/lib/{plain-text.ts,optical-api.ts,admin-request.ts}`; `apps/web/public/illustrations/v180/sky.svg`; `package.json`, `apps/{api,web}/package.json`, `package-lock.json`, `index.html`; `tests/v180.test.ts`, `tests/e2e/v180-browser.cjs`; bu not.

DB bağlantısı, şema/Client/49 migration değişikliği, yeni bağımlılık, commit/push/deploy yok. İlgisiz dosyalar korundu. Yayında API/Web birlikte güncellenmeli; normal cPanel build’i ve mevcut publisher-logos depolamasının yazma izni gerekir. Ek migration/veri komutu yok. Kesin canlı kayıt kökeni dışında açık iş yok.
