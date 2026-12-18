# v2.0.2 — PDF araç güvenliği için cPanel yayın talimatı

Bu belge uygulama hazırlığıdır. **Commit, push, deploy, canlı DB bağlantısı veya hosting değişikliği yapılmadı.** Aşağıdaki canlı adımlar ancak ayrı yayın onayından sonra uygulanır. Kaynak `/home/kurums22/github-deploy`, Web ve Document Root `/home/kurums22/web`, API `/home/kurums22/api`; Node 22. Gerçek domain eşlemesini cPanel'den tekrar doğrulayın.

## 1. Onaydan önce incelenecekler

- [Sonuç raporu](v202-release-report.md) ve [dosya listesi](v202-commit-files.txt). Yalnız bu sürüm dosyalarını seçin; `git add .` kullanmayın. `test-results/`, gerçek oturumlar, öğrenci belgeleri, `.env` ve yedekler kapsam dışıdır.
- Altı dosya `public/araclar` yerine `server-assets/pdf-tools` altındadır. Eski `/araclar/...` URL'leri ve query parametreleri korunur. Route, middleware çalışmasa da dosyayı vermeden API'de gerçek oturum/yetki doğrular.
- Yeni migration, schema veya bağımlılık değişikliği yoktur. `migrate dev/reset/deploy`, `db push`, seed, geçmiş DB hazırlama betikleri çalıştırılmaz. Bu çalışma canlı DB'ye bağlanmadı. Mevcut Quick Publish'in salt okunur DB/Client kapısı değiştirilmedi; gelecekte yayın komutunun bu kapıyı çalıştırması da yayın onayının kapsamına açıkça alınmalıdır.

## 2. Hosting korumasını mevcut kurallara birleştirme

Document Root uygulama kökünü gösterdiği için yalnız Next rotası kaynak dosyaların fiziksel erişimini engellemez. [Kalıcı güvenlik bloğu](v202-web-security.conf) Web `.htaccess` dosyasına mevcut Passenger/front-controller kurallarından **önce** eklenir. Mevcut HTTPS/www yönlendirmeleri, cPanel'in Passenger blokları, startup yolu, Node yolu, CSP ve diğer kurallar aynen korunur. Dosyanın tamamını örnekle değiştirmeyin. API domain'ine uygulamayın.

Önce cPanel'de HTTPS/www'nin çalıştığını, sertifikayı ve özel yedeğe erişimi doğrulayın. Dosyaları public dışındaki kullanıcıya özel dizine yedekleyin; gerçek yedek veya kaynak kopyası Document Root altına konmaz. Örnek hazırlık komutları (ayrı yayın onayından sonra):

```sh
cd /home/kurums22/github-deploy
mkdir -m 700 /home/kurums22/v202-hosting-backup
cp -p /home/kurums22/web/.htaccess /home/kurums22/v202-hosting-backup/htaccess-before
# Kullanılan tek next.config dosyasını da cp -p ile bu özel dizine yedekleyin.
/home/kurums22/nodevenv/web/22/bin/node scripts/web-hosting-security.cjs /home/kurums22/web/.htaccess /home/kurums22/v202-hosting-backup/htaccess-candidate
diff -u /home/kurums22/web/.htaccess /home/kurums22/v202-hosting-backup/htaccess-candidate
```

`diff` farkta 1 döndürür. Aday üreticisi yalnız dosya hazırlar; canlıya kurmaz. Yeni bloğu inceleyip mevcut `.htaccess` dosyasına birleştirin, **orijinal izinlerini/sahibini koruyun**. Bu dosyada ortam değişkeni varsa içeriğini rapora veya Git'e koymayın. Aynı isimli yedek dizini varsa üzerine yazmayın; yeni özel dizin seçin.

Blok dotfile, kaynak, `public/` önekli alternatif erişim, `.next` içeriğinin doğrudan adresi, sunucuya özel PDF dizini ve yedek/arşiv dosyalarını reddeder; dizin listelemeyi/MultiViews'ı kapatır. `/_next/static`, `/vendor/`, `/araclar/` yardımcı dosyaları, `/robots.txt`, `/sitemap.xml` ve ACME/cPanel HTTP DCV challenge yolları korunur. OCR'nin `vendor/ocr/*.traineddata.gz` dosyaları engellenmez. LiteSpeed araç yanıtları için sayfa önbelleğini kapatır. Altı korumalı dosyadan fiziksel kopya yanlışlıkla yeniden gelirse çerez istisnası olmadan **403** verir.

