# v1.7.6 cPanel yayın hazırlığı

13 Aralık 2026. Kullanıcı v1.7.6 galeri/raporunu ve commit/push işlemini onayladı. Güncel Aiven yedeği özel işletim dizininde ayrı ağsız PG18 restore ve pg_amcheck ile doğrulandı; referans [sürüm raporunda](v176-release-report.md). cPanel yayınını kullanıcı yapacaktır. Sürüm commit'i ve GitHub main push başarıyla doğrulanmadan aşağıdaki komutlar çalıştırılmaz.

Yerel Web build'i localhost QA API adresiyle üretilmiştir. Yerel `.next`, test görselleri, fixture'lar, veritabanı dosyaları veya test oturumları hosting'e kopyalanmaz. Yayın mevcut Quick Publish ile sunucuda kaynak kodundan build alır.

## Onay ve GitHub push sonrasında

Mevcut Node 22 / Passenger düzeninde:

```sh
cd /home/kurums22/github-deploy
git pull --ff-only origin main
/home/kurums22/nodevenv/web/22/bin/node -e 'for(const f of ["./package.json","./apps/web/package.json","./apps/api/package.json"])if(require(f).version!=="1.7.6")throw Error("v1.7.6 kaynak/push doğrulanmadı")'
/home/kurums22/nodevenv/api/22/bin/node -e 'require("./scripts/quick-deploy.cjs").cacheLockRecoveryReady(); console.log("Public cache recovery hazır")'
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs
```

Cache ön kapısı Linux `/proc`, Python3 ve `fcntl` erişimini doğrular. API Passenger ortamında da Python3 PATH'te erişilebilir olmalıdır. Quick Publish bu kapıyı dosya aktarımından önce çalıştırır; mevcut süreç/yedekleme/yeniden başlatma/HTTP doğrulaması korunur.

**48 migration ve checksum'ları korunur; yeni migration yoktur.** Bu sürüm için `prepare-v174-database.cjs`, reset, seed veya özel migrate komutu çalıştırılmaz. Mevcut install/generate/migrate kapıları değiştirilmemiştir. Mevcut Aiven DATABASE_URL, CA dosyası/yolu/izinleri ve canlı bağlantı ayarları değiştirilmez. Neon silinmez. Genel süreç öldürme, storage veya cache dizini temizleme yapılmaz.

Terminal mevcut DB değerini devralmıyorsa Quick Publish'in gizli girişinde cPanel'deki mevcut Aiven değerini aynen kullanın; komut geçmişine, argv'ye veya dosyaya yazmayın. Bu hazırlıkta güncel Aiven yedeği gerçek kaynak snapshot'ından alınıp ayrı yerel restore ile doğrulandı. Yayın ertelenirse yeni doğrulanmış yedek mevcut işletim prosedürüyle alınmalıdır; sentetik QA kanıtı canlı yedek yerine geçmez.

## Yayından sonra

```sh
/home/kurums22/nodevenv/web/22/bin/node scripts/verify-release.cjs --api https://api.kurumsalsinav.com --web https://kurumsalsinav.com --build-dir /home/kurums22/web/.next --version 1.7.6 --commit "$(git rev-parse HEAD)" --attempts 6
/home/kurums22/nodevenv/api/22/bin/node -e '(async()=>{for(const p of ["/api/blog","/api/answer-keys?limit=30&page=1"]){const r=await fetch("https://api.kurumsalsinav.com"+p,{signal:AbortSignal.timeout(15000)});console.log(p,r.status,r.headers.get("x-public-cache"));if(r.status!==200)process.exitCode=1;await r.arrayBuffer()}})().catch(()=>{console.error("Public API kontrolü başarısız");process.exitCode=1})'
```

Yalnız doğrulama gerekiyorsa tekrar build başlatılmaz. Passenger uygulamaları açılmadıysa cPanel'den API/Web START yapılır, sonra doğrulama tekrarlanır. Ana sayfa, panel navigasyonu, kurum hesabının bağımsız adımları/MFA, sınav detayı, gerçek TXT değerlendirme, rapor indirme ve bir PDF aracında işlem/sıfırlama için kısa kabul yapılır. Masaüstü/mobil açık ve koyu tema kontrol edilir.

Sahipsiz `delivery.lock` güvenli kurtarma v1.7.5'ten korunur. Canlı sahip, `writer.lock` veya sahibi belirsiz/bozuk eski kilit otomatik silinmez. Zaman aşımına dayanarak kilit silmeyin; [işletim belgesi](cpanel-operations.md) geçerlidir.

## Uygulama geri dönüşü

```sh
cd /home/kurums22/github-deploy
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs rollback
```

Son eşleşen API/Web dosya yedeğini geri yükler. DB/storage/kullanıcı verileri ve canlı bağlantı/CA ayarları korunur. Önceki sürümün sağlık ve kısa işlev kontrolü yapılır. Aiven verisini geri yüklemek bu komutun parçası değildir.
