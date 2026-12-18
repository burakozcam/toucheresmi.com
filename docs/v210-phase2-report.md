# v2.1.0 — Aşama 2: halka açık lise/YKS anahtarları

18 Aralık 2026. Aşama 1'in 673/673 regresyon ve HTTP/tarayıcı kabulünden sonra uygulandı. Canlı DB veya ayarlara bağlanılmadı. Canlıdaki 18 kaydın alanları verilmediği için sıfır sonuç olayının kesin canlı kök nedeni doğrulanmadı.

## Bulgular ve çözüm

Mevcut lise paneli dosyaları `published:false` ile başlatıyor. `success` yanıtı kaydı oluşturduğunu bildiriyor; halka açık yayımlandığını bildirmiyor. Public API yalnız `published:true`, yayın zamanı gelmiş ve etkin yayınevine ait kayıtları döndürüyor. HIGH, gradeLevels, examType ve boş examDate mevcut filtre/SQL yollarında destekleniyor. Bu korumaları kaldırmak taslakları açığa çıkarırdı.

Taslak/kayıt/yayın ayrımı açık metne ve ayrı sayılara dönüştürüldü. Kayıtlı sınavlarda taslak/yayımlanmış filtresi ve seçim eklendi. Kullanıcı dosyaları tekrar yüklemeden seçili kayıtları topluca yayımlayabilir veya yayından kaldırabilir. İşlem öncesi kayıt sayısı ve giriş yapmadan erişim sonucu açıkça onaylanır. İstekler Aşama 1 kuyruğuyla en fazla iki paraleldir; başarılı seçimler kaldırılır, başarısızlar açıklamayla kalır.

Yeni `PATCH /api/admin/high-school-answer-keys/:id/publication` yalnız SUPER_ADMIN içindir. `confirm:true`, boolean yayın seçimi ve `expectedUpdatedAt` zorunludur. HIGH kapsamı, etkin yayınevi ve mevcut sürüm kontrol edilir; aynı kayıt kilidiyle serialize edilir. Yalnız yayın alanını günceller; soruları/cevapları/kazanımları/digest'i/tarihleri değiştirmez. Mevcut public cache yazma/invalidation bariyeri yeni alt yolu kapsar. Taslaklar veya özel sonuçlar otomatik yayımlanmaz. Yeni migration/bağımlılık yoktur.

Değişen dosyalar: `apps/api/src/high-school-routes.ts`, `apps/web/app/panel/high-school-keys.tsx`. Yeni kabul betikleri: `tests/e2e/v210-public.cjs`, `tests/e2e/v210-public-browser.cjs`.

## Doğrulama

- TYT, AYT ve YDT için tarihsiz sentetik kayıtlar önce taslak oluşturuldu. Anonim liste/detay/Excel'de görünmedi; açık yayın sonrasında göründü. Önceden önbelleğe alınmış boş liste, yayınla güncellendi; yayından kaldırınca tekrar gizlendi.
- HIGH/MIDDLE ayrımı, examType, Mezun (13), uyuşmayan 9. sınıf, metin araması, ikinci boş sayfa, detay ve Excel kontrol edildi. Aynı üç kayıt ana sayfanın öneri API'sinde ve yayınevi detay listesindeydi.
- Anonim yayın değişikliği 401, eski sürümle değişiklik 409 aldı. Yayın öncesi/sonrası soru JSON'u ve digest eşitti. Önceden var olan **418 sentetik kaydın tüm alanları** aynı kaldı.
- Production Chrome: 1366×900/390×900, açık/koyu, 4 koşul. Üç taslak panelden topluca yayımlandı; giriş yapmadan TYT/HIGH/Mezun aramasında tek doğru sonuç gösterildi. MIDDLE seçilince HIGH kaydı çıkmadı. Üç kayıt panelden topluca yayından kaldırıldı. Sayfa hatası 0, yatay sayfa taşması yok.
- Son `npm test`: **673/673**, başarısız/atlanan/iptal/todo 0, **63,5 saniye**. 664 eski test + 9 yeni test. Tarihsel bir eşleştirme beklentisinin amaçlanan güncellemesi Aşama 1 raporunda açıklanır.
- API/Web TypeScript ve production build geçti; mevcut CSS autoprefixer uyarısı sürer. `git diff --check` geçti.

Kanıtlar: ignored `test-results/v210/public-http.json`, `public-browser.json`, dört `public-*-*.png`, `tests.log`, `api-types.log`, `web-types.log`, `api-build.log`, `web-build.log`.

İlk HTTP kabulünde öneri endpoint'inin ve yayınevi slug'ının test varsayımları yanlıştı. Betik mevcut öneri yolunu ve API'den alınan gerçek slug'ı kullanacak şekilde düzeltildi; başarısız denemeler başarılı kabul olarak sayılmadı.

Canlı 18 kayıt için `published`, `publishedAt`, `educationLevel`, `gradeLevels`, `examType`, yayınevi active durumu ve sorgu parametreleri salt okunur incelenmeden kesin canlı neden söylenemez. Bu görevde canlı kayıtlar değiştirilmedi veya topluca yayımlanmadı. Sayfalama/katalog kabulü sentetiktir; büyük katalog yük testi yapılmadı.

## Tekrar çalıştırma

Aşama 1'in izole sentetik katalog ve oturum hazırlığı sonrasında `node tests/e2e/v210-public.cjs`. Bu test benzersiz sentetik adlarla üç kayıt ekler, kendi kayıtlarının yayın durumunu değiştirir, önceki kayıtları karşılaştırır; veri silmez. API 4193 test portunu kullanır.

Tarayıcı testi için 4191 API ve bu API adresiyle derlenmiş 3190 Web açıkken `node tests/e2e/v210-public-browser.cjs`. `auth.json` ve `public-http.json` dosyalarını okur; yalnız son testin üç kaydını yayımlayıp yayından kaldırır. Üretim URL/token'ı kullanmayın.
