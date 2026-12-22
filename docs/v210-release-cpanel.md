# v2.1.0 hedef çalışması — yayın ve geri dönüş hazırlığı

21 Aralık 2026. **Bu komutlar çalıştırılmadı. Paket sürümü 2.0.2; aday henüz v2.1.0 yayın kabulü almadı.** [Sonuç raporundaki](v210-release-results.md) açık teknik işler ve insan onayları giderilmeden aşağıdaki yayın adımlarına geçilmez. Commit/push/yayın/DB erişimi ayrı kullanıcı onayına bağlıdır.

## Yerel hazırlık ve korunacaklar

- 54 migration SQL dosyasının başlangıç SHA-256 değerleri eşit; Prisma şeması ve bağımlılıklar değişmedi. Yeni migration yok. `migrate`, `db push`, `seed` veya gereksiz `prisma generate` bu çalışmanın adımı değildir.
- Mevcut [v202 hosting güvenlik bloğu ve araç yetkileri](v202-cpanel-release.md), HTTPS/www yönlendirmeleri, tek canlı Next config, Passenger başlangıcı, Node 22 yolları, özel storage ve yedekler korunur. Kaynak `next.config` canlıya körlemesine kopyalanmaz.
- `/sitemap.xml` artık route handler; silinen `app/sitemap.ts` eski kaynak pakette bırakılmaz. Tam, güncel üretim derlemesi gerekir; eski `.next` ile yeni kaynak karıştırılmaz. Kesintide sitemap 503 verir.
- Canlı config mevcut `seo-routing.cjs` ve `release-headers.cjs` yardımcılarını yüklüyor mu incelenir. Yeni `/gizlilik-basvurusu` için `private, no-store` ve `noindex, nofollow`, eski özel sayfa kurallarıyla birlikte bulunmalı. Yardımcıyı yüklemeyen özelleştirilmiş config'e yalnız incelenmiş eşdeğer kural birleştirilir.
- [CGI için 410 örneği](seo-2026-12-20-cpanel.conf) doğru hosting katmanına birleştirilmelidir. cPanel, CGI'yi uygulamadan önce sunuyorsa uygulamadaki 410 yeterli olmaz. Örnek bütün `.htaccess` yerine geçirilmez.
- Yeni demo PDF yalnız üretilmiş sentetik kayıttır. `test-results`, `output`, gerçek kaynak/rapor/yedekler, `.env` ve oturumlar yayın/Git paketine alınmaz. [Dosya manifesti](v210-release-files.txt) incelenir.
- `FIRST_PARTY_ANALYTICS_APPROVED`, istemci karşılığı, GA4/GTM ve saklama/imha onay bayrakları bu çalışma tarafından açılmadı. Gerçek hesap/container ve hukuki onay olmadan açılmaz. Log ve audit imhası onay kapıları eski otomatik davranışı durdurabilir; büyüme operasyon tarafından izlenir.
- Hassas kaynakları önce tarayıcıda temizleyen yeni sürüm ile eski açık sekmeler arasında fark olabilir. API de aynı kontrolleri uygular; yayın sonrası özel akışlar güncel istemciyle sınanır. Bilinmeyen FMT için tahmine dayalı temizleme yerine doğrulanmış düzen gerekir.

## Ayrı onay sonrası komut planı

Aşağıdaki yollar önceki işletim belgelerindendir; gerçek cPanel uygulama eşlemeleri ayrıca doğrulanır. `ONAYLI_SURUM` ve `ONAYLI_COMMIT_SHA` henüz belirlenmedi. Yer tutucular gerçek kabul edilen değerlerle değiştirilmeden komutlar kullanılmaz.

```sh
cd /home/kurums22/github-deploy
git status --short
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs
```

