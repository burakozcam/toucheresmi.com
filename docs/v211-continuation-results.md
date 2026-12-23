# Kurumsal Sınav v2.1.1 — devam geliştirmesi ve yerel kabul

24 Aralık 2026. 23–24 Aralık devam kabulü. Başlangıç HEAD `27f9588`; önceki çalışma ağacından devam edildi. İlk paket yeniden yazılmadı. Paketler 2.1.1. **Bu rapor yerel teknik kanıttır; canlı hosting kapasitesi veya yayın onayı değildir.** Aşama bazlı durum [ilerleme kaydında](v211-progress.md), makine tarafından okunabilir kabul özeti [kabul dosyasında](v211-acceptance.json), kaynak kapsamı [manifestte](v211-files.txt).

Commit, push, deploy, canlı DB/sunucu bağlantısı, gerçek öğrenci verisiyle test veya canlı backfill yapılmadı. BurakWeb'e dokunulmadı. Yeni npm bağımlılığı yok. Ana sayfa/gökyüzü/giriş/kampüs/SEO kaynakları bu devam kabulünde değiştirilmedi; `index.html` farkı mevcut paket sürüm metnidir.

## Sonuç–öğrenci bağlantısı

`StudentYearIdentity`, `ResultStudentLink` ve değiştirilemez `ResultStudentLinkEvent` akademik snapshot'tan ayrı otoritedir. Kapsam kurum + akademik yıl + kaynak + sonuç satırıdır. Kesin otomatik eşleştirme kurum, tam numara ve normalize adın birlikte doğrulanmasını gerektirir; baştaki sıfırlar korunur. Numara/ad çelişkisi akademik kaydı engellemez. Başka yılın numarası kendiliğinden aynı kişiye taşınmaz; doğrulanmış yıl geçişi ayrı işlemdir.

Manuel bağlama, inceleme, ayırma, başka kişiye yeniden bağlama, açık kimlik düzeltmesi ve geçmişten geri alma vardır. Beklenen kaynak/link sürümü, kurum kilitleri, istek kimliği, audit ve DB kapsam tetikleyicileri kullanılır. Eşzamanlı iki değişiklikte bir 200/bir 409 kabul edildi. Geri alma yeni olay oluşturur; eski öğrenci erişimini ayrıca kendiliğinden açmaz.

Açık ayırma kaydı eski snapshot ID fallback'ini keser. Ortak çözümleyici YKS/LGS öğrenci portalı, hesap, grant, geçmiş/gelişim, yönetici PDF/Excel, karşılama ve eski sınav kodu yollarında kullanılır. Kimlik metadata'sı akademik birleştirme/sıralamadan sonra türetilmiş kopyaya uygulanır. Kaynak cevaplar, net, puan ve tarihsel sınıf/şube güncellenmez.

Gerçek SQL kabulü, önceden erişebilen öğrenci hesabından farklı doğru öğrenciye aktarımı da içerir: açık kimlik düzeltme onayı olmadan 409 ve profil yazılarının rollback'i; onayla yeni kişiye bağlama; eski hesabın PDF erişiminin 404 olması; yeni hesap ve kişisel kodla sonuç/PDF; başka kurumda aynı ad ve numaralı gerçek sentetik öğrenci hesabının reddi. Kaydedilmiş akademik snapshot eşitliği ayrıca doğrulanır.

Eski 16 karakterli sınav kodu manuel kimlik değişikliğini takip etmez. Aynı sınav anahtarı birden fazla akademik yıldaysa yıl belirsizliği birleştirme yapılmadan reddedilir; kişisel portal/grant yıl kapsamını korur.

## Kurum, öğrenci ve erişim yönetimi

Kurum yöneticisi kendi hesabıyla sonuç bağlayabilir, eksik kod oluşturabilir, kod yenileyebilir, erişimi kapatıp açabilir ve yeni kod kartı PDF/dağıtım Excel'i alabilir. Başka kurumun profil, sonuç, geçmiş, rapor, davet ve kod işlemleri reddedilir. Mevcut bayi/kurum yetenek kapıları korunur; katılım Excel'inde bayi `canExport` ve kurum `excel` izni de denetlenir.

