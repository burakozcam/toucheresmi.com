# Kurumsal Sınav v2.1.1 — güncel aşama ve kabul durumu

24 Aralık 2026. Önceki çalışma ağacından devam edildi; başlangıç HEAD `27f9588`. Paketler 2.1.1. Commit/push/deploy/canlı DB/BurakWeb işlemi yapılmadı. İlk paketin tarihsel kaydı aşağıda korunur; güncel kaynak ve kanıtlar bu üst tablodadır.

[Devam teslim raporu](v211-continuation-results.md) · [Kabul özeti](v211-acceptance.json) · [İşletim](v211-operations.md) · [Dosya kapsamı](v211-files.txt)

“Yerel kabul” yalnız belirtilen sentetik ortam ve test kapsamını anlatır. Hosting, fiziksel cihaz, harici sağlayıcı ve hukuk kabulleri ayrı kalır. Bütün 35 aşamanın koşulsuz tamamlandığı veya yayın onayı alındığı ilan edilmez.

| Aşama | Güncel durum | Somut kapsam / kanıt / kalan sınır |
| --- | --- | --- |
| 0 | Kaynak envanteri hazır; tam runtime matrisi açık | `v211-endpoints.json`: 451 sabit rota, 152 middleware, 22 sembolik rota bildirimi. Yeni rol matrisi teslim raporunda; statik envanter bütün eski uçların yeni auth testi değildir. |
| 1 | Yerel kabul | YKS/LGS kimlik hatası akademik kaydı düşürmez; savepoint, gerçek SQL hata ve PDF/Excel. LGS85, kota11, önceki118 HTTP. |
| 2 | Yerel kabul | Kurum+tam numara+normalize ad; yıl üyelikleri; farklı kişi için numara tekrar kullanımında ayrı profil. Roster45 ve bağlantı59 HTTP. |
| 3 | Yerel kabul | Üç sütun, bağımsız kaydırma, kompakt toolbar ve çoklu rapor masası. 67 gerçek çalışma alanı görünümü. |
| 4 | Yerel kabul | Çoklu kurum/sınav/şube/rapor, filtreler, özet ve açık seçim. Kaynak katalog/Excel93 HTTP. |
| 5 | Yerel kabul | Sonuçlar, Öğrenciler, Erişim Kodları, Eşleştirme, Analizler; 25'lik gerçek DB metadata sayfası ve iki ondalık gösterim. |
| 6 | Yerel kabul | Snapshot'tan bağımsız `StudentYearIdentity`/`ResultStudentLink`; açık ayırma eski fallback'i keser. Bağlantı59 HTTP, kaynak JSON eşitliği. |
| 7 | Yerel kabul | Sürüm, kilit, istek kimliği, değişmez olay geçmişi, manuel düzeltme/başka kişiye yeniden atama. Yarış200/409; kurum izolasyonu ve grant/PDF reddi. |
| 8 | Yerel kabul | Geçmiş kaynak dry-run/önizleme/onaylı toplu işlem ve açık geri alma; kaldırılmış/manuel karar korunur. Canlı backfill yok. |
| 9 | Yerel kabul | Excel liste önizleme/onay, çelişki retleri, güncel sınıf/şube, arşiv, doğrulanmış beklenen katılım listesi. Roster45 HTTP. |
| 10 | Yerel kabul | Erişim özet/kurum/yıl/sınıf/şube/ad/numara/durum filtreleri; toplu eksik kod, rotate/revoke/disable/enable. Erişim85 HTTP. |
| 11 | Yerel kabul | Numara giriş UI seçenekleri temizlendi; numara tek başına auth değildir. Mevcut API retleri korunur; kod/hesap/grant gerçek HTTP ve Web kabulü var. |
| 12 | Yerel kabul | Kod yenileme eski bearer'ı kapatır; açma eski oturumu canlandırmaz; geçerli geçmiş grant korunur. Hash'ten kod kurtarma yok. |
| 13 | Yerel kabul | Yeni kod kartı PDF ve yetkili Excel; yalnız yeni oluşturulan kodlar. Gerçek UI indirme ve PDF/XLSX gövde kontrolleri. |
| 14 | Yerel kabul | Kurum kendi öğrencisi/sınavı/karnesi/bağlantısı/kodu/analizi/raporunu yönetir. Gerçek kurum parola girişi ve kurum dışı 404/403. |
| 15 | Yerel kabul | TEACHER yönetim uçlarında varsayılan ret; yıl/sınıf/şube/öğrenci/sonuç/PDF kapsamı ve anlık izin iptali. Personel41 HTTP. |
| 16 | Yerel kabul | E-posta bağlı, süreli tek kullanımlık kurum daveti; kabul/iptal/geçmiş. Gerçek davet UI'si ve öğretmen parola girişi. |
| 17 | Yerel kabul | Açık hesap taşımalı yıl geçişi; geçmiş enrollment ve sınav sınıfı korunur; sonraki yılda yeni hesap üyeliği. Roster45/erişim85 HTTP. |
| 18 | Yerel kabul | Okunan/değerlendirilen/akademik hata/held/bağlı/yeni profil/inceleme/mükerrer/numarasız/kodsuz/karne sayıları ayrı. Kaynak tekrar kullanımında yeni sonuç üretilmez. |
| 19 | Yerel kabul | Favori sınav/kurum/rapor paketleri ve son seçimler hesap kapsamında; 1.000 karne için dört 250'lik paket. |
| 20 | Yerel kabul | Ortak kimlik otoritesinden öğrenci geçmişi ve karşılaştırılabilir YKS/LGS gelişimi; kurum grafikleri; eski118 + rapor93 + LGS85 HTTP. |
| 21 | Yerel kabul; bütün klavye/cihaz matrisi değil | Arama/sayfalama, işlem kilitleri/iptal, favoriler ve son seçimler. 1603 yardım kimliği; dört eski label review açık. |
| 22 | Yerel envanter; saha açık | Süreç/thread/RSS/worker kaynakları raporlandı. Canlı hesap LVE ölçümü yapılmadı. |
| 23 | Yerel süreç kabulü; saha açık | Boş worker unref/idle termination, PID/boot/start sahipliği; beş ayrı süreç lease ve üç gerçek API restart kontrolü. Sızıntı yokluğu iddiası yok. |
| 24 | Yerel kabul; hosting kapasitesi açık | Mevcut iki ortak iş/kurum başına bir; sıralı PDF/ZIP, iptal/timeout/stale cleanup/restart. Gerçek 1.000 PDF dört ayrı ZIP; 250 sınırı korunur. |
| 25 | Yerel on senaryo matrisi | Bağımsız100/500/1000, NAT100, 10 kurum/5000 öğrenci, 1000 karne, portal eşzamanlılığı, paralel rapor, iptal/ağ/restart. Gerçek429 değerleri raporda; LVE uygulanmadı. |
| 26 | Yerel kapı; saha kalibrasyonu açık | NPROC limit/rezerv/build bütçesi ve runtime RAM bütçesi yapılandırılabilir; sayısal tanı. Hosting değerleri yükseltilmedi. |
| 27 | Talebe uygun kapalı; hedef kabulü açık | Harici build araştırıldı, native/glibc/OpenSSL/Passenger uyumu doğrulanmadan etkinleştirilmedi. |
| 28 | Yerel kabul; cPanel uzlaştırması açık | Dinamik route varlıkları ve symlink/traversal retleri; son build203/16, BUILD_ID son. Canlı `ca6cfe0` geçmiş uzlaştırması operatöre ait. |
| 29 | Kritik yeni rol/yıl/yarış matrisi kabul | Yeni kaynak/kurum/öğretmen/davet/yıl/kod/link yolları gerçek DB/HTTP; eski118 HTTP; bütün eski uçların yeni exhaustive auth matrisi değildir. |
| 30 | Yerel kabul; canlı uygulama ayrı | Beş eklemeli migration, toplam62; eski57 SQL byte eşit; 62 DB checksum ve Client eşit. Yalnız tmpfs loopback PG18. |
| 31 | Gerçek yeni UI kabulü; tüm eski sayfalar değil | 12 eşleştirme +67 çalışma alanı görünümü; altı genişlik/iki tema, gerçek DB/API/Web. Fiziksel cihaz ve bütün korunan sayfaların yeni matrisi açık. |
| 32 | Kaynak kapsamı korundu | Ana sayfa/yıldız/giriş/kampüs/SEO/FMT algoritma kaynakları ve BurakWeb korunur. Eski bütün ekranların tam yeni tarayıcı koşusu yapılmadı. |
| 33 | Kritik iş kabulü | Sınav/karne kimlik bağımsızlığı, doğru/yanlış kişi, kaynak tekrarları ve akademik eşitlik gerçek HTTP. Yeni kurum HTTP açılışıyla başlayan 13 adımlık tek kesintisiz gerçek API/Web akışı geçti; hesap/FMT/anahtar sentetik fixture. `v211-final/business.json`. |
| 34 | Yerel son paket | 745/745, API/Web build, gerçek SQL/HTTP/tarayıcı, 66 yayın/rollback kapısı, 62 migration checksum. Harici üretim kabulü değildir. |
| 35 | Yerel teslim kaydı | Sürüm2.1.1; aşama/kanıt/işletim/dosya manifesti güncel. Commit/push/deploy/canlı DB onayı yok; harici açıklar saklanır. |

