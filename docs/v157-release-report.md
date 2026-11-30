# KurumsalSınav v1.5.7 yerel teslimi

30 Kasım 2026. Temel yayın commit’i `84850e6` (v1.5.6). Çalışma yerelde yapıldı. Başlangıçta değişmiş olan `docs/mobile-menu-fix.md`, `docs/v142-release-report.md` ve mevcut izlenmeyen dosyalar korundu.

## Toplu dosya akışı

Sınav ve Cevap Anahtarı Yönetimi → Toplu Dosya Ekle tablosunun en solunda **#** sütunu var. Yükleme sırası, ilerleme mesajları, katsayı önizlemesi ve bekleme/hata özetleri aynı numarayı kullanır. Dosya düzeltilirken sıra numarası korunur.

Önizleme artık tarayıcıda kendiliğinden profil uygulamaz. Önizleme tamamlandığında, okunabilen dosyalardaki gerçek eksik katsayı sayısı gösterilir; okunamayan dosya ayrıca kendi hatasıyla listelenir.

1. **Varsayılan LGS Katsayılarını Uygula** mevcut Özdebir O8126 referans katsayılarını kullanır. Sınıf/sınav türü ve gerçek ders uyumluluğu kontrolleri korunur. Dosyanın adında LGS yazması yeterli değildir. Mevcut katsayılar ve başlangıç puanı değiştirilmez. Başarılı/uyumsuz dosya sayıları gösterilir. Bu düğme 500 hesabını başlatmaz.
2. Bu işlemden sonra kalan eksikler varsa **Tavan Puan Çarpanı ile Eşleştir (500)** görünür. Her dosyada ayrı olarak `(500 − başlangıç puanı − mevcut puanlanan katsayıların toplamı) / eksik katsayılı puanlanan soru sayısı` hesaplanır. Mevcut katsayılar ve ilk adımın LGS değerleri korunur. X iptaller dışarıda; H/T herkese doğru sorular puanlanan soru sayısındadır. Çelişkili başlangıç puanı veya pozitif katsayı üretmeyen kalan pay dosyanın açıklamasında gösterilir.

Profil seçimi, otomatik 500 tiki, manuel hesap ve katsayısız devam **Gelişmiş Ayarlar** altındadır. Manuel hesapta mevcut değerler değişecekse önceki önizleme/onay davranışı korunur. Satırların katsayı işlemine dahil edilmesi ve katsayısız kayıt tercihleri de gelişmiş bölümde erişilebilirdir.

**Katsayı tamamlandı** ve **Kayda hazır** ayrı durumlardır. Kayıt özeti katsayısı tamamlananları, hazırları, bekleyenleri, kaydedilenleri ve hatalıları gösterir. Bekleyen dosyalar açık bir listede sıra numarası, dosya adı ve gerçek engelleriyle yer alır. Başarılı kayıtlar katsayı tamamlandı sayısında kalır. Yayın onayı ve Toplu Kaydet belirgin bir kayıt alanındadır. Yalnız hazır dosyalar gönderilir; bekleyenler bunları engellemez.

## Katsayı kabul sonuçları

Gerçek üretim API/Web ve ayrı yerel PostgreSQL şeması kullanıldı; ağ istekleri tarayıcıda yalnız localhost/127.0.0.1 ile sınırlandı. Gerçek kullanıcı dosyası veya canlı veri kullanılmadı.

**Altı dosyalık karışık grup:**

- 8. sınıf, Matematik 20 soru: ilk katsayı 7 olarak dosyada vardı; korundu. Kalan sorulara LGS katsayısı 4.450104, başlangıç puanı 203.05256 geldi.
- 7. sınıf, 73 soru: ilk adımda eksik kaldı; ikinci adımda her soruya `500 / 73` uygulandı.
- 6. sınıf, 40 soru: mevcut ilk katsayı 10 korundu; kalan 39 soruya `490 / 39` uygulandı.
- 8. sınıf ve adında LGS bulunan Fizik dosyası: gerçek ders uyumsuzluğu nedeniyle ilk adımda reddedildi; ikinci adımda 10 soruya 50 uygulandı.
- **#5:** katsayı tamamlandı, fakat yayınevi seçilmediği için kayda hazır olmadı.
- **#6:** Excel dosya imzası uzantısıyla eşleşmedi; okunamadı. Eksik yayınevi/sınıf seçimleri de ayrıca gösterildi.