`Options`/rewrite yetkisi hosting tarafından yasaklanmışsa 500 oluşabilir; böyle bir durumda yalnız yeni eklemeyi yedekten geri alın, sağlayıcıya ilgili direktifleri doğrulatın ve **yayını durdurun**. Passenger/HTTPS ayarlarını deneme amacıyla değiştirmeyin. Bu ortamda gerçek LiteSpeed/Passenger yoktur; hosting sözdizimi ve gerçek alias/cache davranışı canlı kabulün zorunlu adımıdır. [cPanel DCV istisnası](https://support.cpanel.net/hc/en-us/articles/360052772894-How-to-prevent-AutoSSL-from-following-redirects-in-Apache-includes), [Apache rewrite belgesi](https://httpd.apache.org/docs/2.4/mod/mod_rewrite.html), [LiteSpeed cache kontrolü](https://docs.litespeedtech.com/lscache/devguide/controls/).

Geçerli HTTPS URL'lerinde ana sayfa ve bilinen bir `/_next/static` JS/CSS, `/araclar/tool-theme.js`, `/vendor/pdfjs/pdf.min.mjs`, `/vendor/ocr/tur.traineddata.gz`, robots ve sitemap GET'lerinin çalıştığını doğrulayın. HTTP ve www yönlendirmesinde yol/query korunmalı, döngü olmamalı. Eski statik PDF dosyaları nedeniyle v2.0.1 araçlarının bu aşamada 403 vermesi güvenli geçici durumdur.

## 3. Onaylı uygulama yayını

Yalnız onaylı commit temiz `main` üzerinde sunucuya alındıktan sonra:

```sh
cd /home/kurums22/github-deploy
git status --short
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs
```

Quick Publish artık:

1. Web Document Root'taki v202 güvenlik bloğunu zorunlu kontrol eder. Mevcut `.htaccess` ve tek Next config'in tüm içeriğinin SHA-256 değerini alır; aktarım/yeniden başlatma sırasında değişirse durur. Mevcut HTTPS ve kaynak koruması yayın tarafından yazılmaz/silinmez.
2. Altı sunucu dosyasının varlığını ve `public` ağacında eski/yeniden adlandırılmış kopya olmadığını denetler. Normal build/predev de aynı kontrolü yapar.
3. Yalnız altı bilinen dosyanın `public/araclar/`, eski kök `araclar/` ve `public/` kopyalarını, `.gz`/`.br` sürümleriyle birlikte hedef kontrolünden geçirir. Dosya ve üst dizin symlink ise aktarım başlamaz. Bilinmeyen kullanıcı dosyaları topluca silinmez.
4. Bu eski dosyaların hash/izin/içeriğini API/Web ile aynı özel release yedeğine kaydeder, ardından eski kopyaları kaldırır ve yeni dosyaları aktarır. Yeni `server-assets` dizini yayın kapsamındadır.
5. Mevcut canlı Next config, cPanel startup, runtime değişkenleri, nodevenv ve storage korunur. Kaynak `next.config.ts` içindeki ek tracing ayarı standalone paketleme içindir; cPanel'in normal Next çalışması için config'i körlemesine değiştirmek gerekmez.

Mevcut `quick-publish.cjs`, install/generate/migration yapmaz. İlgili API/Web uygulamalarını yalnız cPanel'den veya mevcut Passenger restart yöntemiyle yeniden başlatın; genel Node kill komutu kullanmayın. Hosting/CDN'de daha önce HTTP 200 ile önbelleğe alınmış **altı araç URL'sini** ve varsa `.gz/.br` karşılıklarını sağlayıcının yöntemiyle temizleyin; öğrenci/storage verisini veya bütün sunucuyu temizlemeyin. Önceden indirilmiş tarayıcı dosyasını sunucudan geri almak mümkün değildir; mevcut araç işlem yetkileri API üzerinden yeniden kontrol edilir.

## 4. Yayın kabulü

```sh
cd /home/kurums22/github-deploy
python3 scripts/v202-security-check.py --web https://kurumsalsinav.com
/home/kurums22/nodevenv/web/22/bin/node scripts/verify-release.cjs --api https://api.kurumsalsinav.com --web https://kurumsalsinav.com --build-dir /home/kurums22/web/.next --version 2.0.2 --commit ONAYLI_COMMIT_SHA --attempts 6
python3 scripts/v201-postpublish-check.py --web https://kurumsalsinav.com --api https://api.kurumsalsinav.com --version 2.0.2 --commit ONAYLI_COMMIT_SHA --redirects
```

`ONAYLI_COMMIT_SHA` henüz oluşturulmadı. Son iki komut mevcut health uçlarını okur; bu oturumda çalıştırılmadılar. Yeni güvenlik betiği yalnız sınırlı anonim/sahte çerez GET'leri yapar, gerçek token istemez, yanıt gövdelerini kaydetmez. Bütün sitemap URL'lerini dolaşmaz. Altı asıl URL anonim/sahte account/portal için **401 + no-store**, alternatif kaynak/yedek yolları **403/404** vermelidir; 200 veya yönlendirmeyle korumalı içeriğe geçiş başarısızlıktır.

Eksik yolda 404 tek başına hosting korumasını ispatlamaz. Blok kurulduktan sonra Document Root'a yalnız `KS_V202_PUBLIC_PROBE_ONLY` içeren zararsız `.ks-v202-probe` dosyası oluşturup gerçek GET ile 403 doğrulayın, sonra canary'yi kaldırın. Gerçek `.env` veya yedek içeriği indirmeyin. `server-assets/pdf-tools/pdf-tools.html` artık var olan bir dosya olduğu için onun doğrudan yolunun 403 vermesi de zorunludur.

Gizli pencerede anonim, rastgele sahte çerez, gerçekten süresi dolmuş ve araç izni kapatılmış test hesaplarıyla kontrol edin. Meşru kurum paneli ve öğrenci portalında araç kataloğunu, PDF yükleme, önizleme, indirme ve yeniden başlamayı deneyin. Özellikle sayfa editörü ve metin editörünün JS istekleri de yetkilendirilmiş 200 dönmelidir. İptal edilmiş hesabın sonraki isteği reddedilmelidir. **Canlı API'yi durdurarak veya DB'yi bozarak test yapmayın**; API erişimsizliği yerel izole ortamda sınanır.

Aynı v2.0.2 kapsamındaki görsel ek için başarılı çıkıştan sonra ana sayfada sağ üst toast'ı kontrol edin: kompakt yeşil onay ikonu, navbarı kaydırmadan fixed konum, yaklaşık 3,7 saniyede yumuşak kapanma. 320/390 px ve masaüstünde açık/koyu temaları, normal ana sayfa ziyaretinde yanlış bildirim oluşmamasını ve yeniden girişi kontrol edin. Başarısız çıkışta başarı bildirimi görünmemelidir.

## 5. Geri dönüş

```sh
cd /home/kurums22/github-deploy
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs rollback
```

Silinen eski PDF kopyaları da aynı journal'dan orijinal izin/hash ile döner; mevcut format 1 yedekleriyle uyumluluk korunur. Uygulama rollback'i **v202 hosting güvenlik bloğunu veya HTTPS kurallarını geri almaz**. Eski statik araç dosyaları geri gelse bile fiziksel erişim 403 kalmalıdır. Eski sürümde PDF araçları geçici olarak kullanılamayabilir; açığı tekrar açan istisna eklemeyin. Uygulama sağlığını ve anonim retleri tekrar doğrulayın. Yalnız hosting bloğunun kendisi hatalıysa kontrollü özel yedeği inceleyerek düzeltin; eski, korumasız `.htaccess` dosyasını araçları açmak için geri koymayın. DB/storage geri yükleme veya öğrenci verisi silme bu sürümün işlemi değildir.