## Kalan kabul sınırları

- Gerçek CloudLinux/Passenger NPROC/LVE/RAM/CPU, süreç görünürlüğü ve saha kalibrasyonu; hedef native/harici build uyumu. Kullanıcının canlıya bağlanmama talimatı nedeniyle bu ortamda yürütülmez.
- Onaylı bakım ortamında backup/restore, beş migration/Client ve hedef yayın sonrası kabul; `ca6cfe0` Git geçmişi uzlaştırması. Commit/push/deploy bu görevin kapsamında değildir.
- Bütün eski endpointlerin tek yeni runtime auth matrisi, her korunan eski ekranın tam yeni tarayıcı/klavye/fiziksel cihaz kabulü ve dört label review. Son raporda kapsanmayan kontroller geçmiş başarılarla yeni yapılmış gibi sayılmaz.
- Önceki Google/SMTP/sağlayıcı, hukuk/Aiven/KVKK ve Search Console/CWV insan/harici doğrulama kapıları.

---

## Tarihsel ilk paket — 22 Aralık 2026

Aşağıdaki kayıt ilk paketin o günkü durumudur; üstteki güncel tablonun yerine kullanılmamalıdır.

# Kurumsal Sınav v2.1.1 — geliştirme durumu

22 Aralık 2026. Başlangıç HEAD `27f9588`, çalışma ağacı temizdi. Bu kayıt **tamamlanmış v2.1.1 teslimi veya yayın onayı değildir**. Paketler kullanıcı talebiyle 2.1.1 geliştirme sürümüne yükseltildi; 35 aşamanın tamamı bitmedi. Commit/push/deploy yapılmadı.