Bu komut **yayındır**, dry-run değildir. Mevcut temiz/onaylı kaynak, bağımlılık kilidi, kaynak/hosting koruma ve API Client/DB salt okunur kabul kapılarını kullanır; build/aktarım/restart/sağlık kontrolleri yapar. İlgili yayın onayı DB kabul kapısını da açıkça kapsamalıdır. URL/parola komut argümanına veya rapora yazılmaz. Mevcut düşük kaynaklı build ayarları ve EAGAIN hata kapıları korunur; genel Node süreçleri topluca öldürülmez. Yeni runtime bağımlılığı, kurulum veya Client üretimi eklenmedi.

Ayrı onayla yayın yapıldıktan ve ilgili Passenger uygulamaları mevcut yöntemle yeniden başladıktan sonra:

```sh
cd /home/kurums22/github-deploy
/home/kurums22/nodevenv/web/22/bin/node scripts/verify-release.cjs --api https://api.kurumsalsinav.com --web https://kurumsalsinav.com --build-dir /home/kurums22/web/.next --version ONAYLI_SURUM --commit ONAYLI_COMMIT_SHA --attempts 6
python3 scripts/v202-security-check.py --web https://kurumsalsinav.com
python3 scripts/v201-postpublish-check.py --web https://kurumsalsinav.com --api https://api.kurumsalsinav.com --version ONAYLI_SURUM --commit ONAYLI_COMMIT_SHA --redirects
```

Bunlar bu oturumda canlıya karşı çalıştırılmadı. Özel sonuçların ortak proxy/CDN cache'ine girmediği, anonim araç erişiminin 401 olduğu ve dosyaların doğrudan kaynak/yedek adreslerinden alınamadığı ayrıca doğrulanır. Gerçek öğrenciyle test yapılmaz; önceden onaylı sentetik kurum kullanılır. Kurum izolasyonu, başvurular, iptal edilmiş oturum, 25'lik liste/detay, TYT kaynak seçimi ve ZIP indirmesi sınanır. Gerçek DB sorgu planı/süreleri ve hosting kaynakları salt okunur yetkiyle ayrıca ölçülür.

Kamusal kabul: eski iki HTML yolu 308; eski CGI doğru hosting katmanında 410; olmayan içerik gerçek 404; API kesintisi ilgili rotalarda 503; sitemap 200 ve geçerli/tam XML; demo/önceki 25 SEO sayfası 200; gizlilik başvurusu noindex/no-store. Search Console işlemleri için hesap yetkisi ve ayrı onay gerekir; [önceki izleme planı](seo-2026-12-20-results.md) uygulanır.

## Geri dönüş

Quick Publish mevcut özel release yedeği ve eşleşen API/Web geri dönüş günlüğünü kullanır. Otomatik rollback yapılmaz. Yedek yolu yayın çıktısından seçilir; storage/DB veya öğrenci kayıtları geri dönüş bahanesiyle silinmez. Başka bir yayının kilidi PID/işlem durumu doğrulanmadan kaldırılmaz.

```sh
cd /home/kurums22/github-deploy
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs rollback /ONAYLANMIS/OZEL/RELEASE_YEDEGI
```

Yedek yolunu tahmin etmeyin. Geri yüklenen sürüme ait health/build/commit, PDF yetkileri ve hosting koruması tekrar kontrol edilir. `.htaccess`/canlı config'in ayrıca yedeklenmiş özelleştirmeleri mevcut işletim prosedürüyle korunur.

**Gizlilik etkisi:** eski API/istemciye dönüş TC işleme, numarayla sonuç girişi veya eski saklama davranışını geri getirebilir. API/Web'i uyumsuz bırakmak veya bu davranışları sessizce yeniden açmak yerine gerektiğinde etkilenen yükleme/sonuç erişimi geçici kapalı tutulur; işletmeci güvenli geri dönüşü seçer. Bu yerel çalışmada kalıcı veriler silinmedi ve şema değişmedi; yeni minimizasyon uygulanmış dosyanın eski ham kimlik bilgisi geri üretilemez. Yedekten DB geri yükleme bu dosya rollback komutunun parçası değildir.
