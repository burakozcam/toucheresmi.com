# v1.7.6 performans karşılaştırması

13 Aralık 2026. **Yerel laboratuvar**, saha Core Web Vitals ölçümü değildir. v1.7.5 `59abced` ayrı dizinde ve v1.7.6 geliştirme ağacından production build ile aynı localhost:3198 adresinde sırayla çalıştırıldı. API localhost:4000, aynı sentetik PostgreSQL verisi, 120 ek yayımlanmamış sınav (toplam 123), Node 22.23.5, Next 15.5.29, Chromium 158.0.8127.36, 1366×950, reduced-motion. Yerel ağ; CPU/ağ yavaşlatması yok; dış istekler kapalı. Her rota için bir ısınma dışlandı, üç yeni tarayıcı context örneğinin medyanı alındı. Aynı gün doğal tarayıcı saati kullanıldı. Kaynak: `tests/e2e/v176-performance.cjs`; ham sonuçlar ignored `test-results/v176/performance/{v175,v176,comparison}.json`.

| Ekran | Hazır ms önce → sonra | LCP ms önce → sonra | CLS önce → sonra | HTTP istek önce → sonra | JS decoded byte önce → sonra | Görsel byte önce → sonra |
|---|---:|---:|---:|---:|---:|---:|
| home | 236 → 215 | 168 → 128 | 0.0051 → 0.0000 | 28 → 31 | 417778 → 418810 | 92913 → 99653 |
| exam-list | 904 → 912 | 184 → 192 | 0.0957 → 0.0635 | 41 → 40 | 751093 → 760221 | 204 → 1244 |
| tool-catalogue | 297 → 308 | 76 → 260 | 0.0506 → 0.0174 | 34 → 46 | 596410 → 605395 | 204 → 16598 |

Bütün statik JS: 150 → 152 dosya; 3,384,352 → 3,425,806 byte (**+1.22%**). Her dosyanın bağımsız gzip toplamı 1,006,310 → 1,018,553 byte (**+1.22%**). Bu sayı bir sayfanın transfer yükü değildir. Rota JS ve görsel byte değerleri Resource Timing decodedBodySize toplamıdır; gerçek Cloudflare sıkıştırılmış transferi değildir.

Ana sayfa +3, araç kataloğu +12 isteği yerel özgün SVG kompozisyonlarıyla açıklar. Katalog LCP'si yükseldi; görsel kimlik maliyeti gizlenmedi. Bu laboratuvarda LCP değerleri 2.5 saniyenin ve CLS 0.1'in altında; düşük uç telefon ve yavaş internet sonucu olarak genellenmez.

## Uzun liste ve büyük PDF

Sınav listesinde başlangıç satırı 123 → 12, bağlı ağır detay 123 → 0, DOM elemanı 7060 → 822. Liste API isteği her iki sürümde 1; sayfa/filtre ve detay açma mevcut veri üzerinde. Ayrıntı etkileşimi v176 medyanı 40.3 ms: Playwright tıklama+görünürlük duvar saati, **INP değildir**. Backend liste sorgusunun payload'ı bu sürümde sayfalanmadı; çok daha büyük veri için sunucu sayfalaması ayrı çalışma gerektirir.

50 sayfa / 5,863,255 byte aynı sentetik PDF: ilk önizleme 965 → 918 ms. v175 elle önizleme tıklaması dahil; v176 ilk sayfa otomatik çizilir. Başlangıç canvas 50 → 1; ayrılan canvas pikseli 1,232,448 → 51,352. Görünen sayfalar gerektiğinde ve tüm sayfalar istekle çizilir. Bu tek PDF örneğidir; heap/toplam bellek veya istatistiksel PDF hız iddiası değildir.

## Ölçüm sırasında düzeltilenler ve sınırlar

İlk v176 ölçümünde geçici boş katalog ve liste padding değişimi CLS üretti (sınav 0.373, araç 0.557). Gerçek yüklemede sabit iskelet ve tutarlı liste yerleşimi eklendi; ham ilk sonuç `v176-before-loading-fix.json` içinde korunur. Sonuçlar son yükleme düzeltmesinden sonra tekrar ölçüldü.

Rebuilder için dış Tailwind runtime kaldırıldı; 9.6 KB yerel, mevcut yardımcı sınıflardan üretilen CSS kullanılır. Bu araç yukarıdaki üç rota medyanına dahil değildir. Son iframe sınırlandırması yalnız rebuilder akışını etkiler; ölçülen üç rota aynı kaynak davranışını kullanır. API sorgu/polling/cache/bağlantı limitleri değişmedi; kurum filtreleri mevcut findMany/count koşullarına eklendi. Yeni sayaç istekleri veya tablo yok.

Gerçek kullanıcı INP, saha LCP/CLS, canlı Aiven gecikmesi, Cloudflare/CDN, fiziksel düşük donanım, Safari/Firefox ve ağ kesintili uzun süre testi ölçülmedi. Tarayıcı medyanları build8 paketindendir; son build9 yalnız rebuilder iframe sınırını ve ortak panel chunk'ında 20 byte farkı içerir. Bütün statik JS toplamı son build9'dan tekrar okundu; ilgisiz üç rota tarayıcıda gereksiz tekrar ölçülmedi. Yerel build kimlikleri ham JSON'da; cPanel yeniden kendi ortamında build alacaktır.