## Aşama ve bağımlılıklar

| Aşama | Durum | Somut kapsam / kalan iş |
| --- | --- | --- |
| 0 | Kısmen | Hafıza/raporlar, şema/immutable tetikleyiciler, YKS/LGS kayıt, erişim, rapor, CPU worker/lease, Prisma ve yayın yolları incelendi. Bütün endpointlerin yeni sürüm matrisi henüz çıkarılmadı. |
| 1 | Kısmen, temel YKS kabulü geçti | Kimlik hataları akademik hatalardan ayrıldı; isteğe bağlı yazılar savepoint ile geri alınır. YKS gerçek SQL hatası/PDF/Excel doğrulandı. LGS wrapper mevcut regresyonda geçti; aynı SQL arıza matrisinin gerçek LGS kabulü açık. Sonradan bağlantı düzenleme ayrı ilişki modeli gerektirir. |
| 2 | Kısmen | Kurum+tam numara+normalize ad korunur; aynı ad/farklı numara da incelemeye alınır. Yıl sınırları ve numara tekrar kullanımı için yeni ilişki modeli henüz yok. |
| 3–5 | Kısmen | Mevcut üç sütun yeniden kullanıldı; masaüstünde bağımsız kaydırma, kompakt/sticky toolbar, 25 satırlık tablo, tablo araması, iki ondalık puan, doğru kapsamlı puansız kayıt mesajı. Çoklu kurum/sınav/rapor seçimi, favoriler ve yeni beş çalışma sekmesi tamamlanmadı. |
| 6–8 | Açık | Mevcut öğrenci ID/portal/grant yapısı korunur. Sınavı yeniden değerlendirmeden bağlama/ayırma, sürümlü düzeltme, geçmiş dry-run ve geri alma merkezi geliştirilmedi. Immutable snapshot'ı değiştirmek çözüm olarak kullanılmadı. |
| 9 | Mevcut altyapı var, ek kabul açık | Mevcut kurum roster/import yüzeyleri bulundu; yeni birleşik yıl/çatışma matrisi yapılmadı. |
| 10 | Açık | Mevcut erişim ekranı korunur; istenen yeni özet/filtre/toplu işlem tasarımı tamamlanmadı. |
| 11 | Mevcut API koruması doğrulandı | `numberOnlyAccessEnabled=false`; resolve/issue/authenticate kapıları mevcut. Bütün eski arayüz metinlerinin temizliği ve tüm yüzeylerin yeni uçtan uca kabulü açık. |
| 12–13 | Mevcut altyapı var, genişletme açık | Güvenli portal kodu, iptal/sürüm, mevcut kod PDF altyapısı korunur. Yeni dağıtım kartı/toplu oluşturma matrisi tamamlanmadı. Eski hash'lerden kod kurtarma deposu eklenmedi. |
| 14–17 | Açık | Mevcut kurum paneli/rol kapsamı korunur. Yeni birleşik merkez, öğretmen rolü/kapsamı, kurum davetleri, yıl geçişi/önizleme işlemleri eklenmedi. |
| 18 | Kısmen | Kaynak/akademik/kimlik bekleme sayıları ayrıldı; aynı kaynak kayıt anahtarı korunur. İstenen bütün operasyon metrikleri yok. |
| 19 | Açık | Yeni favori rapor paketleri ve çoklu kurum paketi yok. |
| 20 | Mevcut altyapı korunuyor | Mevcut karşılaştırılabilir öğrenci/kurum gelişimi 118 HTTP ve tam regresyonda geçti; yeni birleşik merkez yapılmadı. |
| 21 | Kısmen | Tablo araması/sayfalama, mevcut işlem kilitleri/ilerleme korunur; bütün favori/hafıza/klavye akışları tamamlanmadı. |
| 22–23 | Kısmen | Verilen hosting değerleri kullanıcı ölçümüdür; canlıya bağlanılmadı. Kaynak süreç/worker envanteri ve yayın NPROC tanısı eklendi; sızıntı olmadığı kanıtlanmış sayılmaz. |
| 24 | Açık | Mevcut iki ortak dosya lease'i ve süreç içi worker havuzu korunur. Yeni kurum adaleti/kalıcı kuyruk/1000 karne akışı geliştirilmedi. ZIP 250 sınırı kaldırılmadı. |
| 25 | Kısmen | Kademeli sentetik öğrenci yük sürücüsü eklendi; ölçüm durumu sonuç raporunda. On senaryonun tamamı yapılmadı. |
| 26 | Kısmen | Yayın öncesi UID süreç/thread/RSS, host boş bellek ve NPROC rezerv kapısı; başarısız alt süreçte sır içermeyen tanı. Bütçe/rezerv saha kalibrasyonu ve build karşılaştırmalı ölçüm açık. |
| 27 | Araştırma yapıldı, uygulama açık | `v211-external-build.md`; hedef glibc/native/Passenger kabulü yok, mevcut yöntem değiştirilmedi. |
| 28 | Yerel düzeltme doğrulandı | Dinamik route segmentleri, ek symlink reddi; gerçek Next build varlıkları ve iki build/aktarım sırası testleri geçti. cPanel ca6cfe0 uzlaştırması operatöre ait. |
| 29 | Kısmen | Eski 118 HTTP + yeni 41 HTTP ve regresyon; öğretmen/davet/yıl/relink yarışları yeni özellikler olmadığı için tamamlanmış sayılmaz. |
| 30 | Bu değişiklik için tamam | Yeni migration/schema yok. Mevcut 57 migration yeni tmpfs PostgreSQL'de uygulandı; 57 checksum eşit. Geçmiş kayıt backfill/silme/reset yapılmadı. |
| 31 | Kısmen | Yeni sonuç ekranı için altı genişlik/açık-koyu tarayıcı sürücüsü eklendi; son gerçek sonuç raporda. Yeni yönetim ekranlarının tamamı yok. |
| 32 | Kaynak kapsamı korundu | Animasyon/SEO/FMT/katalog/BurakWeb değişikliği yok. Tüm korunan ekranlar için yeni tam tarayıcı matrisi yapılmadı. |
| 33 | Kısmen | Bağımsız YKS kayıt/karne/çatışma/SQL hatası/tekrar istek ve sınav motorları doğrulandı. On iş senaryosunun tamamı kapatılmadı. |
| 34 | Kısmen | Tam regresyon 727/727; API/Web build; mevcut HTTP ve yayın testleri. Yeni şema olmadığı için migration farkı yok. Zorunlu bütün stres/tarayıcı senaryoları tamamlanmadı. |
| 35 | Kısmen | Paketler 2.1.1; bu ilerleme kaydı, kaynak/işletim/kanıt raporu hazırlanır. Tam sürüm teslimi ilan edilmedi. |

