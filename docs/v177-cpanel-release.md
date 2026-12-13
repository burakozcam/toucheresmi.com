# v1.7.7 cPanel yayın ve migration hazırlığı

14 Aralık 2026. **Yerel sonuç ve commit/main push işlemi onaylandı; canlı migration ve yayın bu aşamada yapılmaz.** SchoolLogo şema geliştirmesi ve izole yerel uygulama onaylandı; canlı bakım/yayın için ayrıca açık onay gerekir. [Yedek hazırlığı ve storage komutları](v177-backup-preparation.md) hazırdır; canlı yedek/dump henüz başlatılmadı. Aşağıdaki adımlar yalnız onaylanan v1.7.7 commit’i GitHub main üzerinde doğrulandıktan sonra kullanıcı/işletim sorumlusu içindir.

Yerel `.next` localhost QA API adresiyle üretilmiştir; hosting’e kopyalanmaz. Test görselleri, fixture/oturum, storage, DB dosyaları, `.env` ve CA dosyaları manifest dışındadır. Quick Publish sunucuda kaynak kodundan build alır. Yeni dependency yoktur; mevcut Node 22, Prisma **6.19.3**, Next sürümü, Passenger ve cache kapıları korunur.

## Migration kapsamı

**Eski 48 migration byte/checksum aynı kalır.** Yalnız `20261213000000_school_logo/migration.sql` eklenir; toplam **49** olur. Yeni SchoolLogo tablosu, indeksleri ve School/User FK’ları dışında mevcut tablolarda alan veya veri dönüşümü yoktur. Logo dosyaları Aiven’a gömülmez; metadata DB’de, dosyalar mevcut özel `STORAGE_DIR/school-logos` altında tutulur. Sınava özel mevcut logo kayıtları taşınmaz veya değiştirilmez. Google için model/migration/dependency yoktur; OAuth kapalı kalır.

Migration yalnız izole `127.0.0.1:55489/ks_stabilization` QA DB’de uygulandı: eski 48 checksum, 79 mevcut tablonun kayıt sayıları aynı; toplam 49 uygulanmış migration; Prisma drift yok. Bu kanıt canlı yedek/hosting testi yerine geçmez.

## Canlı bakım öncesi

1. Onaylanan commit’i kaynak kökünde alın. Paketlerin 1.7.7 olduğunu, tek yeni migration’ın bulunduğunu ve eski 48 checksum’ın beklenen zincirle eşleştiğini doğrulayın.
2. cPanel’den **API ve Web STOP** yapın; süren değerlendirme/rapor işlemlerinin bitmesini bekleyin. Genel süreç öldürmeyin. Bakım boyunca başka yayın veya yönetim işlemi yapılmaz.
3. Mevcut işletim prosedürüyle güncel Aiven yedeğini alın; ayrı boş DB’ye restore ederek doğrulayın. `STORAGE_DIR` için izinleri koruyan özel dosya yedeği alın ve ayrı dizine açıp doğrulayın. DB/storage yedekleri aynı bakım noktasına ait olmalıdır. Bu çalışma yeni canlı yedek almadı.
4. DB ve storage yedeklerinin **sır içermeyen kayıt referanslarını** hazırlayın. DATABASE_URL, CA içeriği veya parola referans alanına yazılmaz. Aiven DATABASE_URL, CA yolu/izinleri, TLS ve bağlantı limitleri değiştirilmez. Neon silinmez.
5. Özel storage kökü web public dizini dışında kalır. API Unix kullanıcısı köke ve yeni `school-logos` alt dizinine yazabilmelidir. Dizin 0700, dosya 0600 oluşturulur. Var olan storage/cache izinleri topluca değiştirilmez, dizinler temizlenmez. İlk yüklemede dizin güvenli olarak oluşturulur.

## Onaylı commit/push ve bakım sonrasında

