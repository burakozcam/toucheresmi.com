# v1.7.6 çalışma kaydı

13 Aralık 2026. Başlangıç v1.7.5 `59abced0b75e68000ac7df250e8ca4ace9470986`; kullanıcının 54 bölüm / T01–T17 talebi. Geliştirme ve yerel kabul kapsamı. Commit/push/deploy yapılmadı. DATABASE_URL/CA/canlı bağlantı/hosting ayarları ve Neon korundu. İlgisiz `docs/v149-page-stage.patch` korunur ve manifeste alınmaz.

| Aşama | Tamamlanan iş | Kanıt |
|---|---|---|
| 1 Envanter | 33 rota, 59 panel anahtarı / 50 canonical ekran, 116 panel JSX bileşeni, 21 araç akışı; 7 gerçek rol | `v176-page-inventory.md/json`; bileşen/anahtar bağımsız ekran sayılmaz |
| 2 Ortak sistem | Semantik açık/koyu tema, sistem fontu, 22 özgün yerel SVG; URL/panel/araç yüklenmesine bağlı gerçek navigasyon, geç yanıt ve iptal koruması | NavigationProgress, experience.tsx/css, T01/T14 |
| 3 Public | Ana sayfada sonuç arama ve kişi yönleri; araç kataloğu, blog/takvim/sözlük/mağaza/hesap/paylaşım sayfalarında amaca göre giriş ve hiyerarşi | Public/dynamic galeri; geçerli ve bulunamayan kayıtlar ayrı |
| 4 Araçlar | 16 belge/görsel/ses + 3 dosya/veri akışında gerçek sonuç/reset; lazy PDF ilk sayfa; kaynak temizliği/generation guard; rebuilder yerel CSS, sınırlı iframe ve gerçek fare erişimi | 57 işlem; T02/T03/T09 |
| 5 Kurumlar | Tek Kurum Yönetimi; eski alias uyumu, bağımsız giriş/şifre/aktiflik, durum/filtre/sayfa sayaçları, dört sekme ve seçili kuruma MFA dönüşü | T04–T06, kurum galeri/HTTP izolasyonu |
| 6 Sınav | 12 satır, başlangıç kapalı ve tek açık ağır detay, filtre/sayfa/seçim; mobil metadata/soru/profil düzenleyici | T07–T09; 28 ek viewport kontrolü |
| 7 Roller | Rol kapsamlı hızlı başlangıç; 5–8 sınıf, gerçek/boş öğrenci sonucu, asistan ve yerel tamamlanan plan; mevcut rol/yetkiler korunur | 11 kimlik / 7 rol; T10/T11 |
| 8 Raporlar | 7 gerçek şablon, büyük önizleme ve klavye modalı; gerçek PDF metni/veri/mahremiyet/matematik kontrolü | T12; 9 PDF kontrolü |
| 9 Denetim | Önce/sonra dört görünüm; tüm canonical girişlerin detay/sekme/yardımı, özel owner/campus erişimleri, gerçek çıktı görüntüleri; 112+28 viewport, 55 DOM, 16 kontrast çifti; aynı koşulda perf | `test-results/v176/index.html`, `visual-review.json`; son regresyon/build sonuçları sürüm raporunda |
| 10 Teslim | Sekiz belge, kaynak manifesti, sınırlamalar ve gelecekte onaylı cPanel komutları hazır | Release/acceptance/performance raporları; 13 Aralık kullanıcı galeri/rapor ve commit/push onayı alındı |

İncelemede kurum filtreleri/rozetleri, tablet çıkış hedefi, arama/işlem kayıtları taşması, yayınevi kapak dekorasyonu, mobil kayıtlı soru editörü ve iframe yüksekliği düzeltildi. Performans ölçümü geçici boş katalog/listede CLS buldu; iskelet ve sabit yerleşimle giderildi. Galeri sadece üretilmedi: 46 karşılaştırma temas sayfası, 19 çıktı senaryosu ve kritik tam görüntüler gerçekten incelendi. Uzun görüntülerin bütün pikselleri veya her fiziksel cihaz için inceleme iddia edilmez; ayrıntı [inceleme kaydında](../test-results/v176/visual-review.json).

Testler değişen akışa odaklanarak çalıştırıldı. Her düzenlemede bütün paket tekrar edilmedi. Genel Node ilk koşumda VM olay taklidi eksikliğiyle altı roster testinde durdu; düzeneğin düzeltilmesinden sonra 473/473 geçti. Deployment/cache/HTTP/rapor paketleri ilgili aşamada çalıştırıldı. İlk hatalar saklandı ve nedenleri kabul raporunda açıklandı. Canlı Aiven testi yerine mevcut localhost:55489 `ks-v174-test` kullanıldı; daha eski aynı portlu test konteyneri durduruldu. Cache yarışı için geçici yerel `ks-neon-qa` çalıştırılıp durduruldu; canlı Neon'a dokunulmadı.

Başlangıçtaki v175 push kimlik doğrulama engeli bu oturumda yeniden denenmedi. Yeni görev commit/push yetkisi vermediği için Git geçmişi değiştirilmedi. Yerel build hosting'e taşınmaz. Kullanıcı galeri ve raporu inceledikten sonra ayrı yayın kararı verilir.

13 Aralık yayın onayı: güncel gerçek Aiven snapshot yedeği alındı; 80 tablo / 48 migration, içerik özetleri ve pg_amcheck ayrı ağsız PG18 restore ile doğrulandı. Sonraki yetkili işlem yalnız sürüm manifestinin commit edilip GitHub main dalına gönderilmesidir. cPanel yayınını kullanıcı yapar. Önceki paragraflardaki commit/push yapılmadı kayıtları geliştirme aşamasını anlatır.
