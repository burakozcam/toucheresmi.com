# v2.0.2 — PDF araçları yetkilendirme güvenlik düzeltmesi

18 Aralık 2026. Yerel sürüm adayıdır; **commit, push, deploy, canlı DB bağlantısı veya canlı `.htaccess` değişikliği yapılmadı**. [cPanel yayın/kabul/geri dönüş talimatı](v202-cpanel-release.md), [dosya listesi](v202-commit-files.txt).

## Açık ve kalıcı çözüm

v2.0.1'de middleware gerçek API yetkisini denetliyordu; ancak altı HTML/JS dosyası `public/araclar` altında kaldığından CloudLinux Passenger/LiteSpeed statik sunumu bu denetimi atlayabiliyordu. Dosyalar `apps/web/server-assets/pdf-tools` altına **içerikleri byte düzeyinde değiştirilmeden** taşındı. Aynı `/araclar/[asset]` adreslerindeki Node Route Handler her GET/HEAD isteğini dosyayı okumadan önce API'de doğrular. Query parametreleri korunur; `tool=merge` parametresi editörün `edit`/`text-edit` zorunluluğunu değiştiremez. Dosya seçimi tam allowlist'tir; kullanıcı girdisiyle keyfi dosya okunmaz. [Next Route Handler belgeleri](https://nextjs.org/docs/app/api-reference/file-conventions/route).

`ks-tool-session` ve `ks-tool-kind` korunur. Kurum/hesap `/api/tools/authorize`, öğrenci portalı `/api/student-portal/tools/authorize` üzerinden mevcut gerçek oturum/yetki mantığını kullanır. API kaynak kodu değiştirilmedi. Çerez varlığı yetki değildir; her istekte gerçek doğrulama zorunludur. Pozitif yetki önbelleği yoktur. Süresi dolan/iptal edilen oturum sonraki istekte reddedilir. Eksik/sahte oturum 401, yetkisizlik 403; API erişimsizliği, 5xx, yönlendirme veya bozuk/boş yetki yanıtı 503 ile içerik verilmeden kapanır. Yanıtlar `private, no-store`, `Vary: Cookie`, `noindex` ve `nosniff` taşır. `/api/tool-session` aynı doğrulama yardımcısını kullanır; POST/DELETE origin denetimi ve HttpOnly/SameSite/Secure çerez kuralları korunur.

PDF yetki kapısı middleware'den rotaya taşınırken mevcut public SEO middleware'i ve matcher'ları korunmuştur. PDF motoru, HTML/JS tasarımı, vendor dosyaları ve değerlendirme işlevleri değiştirilmedi. Altı dosyanın SHA-256 değerleri ve byte eşitliği ignored `test-results/v202/preserved.json` dosyasındadır.

## Yayın ve hosting koruması

Quick Publish `server-assets` dosyalarını taşır. Eski altı dosyanın bilinen üç fiziksel konumdaki (`public/araclar`, kök `araclar`, `public`) normal ve `.gz/.br` kopyaları hash/izin/içerikle aynı API/Web yedeğine dahil edilerek kaldırılır. Symlink/korunan yol çakışması ilk canlı yazımdan önce reddedilir. Bilinmeyen kullanıcı dosyaları topluca silinmez. Rollback aynı format 1 journal'dan silinen dosyaları da geri yükler; mevcut yedeklerle uyumludur.

Build/predev ve yayın artifact kontrolü, korumalı dosyanın public ağacına yeniden gelmesini (sıkıştırılmış/yeniden adlandırılmış kopyalar dahil) reddeder. Hosting bloğu kaynak, sunucu PDF dizini, public önekli alternatif yol, dotfile, `.next` doğrudan erişimi ve yedekleri engeller. Mevcut Passenger/HTTPS kurallarına eklenir; bunların yerine geçmez. Fiziksel korumalı dosya tekrar gelirse çerez istisnası olmadan 403 verir. Mevcut HTTPS ve Next config, yayın boyunca bütün dosya SHA-256 değerleriyle korunur. Güvenlik bloğu yoksa gerçek sunucu Quick Publish'i başlamaz. Rollback kaynak/HTTPS korumasını kaldırmaz; eski statik PDF dosyalarının 403 kalması güvenli geçici davranıştır.