```sh
cd /home/kurums22/github-deploy
git pull --ff-only origin main
/home/kurums22/nodevenv/web/22/bin/node -e 'for(const f of ["./package.json","./apps/web/package.json","./apps/api/package.json"])if(require(f).version!=="1.7.7")throw Error("v1.7.7 kaynak/push doğrulanmadı")'
/home/kurums22/nodevenv/api/22/bin/node scripts/prepare-v177-database.cjs
```

Son komut **bilgi verir; DB’ye bağlanmaz ve migration uygulamaz**. Aşağıdaki uygulama komutunda iki örnek referansı gerçek, restore ile doğrulanmış yedek kayıtlarıyla değiştirin. API/Web STOP ve ayrıca canlı bakım onayı olmadan çalıştırmayın:

```sh
/home/kurums22/nodevenv/api/22/bin/node scripts/prepare-v177-database.cjs --apply --restore-tested --backup-reference "DB_YEDEK_REFERANSI" --storage-backup-reference "STORAGE_YEDEK_REFERANSI"
```

Bu yordam mevcut hazırlık motorunu paylaşır; v1.7.4 komutunun varsayılan davranışı değişmez. v1.7.7 yordamı bilinen kaynak kökü, Node22, kurulu Prisma/Client 6.19.3, üç paket sürümü, 48+1 zinciri ve eski canlı checksum’ları doğrular. Ortam ile API’deki bağlantı farklıysa durur. Mevcut gizli değeri API ortamından alır; eksikse gizli giriş kullanılır. Bağlantı argv’ye, komut geçmişine veya yeni dosyaya yazılmaz. Ham Prisma hata/bağlantı çıktısı basılmaz.

Ortak yayın kilidi altında önce eski üretilmiş Prisma Client ve API şeması özel `release-backups/v177-schema-*` dizinine kopyalanıp checksum’ları doğrulanır. Ardından yalnız bekleyen migration uygulanır, API şeması kopyalanır ve **gerçek API nodevenv** üzerinde Client generate yapılır; otomatik install yoktur. Mevcut migration/Client salt okunur kapısı tekrar geçmelidir. Yordamın bildirdiği hazırlık yedeği yolunu kaydedin. Hata varsa uygulamaları açmayın; aynı komutu körlemesine tekrar çalıştırmayın. Başarısız/yarım migration kaydını `resolve` ile atlamayın; önce DB durumu incelenir. Mevcut dosya yedeği DB restore işlemi yapmaz.

Başarıdan sonra mevcut yayın:

```sh
/home/kurums22/nodevenv/api/22/bin/node -e 'require("./scripts/quick-deploy.cjs").cacheLockRecoveryReady(); console.log("Public cache recovery hazır")'
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs
```

Quick Publish migration/install/generate çalıştırmaz; **49 migration ve üretilmiş Client hazır olmadan dosya aktarmayı reddeder**. Mevcut eşleşen API/Web dosya yedeği, build, transfer, restart ve HTTP kapıları korunur. Linux `/proc`, Python3 ve `fcntl` gerekir; Passenger API ortamında Python3 PATH’te olmalıdır. Reset, seed, `db push`, `migrate dev`, `prepare-v174-database.cjs` veya ayrı elle SQL çalıştırılmaz.

## Yayından sonra

```sh
/home/kurums22/nodevenv/web/22/bin/node scripts/verify-release.cjs --api https://api.kurumsalsinav.com --web https://kurumsalsinav.com --build-dir /home/kurums22/web/.next --version 1.7.7 --commit "$(git rev-parse HEAD)" --attempts 6
/home/kurums22/nodevenv/api/22/bin/node -e '(async()=>{for(const p of ["/api/blog","/api/answer-keys?limit=30&page=1"]){const r=await fetch("https://api.kurumsalsinav.com"+p,{signal:AbortSignal.timeout(15000)});console.log(p,r.status,r.headers.get("x-public-cache"));if(r.status!==200)process.exitCode=1;await r.arrayBuffer()}})().catch(()=>{console.error("Public API kontrolü başarısız");process.exitCode=1})'
```

