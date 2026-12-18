# v2.0.1 — Onay sonrası cPanel yayın ve kabul talimatı

Bu belge **hazırlıktır**; henüz çalıştırılmadı. Commit, push, yayın, canlı DB, DNS veya `.htaccess` değişikliği için mevcut onay yok. Aşağıdaki adımlar yalnız kullanıcı ara sürüm yayınını ayrıca onayladıktan sonra uygulanır. Kaynak `/home/kurums22/github-deploy`, API `/home/kurums22/api`, Web `/home/kurums22/web`; cPanel/Passenger Node 22. Gerçek Document Root bu uygulama köklerinden farklı olabilir; cPanel Domains ekranından okunmalıdır.

## 1. Ön kontrol ve yedek

- Onaylanmış commit'in yalnız `docs/v201-commit-files.txt` kapsamını içerdiğini inceleyin. `git add .` kullanmayın. `outputs/`, `test-results/`, kaynak öğrenci dosyaları ve gerçek oturumlar kapsam dışıdır. Onaydan önce stage/commit/push yapılmadı.
- Mevcut sürüm/commit ve kaynak dalını kaydedin; terminale ortam değişkenlerinin tamamını veya bağlantı dizelerini yazdırmayın. Mevcut uygulama/storage/DB yedeği ve geri dönüş erişiminizi doğrulayın. **Yeni migration yoktur; canlı DB'ye geliştirme testi veya bakım betiği uygulanmaz.**
- cPanel'de API ve Web çalışma kökü, Node sürümü ve domain Document Root'unu doğrulayın. Mevcut `next.config.*` ve Document Root `.htaccess` dosyasını özel, web dışında bir yedek dizinine alın. Dosya izinlerini koruyun; yedekleri public/Git altına koymayın. `.htaccess` içinde Passenger bloklarını, `PassengerAppRoot`, `PassengerNodejs`, startup dosyasını ve mevcut güvenlik/statik dosya kurallarını değiştirmeyin.
- SSL sertifikasının hem `kurumsalsinav.com` hem `www.kurumsalsinav.com` için geçerli olduğunu doğrulayın. DNS bu host'ları doğru Web uygulamasına götürmeli. API host'u ayrı kalır.

## 2. Mevcut Next yapılandırmasına SEO eklerini birleştirme

**Kritik:** `quick-publish.cjs`, canlı `next.config.*` dosyasını koruyup geçici build'e taşır. Yalnız kaynak dosyasının değişmiş olması yeni SEO ayarlarını otomatik yayınlamaz. Kaynak config'i körlemesine canlı dosyanın üzerine kopyalamayın.

Önce salt okunur karşılaştırın (gerçek canlı dosya uzantısını seçin):

```sh
cd /home/kurums22/github-deploy
git status --short
diff -u /home/kurums22/web/next.config.ts apps/web/next.config.ts
```

Fark döndürmesi diff için normaldir. Manuel birleşimde mevcut CSP, özel header'lar, `rewrites`, image/asset seçenekleri, Passenger başlangıcı ve hosting ayarları korunmalıdır. Adaydaki yalnız şu SEO ekleri taşınır:

- Kaynaktaki `apps/web/scripts/seo-routing.cjs` dizisindeki www ve açık forwarded-http → HTTPS/www'siz kalıcı 308 kuralları. Var olan `redirects()` fonksiyonunun kuralları silinmeden aynı fonksiyonda birleştirilir; ikinci bir aynı adlı fonksiyon eklenmez. Script geçici build ve canlı Web'in `scripts/` klasörüne mevcut Quick Publish planıyla taşınır.
- `headers()` içindeki özel sayfa listesine `/pdf-paylasim/:path*`, `/uye-ol`, `/release-candidate` eklenir; mevcut giriş/panel/sonuç/paylaşım kuralları korunur. Değerler `Cache-Control: private, no-store`, `X-Robots-Tag: noindex, nofollow`. E-posta tercihlerinin mevcut header'ları korunur.
- Adaydaki `htmlLimitedBots: /.*/` metadata'yı HTML'den önce çözer. Mevcut `experimental` ve diğer alanlar korunur.

