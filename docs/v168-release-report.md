# KurumsalSınav v1.6.8 — yerel teslim

**Tamamlandı — 7 Aralık 2026.** Root/API/Web, lockfile ve görünür sürüm 1.6.8. Kullanıcının önceki belge/PDF değişiklikleri korundu. Bu görevde commit, push, canlı dağıtım veya üretim DB işlemi yapılmadı.

İlk lacivert hero, arama, çapraz K ve gerçek karne korunur. Alt bölüm üç otomatik sahneye çevrildi: Optikten Karneye (9 doğru / 2 yanlış / 1 boş, %75), Öğrenci Asistanı ve kurum iş akışı. Görünürlük/sekme duraklatma, tek oynatma, tekrar ve reduced-motion son görünümü vardır. Cam yüzeyler, üç gerçek rehber, yeni çalışma planı yazısı, 42 kavramlı kompakt sözlük/footer ve 46/36 px viewport Noel Baba uygulandı. Gerçek öğrenci paneli ve araç motorları korunur.

Kampüs varsayılan kapalıdır. Süper yönetici **Yönetim → Kampüs Yayını** bölümünde bağımsız DB ayarını yönetir; değişiklik aktör/tarih ile audit edilir. Doğrudan URL de kapalıdır; mevcut doğrulanmış süper admin oturumuyla önizleme yapılır. Public durum no-store ve 5 saniyelik görünür sekme kontrolü kullanır. Kapalı kampüs sitemap’te yer almaz.

Oturum açılışında geri dönüşün yinelenen account isteği kaldırıldı; doğrulama tamamlanmadan panel açılmaz. Gerekli bayi erişimi aynı doğrulanmış hesap yanıtında alınır; kota/bildirim verileri paneli engellemez. 4 saniye açıklaması, 15 saniye zaman aşımı, abort/cleanup ve gerçek tekrar deneme vardır. Başlangıç kaynağında zorunlu parola ekranı zaten kilit kapısından önceydi; bu görev sonsuz kilit varsayımı üzerine kurulmadı. Sınırlı parola durumu ve API engeli gerçek akışla doğrulandı.

| Kabul | Sonuç |
|---|---|
| Hedefli birim kontrolleri | 8 geçti: kurtarma/mail 5, yeni yetki/cleanup/tekrar 3 |
| Gerçek HTTP / PostgreSQL | 9 grup: kampüs yok/açık/kapalı/hata, audit/rol/MFA, sınırlı parola ve iptal |
| Chromium | 17 grup: üç sahne, duraklatma, mobil, Noel Baba, kampüs/önizleme, normal/MFA/tek kullanımlık parola, timeout/tekrar, 14 SVG araç girişi |
| SEO / HTML | 5 grup: sitemap 200/XML, robots, dinamik canonical yayınevi, kayıtlı açıklama/alt, gerçek blog ve sözlük |
| Migration / derleme | 3 veri koruma grubu; API/Web tip ve üretim build, Prisma validate, statik izinler ve diff temiz |
| Görüntü bütçesi | **2 yeni görüntü / 2 çekim girişimi**; video, GIF, kolaj veya galeri yok |

Aşağıdaki hız tablosu **ilk teslimin tarihsel ölçümüdür**; sonraki dar performans düzeltmesi en alttadır.

Aynı Chromium 158, 1366×768, yerel üretim build; CPU/ağ kısıtlaması yok. Ana sayfa yeni context/cache kapalı, reduced-motion ve 40 ms sentetik API; her tarafta üç koşum. Giriş bir soğuk ve iki geri dönüş koşumu, aynı sentetik hesaplar ve gerçek atılabilir PostgreSQL ile ölçüldü; CAPTCHA test ayarında kapalıydı.

| Ölçüm (ms) | Önce | Sonra |
|---|---:|---:|
| Soğuk giriş → kullanılabilir panel | 270 | 265 |
| Geri dönüş → kullanılabilir panel | 142 / 130 | 118 / 80 |
| Geri dönüşte account isteği | 2 | 1 |
| Ana sayfa LCP, üç koşum | 524 / 248 / 248 | 496 / 264 / 424 |
| Ana sayfa LCP ortanca | 248 | 424 |
| Başlangıç aktarımı ortanca, bayt | 510.348 | 519.887 |

**Ana sayfa hızında iyileşme gösterilmedi; LCP ortancası daha yüksek, aktarım 9.539 bayt arttı.** İlk JS 190.315 → 188.619, CSS 93.325 → 96.771 bayt; canvas 0. Girişte kanıtlanan fark yinelenen istek ve yerel geri dönüş süresidir; soğuk girişte belirgin iyileşme yoktur. Sunucu CAPTCHA/parola/session ve istemci account/policy süreleri ayrı ölçülebilir. Canlı CAPTCHA/DB/hosting beklemesinin çözüldüğü iddia edilmez. Ham kayıtlar Git dışında `test-results/v168` altındadır; giriş ölçümü son yalnız görsel/menü düzeltmelerinden önceki aynı doğrulama akışına aittir.

