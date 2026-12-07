# KurumsalSınav v1.7.0 — yerel teslim

> **Yön değişikliği:** Aşağıdaki metin ilk denemenin tarihsel kaydıdır. Kullanıcı kararıyla `/biz-kimiz` deneyimi, bağlantıları ve ona özel test/görseller kaldırıldı. Sürüm 1.7.0 kaldı; güncel teslim [geliştirilmiş kampüs notundadır](v170-campus-update.md). Yeni görevde görüntü bütçesi 2, kullanılan görüntü/çekim 0’dır.

7 Aralık 2026. Root/API/Web/lockfile **1.7.0**; görünür sürüm mevcut kök manifestten gelir. [1.6.9 raporu](v169-release-report.md) değiştirilmedi. Önceki yayımlanmamış çalışma ve ilgisiz belge/PDF’ler korundu; hero player/CSS, öğrenci asistanı, login ve panel kaynak hash’leri eşleşiyor.

**`/biz-kimiz`** hazır: tek taş/metal/lacivert atölyede optik → değerlendirme → Türkiye → karne/asistan → güven → final. Doğal scroll, geri sarılabilir kamera/kalem/kâğıt yolları; masaüstünde tek başlık; aynı sahnede mobil kamera. 12 soruluk örnek 9 doğru/2 yanlış/1 boş ve %75 **doğru oranıdır**. Türkiye karşılaştırması temsili katılımla sınırlıdır. Mevcut kampüsün Türkiye koordinatları, K konturu ve kaynak temizleme yaklaşımı yeniden kullanıldı; oyun/fizik/yayın kapısı değiştirilmedi. Finalde “Serbestçe keşfet” yalnız no-store durum yanıtı açıkken görünür.

Gerçek texture/shader hazırlığına bağlı küçük K, bekletmeyen geçiş, sonlu hata/tekrar ve sade seçenek vardır. Reduced-motion/no-WebGL/no-JS hâlinde altı HTML bölüm, yerel SVG’ler ve CTA’lar kalır. Kendi canonical/sitemap kaydı eklendi. Güvenlik anlatımı ticari paylaşım yasağını hosting/DB/SMTP/CAPTCHA gibi teknik hizmetlerden ayırır; sertifika/başarı/kuruluş hikâyesi uydurulmadı.

Sesler **özgün filtrelenmiş white/brown noise foley sentezidir**, gerçek kayıt veya harici lisanslı sample değildir. Varsayılan sessiz; AudioContext ve audio modülü ilk açık kullanıcı eyleminden sonra oluşur. En fazla dört kaynak, gain ramp, ileri yön/eşik/cooldown, hızlı seek’te geçmişi atlama, mute/sekme/rota temizliği vardır. Gerçek kaynakların üretildiği ve yaşam döngüsü doğrulandı; **işitsel kalite dinlenerek değerlendirilmedi**.

## 1.6.9 sonrası performans takibi

Eski betik Next Ready’den sonraki ilk ziyareti ölçüyordu. Yeni yöntem her sürümde **1 hazırlık + 2 ölçülen ziyaret**, aynı sıcak sunucu süreci, her ziyarette yeni context/cache kapalı; Chromium158, 1366×768, reduced-motion, kısıtlamasız CPU/ağ, 40ms sentetik public API. Hazırlık sayılara katılmadı. Bu değerler eski tek soğuk çiftle eşdeğer değildir; **eski farkın kesin nedeni saptanmadı**.

| Ana sayfa | 1.6.9 referans | 1.7.0 |
|---|---:|---:|
| TTFB, ms | 32,5 / 28,8 | 39,6 / 28,1 |
| HTML bitişi, ms | 56,3 / 69,2 | 62,8 / 51,9 |
| LCP, ms | 176 / 184 | 192 / 184 |
| Aktarım, bayt | 531.876 / 531.876 | 532.791 / 532.805 |

LCP aynı **338px preview karne**; srcSet/sizes ve yüksek öncelik korunur, hydration’a bağlanmaz. Kaynak başlama gecikmesi önce7,6/26,1→sonra7,3/7,7ms; fetch→yanıt sonu13,5/10→12/11,9ms (yalnız gövde aktarımı3/2,9→2,6/2,3ms); render122,4/119,1→133,1/136,3ms. Önce uzun görev yok, sonra birer52/50ms görev görüldü. Bu küçük iz kalıcı neden veya hız kazanımı kanıtlamaz. TTFB ile tüm LCP tek animasyon sebebine bağlanmadı; hero küçültülmedi, cache/private erişim stratejisi değiştirilmedi. **Sıfır hız etkisi iddiası yok.** Son küçük, rota-özel kampüs/ses açılma koruması ölçümden sonra eklendi; final yalıtımı ayrıca kontrol edildi.

Ana sayfa ilk ziyaret/hover ağında deneyim motoru, ses, ortak Three ve deneyime özel başlangıç dosyaları **0 istek**. Menü/footer prefetch kapalı; global layout motor/ses import etmez. Ölçülen deneyim başlangıcı paylaşılan JS/fontlar ve mevcut karne dahil617.345bayt (son küçük rota eklerinden önce); yeni indirilen model/görsel veya ses dosyası yok. Tek context; ortak kâğıt geometrisi, 32/12 kâğıt, DPR sınırı, maliyete göre kalite azaltma ve durunca render durması vardır.

**Doğrulama:** 4 yeni birim; yeni rota için 9 akış grubu ve son değişikliklere yönelik ek DOM/ses kontrolleri; Web tip/üretim build, statik izin ve diff geçti. İleri/geri scroll, gerçek yükleme, actual foley üretimi/max4, hızlı ses açma/seek/mute, gizli sekme/rota cleanup, mobil, reduced/no-JS/no-WebGL, context-loss/tekrar, final CTA ve kampüs açık/kapalı linki kontrol edildi. Eski auth/MFA/öğrenci matrisi tekrar çalıştırılmış sayılmaz. Yalnız sentetik localhost API; DB/SMTP/gerçek öğrenci kullanılmadı. Ham kayıtlar Git dışında `test-results/v170`.

**Görüntü: toplam4 yeni kare /4 çekim girişimi, bütçe5.** İlk düzeltme karelerinin yerine iki son kare saklandı: `v170-gorseller/atelier.png`, `turkiye.png`. Video/GIF/kolaj/galeri yok. Fiziksel GPU/cihaz, canlı hizmet ve ödül kabulü değildir; Awwwards garantisi verilmez.

Yeni bağımlılık, migration veya sır gerekmez. Normal yetkili yayında mevcut prosedürle API/Web1.7.0 birlikte hazırlanır; bu görevde commit/push/merge/canlı dağıtım/üretim DB işlemi yapılmadı. Yerel görev servisleri durduruldu.
