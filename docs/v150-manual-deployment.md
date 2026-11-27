# KurumsalSınav v1.5.0 Veridyen yayın sırası

Operatör cPanel Terminal’i kullanır. Her adımın çıktısı incelendikten sonra sıradaki komut verilir. İlk adım yalnız mevcut sürümleri ve Git durumunu okur. Bu belge canlıda migration, Client üretimi veya yayın yapıldığını göstermez.

Temiz kaynak kopyasında kilitli `npm ci`, Next **15.5.29**, aynı sürüm `@next/env` ve SWC, Prisma/Client **6.19.3**, API/Web üretim derlemeleri ve 335 test geçti. Yayın aracı testleri **40/40**. [Kanıt](v150-acceptance/clean-production-build.json).

## Yayın öncesi

1. `/home/kurums22/github-deploy` HEAD/Git durumu, kaynak sürümü, canlı Web/API sürümleri ve kurulu/istenen Next okunur. Özel ortam değerleri yazdırılmaz.
2. GitHub’daki yayın commit’i alınır ve tam hash’i doğrulanır. Sunucu çalışma ağacı kirliyse değişiklikler incelenmeden çekme/reset yapılmaz. Yayın commit’ine geçildikten sonra `package.json`, lockfile ve migration dosyasının aynı kaynağa ait olduğu doğrulanır.
3. Mevcut Neon kurtarma noktası/yedeği, Web/API ve gerçek API nodevenv Client yedeği doğrulanır. Mevcut özel storage, JWT, TXT ve MFA anahtarları korunur.
4. Canlı Next ve doğrudan runtime bağımlılıkları kaynak lockfile ile aynı olmalıdır. Quick deploy kurulum/güncelleme yapmaz. API nodevenv içinde kaynakla uyumlu Prisma CLI bulunmalıdır.

## Uygulamalar etkinleşmeden önce

5. Mevcut cPanel akışıyla Web, ardından API durdurulur; eski süreçlerin kapandığı kontrol edilir.
6. Kaynaktaki API `prisma` ağacı gerçek `/home/kurums22/api/prisma` dizinine aktarılır. API’nin korumalı ortamında `migrate deploy` çalıştırılır. v1.5.0 migration’ı **`20261128010000_v150_profile_type`** ve önceki bütün migration’lar tamamlanmış olmalıdır. Reset, seed, `migrate dev` veya `db push` kullanılmaz.
7. Gerçek API nodevenv üzerinde `prisma generate` çalıştırılır. Hazırlık deposunun başka node_modules dizinindeki Client yeterli değildir. `ScoreProfile.examType` hem veritabanında hem üretilmiş Client’ta bulunmalıdır.
8. Yeni `scripts/quick-deploy-db-check.cjs`, kaynak şemayı gerçek API Client ile ve bütün kaynak SQL checksum’larını `_prisma_migrations` ile salt okunur karşılaştırır. Prisma’nın biçimlendirme ve model indeks sıralaması farkları kabul edilir; alan/default/indeks farkları reddedilir. Yarım migration veya checksum farkında ilerlenmez.
9. Mevcut `scripts/quick-deploy.cjs` çalıştırılır. Next, @next/env/SWC ve doğrudan bağımlılıkların lockfile eşleşmesini denetler. Migration/Client kapısı **derlemeden önce ve ilk canlı dosya/cache/restart yazımından hemen önce** tekrar çalışır. İki build ve bu kontroller geçmeden aktarım başlamaz. Eski route cache mevcut geri alınabilir karantina akışıyla ayrılır.
10. API, ardından Web etkinleştirilir. `scripts/verify-release.cjs --version 1.5.0` canlı API sürümünü ve sunucudaki yeni `.next` ile `/panel` HTML/JS hash eşleşmesini denetler. Yerel temiz build’in hash’i canlı sunucuda yeniden alınan build yerine kullanılmaz.

## Yayın sonrası kabul

11. Operatör, daha önce açılmayan **aynı erişim kodunu** ve paylaşımı açık kurumda öğrenci numarasını kendi tarayıcısında dener. Yalnız başarılı/başarısız sonucu ve hata mesajı paylaşılır; kod, numara ve öğrenci verileri rapora yazılmaz. CAPTCHA veya kurum paylaşım ayarı bu test için kapatılmaz/açılmaz.
12. 16 karakterli eski sınav kodu başarısızsa aynı kodun `PublicResultCode` indeksinde bulunup bulunmadığı özel terminal girdisiyle, kodu komut geçmişine veya çıktıya yazmadan incelenir. Eksiklik doğrulanırsa gerçek API ortamında mevcut `npm run security:index-public-codes` komutu çalıştırılır; aynı kod tekrar denenir. Bu işlem 24 karakterli kişisel kodun yetkisini değiştirmez. İndeks bulunuyorsa 404’ün yayın/kurum/revizyon nedeni ayrı incelenir.
13. Adrenalin 8. sınıfın canlı soru dersleri ve sınav türüyle uygun aktif yayınevi profili, yoksa uygun genel profil salt okunur seçilir. Profil adı/türü ve eşleşme sonucu kaydedilir. Özdebir’e özel katsayılar genel kabul edilmez; profil yoksa otomatik uydurulmaz veya canlıda değiştirilmez.
14. Mevcut bir cevap anahtarı URL’sinde 200, doğru canonical ve site haritasında tek kayıt doğrulanır. Mevcut URL değiştirilmez. Liste bağlantısı ve görünür H1/başlık da kontrol edilir.

Aktarım sırasında hata olursa uygulamalar açılmadan durulur. Kısmi aktarım eski Web/API/Client yedeğiyle birlikte değerlendirilir; veritabanındaki ek alanlar veya müşteri verileri otomatik silinmez. Quick deploy otomatik rollback sağlamaz.
