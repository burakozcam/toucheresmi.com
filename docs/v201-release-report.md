# v2.0.1 — Ara sürüm yayın hazırlığı

18 Aralık 2026. Kullanıcının onayladığı 1, 2 ve 8–12. aşamalar, karne geliştirmelerini beklemeden ayrı ara sürüm adayı olarak hazırlanır. Bu belge yayın izni değildir. **Henüz commit, push, canlı yayın, migration, DNS veya Search Console işlemi yapılmadı; onay bekleniyor.**

Kapsam: lise/YKS toplu yükleme ve yayınevi eşleştirme, açık yayın yönetimi, sınırlı anonim tanılama; marka/teknik SEO, özgün rehberler, sitemap/canonical/noindex/404–503 ve iç bağlantılar. Önceki yerel kabul kullanıcı tarafından onaylandı. Gerçek 18/32 canlı olayının birebir nedenselliği hâlâ kanıtlanmış değildir.

## Son kabul

Son sonuçlar bu hazırlıkta yeniden doğrulandı ve aşağıdaki kanıt kaydıyla sonuçlandırıldı. Kanıt dizini ignored `test-results/v201/`.

- `npm test`: **680/680**, başarısız/atlanan/iptal/todo 0; **76,9 sn**, Node 22.23.5.
- API/Web TypeScript ve **v2.0.1 API/Web production build** geçti. Mevcut autoprefixer uyarısı sürer.
- Yerel Prisma Client üretimi başarıyla yapıldı. Bu işlem test ortamı sözleşmesiyle çalıştı; canlıya bağlanılmadı.
- Kökteki/API/Web paket sürümleri ve lockfile'ın yalnız proje sürüm alanları **2.0.1**; statik giriş sürüm etiketi de 2.0.1. Bağımlılık grafiği değişmedi.
- Kaynak Prisma şeması ve 54 migration `190b565` ile aynı. İzole PostgreSQL'de de **54/54** uygulanmış, tamamlanmış migration checksum'u kaynakla eşleşti. Bu ara sürümde izole veya canlı DB'ye yeni migration uygulanmadı.
- **Yeni migration gerekmiyor.** Canlının kullanıcı tarafından bildirilmiş v2.0.0/54 migration durumu, yayın öncesi salt okunur kapıyla tekrar denetlenmeli. Yerel doğrulama canlı veri bütünlüğünün yeniden test edildiği anlamına gelmez.
- 116 korunan dosya için kabul edilmiş SHA-256 değerleri `docs/v201-preserved-files.json` içinde; eski CSS, yıldız/SharedSky, marka/kilit/sayaç, temel motorlar, ilk iki aşamanın kodu ve 54 migration korunur.
- v2.0.1 derlemesinde **44/44** salt okunur yayın sonrası kontrolü localhost'ta geçti: health/release 2.0.1, public canonical/schema, sitemap/robots, gerçek 404, özel noindex ve PDF araç 401. 503 ayrıca yalnız yerel test API'si kapalıyken **503 + Retry-After 15** olarak doğrulandı. Kenar HTTP/www kurulumu bu yerel komutla canlıda test edilmiş sayılmaz.

## Önerilen commit kapsamı ve mahremiyet

İncelenecek tam dosya listesi: [`v201-commit-files.txt`](v201-commit-files.txt). Toplam **81 dosya**, **0 liste dışı bekleyen dosya**; bu bir **önerilen kapsamdır**; dosyalar stage edilmedi, Git index boş tutulur. `scripts/v201-release-audit.cjs` bu listeyi, sürümleri, migration/koruma SHA'larını ve gizli dosya/artefakt dışlamalarını kontrol eder. Son dosya SHA listesi yalnız ignored `test-results/v201/release-audit.json` içindedir.

`outputs/` dizini kullanıcı dosyaları korunarak `.gitignore` içine alındı; hiçbir Excel/PDF/çıktı bu ara sürümün önerilen commit listesine alınmadı. `test-results/`, gerçek test oturumları ve `auth.json`, `.env`, özel kaynaklar, storage ve paket/derleme klasörleri de listede yoktur. Kaynak kodundaki sentetik localhost kimlik bilgileri ve token üreten/test eden kod, gerçek oturum token'ı değildir.

Kontrol; gerçek JWT biçimi, özel anahtar, yerel olmayan literal PostgreSQL bağlantısı, TCKN checksum adayları, yasak dosya yolları ve liste dışı bekleyen değişiklikleri inceler. Ham öğrenci kaynakları veya kişisel veri getiren bir dosya eklenmedi. Bu sınırlı desen denetimi bütün olası kişisel veri türleri için matematiksel ispat değildir; dosya kapsamı ayrıca gözden geçirilmiştir. Eşleşme veya kapsam dışı dosya varsa audit başarısız olur; körlemesine toplu stage yapılmaz.

## Yayın ve Search Console talimatı

