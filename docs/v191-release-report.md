# KURUMSALSINAV v1.9.1 çalışma raporu

17 Aralık 2026. Temel: temiz v1.9.0. Commit, push, deploy, migration, hosting veya canlı veritabanı işlemi yapılmadı. Bağımlılık ve harici hizmet eklenmedi. Paketler, lock dosyası ve statik giriş sayfası v1.9.1 ile eşitlendi.

## Gökyüzü ve üst menü

Kök neden, iki farklı koordinat sisteminin kaydırma sırasında JavaScript ile eşitlenmesiydi: hero normal belge akışında kayarken kalıcı SharedSky viewport'a sabitleniyordu. `scroll` olayında hesaplanan `clip-path` bir sonraki ana iş parçacığı çalışmasına kadar eski konumda kalıyordu. Compositor kaydırmaya devam ettiğinde üstteki eski kırpma boşluğu açık zemini gösteriyor, alttaki sınır da hero'dan kopuyordu. Önceki 84/76 px başlangıç zemini bu senkronizasyon sorununu çözmüyordu. Header'ın sabit yüksekliği ve mevcut eşik histerezisi korunmuştur; temel sorun header yüksekliği değildir.

Yeni kalıcı SharedSky dış kabı mutlak konumlu ve belge koordinatlarında hero'nun alt sınırına kadar uzanır. `clip:rect(0,auto,auto,0)` bu kabın sabit konumlu çocuklarını belgeyle birlikte kırpar. Mevcut LoginSky ve tıklama katmanı viewport'a sabit kalır; gökyüzünün orijinal gradyanı aynı viewport yüzeyindedir. Scroll olayları görünürlük/duraklama bilgisini günceller; kırpmanın kaydırmayı izlemesi JavaScript'in zamanında çalışmasına bağlı değildir. Hero ve body boyut değişimleri izlenir. Global overflow gizlemesi, yıldız kaynağı değişikliği veya yeni sürekli zamanlayıcı yoktur.

İlk açılışta hero yüksekliği ve belge konumu, kaydırmada menünün sabit yüksekliği korunur. Menü kapsülü, yansıması ve mevcut renkleri değiştirilmedi. Oturum ekranlarının tam gökyüzü kapsamı korunur. Normal tarayıcı turuna ek olarak eski mekanizma test içinde geri uygulanıp Chrome debugger ile ana iş parçacığı durdurularak compositor kaydırması yapılmıştır; bu kontrollü gecikme beyaz üst şeridi ve alt sınırın kopmasını yeniden üretir. Aynı duraklamada yeni düzende üst şerit yoktur ve alt sınır hero ile kalır; iki görüntü görsel olarak karşılaştırıldı. [Eski kırpma](../test-results/v191/stall-before.png), [yeni kırpma](../test-results/v191/stall-after.png). Bu, kullanıcının üretim cihazındaki yükün birebir ölçümü değildir.

Gerçek Chrome sayfa yakınlaştırması profilin `partition.default_zoom_level` tercihiyle %80, %90, %100, %110 ve %125 olarak ayarlandı. `viewport:null` kullanıldı; DPR ve iç genişlik ölçülerek zoom doğrulandı. CSS zoom veya pinch zoom kullanılmadı. Her düzeyde iki tema ve yavaş/hızlı/ters yönlü wheel kaydırma kontrol edildi. Gerçek telefon ve başka tarayıcı kabulü yapılmadı.

## Görsel ve kullanım değişiklikleri