**Yayın adımı:** normal kontrollü yayın sırasında additive `20261207020000_v168_campus_publication` migration’ı gerekir. Yalnız yeni atılabilir localhost:55488/ks_v168 üzerinde önceki 41 migration’dan yükseltildi; hesap/MFA/oturum ve mağaza verileri korundu. Yeni sır veya paket gerekmiyor. İlk yayın kapalı kalır. Sonra mevcut süper admin oturumuyla açılabilir. Canlı CAPTCHA/hosting, gerçek cihaz ve dış tarama aracının özgün URL’si bu yerel kapsamda doğrulanmadı. Görevin API/Web servisleri ve DB konteyneri durduruldu.

[Son masaüstü sahnesi](v168-gorseller/desktop-story.png) · [Mobil rehber/sözlük/footer](v168-gorseller/mobile-guides.png) · [Makine kabul özeti](v168-acceptance.json).


## 1.6.8 performans takibi — sürüm artırılmadı

Eski altı kayıtta LCP aynı gerçek karne görselidir ve FCP ile aynı anda oluşur; görsel aktarımı her seferinde 92.751 bayttır. Eski ham kayıtlar yalnız URL/bayt/tür tuttuğu için **248 → 424 ms ortanca farkının kaynak yükleme/render payları geriye dönük kesin hesaplanamaz**. Eski dosyalar değiştirilmedi.

Mevcut derlemeye ait iki dar koşumla eksik istek zamanları alındı: normal ve yalnız dış font CSS’ine kontrollü 300 ms gecikme. Normal koşumda görsel 286,3 ms’de hazır, LCP 592 ms; 305,7 ms render beklemesi vardır. Geciktirilen dış CSS koşumunda görsel 53,2 ms’de hazırken render beklemesi 542,8 ms olur. Bu, dış font CSS’inin mevcut kritik yolu beklettiğini doğrular; tarihsel farkın tümünü açıkladığı iddia edilmez.

Aynı Manrope/DM Sans dosyaları, özgün ağırlıklar ve Türkçe/Latin alt kümeleri OFL lisanslarıyla yerelden sunuldu; CSS `@import` zinciri kaldırıldı. Hero kaynağı, ölçüsü, başlığı ve font ailesi DOM ile aynı doğrulandı. Tasarım değiştirilmedi.

| Dar normal koşum · ms | Düzeltmeden önce | Sonra |
|---|---:|---:|
| TTFB | 242,4 | 190,5 |
| LCP kaynak başlama gecikmesi | 22,0 | 20,8 |
| LCP kaynak yükleme süresi | 21,9 | 26,4 |
| Kaynak sonrası render gecikmesi | 305,7 | 154,3 |
| LCP | 592 | 392 |

İkinci, dış font CSS gecikmeli koşumda LCP 596 → 128 ms, render beklemesi 542,8 → 84,2 ms; düzeltme sonrasında dış font CSS isteği **0** olduğundan eklenen gecikme artık devreye girmez. Bunlar iki teşhis koşuludur; yeni bir üçlü ortanca veya canlı hız garantisi değildir.

Girişte seri `/api/account` → günlük kotayı da taşıyan `/api/dealer-policy` açılış bağımlılığı kaldırıldı. Doğrulanmış `/api/account?panel=1`, profil ve yalnız gerekli bayi erişimini paralel DB okumalarıyla döndürür; kota/ayrıntılı politika arka planda gelir. Kota ve bildirim istekleri bekletilirken panelin açıldığı doğrulandı. Mevcut server-side yetki/MFA/oturum iptali korunur; zorunlu parola oturumu erişim politikasını alamaz. CAPTCHA ve parola isteği artık gönderimden itibaren ortak 15 saniye bütçesindedir; zaman aşımı sonrası geç gelen CAPTCHA parola isteği başlatamaz, otomatik giriş/MFA tekrarı yoktur.

Önceki CAPTCHA-kapalı yerel giriş sayıları yeniden kullanıldı; **canlıdaki uzun beklemenin geciken isteği ve kök nedeni doğrulanmadı, kesin çözüldü denmez**. Kullanıcıdan teknik kayıt istenmesi bu çalışmanın ön koşulu değildir. Yerel birleşik account Server-Timing örneği: oturum doğrulama 4,55 ms, erişim 2,79 ms, toplam 8,51 ms; canlıya genellenmez.

Yalnız değişen akış: önceki 3 bootstrap birim kontrolü + 2 yeni deadline kontrolü, 4 HTTP ve 4 tarayıcı grubu geçti. API/Web build ve tip kontrolü geçti; paylaşılan CSS yeniden derlenirken önceden mevcut `align-items:start` autoprefixer uyarısı görüldü. Son kayıt formu mesajının kapsam dışı değişikliği geri alındı ve Web tip kontrolü tekrar temiz geçti. Geniş matris yeniden çalıştırılmadı. **Yeni ekran görüntüsü 0**; önceki 2 kare/2 girişim korundu. Migration veya yeni sır yok; bu takip için API ve Web normal yayın sürecinde birlikte derlenmelidir. Yerel servisler ve atılabilir DB durduruldu. Commit/push/canlı dağıtım yok.

[Dar ölçüm ve kabul özeti](v168-performance-followup.json); ham kayıtlar `test-results/v168/performance-followup` altındadır.