Tam komutlar: [`v201-cpanel-release.md`](v201-cpanel-release.md).

Önemli kapılar:

1. Quick Publish canlı `next.config.*` dosyasını korur. Yeni SEO `redirects`, özel header ve metadata ayarları mevcut hosting kurallarını silmeden **önce** birleştirilmeli. Mevcut Passenger/Document Root/CSP ayarları körlemesine değiştirilmez.
2. HTTP/HTTPS/www için cPanel TLS/proxy topolojisi doğrulanıp yalnız Web domain'ine uygun kural seçilir. [Örnek `.htaccess` ek bloğu](v210-seo-cpanel-https.conf) kurulmadı; dosyanın tamamının yerine geçmez ve ACME yollarını atlar. Config ve `.htaccess` ayrı özel yedeklenir; Quick rollback bunları geri almış sayılmaz.
3. DB/Client salt okunur kapısı zorunludur. Mevcut Client doğruysa yeniden generate gereksizdir; gerekirse gerçek **API nodevenv** içindeki CLI, **API kökü altındaki şema** ile çalıştırılır. Repo/Web üzerinde generate doğru API Client'ı üretmiş sayılmaz. Bu sürüm için migrate/seed/reset komutu yoktur.
4. Onaylı yeni commit oluşunca API/Web version+commit+JS/CSS ve salt okunur SEO checker çalıştırılır. v2.0.1 commit'i henüz olmadığı için yerel adayda yeni commit eşleşmesi doğrulandı iddiası yoktur.
5. Üretimde 503 elde etmek için API kapatma/havuz doldurma yapılmaz. İzole 503 probe komutu localhost dışında çalışmayı reddeder.
6. Search Console mülk seçimi/sahiplik, sitemap gönderimi, örnek URL Inspection ve arama performansı izleme adımları hesap sahibine sırayla verildi. Gerçek token/DNS/hesap işlemi yapılmadı; Google sıralama artışı iddia edilmiyor.

## Ara sürüm dışında kalan v2.1.0 işleri

Aşama 3–7 ve 13–15 [ilerleme kaydında](v210-progress.md) korunur: YKS PDF/karne ve birleşik rapor, kurum/sınıf/toplu raporlar, FMT/TYT kaynak seçimi iyileştirmeleri, giriş/çıkış güvenlik düzeltmesi, kapsamlı performans/tasarım ve v2.1.0 son teslimi. Bu ara sürüm bu özellikleri sunmaz ve iptal etmez. Aşama 15'in yalnız bu ara sürüm yayın hazırlığı bölümü yapıldı; bütün v2.1.0 kabulü tamamlanmış sayılmaz.

## Onay durumu

**v2.0.1 yerel yayın adayı hazırlanmıştır; commit/push/yayın için kullanıcı onayı beklenir.** Yayın öncesi canlı topoloji/config ve DB/Client kapıları atlanmaz. Gerçek öğrenci veya kurum kayıtları üzerinde test, veri silme veya hosting değişikliği yapılmadı.


## Nihai denetim kaydı

`release-audit.json`: 81 önerilen dosya, 0 staged dosya, 54 migration, 0 yeni migration; şema ve bağımlılık grafiği aynı, 116 korunan dosya eşleşti. JWT/özel anahtar bulgusu ve TCKN checksum adayı 0; outputs/test oturumları kapsam dışı, liste dışı değişiklik 0. Salt okunur audit'in ilk denemesi sandbox'ta Git alt süreci EPERM aldığı için tamamlanamadı; aynı denetim yalnız okuma yetkileriyle yeniden çalıştırıldı ve geçti. Bu bir güvenlik reddi veya atlanan kontrol değildir.

`tests.log` 680/680; `api-types.log`, `web-types.log`, `prisma-generate.log`, `api-build.log`, `web-build.log`, `migrations.json`, `postpublish-local.json`, `postpublish-503.json`, `artifact-verification.log` yalnız ignored `test-results/v201/` altındadır. Yerel doğrulayıcının standart mesajındaki “canlı yayın doğrulandı” ifadesi bu çalışmada sadece **localhost adayı** için kullanıldı; üretim kontrolü yapılmadı. Yeni commit henüz yoktur.

Search Console hesabında yapacağınız sıra: (1) mevcut Domain property'yi seçin veya TXT ile doğrulayın; (2) tercih ettiyseniz URL-prefix HTML token'ını yalnız Web build değişkenine koyun; (3) onaylı yayın sonrası `sitemap.xml` gönderin; (4) temsili gerçek halka açık URL'leri URL Inspection ve canonical karşılaştırmasıyla inceleyin; (5) indeksleme/CWV ve eşit dönemli Türkiye marka sorgusu performansını izleyin. Adımların uygulanabilir komut ve ayrıntıları cPanel belgesinin 7. bölümündedir. Bu işlemlerin hiçbiri kullanıcı adına yapılmadı.
