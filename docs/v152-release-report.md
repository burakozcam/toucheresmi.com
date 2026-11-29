# KurumsalSınav v1.5.2 yerel teslimi

29 Kasım 2026 · Temel yayın commit’i `c564388`. Değişiklikler çalışma ağacında. Ana sayfada önceden bulunan `home-report.webp?v=2` düzenlemesi korundu.

## Yerel kabul sonuçları

| Akış | Doğrulama |
| --- | --- |
| PDF ve Belge Araçları | Chromium’da 1440 ve 390 piksel genişlikte 11 aracın her biri karttan açıldı. Dokuz dosya işleminde iframe’in doğru aracı seçtiği ve yükleme alanının görünür olduğu kontrol edildi. Geri dönüşte seçilen kart görünür ve klavye odağındaydı. |
| Panel menüsü | Paylaşım Yönetimi ile Paylaşım Bağlantıları ikonları iki temada da aynı turkuaz rengi aldı. Açık grup yeşil, etkin alt öğe mavi kaldı. Fareyle üzerine gelince arka plan değişti, klavye odağında çerçeve göründü. Güvenli Çıkış kırmızı tonunda. |
| Çıkış ve tekrar giriş | Yerel API ve PostgreSQL ile başarılı çıkışın ardından eski belirteçle hesap isteği 401 döndü. Ana sayfada “Güvenli çıkış yapıldı” göründü. Paneli yeniden açmak giriş ekranına götürdü. Ayrı bir kontrolde çıkış isteğine benzetilmiş 503 verildi. Hata panelde göründü ve oturum bilgileri korundu. |
| Girişte 403 | Testte Google siteverify yanıtı taklit edildi. Yerel API düşük puanı reddedip giriş isteğine 403 verdi. Aynı form yeniden gönderildiğinde farklı bir belirteç kullanıldı ve geçerli puanla giriş tamamlandı. Sunucu tarafındaki puan, alan adı, işlem ve süre denetimleri korundu. Canlıdaki ilk reddin nedeni hâlâ bilinmiyor. |
| Ana sayfa | Dosya yükleme, açık uçlu değerlendirme, kurum sonuçları ve öğrenci karnesi demoları masaüstünde sırasıyla sağ, sol, sağ ve solda. Mobilde dört metin de kendi demosundan önce geliyor. Açık ve koyu tema ile 1440 × 900 ve 390 × 844 ekranlarda kontrol edildi. Normal harekette demo ilerledi, azaltılmış harekette son karede durdu. Son sınavlar alt bilginin hemen üzerinde. Eğitim yılı 2026–2027, sürüm v1.5.2. |
| Sınav kapağı | Yönetim formundan yatay kapaklı sınav oluşturuldu. Yayından önce herkese açık arama boş, küçük görsel isteği 404 döndü. Yayın açılınca küçük kapak 144 × 72 piksel sunuldu. Dikey kapakla değiştirildiğinde küçük görsel 60 × 180 piksel oldu ve detayda da 1:3 oranı korundu. Kaldırma sonrası kapaksız satır gösterildi. Bayi hesabının düzenleme isteği 403 döndü. |
| Katalog ve kitapçık | 37 sentetik denemede sınav adı, yayınevi ve sınıf birlikte filtrelendi. İkinci sayfadan açılan sınav detayından listeye hem tarayıcı geri düğmesi hem de “Tüm cevap anahtarları” bağlantısıyla dönüldü. Arama, sınıf, yayınevi, sayfa ve kaydırma konumu korundu. A, B ve C seçimleri ile C kitapçığı PDF indirmesi doğrulandı. Soru verisi bulunmayan kayıtlarda sayı etiketleri gösterilmiyor. |
| FMT ve BLDM | Tarife göre hazırlanmış BLDM örneğinde üç tekrarlı alan ayrı seçim istedi. Kaynak satır numarası, ham değer, optik koordinat ve önerilen TXT aralığı ayrı gösterildi. Yatay kurum alanı bir karakter olarak önerildi. MATEMATÝK eşleşti. Depodaki 7108 ve Özdebir örnekleriyle ilgili regresyon kontrolleri geçti. |

API ve web TypeScript kontrolleri ile `git diff --check` geçti. Tarayıcı kontrolleri yerel geliştirme sunucusunda ve bu teslim için oluşturulan geçici PostgreSQL 16 veritabanında yürütüldü.

### Ana sayfanın derleme kimliği

Quick deploy, geçici dizini oluşturmadan önce kaynak deponun HEAD commit’ini Git ile okur. İlk 32 hexadecimal karakteri Web üretim derlemesine `NEXT_PUBLIC_BUILD_COMMIT` üzerinden aktarır. Ana sayfa bu değeri sekizer karakterlik dört grup halinde gösterir. Sürüm ve eğitim yılı kendi alanlarındadır.