Yalnız doğrulama gerekiyorsa yeniden build başlatılmaz. Passenger açılmadıysa cPanel API/Web START ve tekrar doğrulama yapılır. Yetkili, üretim dışı deneme kurumu üzerinde kısa kabul:

- Güncel admin MFA ile logo yükleme/önizleme, değiştirme, iptal ve onaylı kaldırma; diğer alanlara dokunmadan bağımsız kayıt.
- Kurum kartı, kurum paneli ve yetkili öğrenci panelinde aynı logo; logosuz durumda K; mobil ve açık/koyu tema.
- Kurumlar arası logo erişimi reddi; giriş öncesi logo sorgusu yok. Görsel URL’sine token eklenmez.
- Bir renkli karne, sınava özel override/kapatma tercihi ve platform dipnot kimliği; gerçek TXT değerlendirme/rapor indirme.
- Ana sayfa özgün karne/animasyon/navigasyon, yayınevi logosu, kurum tek ekran giriş/MFA, asistan ve bir PDF aracında işlem/reset; Google düğmesi yok.

## Güvenli geri dönüş

**Olağan geri dönüş uygulama dosyalarıdır; eklemeli SchoolLogo tablosu ve dosyaları korunur.** Önceki uygulama tabloyu kullanmaz; eski alanlar/matematik değişmedi. Canlı SchoolLogo tablosu düşürülmez; `_prisma_migrations` kaydı/checksum değiştirilmez. Önceki sürümde genel kurum logosunun görünmemesi beklenir; sınava özel mevcut logo davranışı sürer.

Migration/Client hazırlığı başarılı fakat Quick Publish başlamadan başarısız olduysa API/Web STOP kalır. Bildirilen `v177-schema-*` yedeğinin `preparation.json` checksum listesini doğrulayın. İşletim sorumlusu eski API `prisma` ağacını ve **aynı API nodevenv içindeki** üretilmiş `.prisma/client` dizinini yedekteki eşleriyle, izinleri koruyarak birlikte geri koyabilir. Yol `createRequire` ile gerçek API paketinden çözülür; rastgele node_modules dizini hedeflenmez. DB’de başarıyla eklenmiş tablo korunur. Eski kaynak şemasıyla salt okunur Client/migration kapısı ve eski sürüm sağlık kabulü geçmeden START yapılmaz. Yeni Client’ın eski uygulamayla uyumlu ek model içermesi tek başına DB geri yükleme nedeni değildir.

Quick Publish dosya aktarımı yaptıysa son eşleşen API/Web yedeğini mevcut komutla geri alın:

```sh
cd /home/kurums22/github-deploy
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs rollback
```

Bu komut nodevenv/DB/storage/CA’yı geri yüklemez; dosya geri dönüşünden sonra gerçek Client/şema eşleşmesini ve eski sürüm sağlığını denetleyin. Gerekirse yukarıdaki doğrulanmış Client/şema yedeği API/Web STOP altında ayrıca kullanılır. Yeni logo dosyaları/metadata silinmez.

DB’nin gerçekten restore edilmesi gereken bir olay varsa bu ayrı, açıkça onaylanan işletim işlemidir: yedekten sonraki yazılar hesaba katılır; önce ayrı DB ve storage dizinine restore, checksum/referans doğrulaması, sonra kontrollü eşleşen geçiş yapılır. DB tek başına eski noktaya alınarak daha yeni logo dosyalarıyla karıştırılmaz. Otomatik down migration veya toplu dosya silme yoktur.

Sahipsiz `delivery.lock` güvenli kurtarma korunur. Canlı sahip, `writer.lock`, sahibi belirsiz/bozuk kilit zaman aşımı gerekçesiyle silinmez; [işletim belgesi](cpanel-operations.md) geçerlidir.
