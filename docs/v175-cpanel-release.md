# v1.7.5 cPanel yayın komutları

12 Aralık 2026. Kullanıcı v1.7.5 commit/push ve yayın hazırlığını onayladı. Bu komutlar cPanel'de çalıştırılmak üzere hazırlanmıştır; bu oturum hosting'e kod aktarmadı. Kaynak `main`, sürüm `1.7.5`; yeni migration yok, mevcut 48 migration ve üretilmiş Client kapısı korunur.

## Yayın

Önce v1.7.5 GitHub push işlemi tamamlanmış olmalıdır. Hazırlık oturumunda HTTPS Git kimliği yoktu; bağlı GitHub uygulamasının yazma çağrısı da `403 Resource not accessible by integration` verdi. Yerel commit hazır; bu durum ek yayın onayı değil, GitHub yazma kimlik doğrulaması gerektirir.

Mevcut Node 22 / Passenger düzeninde, cPanel terminalinde:

```sh
cd /home/kurums22/github-deploy
git pull --ff-only origin main
/home/kurums22/nodevenv/web/22/bin/node -e 'if(require("./package.json").version!=="1.7.5")throw Error("v1.7.5 GitHub push tamamlanmadan yayın yapılmaz")'
/home/kurums22/nodevenv/api/22/bin/node -e 'require("./scripts/quick-deploy.cjs").cacheLockRecoveryReady(); console.log("Public cache recovery hazır")'
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs
```

İlk kontrol Linux `/proc`, Python3 ve `fcntl` erişimini doğrular; Quick Publish de aynı kapıyı dosya aktarımından önce çalıştırır. API Passenger çalışma ortamında da `python3` PATH'ten erişilebilir olmalıdır. Bu koşul yoksa yayın durdurulur; cPanel sağlayıcısı ortam erişimini sağlamalıdır.

Quick Publish main/çalışma ağacı, Node/disk, kilitli bağımlılıklar, **48 migration checksum ve mevcut Client** kapısını kontrol eder; geçici dizinde API/Web build alır, eşleşen uygulama dosyalarını yedekler, aktarır, yeniden başlatma işaretlerini yazar ve HTTP/JS/CSS/sürüm/commit doğrulamasını çalıştırır. Mevcut install/generate/migrate/seed/reset davranışı değiştirilmedi. `prepare-v174-database.cjs` bu yayın için çalıştırılmaz.

Terminal DB değerini devralmıyorsa Quick Publish gizli giriş ister. cPanel'deki **mevcut Aiven DATABASE_URL değerini aynen** kullanın; komut geçmişine/argv'ye/dosyaya yazmayın. DATABASE_URL, CA dosyası/yolu/izinleri ve canlı DB ayarları değiştirilmez; Neon silinmez. Genel süreç öldürme veya cache dizini temizliği yapılmaz.

## Yayından sonra doğrulama

```sh
/home/kurums22/nodevenv/web/22/bin/node scripts/verify-release.cjs --api https://api.kurumsalsinav.com --web https://kurumsalsinav.com --build-dir /home/kurums22/web/.next --version 1.7.5 --commit "$(git rev-parse HEAD)" --attempts 6
/home/kurums22/nodevenv/api/22/bin/node -e '(async()=>{for(const p of ["/api/blog","/api/answer-keys?limit=30&page=1"]){const r=await fetch("https://api.kurumsalsinav.com"+p,{signal:AbortSignal.timeout(15000)}); console.log(p,r.status,r.headers.get("x-public-cache"));if(r.status!==200)process.exitCode=1;await r.arrayBuffer()}})().catch(()=>{console.error("Public API kontrolü başarısız");process.exitCode=1})'
```

İlk komut/API-Web başlatma sonrasında yalnız doğrulama gerekiyorsa tekrar build başlatmayın. Passenger uygulamaları açılmadıysa cPanel'den API/Web START yapıp yukarıdaki doğrulamayı çalıştırın. Kullanıcı girişi/MFA ve kurum şifre/izin işlemlerinde kısa gerçek kabul yapın.

Ölü PID'li eski `delivery.lock` ve yeni süreç kimliği taşıyan kilitler ilk istekte güvenle kurtarılır. Kilit alınmayı bekleyen yanıt daha önce kapanmışsa alınan kilit hemen bırakılır. Canlı sahip ve **writer.lock** otomatik silinmez; eski yazma kilidi kalırsa [işletim belgesindeki](cpanel-operations.md) durdurma/işlem doğrulama adımları gerekir. Boş/bozuk veya sahibi belirsiz eski kilit de otomatik kırılmaz. Zaman aşımına dayanarak kilit silmeyin.

## Uygulama geri dönüşü

```sh
cd /home/kurums22/github-deploy
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs rollback
```

Son eşleşen API/Web dosya yedeğini geri yükler. DB, storage, kullanıcı verileri ve canlı bağlantı/CA ayarları korunur. Ardından önceki sürümün sağlık ve işlev kontrolü yapılır; eski v1.7.4 kilit davranışı da geri gelir. Aiven verisinin geri yüklenmesi bu komutun parçası değildir.