Öğretmen rolünün yönetim uçlarına varsayılan erişimi yoktur. Ayrı kurum/yıl/sınıf/şube kapsamları ve öğrenci listesi, sonuç, PDF izinleri vardır. Süreli, e-posta bağlı, tek kullanımlık davet; kabul, iptal ve izin değişikliği geçmişi uygulanmıştır. Kurum ve öğretmen parolalı girişleri gerçek Web arayüzünde sınanmıştır. Google öğretmen girişi kapalıdır.

Excel roster önizlemesi/onayı, çelişkide atomik ret, güncel sınıf/şube değişikliği, arşivleme ve açık hesap taşımalı yıl geçişi vardır. Geçmiş `StudentEnrollment` yılı değiştirilmez. `StudentYearIdentity.userId` ve `StudentPortal.yearProfileId` yeni yıldaki hesabı ayrıca bağlar. Beklenen katılımcılar önce onaylanır; katılmadı raporu bu liste olmadan üretilmez.

Erişim merkezi kurum, yıl, sınıf, şube, ad/numara ve durum filtreleri sunar. Eksik kod işlemi mevcut hash'i değiştirmez. Yenileme/revoke/disable eski oturumu geçersizleştirir; yeniden açma eski bearer'ı canlandırmaz. Geçerli geçmiş grant'ları kod yenilemesinde korunur. Dağıtım çıktıları yalnız o işlemde yeni oluşturulan kodları içerir; eski hash'ten kod kurtarma yapılmaz. Öğrenci numarasıyla giriş UI seçenekleri kaldırılmış, API kapıları korunmuştur.

## Sonuçlar ve raporlar

Üç sütunlu seçim, 25 satır tablo, beş çalışma alanı, çoklu kurum/sınav/şube/rapor seçimi, seçim özeti, favori kurum/sınav/rapor paketi ve son seçimler vardır. Tercihler hesap kapsamında tutulur. Mevcut karne tasarımları, kurum/sınıf listesi ve Excel yolları korunur. Yükleme sonrası eşleştirmeye zorunlu yönlendirme yoktur.

LGS çalışma alanı DB'de cevap içermeyen türetilmiş indeks kullanır. Sıcak sorgu sayım ve en fazla 25 metadata satırı getirir; yalnız tarayıcıda kayıt gizleme değildir. Soğuk hazırlık mevcut hesaplama motoru ve sınırlı lease kullanır. Kaynak, yıl, kimlik ve karşılaştırma kapsamı değişince digest geçersizleşir. Gerçek 31 kayıt 25+6 sayfalama, sayısal sonuç/sıra eşitliği, seçili öğrenci Excel'i ve eski digest reddiyle sınanmıştır.

Aynı LGS anahtarının farklı yılları birlikte hesaplanmaz. Yıl seçimi çalışma alanı, rapor, karne önizlemesi, puan ayrıntısı ve profil geçmişinden karne indirmeye taşınır. Eski `NULL` yıl kayıtları açık `legacy` filtresiyle bulunur. Aynı anahtarda 2026–2027 / 2027–2028 / legacy için 31 / 1 / 1 öğrenci ve ayrı katalog kimlikleri gerçek SQL/HTTP ile doğrulanmıştır.

## Son kabul kanıtları