Aday public SEO middleware'i ve kaynak `app/robots.ts`, diğer kaynaklarla birlikte derlenir. Eski PDF araç yetki bloğu korunmuştur; bütün middleware dosyasını ayrı bir eski hosting kopyasıyla değiştirmeyin. Birleşim yapılamıyor veya hangi dosyanın kullanıldığı belirsizse yayın yapılmaz; yedeğe dönülür ve fark netleştirilir. **Bu canlı birleşim burada yapılmadı veya hosting üzerinde test edilmiş sayılmadı.**

## 3. HTTP / HTTPS / www: tek ve güvenilir yönlendirme katmanı

cPanel Domains ekranı sağlayıcı izin veriyorsa Force HTTPS Redirect sunabilir. Geçerli SSL olmadan etkinleştirmeyin. Kullanılabilirlik ve domain ilişkileri sağlayıcıya bağlıdır. [cPanel Domains belgesi](https://docs.cpanel.net/cpanel/domains/domains/).

- Önce hosting'in TLS'yi nerede sonlandırdığını ve Apache/LiteSpeed'e gelen `HTTPS` / güvenilir proxy `X-Forwarded-Proto` bilgisini sağlayıcıyla doğrulayın. Sadece header adına bakıp güvenlik veya proxy güveni açmayın. Cloud/proxy katmanında HTTP→HTTPS zaten yapılıyorsa ikinci çelişkili kural eklemeyin.
- Tercih edilen cPanel HTTPS özelliği mevcut topolojide doğrulanmışsa onu kullanın. www → www'siz kuralı uygulamadaki kalıcı yönlendirmeyle tamamlanabilir. Bu seçenek yoksa yedeklenmiş **Web Document Root** `.htaccess` dosyasına [incelenebilir örnek](v210-seo-cpanel-https.conf) mevcut Passenger/front-controller kurallarından önce birleştirilebilir. Bu örnek API domain'ine uygulanmaz ve ACME challenge'larını atlar. Dosyanın tamamı bu örnekle değiştirilmez.
- `%{HTTPS}` ile proxy başlığı çelişiyorsa kuralı uygulamayın; sağlayıcı doğru koşulu belirtmeli. Yanlış topoloji yönlendirme döngüsüne yol açabilir. Aynı değişiklikte document root, SSL sağlayıcısı, Passenger app eşlemesi veya DB ayarlarını değiştirmeyin.
- Önce normal `/` ve query string içeren `/cevap-anahtarlari?ks_release_probe=201` ile kontrol edin. Kalıcı hedef `https://kurumsalsinav.com/...` olmalı; döngü olmamalı, yol/query korunmalı. Yedek `.htaccess` ve config geri dönüşü erişilebilir tutulur. Tarayıcı 308 önbelleği nedeniyle ilk kontrol curl ile yapılır.

Örnek kurallar salt okunur hazırlıktır; gerçek Apache/LiteSpeed yapılandırmasında bu oturumda çalıştırılmadı. Apache kural ve query string davranışı için [resmî mod_rewrite belgesi](https://httpd.apache.org/docs/2.4/mod/mod_rewrite.html#rewriterule).

## 4. Migration ve Prisma Client

**v2.0.0 / 190b565 üzerine yeni migration yok.** Şema ve mevcut 54 SQL dosyası aynıdır. `migrate dev`, `migrate reset`, `db push`, seed, truncate veya geçmiş hazırlama betikleri çalıştırılmaz. Özellikle `prepare-v174-database.cjs --apply` bu ara sürümün komutu değildir.

Önce mevcut gerçek API Client'ını salt okunur kontrol edin:

```sh
/home/kurums22/nodevenv/api/22/bin/node /home/kurums22/github-deploy/scripts/quick-deploy-db-check.cjs --api-root /home/kurums22/api --schema /home/kurums22/github-deploy/apps/api/prisma/schema.prisma
```

Bu kontrol `DATABASE_URL` terminal ortamında varsa onu kullanır. cPanel uygulama değişkenleri normal terminale otomatik gelmeyebilir. Bağlantıyı komut argümanına, shell geçmişine, rapora veya yeni `.env` dosyasına yazmayın. Gerekiyorsa **Bash** terminalinde görünmeyen giriş kullanılır:

```bash
set +x
read -r -s -p 'DATABASE_URL (gizli): ' DATABASE_URL
export DATABASE_URL
```

Doğru 54 checksum ve mevcut Client doğrulanıyorsa tekrar generate gerekmez. Gerekirse yalnız API uygulaması durmuşken, yedek alınmış mevcut API `prisma/schema.prisma` dosyasını aday şemayla karşılaştırıp **API kökü altında** hazırlayın ve gerçek API nodevenv'deki CLI ile üretin:

```sh
cd /home/kurums22/api
# Önce prisma/schema.prisma ve üretilmiş Client'ın özel yedeği alınır.
mkdir -p prisma
cp /home/kurums22/github-deploy/apps/api/prisma/schema.prisma /home/kurums22/api/prisma/schema.prisma
/home/kurums22/nodevenv/api/22/bin/node /home/kurums22/api/node_modules/prisma/build/index.js generate --schema /home/kurums22/api/prisma/schema.prisma
/home/kurums22/nodevenv/api/22/bin/node /home/kurums22/github-deploy/scripts/quick-deploy-db-check.cjs --api-root /home/kurums22/api --schema /home/kurums22/github-deploy/apps/api/prisma/schema.prisma
```

`/home/kurums22/api/node_modules` bağlantısının gerçek **API nodevenv** alanına gittiği doğrulanmadan üretmeyin. Repo veya Web node_modules altında generate, API'nin çalışma zamanı Client'ını güncellemiş sayılmaz. Bu adım SQL migration uygulamaz. Client/gate hatasında uygulamayı başlatmayın; önceki dosya/Client yedeğine dönün. Ortam işi bitince `unset DATABASE_URL`.

## 5. Onaylı uygulama yayını ve geri dönüş

Bu bölümün komutları da henüz çalıştırılmadı. Onaylı commit sunucuya alınıp temizlik/sürüm doğrulaması yapıldıktan, config birleşimi ve DB/Client kapısı geçtikten sonra bilinen Quick Publish kullanılır. Uygulamaları durdurma/başlatma gerekiyorsa cPanel'den yalnız ilgili API/Web uygulamaları seçilir; genel Node kill komutu kullanılmaz.

```sh
cd /home/kurums22/github-deploy
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs
```

Bu komut install/generate/migration yapmaz; staging build ve eşlenik uygulama dosyası yedeği/denetimi vardır. Mevcut runtime değişkenleri, storage ve nodevenv korunur. Kaynak ve canlı Next config'i farklı bırakılırsa SEO kabulünün tamamı yayımlanmış sayılmaz. Yayın sonrası aşağıdaki kontroller başarısızsa eski uygulama yedeğine dönülür:

```sh
cd /home/kurums22/github-deploy
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs rollback
```

Quick rollback mevcut next.config ve `.htaccess` dosyalarını geri almış sayılmaz; bu iki manuel birleşim için ayrıca aldığınız özel yedeği geri koyun. DB/storage restore veya kullanıcı verisi silme yapılmaz. Eski API/Web sürümünü health/release ile doğrulayın.

## 6. Yayın sonrası salt okunur doğrulama komutları

Onaylı yayının tam commit SHA'sını `ONAYLI_COMMIT_SHA` yerine koyun. Bu oturumda v2.0.1 commit'i oluşturulmadı.

```sh
cd /home/kurums22/github-deploy
/home/kurums22/nodevenv/web/22/bin/node scripts/verify-release.cjs --api https://api.kurumsalsinav.com --web https://kurumsalsinav.com --build-dir /home/kurums22/web/.next --version 2.0.1 --commit ONAYLI_COMMIT_SHA --attempts 6
python3 scripts/v201-postpublish-check.py --web https://kurumsalsinav.com --api https://api.kurumsalsinav.com --version 2.0.1 --commit ONAYLI_COMMIT_SHA --redirects
```

İlk komut API/Web sürüm/commit, DB sağlığı ve üretilmiş JS/CSS hash'lerini doğrular. İkincisi sırayla ve sınırlı sayıda anonim GET yapar: sitemap XML/origin/özel yol dışlama, robots, homepage Organization/WebSite JSON-LD, örnek gerçek anahtarın LearningResource verisi, canonical, özel kabuk meta+HTTP noindex, gerçek olmayan detay/sayfaların 404'ü, PDF araç 401 ve HTTP/www yönlendirmeleri. Bütün sitemap URL'lerine üretimde kontrolsüz paralel tarama yapmaz. Yerelde 242 URL'nin tamamı önceki SEO kabulünde sınandı.

Tek tek inceleme için HEAD yerine normal GET'in header'larını okuyun:

```sh
curl --silent --show-error --dump-header - --output /dev/null 'http://kurumsalsinav.com/cevap-anahtarlari?ks_release_probe=201'
curl --silent --show-error --dump-header - --output /dev/null 'https://www.kurumsalsinav.com/cevap-anahtarlari?ks_release_probe=201'
curl --silent --show-error --fail 'https://kurumsalsinav.com/sitemap.xml'
curl --silent --show-error --fail 'https://kurumsalsinav.com/robots.txt'
curl --silent --show-error --dump-header - --output /dev/null 'https://kurumsalsinav.com/blog/v201-nonexistent-probe'
curl --silent --show-error --dump-header - --output /dev/null 'https://kurumsalsinav.com/pdf-paylasim/v201-public-probe'
```

JSON checker robots/noindex ve canonical/JSON-LD'yi HTML parser ile okur; `grep` ile görünen birkaç sözcüğü tam şema doğrulaması kabul etmez. Google Rich Results Test'in kamuya açık yayımlanmış URL kontrolü ayrıca yapılır; zengin sonuç garantisi yoktur.

**503 için canlı API'yi kapatmayın, havuzu doldurmayın veya üretimde hata enjekte etmeyin.** Yalıtılmış Web'in yalnız test API'si kapalıyken aşağıdaki komut 503 + Retry-After 15 doğrular; localhost dışındaki outage-probe adresini betik reddeder:

```sh
python3 scripts/v201-postpublish-check.py --web http://127.0.0.1:3190 --api http://127.0.0.1:4191 --version 2.0.1 --local-outage-probe
```

Normal üretim kontrolünün 503 adımı “induced edilmedi” olarak raporlanır. Gerçek bir kesintide GET header'ları, UTC zaman ve X-Request-Id alınabilir; kullanıcı dosyası, SQL veya kimlik verisi loga eklenmez. API sağlık uç noktası hazır değilse kendi 503 yanıtını da verir. Yerel kabul üretimde kesinti yaratmak için gerekçe değildir.

## 7. Search Console: hesap sahibinin sırası

1. Mevcut doğrulanmış `kurumsalsinav.com` Domain property varsa onu seçin; tekrar TXT kaydı oluşturmanız gerekmez. Yoksa kendi Google hesabınızdan Domain property ekleyip Google'ın verdiği TXT değerini DNS'te doğrulayın. Bu oturumda DNS/hesap işlemi yapılmadı.
2. URL-prefix yöntemi seçiyorsanız `https://kurumsalsinav.com/` mülkünü kullanın. Gerçek token `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` Web build değişkenidir; token'ı Git'e veya bu rapora koymayın. HTML token yöntemi seçilirse token'la yeniden onaylı build gerekir. Domain TXT doğrulaması için bu değişken şart değildir.
3. Yayın sonrası sürüm/HTTPS/noindex kontrolleri temizken sitemap alanına `sitemap.xml` gönderin. İlk rapordaki URL sayısını ve gönderim zamanını kaydedin; yeniden tarama tamamlanmadan indeks artışı iddia etmeyin.
4. URL Inspection ile ana sayfa, yeni beş rehberden temsilci URL, Hakkımızda, bir gerçek yayınevi ve gerçek LGS/YKS anahtarını inceleyin. Canlı test ile indekslenen sürümü ayırın; belirtilen/Google seçimi canonical'ı karşılaştırın. Sadece halka açık gerçek içerikler için gerektiğinde indeks talebi verin; öğrenci sonucu/paylaşım linki göndermeyin.
5. Sayfa indeksleme, sitemap, manuel işlem/güvenlik ve varsa Core Web Vitals raporlarını izleyin. Rich Results Test ile kamuya açık structured data'yı değerlendirin. WebSite/Organization veya Breadcrumb eklemek görüntülenme garantisi değildir.
6. Yayın tarihini not edin. Türkiye ve cihaz türü filtreleriyle `kurumsal sınav`, bitişik marka ve marka+cevap anahtarı/değerlendirme sorgularında eşit dönemlerin gösterim/tıklama/CTR/ortalama pozisyonunu karşılaştırın. Yetersiz veri ve mevsimselliği belirtin; yerel LCP ölçümünü Google sıralama kazanımı diye sunmayın.

[Google sahiplik doğrulama](https://support.google.com/webmasters/answer/9008080). Gerçek token, mülk, Search Console verisi veya gönderim sonucu bu çalışma sırasında alınmadı.