- Ana sayfa güvenlik kilidi: ayrı üst/ön/yan metal yüzey, yuvarlak kesitli yansımalı çelik mandal, koyu lacivert fırça dokusu, yuvalar, derin anahtar deliği ve temas gölgesi olan hafif SVG. Mandal önce yükselip döner, kapanırken hizalanıp oturur. SVG kimlikleri `useId` ile ayrıdır. Kurum raporu/karne kompozisyonu korunur; giriş kilidi değiştirilmedi. Ağır 3D motoru yoktur.
- Son sınav kartlarında yalnız geçerli `examDate` varsa Türkçe küçük `Sınav:` tarihi gösterilir. `publishedAt` sınav tarihi yerine kullanılmaz. Kart boyu 360 px kalır; bilinmeyen tarih için alan/metin üretilmez.
- Son sınav Suspense bekleme görünümü, gerçek yatay kartların 220×360 px boyutlarını temsil eder; açık/koyu tema ve reduced motion desteklidir. Mevcut listelerdeki skeleton/hata/boş sonuç ayrımları korunur.
- Mevcut rol hızlı erişimi kompaktlaştırıldı; izinli menü öğelerinden değerlendirme, sonuç, dışa aktarma, takvim ve uygun diğer alanlara gider. Yeni işlem motoru veya istatistik sorgusu yoktur. Kurum ana sayfasında yetki yanıtı gelmeden hızlı işlem gösterilmez; beklerken mevcut ListSkeleton kullanılır. Başarısız veri yüklemesinde hata görünür, skeleton sürmez.
- Maskotun SVG karakteri aynı kalır. Mevcut animasyonları viewport dışında/gizli sekmede durur. Asistan karşılama alanındaki gövde/gölge hareketi bir kez oynar; mevcut selamlama, göz kırpma ve cevap sunum sırası korunur. Başarı hareketi veya yeni maskot yerleşimi eklenmedi.
- Next.js yönlendirmesi, kalıcı SharedSky, mevcut NavigationProgress ve rota/oturum yükleme ekranları korundu. Yeni yapay bekleme veya yetki atlama eklenmedi. Ana sayfa–giriş–geri ve öneriden cevap anahtarlarına geçişler sınandı; tüm panel içi sayfalar için yeni geçiş animasyonu uygulanmadı.

## Akıllı arama önerileri

Mevcut normalizasyon ve güvenli Fenomen/Ankara takma adı saf `catalog-terms.ts` modülüne ayrıldı; API araması ve öneri istemcisi aynı kuralları kullanır. Normal aramanın sıralaması ve sayfalaması korunur.

`GET /api/answer-key-suggestions?search=...` yalnız `published=true` katalog kayıtlarından kimlik, sınav adı, sınıf, yayınevi adı/kimliği ve logo sürümünü seçer. Dosya, öğrenci, kurum ve değerlendirme verisi taşımaz. SQL parametrelidir; girdi 200 karakterle sınırlıdır. Önceki anlamlı sözcükler tam sözcük, son sözcük önek olarak aranır; sınıf çıkarımı korunur. Sonuç sekiz kayıtla sınırlıdır ve toplam sayım yapılmaz. İstemci ilk iki farklı yayınevini ve gerçek sınavları toplam en fazla sekiz öneride sunar; yapay Fenomen kaydı üretilmez.

İki anlamlı karakterden önce istek yoktur. Debounce 350 ms; eski istek AbortController ile iptal edilir ve sıra kimliği geçersiz yanıtın yazılmasını engeller. Sekme içi önbellek en fazla 24 sorgu ve sorgu başına 60 saniyedir. API yanıtı `no-store` kullanır. Öneriler arama geçmişine yazılmaz; Bul ile gönderim mevcut kişisel veri filtresini kullanmaya devam eder. Animasyonlu placeholder input değerine yazmaz ve istek başlatmaz.

Panel portal olarak formun ekran koordinatlarında açılır; hero kırpması paneli kesmez ve alttaki sayaç/karne kaymaz. Ekran yüksekliğine göre sınırlandırılır. Yayınevi/sınav etiketi, varsa logo, combobox/listbox semantiği, ok tuşları, Enter, Escape ve dış tıklama vardır. Mobilde 375/390/430 px ve iki tema kontrol edildi. Fiziksel ekran klavyesiyle test yapılmadı.

## Gerçek ilerleme ve kurum iş akışı

Var olan mekanizmalar incelendi: optik değerlendirmede ölçülemeyen sunucu işi için belirsiz progress, dosya yönetiminde XHR upload olayları ve tek gönderim kilidi, toplu FMT'de gerçek satır başarı/hata durumları zaten vardır. Değerlendirme motoruna görsel amaçlı aşama veya yüzde eklenmedi.

Dosya aktarım yüzdesi artık gerçek `lengthComputable` olayı gelene kadar belirsizdir. Upload %100 olduğunda işlem tamamlandı denmez: “Aktarım bitti · sunucu kaydı bekleniyor…” gösterilir. HTTP başarı yanıtıyla başarılı, ret yanıtıyla başarısız sayılır. Yanıtlanan/toplam dosya ve ayrı başarılı/başarısız sayıları gerçek item durumlarından gelir. Çift tıklama mevcut ref kilidiyle engellenir. Sunucu işlemini geri alacağı garantisi olmayan iptal düğmesi eklenmedi.

