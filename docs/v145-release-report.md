# v1.4.5 — yerel uygulama ve kabul raporu

24 Kasım 2026. Çalışma yerelde yapıldı; commit, push, canlı sunucu, Neon, migration veya GitHub Actions işlemi yapılmadı. Oturum başında bulunan ana sayfa örnek karne, FMT alanı, PDF editörü ve v142 raporu değişiklikleri korundu.

## Uygulanan kapsam

1. Ana sayfanın orta bölümüne haftaya renkli kartlar yerleştiren animasyon ve **Çalışma Planı Oluştur** bağlantısı eklendi. Yeni adres `/calisma-plani`; oturum gerektirmez.
2. İlkokul, Ortaokul, Lise ve Özel kartları kademeli gelir. Yaşa uygun dersler, yaşam etkinlikleri ve kullanıcının ad/renk/simge seçtiği özel kartlar bulunur.
3. Pazartesi–Pazar takvimi 30 dakika aralıklıdır. Görünen saatler değişir. Masaüstünde sürükleyerek ekleme/taşıma, tutamacı çekerek süre değiştirme ve diyalogla düzenleme/silme vardır. Boş saate tıklayarak da eklenir. Mobilde gün sekmeleri ve dokunarak işlem kullanılır. Çakışma mevcut kartı silmez. Plan adı, seviye, özel kartlar, saatler ve etkinlikler sürümlü/denetlenen localStorage kaydında tutulur; kayıt arızası kullanıcıya gösterilir.
4. Yerel mevcut jsPDF/SheetJS/JSZip ile tarayıcıda PDF, JPG ve `.xlsx` üretilir. PDF yatay A4'tür; JPG aynı renkli/simgeli çizimi kullanır. Türkçe karakterler ve simgeler canvas üzerinden korunur. Excel'de haftalık hücreler ve ayrı etkinlik listesi vardır; saatler sayısal, süreler düzenlenebilir değerlerdir. Gece yarısı `[h]:mm` ile 24:00 görünür. Uzun adlara doğal Excel satır kaydırma ve yeterli satır yüksekliği uygulanır. Görünür alan dışındaki kartlar da çıktıya dahil edilir.
5. Başarılı iki build/artifact kontrolünden sonra eski `.next/server/route-cache` bütünüyle özel, geri alınabilir bir dizine ayrılır. Yeni route cache ve build korunur. Ayrı `verify:release` komutu canlı API sürümü, panel HTML'sindeki manifest JS adı ve HTTP ile indirilen JS içeriğini doğrular. Kopyalama sonucu canlı başarı olarak yazılmaz.
6. **Sol menüyü sadeleştirme:** tek parça koyu kenar çubuğu, hizalı ikonlar, kompakt tam satır hedefleri, sabit geometriyle hover/odak, hızlı kademeli açılış/kapanış ve reduced motion. Bulunulan ana bölüm yeşil, aktif alt ekran mavi kalır; diğer menüleri açmak aktif bölümü değiştirmez. Rapor içeriği, gezinme işleyicileri ve rol kuralları yeniden tasarlanmadı.

## Değişen dosyalar

| Alan | Dosyalar |
|---|---|
| Planlayıcı | `apps/web/app/calisma-plani/{page.tsx,planner.tsx,planner.css}`, `apps/web/lib/{study-plan.ts,study-plan-export.ts}` |
| Ana sayfa | `apps/web/app/study-plan-discovery.tsx`, `apps/web/app/page.tsx`, `apps/web/app/styles.css` |
| Sol menü | `apps/web/app/panel-navigation.css`, `apps/web/app/panel/page.tsx` |
| Manuel yayın | `scripts/quick-deploy.cjs`, `scripts/verify-release.cjs`, `.gitignore`, `DEPLOYMENT.md`, `docs/v145-manual-deployment.md` |
| Sürüm | kök/Web/API `package.json`, `package-lock.json`, statik `index.html`, `CHANGELOG.md` |
| Test | `tests/study-plan.test.ts`, `tests/verify-release.test.cjs`, `tests/quick-deploy.test.cjs`, `tests/e2e/v145-ui.py`, `tests/run.ts`, `tests/v114.test.ts` |

`tests/v114.test.ts` sağlık yanıtı taklidine mevcut `setHeader` sözleşmesi eklendi; ürün API davranışı değiştirilmedi. Statik `index.html` içindeki eski 1.4.3 etiketi 1.4.5 ile eşitlendi. Lockfile'da yalnız sürüm alanları değişti; bağımlılık güncellenmedi.