| Kontrol | Sonuç | Kanıt |
| --- | --- | --- |
| Tam mevcut Node paketi | **745/745**, 0 fail/skip/cancel; 42,944 sn. Önceki 727 korunur. | `test-results/v211-final/regression.log` |
| Bağlama/ayırma/yeniden atama | **59 HTTP**, kaynak snapshot eşitliği ve kurum izolasyonu | `v211-final/links-http.log`, `v211-continuation/links-http.json` |
| LGS bağımsız değerlendirme ve yıl kapsamı | **85 HTTP**, gerçek isteğe bağlı SQL tetikleyici hatası; PDF/Excel; 25+6 sayfalama | `v211-final/lgs-http.log`, `v211-continuation/lgs-http.json` |
| Bayi kotası | **11 HTTP**, önizleme/replay ücretlendirilmez; kimlik hatası kotayı atlatmaz; akademik SQL hatası 500/rollback | `v211-final/quota-http.log` |
| Öğretmen/davet | **41 HTTP** | `v211-final/staff-http.log` |
| Roster/yıl/beklenen katılımcı | **45 HTTP**, ayrıca bayi/kurum Excel retleri | `v211-final/roster-http.log` |
| Erişim yaşam döngüsü | **85 HTTP** | `v211-final/access-http.log` |
| Rapor kataloğu, kaynak Excel'i ve kurum geçmişi | **93 HTTP** | `v211-final/report-workspace-http.log` |
| Önceki öğrenci/grant/rapor uyumluluğu | **118 HTTP**, gerçek DB/transaction/FK | `v211-final/existing-http.log` |
| Gerçek eşleştirme tarayıcısı | **12 görünüm**, altı genişlik × iki tema; UI'den bağlama/kod/ayırma, eski erişim reddi | `v211-continuation/matching-browser.json`; ilk kabul koşusunun başarılı `links-http` adımı `v211-final/steps-first-failed.json` |
| Kesintisiz iş senaryosu | **13 adım**, yeni kurum HTTP, çelişkili sınav, eşleştirmeden PDF, gerçek kurum/öğrenci girişi, UI bağlama/kart/ayırma, eski ve karşı kurum erişim reddi; 12 doğrudan HTTP kontrolü | `v211-final/business.json`, `business-http.log` |
| Gerçek çalışma alanları tarayıcısı | **67 görünüm**, altı genişlik × iki tema ve iş akışları; gerçek parola girişleri, kart/Excel/rapor indirme, öğrenci kodu | `v211-final/report-workspace-http.log`, `v211-continuation/workspaces-browser.json` |
| Yayın/rollback/DB kapıları | **66/66**, eski bağlantı modeline dönüşün ret testi ve uyumlu çift yedeğe dönüş dahil | `v211-final/publish.log` |
| API/Web production build | Başarılı; son API build Excel izin düzeltmesini içerir. Web aynı başarılı çıktıda kaldı. | `v211-final/api-build.log`, `web-build.log` |
| Gerçek retained-static çıktısı | **203 varlık / 16 dinamik route varlığı**, BUILD_ID son sırada | `v211-final/real-static.json` |
| Migration/Client | **62 uygulandı / 62 checksum eşit**; eski **57 SQL byte olarak aynı**; üretilmiş Client şemayla eşit | `v211-final/database-integrity.json` |

Tablodaki kısa `v211-final/` ve `v211-continuation/` yolları `test-results/` altındadır. Sekiz ana HTTP matrisinin toplamı 537'dir; kesintisiz iş senaryosunun 12 doğrudan HTTP kontrolüyle 549 olur. Birim ve tarayıcı sayıları bu toplama eklenmez. Son tarayıcı sonuçlarında sonuç stub'ı yoktur. 67 görünüm matrisinden sonraki dar aday yenileme düzeltmesi son production build ve 13 adımlık koşuyla doğrulandı; aynı CSS matrisi yeniden çalıştırılmadı. Kurum/öğrenci/personel hesapları sentetik fixture olarak hazırlanır; sınav yükleme/değerlendirme HTTP, yönetim/giriş/bağlama/ayırma ve indirmeler gerçek arayüzle ayrıca doğrulanır. İstenen on üç adım aynı yeni kurum/sınav/öğrenci üzerinde tek kesintisiz PostgreSQL/API/Web koşusunda geçti. Kurum oluşturma ve sınav yükleme/değerlendirme HTTP üzerinden; kurum/öğrenci parolalı girişleri, ayrı profil oluşturup bağlama, kod/kart ve ayırma gerçek UI üzerinden yapıldı. Hesap ve cevap anahtarı/FMT hazırlığı sentetik fixture'dır; sonuç veya auth stub'ı yoktur.

320/390/768/1024/1366/1920 açık/koyu görünümlerde yatay sayfa taşması kontrol edildi. Son 320 açık ve 1366 koyu ekranlar gözle de incelendi. Bu fiziksel cihaz, tüm ekranların erişilebilirlik sertifikası veya her eski sayfanın yeni görsel kabulü değildir.

## Yük ve süreç kapasitesi

