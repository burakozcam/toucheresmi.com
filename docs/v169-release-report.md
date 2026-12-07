# KurumsalSınav v1.6.9 — yerel teslim

7 Aralık 2026. Root/API/Web ve lockfile 1.6.9; görünür sürüm kök manifestten gelir. Mevcut kullanıcı belge/PDF değişiklikleri korundu. Commit, push, canlı dağıtım veya üretim DB işlemi yapılmadı.

Ana sayfa sırası **hero → Optikten Karneye → Öğrenci Asistanı → Verilerinizin Güvenliği → Kurum İş Akışı → Yeni Sınavlar → mevcut diğer içerikler**. Vitrin tek kez render edilir. İlk lacivert hero, arama/kısayollar, çapraz K, anonim gerçek karne, küçük viewport Noel Baba ve bağımsız kampüs yayını korunur. Büyük turkuaz alanlar mavi/laciverte döndü; ortak cam çerçeveler, koyu ve düşük kontrastlı eliptik malzeme etkisi ve daha geçirgen kaydırılmış menü kullanılır. Pointer etkisi CSS değişkenleri/tek rAF ile çalışır; touch/reduced-motion ve cleanup ele alındı.

Karne gerçek layout genişliğiyle masaüstünde 450–460 px'e çıkar; ara genişliklerde ölçülüdür. `sizes` buna uyar, telefonlar preview kaynağını kullanır. 720×1018 kaynak görselde öncelikli kazanım başlığının (696,612) ve genel sıralama satırının (696,555) kenarları saptandı. Tek SVG koordinat sistemiyle bu noktalardan dışarı çıkan iki ok ve HTML açıklama sırayla çizilir/yazılır. İlk açıklama ikinci gelmeden kalkar; tekrar kontrolü, görünürlük/sekme duraklatması ve reduced-motion'da iki sabit açıklama vardır. Sıralamanın aynı sınavın temsili katılımcı grubuna ait olduğu belirtilir. Son kapak/default/hata dahil tüm kapaklar eşit 3:4; kurum sahnesi aynı pencere ailesinde, mobilde 2×2'dir. Teknik dosya adı yalnız görünür başlıkta temizlenir.

Gerçek öğrenci asistanı ile 8,5 saniyelik örnek sahne ortak yüzeyi kullanır: küçük K, öğrenci adı, üç hızlı eylem, ikincil örnekler, erişilebilir gerçek form ve ayrı mesaj blokları. Ana sayfa sahnesi canlı öğrenci/asistan isteği başlatmaz. Kaynakta ilk cümle yazılırken devam metni ve sonuç blokları hemen görünüyordu; bunlar artık giriş tamamlandıktan sonra gelir. İndeks anahtarları ve modül düzeyindeki `seen` kaydı, 12 mesaj kırpılırken kimlik yeniden kullanımı riski taşıyordu; tek başlarına tüm eski sorunların nedeni ilan edilmedi. Yeni mesajlarda hassas veri içermeyen kalıcı UUID vardır, bitmiş mesaj tekrar yazılmaz. Bekleyen istekler temizleme/bağlam/oturum/unmount'ta abort ve generation ile geçersizleşir. Geçmiş 12, sunucunun son beş uygun sonuç kapsamı korunur; öğrenci eski yanıtı okurken zorla aşağı çekilmez.

Girişte login başarı overlay'i panelin güncel account doğrulamasından önce selam veriyor, panel ise kendi ilk state'inde tekrar eski kontrol metnini gösteriyordu. Erken selamlama ve iki-rAF yönlendirme beklemesi kaldırıldı. Yalnız kısa ömürlü, kimlik/token taşımayan **görsel hazırlık ipucu** aktarılır; account/rol/politika/MFA kontrolleri atlanmaz ve auth cache eklenmez. Gerekli kontrol “Panel hazırlanıyor…” aşamasıdır; hoş geldiniz metni kullanılabilir yetkili panelde kalır. Yönetici ve öğrenci karşılaması İstanbul saatine göre günaydın/iyi günler/akşamlar/geceler, pazartesi iyi haftalar, hafta sonu iyi hafta sonları der. Canlı hosting beklemesinin çözüldüğü iddia edilmez.

