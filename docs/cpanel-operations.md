# cPanel yayın işletimi

10 Aralık 2026. Kullanıcının başarıyla uyguladığı v1.7.3 yöntemi esas alınır. Kaynak `/home/kurums22/github-deploy`, API `/home/kurums22/api`, Web `/home/kurums22/web`, Node 22 / Passenger / LiteSpeed. Bu belge komut çalıştırma veya canlı yayın onayı değildir.

## Ön koşullar

Kullanıcı kodu ve yayını onaylamış olmalı. Gerçek PostgreSQL yedeği alınmalı, ayrı boş veritabanına geri yüklenerek kabul edilmeli; yedek referansı ve restore sonucu özel işletim kaydına yazılmalı. v1.7.4 dört eklemeli migration ve yeni Prisma Client gerektirir. Önceki uygulama yedeği DB yedeği değildir.

Neon hesabının mevcut restore penceresi ve branch/snapshot olanağı panelinden doğrulanmalıdır; bu depodan hesabın planı veya etkin saklama süresi görülemez. [Neon yedekleme belgesi](https://neon.com/docs/postgres/backup-restore/backups). Harici, şifreli mantıksal yedek ayrıca saklanmalı; sağlayıcının desteklediği PostgreSQL istemcisiyle ayrı DB'de sınanmalıdır. Sunucuda doğrulanmamış pg_dump yolu varsayılmaz.

cPanel'in SQL backup ayarı PostgreSQL'i kapsamaz; PostgreSQL için sağlayıcının ayrı yapılandırması gerekir. [Resmî cPanel belgesi](https://docs.cpanel.net/whm/backup/backup-configuration/). Neon gibi harici DB'nin hesap dosyaları yedeğine dahil olduğu varsayılmaz.

cPanel runtime değişkenleri, SMTP/CAPTCHA ayarları ve `STORAGE_DIR` korunur. İstatistik dosyası API'nin kalıcı `STORAGE_DIR/settings/home-statistics.json` yolundadır. `/home/kurums22/api/storage` kullanılıyorsa tam yol `/home/kurums22/api/storage/settings/home-statistics.json` olur. Ayrı storage konumu varsa o kullanılır; `.next`, repo, staging veya rollback yedeği storage yerine kullanılmaz. Mevcut Quick Deploy storage ve nodevenv'yi değiştirmez.

## Onaydan sonraki sıra

1. Yerel commit/push onayından sonra yalnız incelenmiş v1.7.4 dosyalarını commit/push edin. `docs/v149-page-stage.patch`, `.env`, `test-results` ve sentetik fixture'ları eklemeyin.
2. Gerçek DB backup/restore kabulü ve bakım penceresi hazırken cPanel'den **API ve Web STOP** yapın. Devam eden kritik dosya/sonuç işlemleri olmadığını doğrulayın.
3. Eski süreçleri kontrol edin:

```sh
ps -u "$(whoami)" -o pid,stat,nlwp,args | grep '[l]snode'
```

Yalnız ilgili uygulamalar durdurulduğu ve kritik iş kalmadığı doğrulandıktan sonra, kapanmayan ilgili süreçler için son çare:

```sh
pkill -KILL -u "$(whoami)" -f '^lsnode:/home/kurums22/(api|web)/'
```

Bu komut genel Node temizliği için kullanılmaz. EAGAIN görülürse önce süreç/iş parçacığı kotası ve eski süreçler incelenir; site açıkken toplu kill yapılmaz.

4. Terminalde kaynak çekilir:

```sh
cd /home/kurums22/github-deploy
git pull --ff-only
```

5. **Yalnız ayrıca onaylanmış DB bakımı için:** gerçek backup ve ayrı DB restore kabulünü doğruladıktan sonra şu komutta `DOGRULANMIS-YEDEK-REFERANSI` yerine sır içermeyen gerçek işletim referansını yazın:

```sh
/home/kurums22/nodevenv/web/22/bin/node scripts/prepare-v174-database.cjs --apply --restore-tested --backup-reference DOGRULANMIS-YEDEK-REFERANSI
```

Betik varsayılan olarak yalnız bilgi verir. Açık bakım komutu mevcut migration checksum'larını kontrol eder, aynı yayın kilidini tutar, eski API Prisma şemasını/üretilmiş Client'ı özel `release-backups/v174-schema-*` alanına yedekler; kaynak migration'larını uygular, gerçek API nodevenv üzerinde Client üretir ve salt okunur kapıyı doğrular. Install/seed/reset/db push yoktur. Terminalde DB ortamı yoksa bağlantıyı görünmeyen girişle ister; URL argv'ye veya dosyaya yazılmaz. Client üretilemezse uygulamaları açmayın; hata çıktısındaki özel hazırlık yedeğini koruyun. `--restore-tested` beyanı gerçek restore testinin yerine geçmez.

6. Bilinen yayın komutu:

```sh
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs
```

Quick Publish otomatik migration/generate yapmaz; mevcut salt okunur migration/Client kapısını atlamaz. API/Web STOP durumundayken dosyalar aktarılmış olsa da son HTTP kontrolü başarısız olabilir. Çıktıyı okuyun; yalnız 404 yüzünden yeniden build başlatmayın.

7. cPanel'den **API ve Web START** yapın; ardından yalnız doğrulayın:

```sh
/home/kurums22/nodevenv/web/22/bin/node /home/kurums22/github-deploy/scripts/verify-release.cjs --api https://api.kurumsalsinav.com --web https://kurumsalsinav.com --build-dir /home/kurums22/web/.next --version 1.7.4 --attempts 6
```

8. Gerçek yönetici MFA, bayi, kurum ilk şifre/izin, öğrenci portalı, PDF ve SMTP/CAPTCHA kabulünü tamamlayın. Kurum Hesapları ekranında mevcut kurum seçilir; `kurumadi@kurumsalsinav.com` giriş kimliği ve her kuruma ayrı geçici şifre atanır; isteğe bağlı gerçek iletişim e-postası ayrı alanındadır. Şifresi hazır olmayan hesap giriş yapamaz; mevcut aktif hesapların şifreleri kendiliğinden değiştirilmez. Kurum seçildiğinde uygun adres önerilir. En fazla 25 seçili hesapsız kurum için açık yönetici işlemiyle şifresiz/pasif hesap hazırlanabilir; migration veya sayfa açılması hesap oluşturmaz. Ortak şifre ya da posta kutusu oluşturulmaz.

## Geri dönüş

Kritik uygulama hatasında son eşleşen API/Web yedeği:

```sh
cd /home/kurums22/github-deploy
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs rollback
```

Ardından uygulamaları START edip eski sürümün gerçek işlevlerini kontrol edin. Dosya rollback DB rollback değildir. Dört migration nullable alan/indeks ekler; eski kaynakla uyum için DB'yi yerinde bırakın, tabloları/kolonları otomatik düşürmeyin. Yeni private sınav ve hesap verilerini silmeyin. Gerçek DB restore ancak ayrı onay, yazma dondurma ve doğrulanmış yedekle yapılır.

İstatistikler dosya rollback'inde kalır. Storage yedeği ayrıca alınmalı ve geri yüklenebilirliği sınanmalıdır. İstatistik `.lock` dosyası süreç çöküşü sonrası kalırsa önce hiçbir yazıcı çalışmadığını doğrulayın; otomatik kilit kırma veya rastgele dosya silme yapmayın.


## v1.7.4 Neon ekinin işletimi

[Optimizasyon/yedek/geçiş raporu](v174-neon-report.md) ve [ölçümler](v174-neon-measurements.md) bu akışı tamamlar. Neon eki yeni migration getirmez; önceki dört migration/48 Client kapısı geçerlidir. Mevcut Quick Publish/verify/rollback komutları değiştirilmedi.

Bütün API Passenger worker'ları aynı özel kalıcı `STORAGE_DIR` ve aynı kullanıcı izinleriyle çalışmalıdır. Public cache `public-cache-v174/<DB-namespace>` altındadır (0700/0600); her worker ayrı DB havuzu açar. Gerçek worker sayısı × bağlantı limiti DB bağlantı bütçesine sığmalıdır; bu oturum production URL/worker/pool ayarlarını değiştirmedi.

Normal cache invalidation admin HTTP yazılarında süreçler arasında uygulanır. DB'ye bakım script'i/doğrudan SQL ile içerik değişimi yapılırsa API'ler durmuşken ilgili public-cache namespace'i kontrollü temizlenmeli; sonra süreçler başlatılmalıdır. **`settings/home-statistics.json`, optical-txt veya diğer kalıcı müşteri storage'ı silinmez.** Cache yeniden üretilebilir; yedeklenmesi zorunlu müşteri verisinin yerini almaz.

Bir worker zorla ölürken writer/delivery lock kalırsa 503 fail-closed beklenir. API'leri STOP edin, o PID'nin ve DB yazı işinin artık çalışmadığını doğrulayın; yalnız ilgili namespace'in `writer.lock`/`delivery.lock` kalıntısını temizleyin. Canlı PID kilidi zaman doldu diye silinmez. Sunucu/DB kesintisinden sonra public ortak backoff 15 sn; bağlantı havuzunun toparlanması ayrıca zaman alabilir. Tekrar denenmeden önce başarısız yazının kayıt durumu kontrol edilir.

Uptime için DB sorgusu istemeyen `/api/live` kullanılabilir. Yayın kabulü için `/api/health` gerçek DB kontrolüdür ve `verify-release` bu yolu kullanmaya devam eder; sırf sorgu sayısını azaltmak için statik başarıya çevrilmez.

Canlı PG18 dump'ı egress tüketir ve **ayrıca kullanıcı onayı olmadan başlatılmaz**. Şifre/URL komut satırı veya Git'e yazılmaz; private libpq service/passfile ile alınır, public web kökü dışında şifreli özel yedek saklanır. Yerel PG18 sentetik restore kanıtı gerçek üretim restore kabulü değildir. Sağlayıcı/bölge seçimi ve bağlantı değişimi ayrıca onaylıdır; eski Neon branch'i silinmez.