Mevcut sınav/FMT seçimi, kurum seçimi, rapor tercihleri, onaylar ve yayın akışı değiştirilmedi. Sonuçlar ekranındaki `initialSelection` ve değerlendirme sonrası sonuçlara geçiş korunur. Bütün kurumsal iş akışını yeniden düzenleyen bir mimari değişiklik yapılmadı.

## Performans değerlendirmesi

Aynı makinede, aynı yerel API URL'siyle alınan production build çıktıları:

| Ölçüm | v1.9.0 web tabanı | v1.9.1 |
| --- | --- | --- |
| Ana sayfa rota JS | 19,9 kB | 22,2 kB |
| Ana sayfa First Load JS | 128 kB | 130 kB |
| Giriş First Load JS | 161 kB | 161 kB |
| Panel First Load JS | 154 kB | 154 kB |
| Paylaşılan First Load JS | 105 kB | 105 kB |

Önerilerin maliyeti yaklaşık 2 kB ek ilk yüklemedir; paket küçülmesi veya genel hız artışı iddia edilmez. CLS, INP, p95 sorgu süresi, heap ve düşük donanım FPS için karşılaştırmalı sayısal ölçüm yapılmadı. Geometri kabulünde hero konumu/yüksekliği sabit ve yatay taşma yoktur; bu bir saha CLS ölçümü değildir.

PostgreSQL normalizasyonu `translate/lower/regexp_replace` ve `strpos` ile yapılır. Hesaplanan metin üzerinde arama, sıradan metin B-tree indekslerinden yararlanamaz; her sözcükte tekrar eden normalizasyon ve v1.9.0'ın ayrı toplam sayımı büyük kataloglarda CPU/tarama maliyeti yaratabilir. Öneri sorgusu doküman/metadata sorgularını ve toplam sayımını yapmaz, dar projeksiyon/sekiz sonuç kullanır; fakat LIMIT taranacak satır sayısını garanti etmez. Canlı DB üzerinde EXPLAIN/ANALYZE veya gecikme ölçülmedi. İndeks/extension/migration uygulanmadı. V2 öncesi anonim büyüklük temsil eden PostgreSQL kopyasında plan ölçümü, normalize arama alanları/uygun trigram indeksleri ve yayın değişikliğine bağlı sunucu önbelleği ayrı tasarlanmalıdır.

## Testler ve kanıtlar

- Son Node paketi **633/633**, fail/skip/cancel/todo **0**. Optik/FMT, MUBA 206, 7108, Özdebir, oturum/öğrenci eşleştirme, puan/net, iptal/yeniden değerlendirme, sürüm/yayın ve PDF/Excel/yetki regresyonları mevcut anonim fixture'larla çalıştı.
- API TypeScript/production build; Web production build ve build sonrası ayrı TypeScript başarılı. İlk denemelerde bulunan öneri bağlantısı tipi, ortak sözcük modülü importu ve statik sürüm etiketi düzeltildi. Başarısız denemeler kabul sayılmadı.
- Yeni katalog testi: kısa/genel girdide sorgu yok, yayımlanmış filtre, sınıf çıkarımı, Fenomen takma adı, parametre bağlama, sekiz sınırı ve dar veri projeksiyonu. Canlı katalog sonuç kabulü yapılmadı.
- Production Chrome: **10** koşul, 1366×768 / 1920×1080 / 375–390–430×900 × iki tema; hero sabitliği, taşma, öneri sınırı, istek sayısı/debounce, placeholder, klavye/Enter, karne alanı ve kalıcı sky/Animation nesneleri.
- Chrome gerçek zoom: **10** zoom/tema koşulu. Altı mevcut yıldız koşulu: 95 px yerellik, en fazla 64 öğe, seri tıklama sınırı, temizlik, API isteği oluşturmama, kontrol dışlamaları, mobil/reduced motion ve sky sürekliliği.
- Gerçek asistan bileşeninde yükleme→metin→bağlı içerik, yazmayı tamamlama, eski mesajda scroll, yeni sohbet ve reduced motion; LGS/YKS handler/disk bağımsızlığı. Mevcut LGS yönetim regresyonu ve FMT/sınav önerileri **4/4** geçti.
- Yeni durum testi: kurum izinleri gelmeden işlemler gizli, kısıtlı işlem gizli, izinli hızlı erişim mevcut yönlendirmeyi çağırır; gerçek HTTP/XHR aktarımı, sunucu bekleme, çift gönderim engeli, ret ve başarı sayımı ayrı doğrulandı. Yalnız sentetik dosyalar kullanıldı.
- Public/build statik dosya izin kontrolü ve `git diff --check` başarılı. Tam ESLint veya bütün uçların yeni HTTP kabulü iddia edilmez.