Mevcut PDFKit, sıralı ZIP ve sınırlı worker havuzu korunur. Ortak özel storage üzerinde en fazla iki ağır iş, kurum başına bir iş sınırı vardır. Ayrı Node süreçleri altında beş lease kontrolü; aktif sahip korunması, SIGKILL, PID başlangıç kimliği ve flock kurtarma kilidi kabul edilmiştir. Sahibi bilinmeyen eski `.reap` dizini otomatik silinmez. Boş worker unref edilir, 30 saniye boşta sonlandırılır; işler en fazla 60 saniyedir. Isınmış worker'da gerçek 5.000 satırlık işin timeout'u ve sonraki geçerli iş ayrıca test edilir.

1.000 karne **dört ayrı 250 PDF'lik ZIP** olarak sunulur. Tek 1.000 öğrencilik ZIP sınırı kaldırılmamıştır. Gerçek 1.000 PDF kabulünde 71,32 sn; aynı sırada ayrı istemci sürecinden 527/527 portal GET200, p50 387,39 / p95 672,55 / p99 739,44 ms ölçüldü. İki kurum paralel rapor alırken üçüncü 429 `CPU_CAPACITY` aldı. İptal ve gerçek API SIGKILL/restart sonrası lease/özel geçici dosya temizliği ve tekrar istek kabul edildi; yeni akademik değerlendirme oluşmadı.

| Yük | HTTP | p50 / p95 / p99 | API tepe RSS | En uzun event loop |
| --- | --- | --- | --- | --- |
| 100 bağımsız öğrenci | 100 × 200 | 1039 / 1132 / 1148 ms | 250,50 MiB | 238,94 ms |
| 500 bağımsız öğrenci | 500 × 200 | 2429 / 3044 / 3084 ms | 306,70 MiB | 745,01 ms |
| 1.000 bağımsız öğrenci | 1.000 × 200 | 6189 / 7185 / 7259 ms | 359,80 MiB | 2273,31 ms |
| Aynı okul NAT'ı, 100 öğrenci | 90 × 200 / **10 × 429** | 408 / 577 / 586 ms | 359,93 MiB | 64,45 ms |

Bağımsız hesap/oturumlar, ayrı yük istemcisi, DB rate limit ve pool=3 kullanıldı. NAT'taki 429 ve Retry-After 60 güvenlik sonucu olarak korunur; kapasite başarısı gibi sayılmaz. CPU kullanıcı/sistem, thread, DB sorgu/bağlantı ve event loop p95 değerleri `v211-continuation/independent-load.json` içindedir.

10 kurum / 5.000 öğrenci yükünde ilk eşzamanlı önizleme 2×200/8×429, değerlendirme 2×201/8×429; kontrollü tekrarlar tamamlanmıştır. Batch SQL yazımından sonra aynı sürücüde bütün önizleme/değerlendirme/tekrar iş akışı 13,98 sn ölçülmüştür. İlk değerlendirme dalgası 13,14 sn / 16.270 sorgudan 1,47 sn / 231 sorguya indi; bu bütün iş akışının kontrollü önce/sonra karşılaştırması değildir. Eski koşuda tüm tekrarların duvar süresi yoktur.

Kanıtlar: `v211-continuation/heavy.json`, `heavy-upload-batch.json`, `independent-load.json`, `leases.json`, `restart.json`. CPU/RSS/thread ölçümleri API süreci kapsamındadır; CloudLinux LVE değildir. Eski ağır koşudaki DB=4 gözlemi arka plan süreçlerini içerebilir; batch koşusu istemci backend'lerini ayrıca ayırır. Eski ham kayıt düzeltilmiş gibi üzerine yazılmadı. Performans koşuları bu son dar yıl/izin/rollback düzeltmeleri için sebepsiz tekrarlanmadı; performans garantisi yoktur.

## Şema ve işletim

Beş eklemeli migration vardır: `20261222010000_result_student_links`, `20261222020000_result_link_integrity`, `20261222030000_exam_workspace_index`, `20261222040000_institution_staff`, `20261223010000_year_roster_accounts`. Önceki 57 dosya değiştirilmedi. Son kabul yeni, tmpfs PostgreSQL 18 konteynerinde yalnız sabit loopback 127.0.0.1:55438, sabit sentetik DB/rol kapısıyla yapıldı. Canlı `.env`, özel storage veya üretim yedeği test ortamına taşınmadı.

