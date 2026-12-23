# Kurumsal Sınav v2.1.1 — ilk geliştirme paketi ve yerel kabul

> Bu belge 22 Aralık ilk paketinin tarihsel kanıtıdır. 23 Aralık devam geliştirmeleri, beş yeni migration ve son gerçek SQL/Web kabulü için [güncel devam raporunu](v211-continuation-results.md) ve [aşama tablosunu](v211-progress.md) kullanın. Aşağıdaki “henüz yapılmadı” ifadeleri ilk paket tarihini anlatır.

22 Aralık 2026. Temel HEAD `27f9588`. **Bu çalışma 35 aşamalı talebin tamamını bitirmedi; üretim yayınına hazır sürüm beyanı değildir.** Paket sürümleri 2.1.1 geliştirme durumundadır. Tamamlanan/kısmi/açık aşamalar ve devam bağımlılıkları [aşama tablosunda](v211-progress.md), dosya kapsamı [manifestte](v211-files.txt) kayıtlıdır.

Commit, push, deploy, canlı DB/sunucu bağlantısı, gerçek öğrenci verisiyle test, gerçek kod yenileme veya veri imhası yapılmadı. BurakWeb'e dokunulmadı. Yeni npm/runtime bağımlılığı, Prisma model değişikliği veya migration yoktur. Önceki kaynak/SEO çalışmaları korunur.

## 1. Somut değişiklikler ve yeniden kullanılan altyapı

YKS kayıt akışında öğrenci eşleştirme sorunu `issues` dizisine ekleniyor, kayıt sırasında ayrıca 409 ile tüm transaction geri alınıyordu. Artık akademik durumdan ayrı `matching` bilgisi vardır: `matched`, `new`, `review`, `unavailable`. Aynı kurum/tam numara/normalize ad doğrulanır; çözülemeyen kimlik öğrenci ID'si almadan hesaplanmış sonuç olarak kaydedilebilir. Akademik fiziksel alan, kitapçık, cevap işareti, kapasite ve net/puan kontrolleri korunur.

Eksik ve sayısal olmayan öğrenci numarası hesaplama hatası yerine kimlik inceleme durumudur. Decoder'ın orijinal tanısı korunur; değerlendirme numara sorununu akademik engel saymaz ve uyarı verir. Aynı ad/farklı numara yeni otomatik profil yerine incelemeye alınır. Baştaki sıfırlar korunur. Eski kesin eşleşmenin ID'si değiştirilmez.

İsteğe bağlı YKS kimlik yazıları PostgreSQL savepoint'iyle sınırlandı. Aday sorgusu/profil yazısı hata verirse bu aşamanın kısmi değişiklikleri geri alınır, öğrenci ID'leri temizlenir ve akademik snapshot kaydı sürer. Savepoint geri alınamayan bağlantı/DB hatası başarı gibi gösterilmez. Yetki, cevap anahtarı/FMT güncelliği, kota, kaynak/idempotency ve akademik kayıt hâlâ transaction'ın zorunlu bölümündedir. Kimlik hatasıyla günlük kota atlanmaz: incelemedeki satırlar muhafazakâr biçimde hesaba katılır. Bu muhasebe değişikliği ayrıca büyük bayi/kota iş yükünde kabul gerektirir.

LGS kayıt yolundaki isteğe bağlı portal hazırlığına da savepoint sınırı eklendi. Kurum öğrenci adayı servisi çalışmıyorsa eşleştirme uyarısı üretilir. Mevcut portal/grant, auth, audit, CSRF/origin ve rapor yetkileri yeniden kullanılır. Genel DB kesintisinde kayıt garantisi verilmez.

Mevcut LGS sonuç ekranı kullanıldı. Sonuç tablosu 25 satır sayfalama ve ayrı tablo araması içerir. Şube/öğrenci rapor kapsamı ile tablo araması sayıları açıkça ayrılır. Özet satırlarını tekrar tekrar aramak yerine ID haritası kullanılır; ölçülmüş hızlanma iddiası yoktur. Masaüstü üç seçici için sınırlı yükseklik/bağımsız kaydırma ve ekrana özel sticky toolbar vardır. Mobilde mevcut tek sütun düzeni korunur; yeni adımlı mobil akış tamamlanmadı.