Seçilmiş **15 görsel** ve üç kısa video Git dışındaki `test-results/v191/` altındadır. Ana sayfa, 1366/390 öneri panelleri iki tema, açık/kapalı kilit, gerçek tarihli sınav ve önceki durum görselleri vardır. Video ara kareleri görsel olarak incelendi:

- [Kaydırma / gerçek zoom](../test-results/v191/scroll-zoom.webm), [ara kareler](../test-results/v191/scroll-zoom-frames.png).
- [Metal kilit açık→kapalı](../test-results/v191/metal-lock.webm), [ara kareler](../test-results/v191/metal-lock-frames.png).
- [Öneriler ve geçişler](../test-results/v191/search-navigation.webm), [ara kareler](../test-results/v191/search-navigation-frames.png).
- [Ana sayfa](../test-results/v191/home-desktop.png), [mobil öneriler](../test-results/v191/suggestions-390-light.png), [kilit](../test-results/v191/lock-closed.png).
- [Tarayıcı sonuçları](../test-results/v191/browser.json), [gerçek zoom](../test-results/v191/zoom.json), [yükleme/yetki durumları](../test-results/v191/states.json), [korunan kaynaklar](../test-results/v191/protected-sources.json). [Makine özeti](../test-results/v191/acceptance.json), build ve Node kayıtları aynı dizindedir. Mevcut regresyonların ayrıntıları `test-results/v190/`, `test-results/v189/` ve `test-results/v188/` altında kalır.

## Korunanlar ve kabul sınırı

LoginSky, sabit yıldız verisi, v180/v181/v189 CSS, BrandMark ve lokal yıldız etkileşimi kaynakları HEAD ile karşılaştırıldı. Sayı/konum/renk/parlama/kayan yıldız zamanlamaları değiştirilmedi. Büyük K filigranı, giriş kilidi/MFA/oturum ekranları, PDF/optik/kurum tanıtımları, hedef kitle/araç kartları, mevcut karne dosyaları, bağımsız sayaç ayarları ve asistan veri yetkisi/değerlendirme mantığı korundu. Gerçek hosting sayaç dosyaları okunmadı/değiştirilmedi.

Bütün panel sayfalarının mobil gezinmesi, fiziksel klavye açılması, gerçek kurum hesabıyla uçtan uca yükleme/yayın/indirme, gerçek telefon/GPU, tüm katalog ve canlı PostgreSQL performansı bu kabulün kapsamına alınamadı. Yeni skeletonlar özellikle son sınav ve kurum başlangıç alanına uygulandı; mevcut takvim ızgarası, öğrenci sonuçları ve diğer yönetim listeleri topluca yeniden tasarlanmadı. Tüm sayfalar için yeni geçiş/mascot hareketi eklendiği iddia edilmez. Yeni AI/streaming veya hayali optik ilerleme aşamaları yoktur. Görsel kullanıcı onayının yerini otomatik testler almaz.

V2 öncesinde: anonim büyük katalog plan/FPS/heap/INP ölçümleri, gerçek okul cihazı ve ekran klavyesi kabulü, kurum sınav→FMT→sonuç→yayın akışında kullanıcı gözlemi, ihtiyaca göre tablo sanallaştırma ve ortak yükleme durumlarının sadeleştirilmesi önerilir. Bunlar migration veya değerlendirme motoru değişikliğiyle bu sürüme zorlanmadı.

Tekrar çalıştırma: `npm test`; `npm run build -w @optik/api`; `NEXT_PUBLIC_API_URL=http://127.0.0.1:4184 npm run build -w @optik/web`; build sonrasında `npx tsc -p apps/web/tsconfig.json --noEmit --incremental false`. Yerel production Web 3185'te açıkken `node tests/e2e/v191-browser.cjs`, `node tests/e2e/v191-zoom.cjs`, `node tests/e2e/v191-states.cjs`, `node tests/e2e/v190-sky.cjs`, `node tests/e2e/v190-targeted.cjs --assistant-only`, `node tests/e2e/v189-countdown.cjs`, `node tests/e2e/v188-suggestions.cjs` sırayla çalıştırılır; 4184 fixture portu paylaşılır. Chrome/Playwright ve yerel socket izni gerekir. Sürüm yayına alınmadı.