NPROC ön kontrolü ve yapılandırılabilir rezerv/bütçe korunur. Runtime bellek bütçeleri sınırlı değerlerle yapılandırılabilir; iki ortak ağır iş sınırı otomatik yükseltilmez. Harici build etkinleştirilmedi. [İşletim ve rollback notu](v211-operations.md) günceldir: bağlantı otoritesini içermeyen eski API yedeğine otomatik dönüş dosya yazılmadan durur. Uygulama rollback'i DB/Client/storage rollback'i değildir.

## Tekrarlama ve keşif hataları

`tests/e2e/v211-final-acceptance.cjs` adımları açık bayraklarla seçer; sentetik DB kapısını geçmeden migration/HTTP çalıştırmaz. `--prepare-local-db` yalnız bu kapıdaki DB'ye migration uygular; ortamı veya konteyneri kendiliğinden seçmez. `--regression`, `--api-build`, `--publish`, `--lgs`, `--links`, `--roster`, `--workspaces --browser`, `--business --browser` ve `--compatibility` ayrı hedeflerdir. `--web-build` yalnız Web build'ini seçer. `--build` Web build'i de içerir. Çıktılar `test-results/v211-final/` altına yazılır.

İlk keşif koşuları başarılı kabul edilmedi: eksik yardım kimlikleri; boş işin ısınmış worker'da 1 ms'den önce bitmesi; kabul sürücüsünden birim testine taşan entegrasyon ortamı; test fixture kopyasında yerel nesne alias'ı; geçmiş grafiğinin tablosunu da sayan/scope'u yanlış locator; öğrenci girişinde mevcut hesap seçeneğini açmadan e-posta alanı arayan yeni test sürücüsü. Ayrı profil oluşturduktan sonra hesap seçeneklerinin aynı ekranda yenilenmesi de düzeltildi ve kesintisiz kabulde doğrulandı. Assertions ve güvenlik kapıları kaldırılmadan kaynaklar/sürücüler düzeltildi. Eski başarısız günlükler saklıdır; final başarı ilgili son günlük ve kabul özetinden okunur. Yardım envanteri 1603 sabit kontrol / dört label review'dur.

Kaynak rota envanteri `scripts/v211-endpoint-inventory.cjs` ile üretilir: 451 sabit rota, 152 middleware ve 22 sembolik/dinamik bildirim `v211-endpoints.json` içindedir. Bu statik kaynak envanteri bütün runtime kayıtlarının veya bütün eski uçların yeni auth kabulünün kanıtı değildir.

## Açık sınırlar

CloudLinux/Passenger gerçek hesap NPROC/RAM/CPU ve süreç görünürlüğü, hedef native/glibc/OpenSSL uyumu, bakım sırasında migration/backup/restore ve canlı sonrası kabul operatör ortamı gerektirir; bu görevin canlı işlem yasağı korunur. Harici build bu doğrulamalar olmadan açılmaz. Önceki hukuk/Aiven/KVKK, gerçek sağlayıcı/SMTP/Google ve Search Console/CWV kapıları bu yerel kabulle kapanmış sayılmaz.

Ana 35 aşamanın eski tüm endpointleri için yeni birleşik auth matrisi, her korunan eski sayfanın tam tarayıcı matrisi ayrıca açık olarak izlenir. Yeni kurum açılışından başlayan on üç adımın karma gerçek API/UI koşusu tamamlanmıştır; yalnız UI üzerinden kurum/FMT/hesap kurma kapsamı diye sunulmaz. Bu rapor bunları test edilmiş sayarak tam 35 aşama teslimi ilan etmez. Yerel işlevler, test edilen kapsam ve kalan kabul sınırları [aşama tablosunda](v211-progress.md) ayrıdır.


Son temizlikte yalnız `ks.task=v211-final` etiketi ve tam ID'si doğrulanan `ks-v211-final-qa` tmpfs test konteyneri durduruldu; `--rm` geçici DB'yi kaldırır. Test API/Web/tarayıcı süreçleri sürücülerce kapatıldı. Başka servisler durdurulmadı; önceki ortak sentetik scratch storage topluca silinmedi. Temizlik kapsamı `test-results/v211-final/cleanup.json` içindedir. Kabul JSON'u son değişen 124 kaynak dosyasının hash'ini içerir; kanıtın sonraki kod değişikliklerine otomatik olarak taşınmadığı buradan kontrol edilebilir.
