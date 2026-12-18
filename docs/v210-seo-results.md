# v2.1.0 — SEO öncelik paketi: Aşama 8–12 sonuçları

18 Aralık 2026. SEO geliştirmeleri yerelde uygulandı ve test edildi. Önceden tamamlanan 1–2. aşamalar korundu. **Commit, push, yayın, canlı migration, DNS veya Search Console hesabında işlem yapılmadı.** Bu paket v2.1.0'ın kalan aşamalarını tamamlamaz.

## Önce / sonra: aynı yerel veri ve üretim derlemesi

| Ölçüm | Önce | Sonra |
| --- | ---: | ---: |
| Ana sayfa sunucu HTML'inde H1 | 0 | 1 |
| Ana sayfa Organization + WebSite tanımı | 0 | 2 |
| Yerel sitemap geçerli URL | 233 | 242 |
| Önceki sitemap URL'lerinden çıkarılan | — | 0 |
| Yeni rehber/dizin/Hakkımızda sayfası | 0 | 7 |
| Ana sayfadan bu yeni sayfalara doğrudan bağlantı | 0 | 7 |
| Aralık dışı blog/katalog/yayınevi sayfası | 200 | 404 |
| Özel PDF paylaşımında HTTP noindex | yok | var |
| H1 masaüstü font / ağırlık | mevcut H2: 35 px / 800 | 35 px / 800 |
| H1 mobil font / ağırlık | mevcut H2: 27 px / 800 | 27 px / 800 |

Sitemap'te yedi yeni sayfaya ek olarak mevcut kullanım koşulları ve PDF→optik TXT sayfası eklendi. Yerel sentetik sitemap sayıları üretimdeki 1.334 URL ile karşılaştırılmaz; veri kümeleri farklıdır. Bunlar **Google indeks sayısı veya sıralama puanı değildir**.

Ana sayfa title'ı `Deneme Sınavı Cevap Anahtarı ve Sonuçları | KurumsalSınav` yerine `Kurumsal Sınav | Sınav Değerlendirme ve Cevap Anahtarları` oldu. Ortak title template, OG/Twitter site adı ve kurumsal açıklamalar doğal ayrı marka yazımını kullanır. Alan adı ve mevcut K logosu korunur.

## Kapsam ve kanıt

- [8 — Rakip analizi](v210-phase8-seo-analysis.md): Anında Sınav ve Ada Sınav'ın sayfaları, robots/sitemap, kaynak dosyaları, mobil/masaüstü ve alan adı kayıt kanıtları. Ortak Inputmask/Toastify hash'leri bulundu; aynı özel altyapı veya geliştirici doğrulanmadı. Google kesin sorgu sırası, Search Console/Analytics, referans alan adı sayısı veya trafik uydurulmadı.
- [9 — Marka SEO](v210-phase9-brand-seo.md): görünür marka kullanımı, H1 semantiği, Organization/WebSite ve mevcut logo.
- [10 — Teknik SEO](v210-phase10-technical-seo.md): canonical/sayfalama, gerçek 404 ve 503, 308, noindex, sitemap ve breadcrumb.
- [11 — Özgün içerik](v210-phase11-content.md): beş özgün rehber, Hakkımızda, etkin yayınevi dizini ve mevcut katalog/detay metinleri. Gerçek olmayan YKS PDF, DİL puanı veya Türkiye sıralaması vaat edilmez.
- [12 — İç bağlantı ve Search Console](v210-phase12-search-console.md): ana sayfa/footer/rehber/katalog/blog/sözlük bağlantıları, doğrulama hazırlığı ve hesap sahibinin yayın sonrasındaki adımları.

## Son kabul sonuçları

