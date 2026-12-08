# v1.7.2 — canlı yayın hazırlığı ve geri dönüş

Bu belge bir hazırlık planıdır. Canlı yayın, push, canlı migration veya canlı veritabanı bağlantısı bu oturumda yapılmadı. Yayın için kullanıcı onayı ayrıca gereklidir.

## Hazır olanlar ve açık kapılar

- Kabul edilen v1.7.1 stabilizasyonu `56b65a1` commit'indedir. Kaynak/API/Web/lockfile v1.7.2 birlikte hazırlanır.
- Yeni veritabanı migration'ı veya bağımlılık yoktur. İzole test veritabanında mevcut 44 migration ve üretilmiş Prisma Client, `quick-deploy-db-check.cjs` ile salt okunur doğrulandı. Canlı migration durumu henüz bilinmiyor.
- Yerel `.env` geliştirme içindir: localhost URL'leri, kapalı CAPTCHA, eksik üretim MFA/CAPTCHA anahtarları ve memory rate limit ile üretim ön kontrolünü geçmez. Bu dosya canlıya taşınmayacak. Bu bulgular canlı ayarların yanlış olduğunu kanıtlamaz.
- Açık takip: `cf10a08c-b57d-4ac8-b323-ffe1645e19be`. Canlı CAPTCHA reddinin kesin nedeni doğrulanmadı; yerel üyelik düzeltmesi bu takip kodunu kendiliğinden kapatmaz.

## Mevcut yayın altyapısı

Kaynak: `/home/kurums22/github-deploy`; Web: `/home/kurums22/web`; API: `/home/kurums22/api`. Bunlar repository'deki dağıtım betiklerinin mevcut hedefleridir; sunucuda doğrulanmadan farklı makineye uygulanmamalıdır.

`scripts/quick-deploy.cjs` güncel paket sürümünü kullanır. Aynı bağımlılık kilidini, üretilmiş Prisma Client'ı ve bütün migration checksum'larını kontrol eder; ayrı hazırlık alanında API/Web derler, iki artifact'ı aktarır, Passenger yeniden başlatmasını tetikler. `.env`, storage, test-results ve özel dosyaları kaynak paketine topluca katmaz. **Kendi veritabanı yedeği veya otomatik rollback'i yoktur; aktarım ortasında hata olursa kısmi yayın mümkündür.** Bu nedenle iki artifact'ın hazır olması ve aşağıdaki yedekler zorunlu yayın kapısıdır.

Eski `manual-deploy.cjs` içindeki bazı doğrulamalar/sunumlar v1.4.x sürümüne bağlıdır. v1.7.2 için denetlenmeden bu betiğin deploy/rollback komutlarını kullanmayın. Altyapı bu arayüz revizyonu kapsamında yeniden yazılmadı. `verify-release.cjs` gerçek sürümü, panel HTML/JS manifestini ve dosya hash'lerini karşılaştırmak için kullanılabilir.

## Yayından önce yedek

1. Canlı v1.7.1'in tam API/Web artifact'ları, manifest/lock, üretilmiş Prisma Client ve mevcut nodevenv ilişkileri özel bir release klasörüne alınmalı. SHA-256 manifesti hazırlanmalı. Eski ve yeni release karıştırılmamalı; `node_modules` bağı farklı bir OS'den kopyalanmamalı.
2. Canlı storage ve korumalı ayarlar ayrıca yedeklenmeli. Bu yedekler HTTP kökünün ve Git'in dışında, klasör 0700/dosya 0600 izinlerinde tutulmalı. İşlem sırasında kullanıcı yazımlarının durdurulması gerekiyorsa bakım penceresi belirlenmeli.
3. Veritabanı sağlayıcısında geri yüklenebilir kurtarma noktası oluşturulmalı. Ayrıca PostgreSQL custom-format dump alınmalı. Bağlantı ayrıntıları komut argümanında görünmemeli; önceden hazırlanmış korumalı `PGSERVICEFILE` ve `PGPASSFILE` kullanılmalı. Aşağıdaki servis adı yalnız operatörün tanımlayacağı örnektir:

```sh
umask 077
PGSERVICE=kurumsalsinav-backup pg_dump --format=custom --file="$RELEASE_BACKUP/database.dump"
pg_restore --list "$RELEASE_BACKUP/database.dump" > "$RELEASE_BACKUP/database.contents.txt"
sha256sum "$RELEASE_BACKUP/database.dump" > "$RELEASE_BACKUP/database.sha256"
```

`RELEASE_BACKUP` operatörün oluşturduğu özel yedek klasörü olmalıdır. `pg_restore --list` içindekileri doğrular; geri yüklenebilirlik kanıtı için ayrı, boş bir doğrulama veritabanında restore denemesi gerekir. Bu komutlar bu oturumda çalıştırılmadı. Kabul edilen yerel dosya yedeği `.manual-deploy/stabilization-20261208/baslangic.tar.gz` canlı veritabanı yedeği yerine geçmez.

## Ortam ve migration kapısı

