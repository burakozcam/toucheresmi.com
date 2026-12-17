# v2.0.0 — Lise sınav tarihinin isteğe bağlı olması

17 Aralık 2026. Bu ek çalışma yalnız lise/YKS cevap anahtarı akışını günceller. Ortaokul parser'ı, değerlendirmesi, tarih doğrulaması ve yönetim API'leri değiştirilmedi.

## Davranış

- Lise API'sinde tarih boş metin, boşluk, `null` veya gönderilmemiş olabilir; hepsi `null` olarak doğrulanır ve saklanır. Bilinen tarih yine geçerli `YYYY-MM-DD` olmalıdır. Bugün, yayın tarihi veya 1970 atanmaz.
- Yönetimde yeni sınavın tarih alanı boş başlar ve “isteğe bağlı” olarak etiketlenir. Kaydedilmiş tarihe sonradan değer eklenebilir veya tarih temizlenebilir; mevcut üzerine yazma ve güncellik denetimleri geçerlidir.
- Açık lise kataloğu tarihsiz sınavda “Sınav tarihi belirtilmedi”, detay “Belirtilmedi” gösterir. Yayın tarihi, detayda ayrı yayın tarihi olarak kalır. Mevcut ortaokul görünümünün davranışı korunur.
- Excel'in **17 sütunu ve sırası aynıdır**. E / Sınav Tarihi sütunu tüm satırlarda boş bırakılabilir; bilinen/boş değerlerin aynı dosyada karışması reddedilir. Tarihsiz dışa aktarımda E hücreleri boş kalır. 14 şablonun `Sorular` sayfaları önceki değerleriyle aynı SHA-256 özetini verir; yalnız kılavuz metinleri yenilendi.

## Mükerrer kayıtlar

İçe aktarma ve kayıt aynı normalizasyonu kullanır. Tarihsiz kayıtta mükerrer sorgusu tarih koşulunu atlamaz; açık `examDate: null` ile SQL `IS NULL` uygular. Yayınevi transaction kilidi eşzamanlı kayıtları sıralar; digest benzersizliği korunur.

Aynı yayınevi, tam ad, tür, hedef sınıflar, dil ve boş tarih için aynı içerik yeniden yüklenirse atlanır; farklı içerik 409 alır. Tarihli ve tarihsiz kimlikler otomatik birleştirilmez. Mevcut kaydın tarihini değiştirmek başka kayda çakışırsa, içerikleri aynı olsa bile düzenleme 409 ile reddedilir. Yeni yüklemedeki güvenli atlama davranışı burada düzenleme onayı yerine kullanılmaz. Önceden tarihli kaydedilen anahtarların digest değeri değişmez; veri yeniden yazımı gerekmez.

## Migration

Yeni dosya: `apps/api/prisma/migrations/20261217020000_v200_optional_high_school_date/migration.sql`.

Prisma'daki `PublishedAnswerKey.examDate` zaten nullable olduğundan sütun değişikliği yoktur. Önceki v2.0.0 CHECK kısıtının yalnız HIGH dalındaki tarih zorunluluğu kaldırılır. MIDDLE dalı, optik anahtar yasağı, diğer lise bütünlük koşulları ve tarih varsayılanları aynıdır. İlk migration dosyasının checksum'ı değiştirilmedi. Satır UPDATE/DELETE işlemi veya tarih doldurma yoktur.

Yalnız bu görev için açılan `ks-v200-phase1-db`, localhost:55490, `ks_v200` veritabanında test edildi. İlk 50 migration uygulanmış durumdaki tarihli lise ve tarihsiz ortaokul örnekleri üzerinden 51. migration uygulandı. **80 tablonun kayıt sayıları**, mevcut satırların bütün alanları ve digest'leri, önceki **50 migration checksum'ı** aynı kaldı. NULL lise tarihi kabul edilirken değerlendirme/optik yasağı korunur. Canlı bağlantı veya migration yapılmadı.

## Doğrulama

- `npm test`: **640/640**, fail/skip/cancel/todo 0.
- API ve Web production build; API TypeScript ve Web build sonrası ayrı TypeScript başarılı. Mevcut CSS autoprefixer uyarısı devam eder; bu kapsamda genel CSS değişikliği yapılmadı.
- Gerçek HTTP/PostgreSQL: tarihsiz Excel önizleme/kayıt/indirme; boş/null/gönderilmemiş tarihlerin aynı kayıt sayılması; farklı içerik çatışması; eşzamanlı aynı ve farklı içerik; tarihli/tarihsiz ayrımı; çakışan tarih silmenin reddi; çakışmayan tarihin açık onayla temizlenmesi; API/katalog detayında null; geçersiz/karışık tarihlerin reddi geçti.
- Production Chrome: 1366 ve 390 px, açık/koyu tema. Yeni tarih input'u boş; katalogda sahte tarih yok. Mobilde tarihsiz yeni sınav kaydedildi, tarih eklendi ve tekrar boşaltıldı; her adımın sunucu verisi doğrulandı. Sayfa hatası 0.
- 14 Excel'in kaydedilmiş stil/formül kontrolü ve soru sayfası değerlerinin değişmediği kontrolü geçti; yeni kılavuz görsel olarak incelendi. Masaüstü Microsoft Excel kabulü yapılmadı.
- `git diff --check` başarılı. Önceki 102 dosyalık performans senaryosu bu dar değişiklik için yeniden çalıştırılmadı; yeni eşzamanlı tarihsiz kayıt testleri gerçek HTTP/veritabanında çalıştı.

Kanıtlar: `test-results/v200-optional-date/` altında `migration.json`, `http.json`, `browser.json`, test/build/TypeScript ve Excel kontrol kayıtları. İki görünüm: [tarihsiz katalog](../test-results/v200-optional-date/catalog-undated.png), [mobil isteğe bağlı tarih](../test-results/v200-optional-date/admin-optional-date-mobile.png).

## Dosyalar ve tekrar çalıştırma

Lise domain/API: `apps/api/lib/high-school-key.ts`, `apps/api/src/high-school-routes.ts`, yeni ek migration. Ekranlar: `apps/web/app/panel/high-school-keys.tsx`, `apps/web/app/cevap-anahtarlari/library.tsx`, `apps/web/app/cevap-anahtarlari/[slug]/page.tsx`. Şablonlar: `scripts/v200-template-workbooks.mjs`, `apps/web/public/templates/v200/README.md` ve 14 Excel kılavuzu. Testler: `tests/v200.test.ts`, yeni `tests/e2e/v200-date-{migration,http,browser}.cjs`; önceki migration tekrar çalıştırıcısı iki v200 migration'ını birlikte hesaba katacak şekilde güncellendi.

Önceki rapordaki boş Docker test veritabanı komutundan sonra `node tests/e2e/v200-date-migration.cjs`, ardından `node tests/e2e/v200-date-http.cjs` çalıştırılır. Derlenmiş izole API 4186 ve production Web 3186'da açıkken `node tests/e2e/v200-date-browser.cjs` çalışır. Bu testler sabit yerel `v200-env.cjs` adresini kullanır. Sonuç alındıktan sonra test süreçleri ve geçici konteyner durdurulur.

Commit, push veya deploy yapılmadı.