## Devam sırası

1. Akademik snapshot'tan bağımsız, kurum/yıl/satır kapsamlı sonuç–öğrenci bağlantı modeli. Eski snapshot ID'si fallback'i yeni açık ayırma işlemini geçersiz kılamamalı. Bütün öğrenci/PDF/geçmiş/grant sorguları bu ortak otoriteyi kullanmalı.
2. Bağlama/ayırma/düzeltme için eşzamanlılık, idempotency ve audit; doğru/yanlış eski öğrenci erişimi için gerçek SQL ve HTTP kabulü. Önce bu tamamlanmadan yeni toplu eşleştirme açılmamalı.
3. Ortak öğrenci/yıl/kod servislerini kurum paneline ve işlem merkezine bağlama; izin matrisi, tek kullanımlık davet ve öğretmen kapsamı.
4. Çoklu seçim, rapor paketleri, roster/yıl geçişi önizlemesi ve erişim kartları.
5. Ortak ağır işlem kapasitesinde kurum adaleti, 1000 karne ve bütün yük/iptal/restart senaryoları; hosting dışında ölçüm sınırları açık tutulmalı.
6. Tam uçtan uca sürüm kabulü ve 35 aşamanın kalanlarının kapatılması; ondan sonra yayın adayı değerlendirmesi.
