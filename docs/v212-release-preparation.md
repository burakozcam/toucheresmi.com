# v2.1.2 — GitHub main yayın hazırlığı

25 Aralık 2026. Kullanıcı yeni özellik geliştirmeyi durdurup mevcut kabul edilmiş kaynakların commit/push işlemini açıkça onayladı. cPanel deploy, üretim DB yedeği/migration ve gerçek API Client üretimi bu hazırlığın dışında bırakıldı. Bunlar henüz çalıştırılmadı; sonraki kontrollü oturumun tam komutları [v212-cpanel-release.md](v212-cpanel-release.md) içindedir. Yerel kabulün kısmi aşamaları ve kanıt sınırları [v212-delivery.md](v212-delivery.md) içinde aynen korunur.

## Kaynak bütünlüğü ve canlı farkı

GitHub main hazırlık başlangıcında `3039778a5ed2ba4385c16b28f7cdb00eae79887a` idi. DB sorgusu yapmayan public API `/api/live` 2.1.1; public Web `/api/release` v2.1.1 ve aynı commitin 32 karakterlik önekini verdi. Bu bilgi sunucudaki bütün dosyaların veya canlı DB'nin denetimi değildir.

Önceki uzlaştırılmış `8aea7be3279d54daa32979252a4b8bcf83ea4f4e`, `ca6cfe0a04b3c6e8c057322400a51105e12c5dcd` ve başlangıç `27f9588` zinciri korundu. v212 başlangıç envanterindeki **2.282 dosyanın tamamı**, `8aea7be` içeriğiyle SHA256 eşit bulundu. Böylece kirli eski çalışma ağacını main'in üstüne topluca kopyalamak gerekmedi.

Kabul edilmiş son envanterin 2.342 kaynağı hash ile doğrulandı; yalnız v212'nin 116 farkı, güncel main'den türetilmiş ayrı yayın kopyasına alındı. `3039778` içindeki Quick Publish heap kodu, testleri ve işletim belgesi korundu. Tek çakışan PROJECT_MEMORY içindeki iki bağımsız kayıt birleştirildi. Yeni özellik veya hesaplama/auth davranışı geliştirilmedi. Kullanıcının asıl çalışma ağacı, index'i ve Git ref'leri değiştirilmedi.

Ürün kaynağı kapsamı (kabul manifestindeki apps dosyaları ile kök package/lock):

```text
ab3a4921a1b7b864e8a6556e7345d5682a8b1602274dad2d3a172f41f8dbeead
```

Bu kapsam önceki kabul ile aynıdır. Yeni işletim belgeleri, SQL checksum manifesti ve hafıza kaydı ayrı yayın hazırlığıdır. API/Web/kök paket sürümü **2.1.2**; lockfile tutarlı; yeni npm bağımlılığı yoktur.

## Migration ve sırlar

64 migration vardır. Eski 62 SQL dosyası byte/hash olarak değişmedi. Yeni iki eklemeli dosya:

- `20261224010000_portal_code_vault`: nullable `StudentPortal.codeCiphertext`.
- `20261224020000_note_workspace`: mevcut AdminNote üzerinde portal sahipliği, not alanları, XOR/sürüm/tekillik ve indeksler.

Tüm SQL hashleri [v212-migration-checksums.sha256](v212-migration-checksums.sha256) içindedir. Migration/generate canlıda otomatik başlatılmaz. MFA_ENCRYPTION_KEY yeniden üretilmez; komutlar mevcut değeri özel yedekte korur ve değişmediğini değeri göstermeden kontrol eder. Bu oturum gerçek anahtarı okumadı.

Yalnız açık kaynak listesi stage edilir. .env, sırlar, özel storage, DB dump, node_modules, dist/.next, test-results, ekran görüntüleri ve üretilmiş test verileri eklenmez. Ürün tarafından kullanılan `apps/web/lib/student-demo.json` kasıtlı kurgusal demo kaynağıdır; öğrenci/DB/test çıktısı değildir. Test sürücüleri kaynak kodudur; sentetik testlerin çalıştırılmış veri dosyaları değildir. Kaynak taraması olası sırları değer göstermeden denetler; bu sezgisel kontrol tek başına sır bulunmadığının matematiksel ispatı değildir.

## Doğrulama ve yayın kapısı

