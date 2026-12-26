# v2.1.4 — yayın hazırlığı

Yerel inceleme kullanıcı talimatıyla kapandı. İzole yayın kaynağı `/tmp/ks-v214-release`, temel yayın commit'i `76b5153ae1ac643f3184c97e73552021c718e9bb`. Asıl çalışma ağacı, HEAD ve index korunur. Commit/push sonucu teslim kaydında bulunur; bu belge commit'in kendi hash'ini içermez. Canlı deploy/DB, migrate, Prisma generate veya bağımlılık kurulumu yapılmadı.

## Dağıtım

Vosk ve isteğe bağlı Seda aynı origin'den statik sunulur; ücretli servis veya sunucu çıkarımı yok. Dokuz sabit model/runtime dosyası **243.953.356 byte**; 26 standart konuşma kaydı **1.423.996 byte**. Git'te ağırlık yok. Lisans/atıf ve küçük worker dosyaları kaynakta, tamamı ayrıca `kai-v214-static.tar.gz` arşivindedir. Arşiv **222,936,087 byte**, SHA-256 `bbdc63bbfed0b32419d4f9fc3c5a47c3c06038067004b81f2708f655665c0250`. Bu arşiv cPanel'e ayrıca yüklenmelidir; yalnız Git pull modelleri sağlamaz. Model izinleri [ses dağıtım hak kaydında](v214-static-voice-rights.md).

Quick Publish artık `KS_VOICE_ASSET_ROOT` ister: tam kaynak bildirimleri ve dokuz harici dosya boyut/hash/symlink kontrolünden geçmeden staging modeli kopyalamaz. Yalnız allowlist kopyalanır; review klasörü veya özel storage taşınmaz. Çıktı yeniden doğrulanır; dokuz dosyanın tamamı mevcut eşlenik transfer/yedek/rollback planındadır. v2.1.3'ün `light-form.js`, `render-budget.js`, `light-form.d.ts` düzeltmesi korunur. Gerçek stageSource üzerinde JS importu ve TS deklarasyon çözümlemesi geçti.

Mevcut cPanel Next config korunurken kaynak `release-headers.cjs` geçici wrapper'da çalışır: dar Seda/Vosk worker CSP'leri, yalnız aynı-origin bağlantıları, worker'a özgü blob ve WASM izni, nosniff ve yeniden doğrulanan HTTP cache başlıkları uygulanır. Belgenin script policy'sine blob veya unsafe-eval eklenmedi. Quick Publish'in son sağlık kontrolünü canlı statik dosyaların boyut/SHA-256/MIME/nosniff kontrolü izler; hata yeni build döngüsüne veya otomatik DB restore'a neden olmaz.

## Kanıt ve sınırlar

- **831/831** kabul kanıtı yeniden kullanıldı (834 katalog, 3 önceki not_run). Kabul kaydındaki **862 kaynak hash'i aynı**; kabul build'inden **929 ürün girdisi birebir aynı**. API/Web build'leri tekrarlanmadı. Ürün Test Merkezi raporu eski koşunun digest ve zamanını korur; yeni tam koşu gibi sunulmaz.
- Dağıtım/paketleme/statik/verify için **75 hedefli test**, migration/Client/yayın güvenliği için **42 hedefli test**. Tümü sentetik veya loopback; canlı DB yok. İlk sandbox alt süreç/Chrome/loopback denemeleri başarılı kabul sayılmadı; izinli yerel koşular esas alındı.
- Kabul edilmiş üretim build'i kullanıldı; yalnız Next'in header manifesti güncel wrapper'dan yeniden üretildi. **54 dosya** gerçek Next HTTP sunumunda boyut/hash/MIME/nosniff kontrolünden geçti. Bu yeni bir derleme değildir; cPanel komutları gerçek commit etiketli build'i kendi kapılarıyla oluşturur.
- Ana sayfa açılışı: **0 ses motoru/model/kayıt isteği**, 0 worker. Açık onaydan sonra gerçek Vosk/WASM → mevcut KAI → standart kayıt ve Seda ONNX/WASM → Web Audio geçti. Seda'ya geçerken ortak Vosk yeniden indirilmedi. İki görüşme sonunda worker/context/track 0, sayfa hatası 0. Giriş sentetik MediaStream'dir; fiziksel mikrofon/hoparlör kabulü değildir.
- Onay, 2 GB bellek ön kontrolü, hash/boyut cache, offline hazır model, bozuk cache evict/retry, indirme/çıkarım iptali, kota reddi ve temizlik için önceki başarılı `voice-faults.json` kanıtı aynı istemci/worker kaynaklarıyla korundu. Yeni HTTP kontrolleri bozuk içerik, fazla byte, redirect, nosniff ve güvensiz origin reddini doğrular. Gerçek cihaz kotası ölçülmedi.
- **64 migration SQL ve şema: v2.1.3'e göre fark 0.** Mevcut checksum dosyası doğrulandı. Eski migration'lar değiştirilmedi. Root/API/Web/lock 2.1.4; dependency değişikliği yok.
- Fiziksel Türkçe mikrofon/hoparlör, Android/iOS, yankı/gürültü/ilk kelime, termal/bellek/gerçek arka sekme ve insan dinleme kabulü yapılmadı. Yabancı sanatçı/şarkı adlarının sesle tanınma sınırı sürer. Standart kayıtlar değişken ad/puan/tam dinamik yanıtı okuyamaz; varsa yerel Türkçe sistem sesi, yoksa tam yazılı yanıt + açık bildirim korunur. Tam dinamik Seda isteğe bağlı ve 207.105.758 byte ilavedir.

Teknik kaynak/paketleme engeli yerel kapsamda kapandı. cPanel'de paket yükleme, mevcut Node/DB Client/lock/kaynak kotası, gerçek TLS/cache ve HTTP sunumu yayın sırasında doğrulanacaktır. Saha CWV veya bağımsız hukuki kabul iddiası yoktur. İşletim sırası [cPanel komutlarında](v214-cpanel-release.md). Ham kanıt asıl dizindeki Git dışı `test-results/v214-publish/` altındadır.