LGS/YKS puan gösterimleri iki ondalığa çevrildi; ayrıntı diyaloğunun hesap hassasiyeti ve DB değerleri değişmedi. Genel katsayı uyarısının yanlış kapsamı düzeltildi: bazı öğrencilerin eksik oturumu da puanı `null` yaparken önceki UI bütün sınavda katsayı yokmuş gibi mesaj gösteriyordu. Hesap algoritması değiştirilmedi.

## 2. Önemli dosyalar ve API

- `apps/api/src/yks-matching-stage.ts`: isteğe bağlı kimlik aşaması ve savepoint recovery.
- `apps/api/src/yks-routes.ts`, `yks-students.ts`: eşleştirme/akademik durum ayrımı ve kurum kimliği.
- `apps/api/lib/yks-{core,academic}.ts`: numara tanısının akademik hesaplamadan ayrılması; formüller değişmedi.
- `apps/api/src/automatic-portals.ts`, `optical-routes.ts`: LGS isteğe bağlı portal aşaması.
- `apps/web/app/panel/exam-results.tsx`, `.module.css`, `score-details.tsx`: tablo, kompakt düzen ve puan kapsamı.
- `apps/web/app/panel/yks-{workspace,result-list}.tsx`: ayrı eşleştirme bilgisi/puan formatı.
- `scripts/build-resources.cjs`, `quick-deploy.cjs`, `retained-static.cjs`: sayısal yayın tanısı/NPROC ön kontrolü ve statik yol düzeltmesi.
- `tests/v211-independence.test.ts`, `tests/e2e/v211-{independence,browser,load}.cjs`, yayın testleri: yeniden üretilebilir sentetik sürücüler.

**Yeni endpoint yoktur.** Mevcut `/api/yks/preview`, `/evaluate`, sonuç detay/liste/PDF/Excel yolları kullanılır; snapshot satırında ek `matching` alanı vardır. Bağlama/ayırma/davet/öğretmen/kalıcı kuyruk endpointleri oluşturulmadı.

## 3. Yetki matrisi ve veri bütünlüğü

| Yetkili | Bu paketteki davranış |
| --- | --- |
| SUPER_ADMIN | Mevcut merkezi yönetim kapsamı korunur. |
| DEALER | Mevcut kurum/bölge/işlem/kota kapsamı korunur. Belirsiz kimlik kota atlama nedeni yapılmaz. |
| SCHOOL_ADMIN | Yalnız atanmış kurum; mevcut kapasite/rapor/sonuç izinleri. Başka kurum sonucuna 404. |
| STUDENT / kişisel portal | Mevcut açık grant, kurum, tam kimlik, süre/iptal/sürüm ve güncel sonuç koşulları. Bağsız sonuç otomatik açılmaz. |
| PARENT | Mevcut yetkili ilişki modeli korunur; yeni YKS veli yetkisi eklenmedi. |
| Öğretmen | Projede ayrı rol/kapsam modeli yok; bu pakette eklenmedi veya başka role gizlice eşlenmedi. |
| Anonim | Yönetim ve öğrenci sonuçlarına erişim verilmez. Numara tek başına giriş değildir. |

57/57 mevcut migration checksum'u eşit; şema aynı. Yeni izole tmpfs PostgreSQL 18, yalnız 127.0.0.1:55438 ve exact DB/rol kapısıyla kuruldu; üç bağlantılı havuz kullanıldı. Mevcut 57 migration bu yeni DB'ye uygulandı. Üretim `.env`/storage/yedek kopyalanmadı; test API yapılandırması dotenv yüklemesini kapatan mevcut exact gate'i kullanır. Prisma CLI kendi env dosyası bulundu mesajını yazsa da DATABASE_URL sabit sentetik değerle önceden verilmiştir; canlı bağlantı kullanılmadı.

## 4. Gerçek test sonuçları