İlk düğmeden sonra “1 dosyaya LGS katsayıları uygulandı · 4 dosya LGS profiline uygun değil.” görüldü. İkinci düğmeye basılıncaya kadar kalan katsayılar boş kaldı. İkinci adım sonunda beş dosyanın katsayısı tamamlandı, dört dosya hazırdı. Dört hazır dosya birlikte kaydedildi; #5 ve #6 bekledi. API’den anahtarlar yeniden açılarak tüm bu değerler kontrol edildi (JSON sayı aktarımında 1e−12 tolerans).

Kaydedilen 73 soruluk anahtarla gerçek TXT önizleme → değerlendir/kaydet → PDF karne üretimi çalıştırıldı. Tüm cevaplar doğruyken API sonucu **500**, PDF karnedeki puan **500,000** olarak doğrulandı. Karne: [bulk73.pdf](../test-results/v157/bulk73.pdf).

**63 dosyalık ek grup:** 8/7/6. sınıf ve 20/73/40 soru dönüşümlü kullanıldı. İlk adım 21 LGS dosyasını, ikinci adım kalan 42 dosyayı tamamladı. Ekran **63 dosyada katsayı tamamlandı · 59 dosya kayda hazır** gösterdi. 59 kayıt başarıyla kaydedildi. **#60, #61, #62 ve #63** yalnız yayınevi seçilmediği için bekliyor; her birinde açıkça “Yayınevi: seçim gerekli” yazıyor. Bunlar sentetik kabul dosyalarıdır.

Birim testlerinde başlangıç puanı ve mevcut katsayı çıkarımı, X/H/T davranışı, farklı soru sayıları, tekrar uygulamada değerlerin değişmemesi ve dosya adının tek başına LGS uygunluğu sağlamaması ayrıca doğrulandı.

## Ana sayfadaki bütün demolar

12 kutunun tamamı aynı 3 px dış çerçeve, 18 px kart köşesi, 28 px yuvarlatılmış fon ve ortak iç boşluğu kullanır. Üst çubuk, çerçeve, ilerleme çizgisi, ikon ve aktif adımlar demo rengindedir. Doğru/yanlış ve mevcut anlamlı durum renkleri korunur. Fon yalnız animasyon kartının çevresindedir; açıklama metnini içine almaz.

Kontrol edilen kutular: dosyadan değerlendirme, açık uçlu cevap, kurum/sınıf sonuçları, canlı karne, çalışma planı, sınav/kazanım analizi, kişisel karne erişimi, sistem modülleri, duyurular, öğrenci asistanı, sayfa rehberi ve zamanlanmış paylaşım.

1440 px masaüstü ve 390 px telefon, her ikisinde açık/koyu tema: tüm kutuların genişlikleri, çerçeve/başlık renkleri, köşeleri, fonları ve taşma durumu tarayıcıda ölçüldü. Masaüstünün mevcut sağ-sol sırası korundu. Telefonda bütün bölümlerde metin demodan önce geliyor; yatay sayfa taşması yok. Normal harekette saatle çalışan bütün demoların ilerlemesi, durdurulması, sürdürülmesi ve yeniden oynatılması; analiz sekmeleri ayrıca doğrulandı. Azaltılmış harekette içerik okunabilir durumda.

Her görsel 12 demonun tamamını içerir; numaralar ana sayfa sırasıdır:

| Ekran | Açık tema | Koyu tema |
| --- | --- | --- |
| Masaüstü | [12 demo](v157-gorseller/masaustu-acik-tum-demolar.webp) | [12 demo](v157-gorseller/masaustu-koyu-tum-demolar.webp) |
| Telefon | [12 demo](v157-gorseller/telefon-acik-tum-demolar.webp) | [12 demo](v157-gorseller/telefon-koyu-tum-demolar.webp) |

Ayrıca `test-results/v157/` altında dört tam sayfa PNG, 48 ayrı bölüm PNG’si, geometri JSON’ları, toplu işlem ekranları, `browser.json`, `coefficients.json`, `queue63.json` ve 73 soruluk PDF bulunur. [63 dosya / 59 hazır](../test-results/v157/queue63-ready59.png) ve [59 kayıt sonrası](../test-results/v157/queue63-saved59.png).

## Testler ve derlemeler

- `npm test`: **348/348 başarılı**.
- API üretim derlemesi: başarılı, v1.5.7.
- Web üretim derlemesi ve tür kontrolü: başarılı, v1.5.7.
- `npm run check:static` ve `git diff --check`: başarılı.
- `node tests/e2e/v157-browser.cjs`: karışık toplu işlem, kayıt sonrası değerler, gerçek TXT/PDF, 12 demo × dört görünüm ve oynatma kontrolleri başarılı.
- `node tests/e2e/v157-queue.cjs`: 63 katsayı tamamlandı / 59 hazır / 59 kaydedildi kabulü başarılı.

Kabul altyapısı `tests/e2e/v157-env.cjs` ile yalnız `127.0.0.1:55455 / ks155 / v157` bağlantısını kabul eder. Mevcut migration zinciri bu ayrı yerel şemaya uygulandı. API derlemesi `tests/e2e/v157-serve.cjs` ile 4158 portunda, Web `NEXT_PUBLIC_API_URL=http://127.0.0.1:4158` ile derlenip 3158 portunda çalıştırıldı. Bunlar yayın ayarı değildir. Geçici oturum dosyası yalnız `/tmp/ks157-fixture.json` içinde 0600 izinlidir. Ekran panoları `node tests/e2e/v157-screenshots.cjs` ile bölüm PNG’lerinden yeniden üretilebilir.

Kabul sonunda bu görevde açılan API/Web süreçleri durduruldu; yerel PostgreSQL konteyneri başlangıçtaki durdurulmuş durumuna döndürüldü. Kanıt dosyaları korundu.

Bu sürüm yeni migration gerektirmez. Yayın sırasında v1.5.7 kaynaklarından mevcut yayın ortamı ayarlarıyla API/Web yeniden derlenmelidir. Yerel kabul adresleri yayına taşınmamalıdır.

Git add/commit/push, PR, Quick deploy, Veridyen, cPanel veya canlı veritabanı işlemi yapılmadı. Yayın kullanıcıya bırakıldı.

## Bu sürümde değişen dosyalar

- `CHANGELOG.md`
- `package.json`
- `package-lock.json`
- `index.html`
- `apps/api/package.json`
- `apps/web/package.json`
- `apps/web/app/layout.tsx`
- `apps/web/app/page.tsx`
- `apps/web/app/feature-discovery.tsx`
- `apps/web/app/study-plan-discovery.tsx`
- `apps/web/app/v157.css`
- `apps/web/app/panel/bulk-answer-keys.tsx`
- `apps/web/app/panel/help-controls.json`
- `docs/v139-help-inventory.json`
- `docs/v157-release-report.md`
- `docs/v157-gorseller/masaustu-acik-tum-demolar.webp`
- `docs/v157-gorseller/masaustu-koyu-tum-demolar.webp`
- `docs/v157-gorseller/telefon-acik-tum-demolar.webp`
- `docs/v157-gorseller/telefon-koyu-tum-demolar.webp`
- `tests/run.ts`
- `tests/v157.test.ts`
- `tests/e2e/v157-env.cjs`
- `tests/e2e/v157-serve.cjs`
- `tests/e2e/v157-browser.cjs`
- `tests/e2e/v157-queue.cjs`
- `tests/e2e/v157-screenshots.cjs`