Gerçek LiteSpeed/Passenger erişimi olmadığı için `.htaccess` sunucu sözdizimi/alias/cache davranışı burada canlıda doğrulanmış sayılmadı. Sağlayıcı önbelleğinin eski 200 yanıtlarını temizlemesi, zararsız fiziksel canary ile 403 kontrolü ve yetkili hesaplarla canlı kabul ayrı yayın onayından sonraki zorunlu adımlardır. [Apache rewrite](https://httpd.apache.org/docs/2.4/mod/mod_rewrite.html), [LiteSpeed cache](https://docs.litespeedtech.com/lscache/devguide/controls/).

## Doğrulama

Kanıtlar ignored `test-results/v202/` altındadır; gerçek kullanıcı belgesi veya canlı oturum kullanılmadı. Test API'si mevcut `requireAuth`, kurum/bayi yetki ve öğrenci portalı router'larını çalıştırdı. JWT imzası, süre, iptal ve yetki kontrolleri gerçektir; yalnız kalıcı kayıtlar bellekte sentetikti. Test düzeneği Prisma istemcisi oluşturmaz; DB bağlantısı yapmaz. Tarayıcı araç testleri HTTP yetkilendirmesini taklit etmeden gerçek yerel Web/API üzerinden çalıştı.

- Birim testleri: **683/683**. API/Web TypeScript ve v2.0.2 üretim build'leri başarılı.
- Yayın, Prisma Client/migration kontrol betiği (yalnız sentetik dosyalar), sürüm doğrulama ve rollback testleri: **97/97**. Eski PDF silme/geri yükleme, symlink engeli ve HTTPS/Passenger metninin korunması dahil.
- Üretim build HTTP testleri: **162 kontrol**. Altı dosyada anonim, sahte imza, süresi dolmuş, iptal edilmiş, araç izni kapalı kurum/bayi, portal süresi/version iptali ve portal/hesap token türü karıştırma reddedildi. Yetkili kurum, bayi, öğrenci, doğrulanmış üye ve portal için içerik byte eşitliği doğrulandı. HEAD ve query ile yetki atlatma, API 503/bozuk JSON şeması/yönlendirmesi ve 48 alternatif statik adres sınandı.
- Test API süreci tamamen kapatılıp gerçek TCP bağlantısı reddedildiğinde de altı dosya **503 + private/no-store** verdi (`api-connection-refused.json`); canlı API kesintisi yaratılmadı.
- Chromium: **17/17 araçta toplam 51 gerçek dosya işlemi/indirme ve sıfırlama**, son birleşik çalışmada sıfır çalışma zamanı hatası (`browser-final.log`). PDF birleştir/böl, PDF↔görsel, Excel↔PDF, metne göre böl, OCR soru kesici, sayfa/metin editörleri, tarayıcı, optik TXT, görsel format/kırp/boyut/bulanıklaştır ve ses kesici. Çıktıların sayfa sayısı/metni, ZIP/XLSX yapısı, görsel ölçüsü, WAV başlığı ve TXT'nin 171 karakterlik satırı kontrol edildi. Masaüstü/mobil ve açık/koyu tema görüntüleri kaydedildi; yatay taşma denetlendi. Taşınan PDF payload'larında tasarım/işlev değişikliği yoktur.
- Ek tarayıcı kabulü: anonim/sahte/süresi dolmuş/yetkisiz retleri, URL/query korunması, öğrenci portalından metin editörü ve **50 sayfalık** gerçek PDF birleştirme geçti. Son yerel kabulde ilk önizleme 320 ms, toplam birleştirme/indirme 576 ms ölçüldü; sentetik, sıcak yerel koşullardır, canlı cPanel performans garantisi değildir.
- Yeni `v202-security-check.py` yayın sonrası anonim/sahte çerez denetleyicisi yerelde **63/63** geçti. Kaynak/yedek gövdelerini kaydetmez; canlı hosting kabulünde var olan zararsız canary ile ayrıca sınanır.
- Public/PDF dosya izin preflight'ları, build statik dosyaları, altı payload'ın önceki sürümle hash eşitliği ve `git diff --check` geçti.

Ek olarak çalıştırılan eski bağımsız `tests/k-campus-scene.test.cjs` mevcut campus API'siyle uyumsuzdur: browser global'i `innerWidth` yoktur; test eski renderer enjeksiyon arayüzünü bekler. Bu testin ilgili uygulama/test dosyaları HEAD ile aynıdır. Hata `legacy-campus-test.log` dosyasında ayrı kaydedildi; güvenlik sürümü kapsamı dışında kalan campus/animasyon koduna değişiklik yapılmadı. Bu nedenle depodaki her bağımsız eski testin geçtiği iddia edilmiyor. Ana 683 test ve ilgili 97 yayın testi tamamen geçti. PDF.js'in sentetik standart fontlu belgelerdeki mevcut `standardFontDataUrl` uyarısı çıktı doğrulamasını etkilemedi.

## Sitemap — yeniden inceleme sonucu

Kullanıcının bildirdiği komut `scripts/v201-postpublish-check.py` idi; ilgili canlı commit `2039c29510dc500f36712ddc233a2c73f9f461d1`. Orijinal cPanel terminal çıktısı mevcut değildi. Betiğin kendi `request()` fonksiyonu ve **aynı** `root.findall('.//{*}loc')` ifadesiyle yalnız canlı sitemap anonim GET'i yeniden çalıştırıldı: **HTTP 200, application/xml, 218711 byte, 1343 benzersiz URL**. XML kökü `{http://www.sitemaps.org/schemas/sitemap/0.9}urlset`; mevcut parser bu namespace'i doğru okudu.

Ayrıca `curl --compressed` yanıtında `Content-Encoding: br` görüldü; açılmış XML 1343 URL içerdi. Python betiğinin isteği sıkıştırma istemedi ve `identity` yanıtıyla aynı sayıyı verdi. Yanıt sınırı aşılmadı; HTML hata sayfası veya yönlendirme görülmedi. Dolayısıyla bu oturumda sıfır sayımı **yeniden üretilemedi** ve geçmiş olayın gerçek nedeni kanıtlanmış değildir. Kullanıcının yönlendirmesi doğrultusunda sitemap maddesi mevcut doğruluk doğrulamasıyla kapatıldı; sitemap, robots, SEO içeriği veya v201 doğrulama betiğinde gereksiz değişiklik yapılmadı. Eski Python sürümlerinde namespace wildcard desteği farklı olabilir; cPanel Python sürümü/ham eski yanıt olmadan bunu kök neden diye sunmuyoruz.

## Kabul sonrası ek — kompakt çıkış bildirimi

Kullanıcı güvenlik çalışmasının yerel sonuçlarını kabul etti; commit öncesi çıkış bildiriminin düzeltilmesini aynı v2.0.2 kapsamına ekledi. Mevcut `ks-logout-complete` tek kullanımlık işareti korunarak bildirim ayrı `LogoutToast` bileşenine ve CSS Module'e taşındı. `document.body` portalı, ana sayfanın genişlik/transform kurallarından etkilenmesini önler. Sağ üstte, navbarın altında fixed konumlanan yeşil onay ikonlu kompakt toast sayfa akışına alan eklemez, odağı almaz ve tıklamaları engellemez. 3,4 saniyede 260 ms'lik yumuşak çıkışı başlar, 3,66 saniyede kaldırılır. Açık/koyu tema, dar ekran ve safe-area sınırları ile azaltılmış hareket tercihi desteklenir.

Panelin çıkış isteği, sunucu oturum iptali, giriş, CSRF/origin kuralları ve çerez kodu değiştirilmedi. `home-motion.tsx` içinde yalnız eski bildirimin state/zamanlayıcı/render bölümü ayrıldı; navbar scroll ve sayfa giriş animasyonu effect'leri aynen korundu. Ana sayfa, yıldız/arka plan, SharedSky, campus ve diğer animasyon dosyaları değiştirilmedi. Kabul edilen PDF güvenlik dosyaları da aynı hash değerlerini korur. Bu ekin test kanıtları ignored `test-results/v202/toast/` dizinindedir; tarayıcı UI testinde giriş yanıtı sentetik, çıkış ve sonrasındaki oturum doğrulaması gerçek yerel API router'larıyla çalışır. Gerçek kullanıcı hesabı veya canlı DB kullanılmaz.


Son ek kabulü:

- Chromium'da **1440, 768, 390 ve 320 px × açık/koyu tema olmak üzere 8 görsel senaryo** geçti. Toast yaklaşık 212 × 52 px ölçüldü; viewport dışına taşmadı, navbarın altında kaldı. Görünürken/kaybolduktan sonra navbar geometrisi, hero yerleşimi ve sayfa genişliği aynı kaldı. Masaüstü ve 320 px koyu tema görüntüleri ayrıca incelendi.
- DOM gözlemcisiyle yumuşak çıkış sırasında ara opacity değeri ve otomatik kaldırma doğrulandı. Azaltılmış hareket tercihi, işaretin bir kez tüketilmesi, yenilemede tekrar gösterilmemesi ve normal ana sayfa ziyaretinde görünmemesi geçti.
- Başarısız çıkışta token korundu ve başarı bildirimi gösterilmedi. Başarılı gerçek yerel logout POST'u sunucu oturumunu iptal etti; eski JWT ile `/api/account` **401** döndü, tarayıcı oturum anahtarları temizlendi. Ana sayfadan tekrar giriş UI'si ve yeni oturumun gerçek account doğrulaması geçti. Giriş yanıtı sentetiktir; canlı giriş/MFA kabulü iddia edilmez.
- `/api/tool-session` POST/DELETE için yabancı origin **403**, meşru origin **200** verdi; başarısız origin isteği çerez üretmedi. Üretim auth/CSRF kodu değişmedi.
- Ek sonrası **683/683 birim**, **97/97 yayın/rollback**, **162 PDF HTTP güvenlik kontrolü**, API/Web TypeScript, API/Web üretim build, public/PDF statik preflight ve `git diff --check` yeniden geçti. Tarayıcı çalışma zamanı hatası **0**.
- Ek başlamadan alınan kaynak hash'leriyle mevcut uygulama/script dosyalarından yalnız `home-motion.tsx` değiştiği doğrulandı. Bu dosyada da yalnız toast kısmının ayrıldığı, diğer effect'lerin byte eşitliğini koruduğu kontrol edildi. Yeni uygulama dosyaları yalnız `logout-toast.tsx` ve `logout-toast.module.css` dosyalarıdır. PDF payload/güvenlik dosyaları ve 54 migration aynı kaldı. Campus koduna veya eski campus testine müdahale edilmedi.

Özet: `test-results/v202/toast/summary.json`; görseller `toast-{genişlik}-{tema}.png`, tarayıcı sonucu `browser.json`. Bu ek için de commit, push, deploy veya canlı DB bağlantısı yapılmadı.

## Korunan kapsam ve kalan adım

**54 mevcut migration, Prisma schema, API auth/yetki kodu, öğrenci kayıtları, sınav değerlendirme motoru, yıldız/animasyonlar ve mevcut SEO geliştirmeleri değiştirilmedi.** Kaynak API paketinde yalnız sürüm güncellendi. Bağımlılık sürümleri değişmedi; package-lock'ta yalnız workspace/proje sürümleri 2.0.2 oldu. Canlıda yalnız sitemap anonim okundu; DB, yönetim hesabı, DNS, SSL veya Search Console işlemi yapılmadı.

Sürüm yerel incelemeye hazırdır. Commit/push/yayın için ayrı kullanıcı onayı gerekir. Hosting bloğunun kurulumu ve gerçek cPanel kabulü henüz yapılmadığı için canlı açığın kapanmış olduğu iddia edilmez.