| Kontrol | Kabul / sınır |
| --- | --- |
| Tam Node regresyonu | **727/727**, 0 fail/skip/cancel; **75,925 sn**, `regression-final.log`. Sonraki ekran CSS/yardım metadata değişiklikleri API davranışını değiştirmez. |
| Yeni hedefli kimlik testleri | Dört test tam pakete dahildir; ayrıca sayıya eklenmez. Eksik/geçersiz numarada PDF cards/school/classes, eski ID, kurum çelişkisi, savepoint recovery ve recovery başarısızlığı. |
| Mevcut gerçek PostgreSQL/HTTP kabulü | **118 HTTP** geçti; kurum/öğrenci/grant/rapor/güncellik/transaction/FK. Mevcut v210 sürücüsü kullanıldı. |
| Yeni gerçek PostgreSQL/HTTP kabulü | **41 HTTP** geçti; dört kimlik durumu, gerçek INSERT tetikleyici hatası, önizleme/kayıt, kaynak tekrar kullanımı, 12 PDF, Excel, karşı kurum/öğrenci erişim reddi. Test tetikleyicisi finally ile kaldırıldı; kalıcı migration değildir. |
| Quick Deploy | **42/42**, `deploy-final.log`; Node/Python alt süreçlerine izinli koşum. İlk sandbox koşumunun 37 hatası alt süreç izinlerinden kaynaklandı; başarılı kabul sayılmadı. |
| DB yayın kapısı | **3/3**, `deploy-db.log`. |
| Retained static | **4/4**; dinamik/catch-all/optional catch-all route, traversal/encoding/backslash reddi, symlink dosya/üst dizin reddi, iki build koruması ve aktarım sırası. |
| Build kaynak kapısı | **2/2**; rezerv/bütçe eşiği, bilinmeyen görünürlük ve sır içermeyen sayısal tanı. |
| Gerçek statik çıktı | İlk üretim build'inde **197 dosya**, köşeli parantezli **16** varlık kabul edildi; BUILD_ID son sırada. Son kabul build'inde **198 dosya / 16 dinamik route varlığı**, BUILD_ID son sırada doğrulandı. |
| API production build | Başarılı; son paket **2.1.1**, `api-build-release.log`. |
| Web production build | TypeScript/lint/üretim build başarılı; görsel kontrolden sonraki CSS kabulü `web-build-accepted.log`. Bağımsız ESLint komutu projede yok. |
| Statik preflight | **136 dosya / 18 dizin / 0 hata**. |
| Yardım envanteri | Güncellendi; 1456 sabit kontrol, dört label review. |

Test beklentisi veya güvenlik assertion'ı kaldırılmadı. Sürücüde kapalı yayınevi grubunu açma ve gizli karne tablosunu ana tablodan ayırma düzeltildi; ürün assertion'ları 25 satır olarak kaldı. Önceki kaynak raporları değiştirilmedi. Mevcut v210 PostgreSQL sürücüsü kendi sabit `test-results/v210-continuation/` yollarındaki bazı sentetik kabul/fixture dosyalarını yeniden üretmiştir; bu dosyalar tarihsel orijinalleri korunmuş yeni kanıt olarak sunulmaz. Yeni sürücüler `test-results/v211/` altında token/kod yazmadan sonuç üretir.

Sentetik olsa da oturum fixture'ını yeni kanıt dizinine kopyalama girişimi otomatik onay denetimince reddedildi; kopyalama yapılmadı. Yeni sürücüler test hesaplarıyla oturumları yalnız bellekte üretir. Mevcut fixture içeriği rapora/Git'e taşınmaz.

## 5. Performans, NPROC ve stres

Mevcut PDFKit raporları her öğrenci için child process açmaz. `yks-report-zip.ts` sıralı üretim/özel geçici dizin kullanır; tek ZIP 250 sınırı korunur. LGS CPU işleri `worker_threads` ve en fazla iki süreç içi worker, ayrıca ortak STORAGE_DIR altında iki dosya lease'i kullanır. Worker'lar boşta 30 saniyede kapanır, iş timeout'u 60 saniyedir. Prisma mevcut singleton'dır; bağlantı sayısı NPROC ile birebir eşit değildir. OCR tarayıcı tarafı ayrıca incelenmelidir. Kaynak envanteri `resource-inventory.txt` içindedir; tam bellek sızıntısı yokluğu kanıtı değildir.

İlk yük koşumu: API ve yük istemcisi aynı Node sürecinde, üç DB bağlantısı, tek sentetik öğrenci ve aynı IP; ağır işlem yok. 100 eşzamanlı istekte **90 HTTP 200, 10 HTTP 429**. Bu, mevcut hız sınırının çalıştığını gösterir; 100 bağımsız öğrencili dağıtık kapasite ölçümü değildir. Yüzde 5 başarısızlık kapısı üstünde kalındığı için 500 ve 1000 aşamaları çalıştırılmadı, limiter gevşetilmedi.

