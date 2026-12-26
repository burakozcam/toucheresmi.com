# v2.1.3 yayın hazırlığı

GitHub temel main: `72b3787f8a71689996b3f60c1fcbe320e8edc577`. Yayın ayrı kopyada hazırlanır; asıl çalışma dizini/index/refler korunur. Tam yeni commit hash'i teslim sonucundan alınır.

Kabul edilmiş 2.444 kaynak başlangıçta eşit; önceki başarılı API/Web build kopyasındaki 1.143 girdi eşit bulundu. **811 başarılı test ve API/Web build kayıtları korundu; tam paketler tekrarlanmadı.** Test Merkezi'ndeki önceki digest değiştirilmedi; yeni paketleme değişikliği ayrıca doğrulandı, eski rapor yeni tam koşu diye sunulmaz.

Yalnız `scripts/quick-deploy.cjs` paketlemesi ve hedefli testi değişti. `stageSource`, sesli görünüm mevcutsa sadece `light-form.js`, `render-budget.js` ve strict TypeScript için gereken `light-form.d.ts` dosyalarını kopyalar. Kaynak dosya yoksa veya symlink ise mevcut copySource kapısı durdurur. Tüm review ağacı veya modeller kopyalanmaz.

Üç hedefli kontrol geçti: gerçek animasyon modüllerini yükleme/yalnız seçili dosyalar/eksik bağımlılık reddi, mevcut public env ayıklama, mevcut Next config koruması. Son ikisi sentetik yayın fixture'ıdır; gerçek build/DB/deploy değildir. Sandbox alt süreç kısıtıyla ilk deneme engellendi; aynı hedefli kontroller izinli yerel ortamda geçti. Ayrıca gerçek yayın kaynağıyla stageSource çalıştırıldı; JavaScript import zinciri ve TypeScript deklarasyon çözümlemesi geçti. Ürün/shader kaynakları kabul edilmiş içerikle aynıdır.

Kök/API/Web ve lockfile **2.1.3**; v2.1.2'ye göre şema ve **64 migration eşit, fark 0**. Migration/generate/DB işlemi yok. Yerel ses modelleri, ham test çıktıları ve özel dosyalar kaynak listesine alınmadı; önceki main'deki 22 tarihsel üretilmiş PDF QA çıktısı ayrı kopyadan çıkarıldı. Ürün Test Merkezi JSON'u korunur. Mevcut ses kapıları ve sistem sesi/yazılı dönüş devam eder; Seda prototipi genel öğrenci akışına açılmaz. Fiziksel ses/mobil ve nihai ses seçimi önceki raporda açık kalır; bu yayın bunların tamamlandığını iddia etmez.

Yerel paketleme engeli kapandı; cPanel kaynak/DB Client/bağımlılık/kaynak kotası kapıları gerçek yayında ayrıca çalışır. Canlı ortam burada sorgulanmadı. Komutlar [v213-cpanel-release.md](v213-cpanel-release.md). Ham kanıt asıl çalışma dizininde Git dışındaki `test-results/v213-publish/` altındadır. Commit/push sonucu ayrı kaydedilir; force kullanılmaz.