6,8 saniyelik güvenlik sahnesi bir politika anlatımıdır. Reklam/sponsorluk/pazarlama/anket/üçüncü taraf ticari analizi için öğrenci kaydı paylaşımı yasağı; kurum bazlı yetkiden, ürünün kendi sınav analizinden ve teknik hizmetlerden ayrılır. Güvenlik sayfası hosting/DB, SMTP, etkin CAPTCHA, isteğe bağlı kamusal analitik, kullanıcı tıklamalı YouTube ve istenirse hava durumu gibi gerçek akışları açıklar. Sonuç/kimlik/sohbet kamusal analitiğe eklenmez. Sertifika, uçtan uca şifreleme veya mutlak veri çıkmaması iddiası eklenmedi. Mevcut korumalar ve audit korunur.

YouTube logosu eklenmedi: incelenen güncel resmî ikon kılavuzu dijitalde en az **100 px yükseklik** belirtiyor; kompakt video eylemine küçük logo uygulamak bu kuralla uyuşmuyor. “YouTube’da ara ve izle” metin bağlantısı korunur. Bu bir genel hukuki uygunluk garantisi değildir. [Resmî ikon ölçüleri](https://brand.youtube/youtube-icon/).

| Dar doğrulama | Sonuç |
|---|---|
| Birim | 4 geçti: sabit kimlik/12 sınırı, sıralı metin/Türkçe grapheme, İstanbul/pazartesi selamı, yetki sağlamayan hazırlık ipucu |
| Üretim build üzerinde Chromium | 9 grup geçti: bölüm sırası/tek vitrin, gerçek ok koordinatları/tekrar, otomatik sahne/material/duraklama, 390 px/reduced-motion/eşit kapak, gerçek bayi giriş aşamaları, MFA/admin/zorunlu parola, gerçek asistan yüzeyinde sentetik yanıt sırası/video, kırpma/yazarken yeni yanıt/temizleme/geç istek/oturum değişimi, runtime hata yok |
| Tip ve build | API build/tsc; Web tip kontrolü ve üretim build geçti. CSS öncelik çakışması ve demo zaman penceresi düzeltildi; son güvenlik bağlantıları/iki önlem etiketi eklendikten sonra Web tekrar derlendi |
| Son güvenlik ekleri | Son build üzerinde 1440/390 px: iki önlem etiketi, ince iç bağlantılar, kart/pencere/sayfa taşmaması geçti. Testin hatalı boş blog yanıtı yerel Next fetch cache’ine girmişti; yalnız üç hatalı sentetik kayıt çıkarılıp kontrol tamamlandı |
| Statik/diff | Public ve son static ağacı izin kontrolü, `git diff --check` geçti |
| Görseller | **0 yeni ekran görüntüsü / 0 çekim girişimi**; video/GIF/kolaj/galeri yok |

Yalnız mevcut atılabilir `ks-v168-acceptance` PostgreSQL ve eski sentetik hesaplar kullanıldı; yeni migration/seed/reset yok. Öğrenci cevaplarının UI yarış testleri sentetiktir; gerçek backend öğrenci kapsamını değiştirmez. Geniş regresyon matrisi tekrarlanmadı. DOM yerleşimi 1440 px ve 390 px ile kontrol edildi; fiziksel cihaz/canlı kabulü değildir.

Aynı Chromium 158, 1366×768, yerel üretim, yeni context/cache kapalı, reduced-motion, ağ/CPU kısıtlaması yok ve 40 ms sentetik public API ile **bir önce / bir sonra** ölçümü:

| Ölçüm | Önce | Sonra |
|---|---:|---:|
| TTFB, ms | 233,4 | 478,6 |
| LCP/FCP, ms | 404 | 1064 |
| Başlangıç aktarımı, bayt | 525.174 | 532.805 |
| Canvas | 0 | 0 |

**Bu ölçüm hız iyileşmesi göstermedi.** Aktarım 7.631 bayt (%1,45) arttı; LCP daha yüksek çıktı. LCP iki tarafta da aynı preview karne kaynağıdır; son görünümde kapladığı alan daha büyüktür. TTFB ve uzun görevler de yükseldi; bu tek çift farkın nedenini veya canlı performansı kesinleştirmez, ortanca değildir. Daha iyi sayı elde etmek için tekrar ölçülmedi. Ölçüm son güvenlik sahnesinin iki önlem etiketi/ince iç bağlantısı eklenmeden önce alındı; bu küçük metin/CSS eklemesi için tekrarlanmadı. Ham kayıtlar Git dışında `test-results/v169` içindedir.

Normal yetkili yayın sırasında API/Web 1.6.9 paketleri mevcut prosedürle birlikte hazırlanmalıdır; bu sürüm yeni migration, bağımlılık veya sır gerektirmez. Önceki sürümlerin bekleyen migration koşulları geçerlidir. Yerel görev servisleri ve atılabilir DB durduruldu. [Makine kabul özeti](v169-acceptance.json).