- `npm test`: **680/680**, başarısız/atlanan/iptal/todo 0, **71,9 saniye**. Önceki 673 + 7 SEO regresyon testi. Testlerden biri görünüm benzetmesi değil, gerçek 404/503 ön akış kararlarını kontrol eder.
- API ve Web TypeScript; API ve Web production build geçti. Önceden mevcut CSS autoprefixer uyarısı sürer. Yeni bağımlılık veya migration yok.
- **242/242** yerel sitemap sayfası: 200, tek H1, benzersiz title, description, kendi HTTPS canonical'ı, indexlenebilir durum ve parse edilebilir JSON-LD. **20** ek halka açık iç bağlantı da 200; kırık sayfa bağlantısı bulunmadı.
- **11** özel giriş/panel/paylaşım/tercih sayfasında meta ve HTTP noindex birlikte doğrulandı. Bunlar erişim kontrolünün yerine geçmez; gerçek özel veri ve araç yetkilendirmesi korunur.
- **7** olmayan veya aralık dışı sayfa gerçek 404 aldı. Eski cevap anahtarı slug'ı 308 ile mevcut canonical yola döndü. Sadece yerel API kapatıldığında halka açık detay ön kontrolü 503 ve Retry-After 15 verdi; kaynak yokmuş gibi 404 üretmedi.
- Yerel üretim Host/X-Forwarded-Proto simülasyonunda www ve HTTP kuralları 308; query string korundu. localhost normal 200 kaldı. Mevcut PDF aracı anonim istekte 401 verdi.
- Production Chrome: **40 sayfa/ekran/tema koşulu** (10 sayfa × 1366/390 × açık/koyu); sayfa hatası 0, sayfa yatay taşması 0. Klavyeyle bağlantı odağı ve H1'in beş tipografi alanının başlangıçla eşitliği kontrol edildi. Bu kabul, tam WCAG denetimi veya fiziksel cihaz testi değildir.
- İlk iki aşamanın yükleme/yanıt kaybı/tekrar ve toplu yayın/kaldırma tarayıcı senaryoları tekrar geçti.
- **116 korunan dosya** aynı SHA-256'da: ilk iki aşamanın kodu, mevcut CSS dosyaları, yıldız/SharedSky, kilit/marka/sayaç dosyaları, temel motorlar ve 54 migration. Genel tasarım veya yıldız davranışı değiştirilmedi. Metin ve bağlantılar mevcut sayfa sınıflarıyla eklendi.
- `git diff --check` geçti. Kişisel öğrenci verisi veya gerçek doğrulama token'ı eklenmedi. Test oturum dosyaları ignored dizinde kaldı.

JSON-LD'nin parse edilmesi ve gerekli alan kontrolleri yerelde yapıldı. Google Rich Results Test veya Search Console URL Inspection çalıştırılmış gibi bir iddia yoktur; bu araçlarla yayımlanmış sayfaların değerlendirilmesi yayın sonrasına aittir. Yapılandırılmış veri arama sonucu özelliği garantilemez. [Google yapılandırılmış içerik yolu yönergesi](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb).

## Laboratuvar performansı

Her hücre üç soğuk tarayıcı bağlamının medyanıdır; önce/sonra 12'şer koşum, aynı sentetik veriler, üretim Chrome, yerel bağlantı, ağ/CPU yavaşlatması yok, yüklemeden sonra 1,5 saniye gözlem. Yıldızlar, animasyonlar ve kaynak dosyaları değiştirilmedi.

| Sayfa / genişlik | LCP ms önce → sonra | TTFB ms önce → sonra | CLS önce → sonra | Script aktarımı önce → sonra |
| --- | ---: | ---: | ---: | ---: |
| Ana sayfa / 1366 | 316 → 276 | 24,9 → 17,2 | 0 → 0 | 145.803 → 145.803 bayt |
| Ana sayfa / 390 | 240 → 204 | 21,5 → 18,6 | 0 → 0 | 145.803 → 145.803 bayt |
| Cevap anahtarları / 1366 | 168 → 116 | 18,2 → 12,4 | 0,001 → 0,001 | 210.594 → 210.594 bayt |
| Cevap anahtarları / 390 | 132 → 120 | 13,6 → 10,4 | 0 → 0 | 210.594 → 210.594 bayt |