Korunan güncel main üzerinde yayın/rollback/DB gate/retained-static/build kaynak testleri **73/73** geçti (0 başarısız, 0 atlanan). Önceki aynı ürün kapsamına ait **753/753 regresyon, 624 doğrudan HTTP kontrolü ve 170 tarayıcı kabul görünümü** yeniden üretilmiş sonuç gibi sunulmaz; kaynak eşitliğiyle ilişkilendirilir. Mevcut sonuçların ham kanıtı asıl çalışma alanında `test-results/v212/` altındadır ve Git'e eklenmez. Tarihsel yerel kabul JSON'u o aşamada commit/push yapılmadığını doğru olarak kaydetmeye devam eder; sonraki push sonucu bu raporun tarihsel içeriğini değiştirmez.

Yayın sırası: açık stage listesi/gizli veri ve diff kontrolü; ayrı kopyada commit; bu tam commit üzerinden yalnız yerel Quick Publish stage/build/artifact kapıları; başarıdan sonra main'e fast-forward push; uzaktan tam SHA doğrulaması. Son commit kendi hash'ini içeremez: gerçek SHA, son sonuç raporu ve GitHub geçmişinde bulunur. Başarılı derleme ve push, terminal çıktısı ve Git dışı hazırlık kanıtına kaydedilir. Başarısız derleme veya ileri gitmiş remote durumunda push yapılmaz; force kullanılmaz.

Komut belgesinin10 Bash/11 Node bloğu sözdizimi kontrolünden geçti; yedek/restore korumaları16 sentetik senaryoda ağ/DB çağrısı olmadan doğrulandı. Bunlar üretim yedeği veya gerçek restore provası değildir.

Derleme mevcut bağımlılıklarla, geçici dizinde, üretim modunda API heap1536/Web1024 ve tek build worker ile yapılır. Build'e DB/JWT/MFA sırları aktarılmaz; public API adresi loopback'tir. Yayınlayıcıdaki stage/config/site ayarlamaları yalnız geçici kopyayı etkiler. API tam commit bilgisi, Web commit öneki,64 SQL manifesti, panel JS/CSS ve korunan PDF araçları artefakt kapısında kontrol edilir. Bu test cPanel LVE/NPROC/RAM veya Aiven kapasitesini kanıtlamaz.

## cPanel'de sonraki oturum

Tam komut belgesindeki sıra: temiz main/tam SHA ve bağımlılık ön kontrolü; yalnız API/Web bakım ve lock; özel config/Client/MFA yedeği; TLS verify-full ile aynı Aiven DB custom dump ve özel STORAGE_DIR tar/hash/compare; ayrı yetkili boş felaket kurtarma DB'sinde restore provası;62 eski migration checksum; iki migration; gerçek API nodevenv'de generate;64/64 + Client kapısı; MFA/config kontrolü; API/Web START ve kullanıcı yazmaları kapalıyken mevcut Quick Publish; commit/sürüm/JS/CSS/canlı yetki kontrolü; sonra yazmaların açılması.

Heap değerleri mevcut `KS_BUILD_API_HEAP_MB=1536` ve `KS_BUILD_WEB_HEAP_MB=1024` ile yalnız derleme çocuklarını etkiler. Varsayılan768/768, Passenger runtime, Nodevenv, rollback/static/DB/Client/CSRF/origin kapıları değiştirilmedi. Heap toplam RSS değildir; cPanel kaynak rezervi yetmezse kapı atlanmaz. Önceki yerel build ağacının yaklaşık1,72GiB toplam RSS ölçümü hosting kapasitesi değildir.

Dosya rollback'i DB restore değildir; yeni eklemeli SQL otomatik düşürülmez. DB restore, v212'de yazılmış veriler ve mevcut MFA anahtarı korunarak ayrı operatör kararı gerektirir. Bu hazırlıkta üretim verisi geliştirme/test için alınmadı, cPanel'e bağlanılmadı, canlı yedek/migration/deploy çalıştırılmadı.

Komutların son incelemesinde libpq bağlantısı ayrı PGHOST/PGPORT/PGUSER/PGPASSWORD/PGDATABASE alanlarına ayrıldı; PGDATABASE içine URI verme varsayımı kaldırıldı. Bu yalnız işletim belgesi düzeltmesidir; kabul edilmiş ürün kodu hash kapsamı değişmedi. Önceki push ve bu belge düzeltmesinin commitleri GitHub geçmişinde korunur; force/amend kullanılmaz.