Yerel üretim derlemesi sırasında HEAD `c56438811a35889f7be5a3e611e4b592d51dadb8` idi. Sunucu kimlik değişkeni verilmeden başlatıldı. Chromium’da görünen `C5643881-1A35889F-7BE5A3E6-11E4B592` değeri Git çıktısıyla eşleşti. Çalışma ağacındaki v1.5.2 değişiklikleri henüz commit edilmediği için bu kimlik temel commit’e aittir. [Üretim alt bilgisinin ekran görüntüsü](v152-gorseller/derleme-kimligi.png)

Kimlik verilmeden alınan ikinci yerel üretim derlemesinde Chromium, ana sayfada yalnız sürüm ve eğitim yılını gösterdi. Derleme etiketi DOM’da bulunmuyordu.

## Açık doğrulamalar

- Canlıdaki taranmış denemede PDF Soru Kesici’nin soruları kesememesi açık. Bu teslimde yalnız araç gezinmesi değişti. OCR ve soru sınırları için sorunun görüldüğü gerçek PDF gerekiyor.
- Depodaki Özdebir BLDM’sinde sınıf seçenekleri 9 ve 8, kitapçık seçenekleri A B ve E K. Bu dosya için eşleşen maskeli TXT mevcut. Canlıdaki 2/8 ve ABCD/K E örneğinin aynı okuyucudan çıkmış maskeli TXT satırı sağlanmadı. O örnekte sınıf, kurum kodu, kitapçık ve bunları izleyen öğrenci ve ders alanlarının gerçek karakter konumları doğrulanamadı. SOYADI ve SUBE için konum eklenmedi.

## Ekran görüntüleri

| Görünüm | Açık tema | Koyu tema |
| --- | --- | --- |
| Ana sayfanın ilk ekranı, masaüstü ve mobil | [Görüntü](v152-gorseller/home-light.webp) | [Görüntü](v152-gorseller/home-dark.webp) |
| Dört demo, masaüstü | [Görüntü](v152-gorseller/desktop-light-demos.webp) | [Görüntü](v152-gorseller/desktop-dark-demos.webp) |
| Dört demo, mobil | [Görüntü](v152-gorseller/mobile-light-demos.webp) | [Görüntü](v152-gorseller/mobile-dark-demos.webp) |

## Yayın öncesi

Yeni migration gerekmiyor. Kapak aynı sınav kaydındaki mevcut `PublishedAnswerKey.coverImage` alanında tutuluyor. Teslimden sonra API ve web aynı v1.5.2 çalışma ağacından üretim ayarlarıyla derlenmeli. Dağıtım için Git ve canlı işlemler kullanıcıya bırakıldı.

## Bu teslimde değişen dosyalar

- `apps/api/package.json`
- `apps/api/src/exam-authoring.ts`
- `apps/api/src/fmt-analyze.ts`
- `apps/api/src/fmt-authoring.ts`
- `apps/api/src/security-routes.ts`
- `apps/api/src/server.ts`
- `apps/web/app/answer-pdf-options.tsx`
- `apps/web/app/cevap-anahtarlari/[slug]/page.tsx`
- `apps/web/app/cevap-anahtarlari/catalog-return.tsx`
- `apps/web/app/cevap-anahtarlari/library.tsx`
- `apps/web/app/exam-cover.tsx`
- `apps/web/app/home-motion.tsx`
- `apps/web/app/layout.tsx`
- `apps/web/app/page.tsx`
- `apps/web/app/panel/answer-key-management.tsx`
- `apps/web/app/panel/cover-editor.tsx`
- `apps/web/app/panel/fmt-authoring.tsx`
- `apps/web/app/panel/page.tsx`
- `apps/web/app/pdf-duzenleyici/editor.tsx`
- `apps/web/app/site-footer.tsx`
- `apps/web/app/v152.css`
- `apps/web/package.json`
- `apps/web/public/araclar/pdf-tools.html`
- `docs/v152-gorseller/derleme-kimligi.png`
- `docs/v152-gorseller/desktop-dark-demos.webp`
- `docs/v152-gorseller/desktop-light-demos.webp`
- `docs/v152-gorseller/home-dark.webp`
- `docs/v152-gorseller/home-light.webp`
- `docs/v152-gorseller/mobile-dark-demos.webp`
- `docs/v152-gorseller/mobile-light-demos.webp`
- `docs/v152-release-report.md`
- `index.html`
- `package-lock.json`
- `package.json`
- `scripts/quick-deploy.cjs`
- `tests/quick-deploy.test.cjs`
- `tests/run.ts`
- `tests/v152-fmt.test.ts`