| Metrik | Ölçüm |
| --- | ---: |
| Toplam süre | 1.071,27 ms |
| p50 / p95 / p99 | 999,37 / 1.025,23 / 1.026,13 ms |
| Toplam yanıt hızı (429 dahil) | 93,35 istek/sn |
| Tepe RSS / heap | 215,68 / 77,90 MiB |
| Tepe süreç içi thread | 25 |
| DB bağlantısı | 3 |
| CPU kullanıcı / sistem | 1.390,70 / 148,15 ms |
| En uzun event loop gecikmesi | 100,07 ms |

Canlı LVE uygulanmadı; gerçek hesap NPROC sayacı, kernel NPROC fault/OOM, kurum adaleti, kuyruk uzunluğu ve hosting CPU/RAM tüketimi ölçülmedi. 25 thread yalnız birleşik test sürecidir. Aynı koşulda önce/sonra benchmark yoktur; hızlanma iddiası yapılmaz. Yeni PDF/ZIP/Excel performans benchmark'ı yapılmadı; önceki v210 ölçümleri bu paket için yeni ölçüm sayılmaz. On kurum yüklemesi, 5000 öğrenci, 1000 karne, ağır iş sırasında portal ve restart/iptal stres matrisi açıktır.

## 6. Tarayıcı ve görsel kapsam

Gerçek production Web + gerçek PostgreSQL yönetici auth; sonuç kataloğu/detayı deterministik sentetik yanıtla stub edildi. 320/390/768/1024/1366/1920 × açık/koyu **12 görünüm**: tablo sayfalama, sıfır/bir/çok sonuç araması, 476,60 gösterimi, karma puan durumu, klavye odağı ve yatay taşma kontrol edildi. PNG'ler `test-results/v211/results-{width}-{theme}.png` içindedir. Gerçek sonuç DB→UI entegrasyonu bu tarayıcı stub kapsamıyla kanıtlanmaz; HTTP kabulleri ayrıca vardır.

Görsel incelemede ilk build'de eski global CSS'nin iki sütuna düşürdüğü görüldü; ekran modülüyle üç sütun kuralı güçlendirildi ve sütunların aynı hizada olduğu assertion'ı eklendi. Son **12/12** görünüm kabulü üç sütun hizası assertion'ıyla geçti; `browser.json` ve `browser-accepted.log`. Mobil açık ve masaüstü koyu ekran görüntüleri ayrıca gözle incelendi. Tam erişilebilirlik sertifikası, fiziksel cihaz veya bütün yeni ekranların kabulü değildir.

## 7. Açık işler ve yayın sınırı

En önemli açık iş, immutable akademik snapshot'tan bağımsız, yıl/kurum/satır kapsamlı sonuç–öğrenci ilişkisidir. Bu olmadan sınavı yeniden değerlendirmeden güvenli bağlama/ayırma ve geçmiş kod/grant erişimini bütün yüzeylerde anında değiştirme tamamlanmış değildir. Yeni model/migration, ortak çözümleyici ve bütün okuyucuların güvenlik kabulü gerekir. Eski immutable trigger kaldırılmadı.

Yeni kurum/öğrenci merkezi, öğretmen kapsamı, davetler, akademik yıl terfi/arşivleme, geçmiş toplu eşleştirme dry-run, çoklu rapor/favori paketleri ve yeni erişim kartı akışları tamamlanmadı. Bütün aşamalar [ilerleme tablosunda](v211-progress.md).

Harici build araştırması [fizibilite notunda](v211-external-build.md); hedef native/OS/Passenger uyumu doğrulanmadan alternatif yayın etkinleştirilmedi. NPROC bütçesi, cPanel `ca6cfe0` geçmiş uzlaştırması, onaylı yayın komutları, geri dönüş ve canlı sonrası kontroller [işletim notlarında](v211-operations.md). Canlı sunucu/Google/hukuk/Aiven kabulleri önceki harici sınırlarını korur. Bu belge yayın veya gerçek veri işlemi onayı istemez/vermez.

Kabul sonunda yalnız bu görevin 3213 portundaki Web süreci (PID/cwd doğrulanarak) ve `ks.task=v211` etiketli PostgreSQL konteyneri durduruldu. Sürücüler kendi API sunucularını kapattı; diğer servisler değiştirilmedi. Tmpfs test verisi kalıcı yedek değildir. `cleanup.json` temizlik kapsamını kaydeder.