İstek sayısı dört durumda da 33 kaldı. Ana sayfa ölçülen kaynak aktarımı 566.042 baytta kaldı; katalog 392.207'den 392.376 bayta çıktı. Kaynak aktarım sayımı, gezinme HTML'ini içermeyen PerformanceResourceTiming girdileridir; toplam sıkıştırılmamış proje boyutu değildir.

Bu küçük örneklemde LCP/TTFB daha düşük ölçüldü; kod değişikliğinin nedensel veya istatistiksel performans kazancı kanıtı sayılmaz. **INP, CrUX, gerçek kullanıcı mobil performansı veya Lighthouse puanı ölçülmedi.** Aşama 13'ün düşük donanım, gerçek değerlendirme ve büyük raporlama performansı kapsamı iptal edilmedi.

## Canlıya ve hesaba bağlı kalan işlemler

Google'da `kurumsal sınav` için önce/sonra gerçek sıralama değişimi ölçülemez: değişiklikler yayımlanmadı ve Google arama sorgusu bu oturumda doğrulama ekranına takıldı. Search Console hesabı/token'ı verilmedi; sahiplik doğrulaması, sitemap gönderimi ve URL Inspection yapılmadı. [Google sahiplik doğrulama](https://support.google.com/webmasters/answer/9008080).

Canlı HTTP/www adreslerinde başlangıçta 200 gözlendi. Yerel uygulama 308 kuralları test edildi; doğrudan HTTP için hazırlanmış [cPanel kuralı](v210-seo-cpanel-https.conf) **kurulmadı**. Proxy/TLS davranışı ve var olan Passenger kuralları incelenip ayrıca onaylanmadan canlıya uygulanmamalı. Bu açık canlı düzeltme, bitmiş yayın sonucu gibi sunulmaz.

Rakip sayfalardaki teknik benzerlikler, domain tarihi veya içerik sayısı Google görünürlüğünün kesin nedeni olarak gösterilmez. Markanın ayrı yazımını güçlendirmek tutarlılık sağlar; tek başına bir sıralama garantisi değildir. [Google site adı açıklaması](https://developers.google.com/search/docs/appearance/site-names).

## Kanıtlar ve tekrar

Ignored `test-results/v210-seo/`: `start-hashes.json`, dört public audit klasörü, `external-checks.json`, `external-browser.json`, `local-before/audit.json`, `http.json`, `browser.json`, `redirects.json`, `old-slug.json`, `api-outage.json`, `performance-before.json`, `performance-after.json`, `performance-comparison.json`, `preservation.json`, iki ilk-aşama regresyon JSON'u, test/build kayıtları ve ekran görüntüleri.

Mevcut sentetik DB kullanılacaksa boş katalog isteyen eski yükleme kabulünü tekrar çalıştırmayın. Yerel 4191 API ve bu adresle derlenmiş 3190 Web üzerinde `python3 tests/e2e/v210-seo-http.py`, `node tests/e2e/v210-seo-browser.cjs`, `node tests/e2e/v210-seo-performance.cjs after` çalışır. `KS_PLAYWRIGHT_MODULE` kurulu Playwright konumunu alabilir; Chrome için sistemde `/usr/bin/google-chrome` kullanıldı. Test URL'lerini üretimle değiştirmeyin.

İlk kontrol denemelerinde global H1 CSS önceliği, eksik URL sonundaki `/` nedeniyle test seçicisi ve Next.js'in akış sonrası 200 durumu bulundu. Kod/testler düzeltildi; başarısız denemeler başarılı kabul sayılmadı. Son sonuçlar yukarıdaki JSON ve kayıtlardır.

SEO önceliği tamamlandıktan sonra kalan sıra **3 → 4 → 5 → 6 → 7 → 13 → 14 → 15** olarak korunur. Sürüm numarası bütün kapsam tamamlanmadan yükseltilmedi.