- API ve Web `WEB_ORIGIN` gerçek dış HTTPS origin ile, protokol/port dahil aynı olmalı; URL yolu içermemeli. Proxy'nin localhost adresi veya istemcinin Forwarded başlığı güven kaynağı değildir.
- `NEXT_PUBLIC_API_URL` gerçek API HTTPS adresiyle Web build'inden önce tanımlanmalı. Üç paket manifest'i v1.7.2 olmalı.
- Seçilen reCAPTCHA v2/v3 için API site/secret çifti, Google Console izinli alan adı ve `RECAPTCHA_HOSTNAME` eşleşmeli. Hostname'e protokol/yol/port eklenmemeli. Action, skor eşiği ve token tekrar koruması korunmalı.
- Üretimde `RATE_LIMIT_STORE=database`, ayrı `MFA_ENCRYPTION_KEY`, mevcut JWT/TXT şifreleme anahtarları ve çalışan SMTP ayarları korunmalı. Var olan şifreleme anahtarları yayın sırasında yenileriyle değiştirilmemeli. Hiçbir secret `NEXT_PUBLIC_` değişkenine konulmamalı.
- Mevcut `deployment-preflight.cjs`, korumalı gerçek üretim ortamında çalıştırılmalı; anahtar değerlerini rapora yazdırmamalı.
- Canlı API nodevenv içindeki uygun Prisma CLI ile önce `migrate status`; ardından mevcut zincir/Client salt okunur doğrulaması yapılmalı. Kaynak zincirindeki v1.7.1 member-role ve member-registration migrationları da buna dahildir. Eksik migration varsa yedek/onay/staging kabulüyle ayrı işlem olarak `migrate deploy`/generate yapılmalı. v1.7.2 yeni migration eklemez. Reset, seed, db push veya migrate dev kullanılmamalı.

Salt okunur kapı, gerçek API ortamı yüklüyken:

```sh
/home/kurums22/nodevenv/api/22/bin/node \
  /home/kurums22/github-deploy/scripts/quick-deploy-db-check.cjs \
  --api-root /home/kurums22/api \
  --schema /home/kurums22/github-deploy/apps/api/prisma/schema.prisma
```

## Loglara erişim ve CAPTCHA takibi

cPanel Node.js uygulama ayarlarında API'nin gerçek stdout/stderr veya Passenger log yolunu bulun. Varsa `PassengerAppLogFile`/hosting log ayarını doğrulayın; yalnız genel HTTP access logunu API hata logu sanmayın. Yol bu çalışma alanından teyit edilemedi. Sağlayıcı özel log yolunu göstermiyorsa hosting desteğinden uygulama stderr log konumunu isteyin.

Doğrulanan dosya `API_STDERR_LOG` değişkeniyle seçildikten sonra:

```sh
rg -n -F 'cf10a08c-b57d-4ac8-b323-ffe1645e19be' -- "$API_STDERR_LOG"
```

Yeni güvenlik reddinde `Human verification rejected` kaydındaki takip kodu/neden/sağlayıcı kategorisini inceleyin. Anahtar, token, parola veya bütün `.env` içeriğini kopyalamayın. Sunucudan Google erişimi ile gerçek tarayıcı challenge'ı farklı kontrollerdir. Hostname/action/skor/invalid-input-secret/transport ayrımını yaparak kayıt ve e-posta gönderiminin hangi adımda durduğunu doğrulayın.

## Onay sonrası yayın ve kabul

Yayın başlamadan kaynak commit'i, iki eski artifact, DB/storage yedekleri ve geri dönüş sorumlusu kayıt altına alınmalı. Ardından onaylanan repository yayın prosedürüyle API/Web birlikte hazırlanmalı ve etkinleştirilmeli. Test klasörleri, fixture/smtp JSON'ları, yerel `.env`, `.manual-deploy` ve sentetik depolama canlıya taşınmamalı.

Yayın sonrası:

```sh
/home/kurums22/nodevenv/web/22/bin/node \
  /home/kurums22/github-deploy/scripts/verify-release.cjs \
  --api https://api.kurumsalsinav.com \
  --web https://kurumsalsinav.com \
  --build-dir /home/kurums22/web/.next \
  --version 1.7.2
```

Sonra kontrollü gerçek hesaplarla CAPTCHA → e-posta kodu → kayıt; 2FA'lı Süper Admin → PDF çıktısı; öğrencide kişisel karşılama → yanıt → yeni sohbet; iki tema ve mobil görünüm kontrol edilmeli. Tanıtım animasyonunda asistan API çağrısı olmamalı. Kullanıcı verisine dokunan yük testi veya toplu temizlik yapılmamalı.

## Geri dönüş

Kritik sağlık, giriş, kayıt veya araç erişimi hatasında yayını durdurun ve bakım prosedürünü uygulayın. Önceki çalışır **Web ve API tam artifact'larını birlikte** geri yerleştirin; dosya ve Passenger/nodevenv ilişkilerini kendi yedek manifestleriyle doğrulayın, iki uygulamayı kontrollü yeniden başlatın. Tek JS chunk'ı veya yalnız .next değiştirerek sürümleri karıştırmayın.

v1.7.2 veritabanı değişikliği içermediği için uygulama geri dönüşünde ters migration veya DB dump restore gerekmemelidir. Yayın sonrasında oluşmuş kullanıcı kayıtlarını/sonuçları, storage'ı, anahtarları veya member tablolarını silmeyin. Dump yalnız ayrı bir veri kurtarma kararı ve yeni kullanıcı yazımları için planla geri yüklenir. Kaynak kod geri dönüşünde `56b65a1` incelenebilir; bu commit'in canlıda çalışmış artifact olduğunu varsaymayın. Asıl operasyonel geri dönüş noktası yayından önce alınan çalışan canlı release yedeğidir.