## Doğrulama

- `npm test`: **319/319 geçti**. Mevcut rapor, rol ve eski bağlantı birim/regresyonları dahil.
- `npm run test:v145`: **4 plan modeli + 26 hızlı dağıtım + 7 canlı doğrulama senaryosu geçti**. Gerçek geçici dizinler ve yalnız localhost HTTP kullanılır. Derleme hatasında canlı sentetik ağaç değişmez; eski rastgele hash'li APP_PAGE HTML/RSC arşivde korunur; yeni cache dosyaları kalır. Yanlış API sürümü, eski panel JS adı, yeni URL altında eski JS içeriği, yönlendirme ve yanlış MIME başarı sayılmaz.
- Web üretim derlemesi; Web ve API TypeScript kontrolleri geçti. Statik dosya izin kontrolü geçti.
- `python3 tests/e2e/v145-ui.py`: Chromium'da masaüstü gerçek sürükleme/taşıma, diyalog ve pointer süre değişimi, çakışma koruması, özel kart, yeniden yükleme sonrası kayıt, 1440/768/390 px ve iki tema, gerçek dokunmatik ekle/düzenle/sil, reduced motion ve menü durum/hover/klavye/inert/kademeli geçiş kontrolleri geçti.
- **336 kartlık dolu hafta** gerçek PDF/JPG/XLSX olarak tarayıcıdan indirildi. PDF Poppler ile açıldı/render edildi: tek sayfa, 841.89 × 595.28 pt, yatay A4. Renk/simge/Türkçe/uzun metin görsel kontrolü yapıldı. Çok uzun adlar yoğun 24 saatlik takvimde küçültülerek sığdırılır; tam ad Excel'de de bulunur.
- XLSX ZIP/XML ve bağımsız openpyxl okuması: 50 haftalık satır, 337 etkinlik satırı, gerçek düzenlenebilir metin ve sayılar; uzun ad, wrapText ve 24:00 biçimi doğrulandı. Dosya LibreOffice Calc ile de açılıp PDF’ye çevrildi; satır kaydırmalı uzun adlar görsel olarak incelendi. Microsoft Excel uygulamasında birebir davranış testi yapılmadı.
- Doğrulama komutu ayrıca gerçek yerel üretim Next `/panel` HTML ve JS dosyasına karşı çalıştırıldı; API sağlık yanıtı geçici localhost sunucusunda sentetikti. Manifest adı ve indirilen JS SHA-256 eşleşti. Bu canlı Veridyen doğrulaması değildir.
- Tarayıcıda JavaScript sayfa hatası yok. Dış HTTP(S) engellendi, panel hesap/katalog yanıtları sentetikti. Gerçek yetkili canlı rapor smoke testi ve hostingte NPROC/Passenger davranışı operatöre aittir.

Kanıtlar Git dışında `test-results/v145/` içindedir: `browser-checks.json`, ekran görüntüleri, `full-week.{pdf,jpg,xlsx}`. Yerel derleme **http://localhost:4045** API adresiyle yapıldı; bu `.next` canlıya taşınmaz. Sunucudaki manuel betik mevcut gerçek `NEXT_PUBLIC_API_URL` ile yeniden derler. Yerel kurulu Next 15.5.28, kaynak/lock 15.5.29'dur; kurulu paketler bu görevde yükseltilmedi. Bu yerel QA, sunucunun 15.5.29 runtime testi sayılmaz.

## Manuel yayın sırası

1. Operatör Neon/cPanel yedeklerini alır; yayın öncesi NPROC ve eski API PID'lerini kaydeder.
2. Operatör VS Code'dan commit/push, cPanel'den pull yapar.
3. Web/API'yi cPanel'de durdurur, durdurma sonrası NPROC/PID ölçer.
4. Sunucuda `scripts/quick-deploy.cjs` komutunu elle başlatır; derleme sırasında NPROC ölçer. Eski cache arşiv yolunu saklar.
5. API, ardından Web'i açar. Yeniden açılış NPROC ve eski API PID'lerinin kalıp kalmadığını kaydeder.
6. `scripts/verify-release.cjs --build-dir /home/kurums22/web/.next --version 1.4.5` çalıştırır; ardından gerçek oturumla rapor ve planlayıcıyı kontrol eder.

Tam Node yolları, komutlar, NPROC tablosu ve kurtarma sınırları: [manuel yayın notu](v145-manual-deployment.md).
