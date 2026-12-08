# KurumsalSınav v1.7.1 stabilizasyon raporu — 8 Aralık 2026

Düzeltmeler mevcut mimari üzerinde uygulandı. Canlı yayın, toplu rollback, kullanıcı verisi silme, veritabanı sıfırlama veya yeni uygulama bağımlılığı ekleme yapılmadı. Kayıt sırasında oluşan 500 hatası gerçek PostgreSQL ile yeniden üretildi ve giderildi. Canlı CAPTCHA reddinin kesin nedeni, canlı yapılandırma ve takip koduna ait log olmadan doğrulanmış sayılmıyor.

## Yedek ve başlangıç durumu

- Başlangıç commit'i: `67d10c95cee39462ea7927870f63e756113c2fe4` — v1.7.1.
- Düzenleme öncesi Git geçmişi, çalışma dosyaları, yerel yapılandırma ve storage içeriği arşivlendi. node_modules, derleme önbellekleri ve test çıktıları dışarıda bırakıldı.
- Kalıcı yerel arşiv: `.manual-deploy/stabilization-20261208/baslangic.tar.gz`. Git tarafından yok sayılır; klasör 0700, arşiv 0600 izinlidir. Gizli yapılandırma içerebildiği için yayımlanmamalıdır.
- SHA-256: `c1e5d8e9d618d9451da13205d74df4430d936910a34f328c9a9e4e81c3aaab02`.
- İlk arşiv ayrıca `/tmp/kurumsalsinav-stabilizasyon-yedek/baslangic-20261208.tar.gz` konumundadır.
- Bu bir dosya/Git yedeğidir; canlı veritabanı dump'ı değildir. Canlı veritabanına bağlanılmadı.
- Başlangıçta mevcut olan `docs/v149-page-stage.patch` dosyasına dokunulmadı.

## Git denetimi

7 Aralık değişiklikleri (`e8d9f72`, `e57ed22`) ile gece yayımlanan v1.7.0 (`1b0931a`) ve v1.7.1 (`67d10c9`) karşılaştırıldı. Üyelik akışı ve hatalı advisory-lock çağrısı v1.7.1 ile eklendi. PDF kaynak kontrolü v1.6.0'dan beri mevcut; proxy altında yanlış iç adresi esas alması yalnız son sürüme ait bir değişiklik değil. Son ana sayfa CSS eklemelerinde önceki mavi tasarımın üzerine yazan mor/pembe kurallar ve eski bileşenden kalan geniş kapsamlı grid seçicisi bulundu.

v1.7.0 üyelik değişikliği öncesi karşılaştırma noktasıdır. Eski commit'lerin canlı işlevleri bütünüyle tekrar doğrulanmadığından herhangi biri “kesin son sağlıklı sürüm” olarak ilan edilmedi. Faydalı v1.7.1 üyelik, hesap, katalog, SEO ve araç geliştirmeleri korundu.

## Kök nedenler ve düzeltmeler

| Sorun | Kanıt / neden | Uygulanan düzeltme |
|---|---|---|
| Üyelik isteğinde 500 | `SELECT pg_advisory_xact_lock(...)` `$queryRaw` ile çalıştırılıyordu. PostgreSQL'in `void` sonucu Prisma'da P2010 üretiyor; yerelde aynı hata mesajı yeniden üretildi. | Kilit ve transaction korunarak `$executeRaw` kullanıldı. |
| Eşzamanlı tamamlamada 500 | Serializable transaction içindeki ham satır kilidi çakışmaları P2034 yerine P2010 / SQLSTATE 40001 olarak da dönebiliyor. | Yalnız P2034 ve P2010 içindeki 40001/40P01, 409 çakışma yanıtına eşlendi. Diğer sorgu hataları gizlenmedi. İki eşzamanlı istek yalnız bir hesap oluşturdu. |
| CAPTCHA anahtar uyumsuzluğu riski | Tarayıcı derleme anahtarı, API'nin güncel site anahtarının önüne geçiyordu. | v2/v3 için API'nin site anahtarı önceliklendirildi. Eksik site/secret anahtarları başlangıçta reddediliyor; anahtarlar trim ediliyor ve hostname biçimi doğrulanıyor. |
| CAPTCHA reddinin teşhis edilememesi | Bağlantı, yapılandırma, hostname, action, süre ve skor hataları tek mesaja düşüyordu. | Üyelik/giriş/şifre güvenlik kapısında neden kategorisi ve takip kodu eklendi. Hizmet/yapılandırma arızası 503, doğrulama reddi 403. Loglara anahtar veya ham token yazılmıyor. |
| Süresi dolmuş üyeliğin yeniden başlayamaması | Tüketilmemiş `verifiedAt` kaydı süresiz şekilde yeni kodu engelliyordu. | Yalnız hâlen geçerli kod/grant yeni isteği engelliyor. Süresi dolmuş kayıt yeni kodla güvenle değiştiriliyor. |
| PDF “Kaynak doğrulanamadı” | Gelen Origin, proxy'nin arkasındaki `request.nextUrl.origin` ile karşılaştırılıyordu. | Güvenilir dış adres `WEB_ORIGIN`, üretim varsayılanı proje SITE_URL olacak şekilde kullanılıyor. İstemcinin Forwarded/Host başlıklarına güvenilmiyor. Sahte/eksik Origin reddediliyor. |
| Araç geçişinde dosyaların kaybolması / 400 | Her seçimin iframe src'sini değiştirmesi yeniden yüklemeye yol açıyordu. Görsel kart kimlikleri PDF iframe'ine de gönderiliyor, geçersiz araç isteği oluşturuyordu. | PDF iframe adresi sabitlendi. PDF seçimi yalnız PDF modunda iletiliyor. Token değişiminde önceki yetki/hata durumu temizleniyor. |
| Araç kartlarının masaüstü başlığı ve mobil yükseklikleri | Eski `.home-student-tools>div` grid kuralı yeni başlığı üç sütuna ayırıyordu; satır kırılmaları kart yüksekliklerini değiştiriyordu. | Başlık düzeni açıkça tanımlandı; kartlarda eşit grid satırları, belirgin ikon alanları, odak/hover ve ekran boyutuna uygun sütunlar kullanıldı. |
| Renk/tema tutarsızlığı | Sonradan gelen mor/pembe kurallar, yarı saydam katmanlar, blur/saturate ve gradient efektleri farklı sonuçlara açık bir yapı oluşturuyordu. | Ana sayfa tanıtımlarında merkezi lacivert/mavi/beyaz/gri tokenlar, opak sRGB yüzeyler, ortak sınır/köşe/gölge ve açık/koyu tema renkleri kullanıldı. Blur, blend ve dekoratif gradient katmanları bu kapsamdan kaldırıldı. |
| Başlangıçta başarısız iki test | Yardım envanterinde kaldırılmış bir buton kalmıştı; içerik testi yeni 11. yazıya rağmen 10 uzun yazı bekliyordu. | Envanter gerçek JSX ile eşitlendi. İlk 10 yazının uzunluk koşulu korunarak kısa çalışma rehberi ayrı uzunluk koşuluyla doğrulandı. |

Kullanıcının verdiği `cf10a08c-b57d-4ac8-b323-ffe1645e19be` kaydına bu çalışma alanında ulaşılamadı. Bu nedenle yerelde kanıtlanan 500 hatası ile canlıdaki takip kodunun birebir eşleştiği iddia edilmiyor. Bildirilen CAPTCHA 403 yanıtı da aynı 500 hatasıyla tek neden olarak birleştirilmedi.

[Google'ın sunucu doğrulama belgelerindeki](https://developers.google.com/recaptcha/docs/verify) tek kullanımlık token, süre ve hostname kontrolleri ile [v3 action/skor kontrolleri](https://developers.google.com/recaptcha/docs/v3) korundu. Aynı tokenla otomatik tekrar gönderimi eklenmedi, eşik düşürülmedi.

## Tasarım ve korunan özellikler

İstenen iki cümle, yalnız onlara hizmet eden not kâğıdı ve ok kaldırıldı; boş not sütunu ve oynatma alanı temizlendi. Gerçek karne görseli ve büyütme bağlantısı korundu.

Öğrenci Araçları kartlarının mevcut `/sinav-takvimi`, `/sonuclar`, `/pdf-duzenleyici` bağlantıları ve tamamının tıklanabilir olması korundu. Sağ altta kaydırmayla görünen, klavyeyle kullanılabilen, azaltılmış hareket tercihine uyan yukarı çık düğmesi eklendi. Ana sayfa yardım maskotu ile çakışmadığı ölçüldü; panel yardım düğmesi bulunan sayfalarda yukarı taşınması sağlandı. Çerez/modal kaplamalarında gizlenir.

Optik, asistan, gizlilik, kurum ve PDF tanıtımlarının içerikleri ve oynat/tekrar izle davranışı korundu. Anlam taşıyan doğru/yanlış/uyarı renkleri korundu. Üretimde CAPTCHA zorunluluğu, OTP özeti/deneme/süre sınırları, 2FA, rol kontrolleri, bayi yetki kısıtları, oturum iptali, HttpOnly/SameSite çerezi ve CSRF Origin kontrolü korundu. Kaynak kontrolü hiçbir alan adına topluca açılmadı.

## Doğrulama

- Son `npm test`: **438 geçti, 0 başarısız**.
- API TypeScript derlemesi ve son Next.js üretim derlemesi başarılı.
- Statik dosya kontrolü başarılı; `git diff --check` temiz.
- Yerel sürüm doğrulaması: API 1.7.1, panel HTML ve panel JS hash'i son derlemeyle eşleşiyor.
- 8 üyelik/oturum, 14 mevcut platform, 6 ek modül, 16 ana tarayıcı ve 4 özel PDF senaryo grubu geçti. Bunlar test sayılarından ayrı senaryo gruplarıdır.

| Kapsam | İşlevsel kanıt |
|---|---|
| Üyelik / e-posta / şifre kurtarma | Gerçek PostgreSQL ve yerel SMTP konuşması; tarayıcıda kod ekranı → şifre → hesap → araç erişimi. Hatalı/tükenmiş/yeniden kullanılan OTP; SMTP reddi; eşzamanlı tamamlama; tek hesap; şifre değişiminde eski oturum iptali. |
| Giriş / Süper Admin / bayi / kurum / öğrenci | Gerçek parola+MFA, rol/kurum sınırları, bayi araç izinleri, anonim/veli reddi ve iptal edilmiş oturum. |
| Kurum / öğrenci aktarımı / sınav listesi | Kurum/dönem ayrımı, gerçek XLSX önizleme/aktarım, baştaki sıfırlar ve idempotent öğrenci kaydı; sınav katalog sorguları. |
| FMT / TXT / sınav | Gerçek FMT inceleme, TXT testi, test kanıtıyla kayıt, orijinal baytları koruyan şifreli arşiv/indirme; sınav atama, başlatma, cevap kaydı ve teslim. |
| Sonuç / karne / Öğrenci Asistanı | Kalıcı öğrenci sonucuna erişim; okunabilir gerçek karne PDF'si; kayıtlı sonuçtan asistan yanıtı; diğer kurum/rol erişiminin reddi. |
| PDF / Excel | Birleştirme, bölme, PDF→görsel, görsel→PDF, Excel→PDF, PDF→Excel; indirilen PDF sayfa sayıları, XLSX hücre içeriği ve ZIP dosyaları okundu. |
| Özel belge araçları | PDF sayfa ekleme ve çıktı; seçili metnin gerçek içerik akışında değişmesi ve diğer sayfanın korunması; metinle gruplama/onay/ZIP; yerel Türkçe OCR ve soru kutusundan PNG/ZIP. |
| Görseller / tarama | Format dönüşümü, boyutlandırma, kırpma ve gerçek boyut/MIME kontrolü; yüklenen görselden okunabilir tarama PDF'si. |
| Duyurular / destek | Zamanlama ve kurum hedefleme; yalnız test veritabanında talep oluşturma, yönetici yanıtı/çözümü ve diğer bayi erişiminin reddi. |
| Mağaza / takvim | Kategori/marka/ürün kaydı ve yayınlanan ürün sorgusu; gerçek ürün XLSX çıktısı; takvim içe aktarma ve ay/sınıf filtresi. |
| Ana sayfa / temalar / mobil | Chrome'da 320, 390, 768, 1366, 1920 px; DPR 1, 1.25, 1.5, 2. Yatay taşma, kart eşitliği, bağlantılar, klavye, yardım çakışması, animasyon tekrarı ve konsol kontrolü. |

Testler mevcut/verilen kullanıcı verileri üzerinde çalıştırılmadı. Ayrı `ks-stabilization-20261208` PostgreSQL konteyneri, yalnız localhost 55489 portu ve `/tmp/ks-stabilization-storage` kullanıldı. SMTP yalnız localhost'taki alıcıya gönderdi; dış kişilere e-posta/destek mesajı gönderilmedi. Test hesapları `example.invalid` adreslidir. Entegrasyon test ortamında CAPTCHA kapalıdır; gerçek CAPTCHA için olumsuz/doğrulama kontrolleri ayrı birim testlerinde, Google erişimi ise anahtarsız bağlantı kontrolünde sınandı. Bu, canlı Google challenge'ının uçtan uca doğrulandığı anlamına gelmez.

Kanıtlar `test-results/stabilization/` altındaki `http.json`, `platform/http.json`, `extra.json`, `browser.json`, `special-tools.json`, ekran görüntüleri ve gerçek çıktı dosyalarıdır. `fixture.json`/`smtp.json` yalnız sentetik test kimlikleri içerir ve Git dışında tutulur.

## Başarısız kontroller ve sınırlar

İlk koşuda 431/433 test geçti; yukarıda belirtilen iki eski beklenti düzeltildi. Eşzamanlılık testi ilk denemede P2010/40001 hatasını ortaya çıkardı; düzeltmeden sonra tek hesap ve kontrollü 409/400 doğrulandı. Tarayıcı ilk denemede kart yüksekliği ve iframe geçiş sorunlarını yakaladı; son derlemede giderildi. Son işlevsel koşularda başarısız senaryo kalmadı.

- Varsayılan `npm run verify:release` canlı sunucuya ait `/home/kurums22/web/.next` yolunu beklediği için bu bilgisayarda çalışmadı. Doğru yerel `--api`, `--web`, `--build-dir` parametreleriyle başarılı oldu. Canlı yayın kontrolü yapılmadı.
- Chrome'da son test edilen akışlarda JavaScript/konsol hatası yok. PDF.js, Node tarafındaki bazı test PDF'lerinde `standardFontDataUrl` uyarısı verdi; çıktı içerik kontrolleri geçti. Uyarı gizlenmedi.
- Sistem Firefox'unda gerçek ana sayfa görüntüsü alındı. Playwright Firefox/WebKit paketleri yüklü olmadığı için bu motorlarda işlevsel otomasyon yapılamadı. Edge ve gerçek Safari doğrulanmadı.
- DPR testleri Windows ölçeklendirmesinin benzetimidir. Gerçek Windows GPU/DPI, tarayıcı zoom kombinasyonları ve ekran renk profilleri doğrulanmadı. Kullanıcının bilgisayarındaki renk bozulmasının kesin donanım/sürücü nedeni kanıtlanmış değildir; riskli CSS katmanları güvenli yüzeylerle değiştirildi.
- Fiziksel kamera ile tarama ve dış SMTP gelen kutusu teslimatı doğrulanmadı. Görsel yükleme/tarama çıktısı doğrulandı.
- Her modülün bütün alt işlemleri, gerçek çok kullanıcılı yük ve canlı veriyle uzun süreli regresyon testi bu kapsamda tamamlanmış sayılmamalıdır. Yukarıdaki tabloda gerçekten çalıştırılan temel işlemler belirtilmiştir.

## Canlıya almadan önce

1. Canlı API ve web yapılandırmasında `WEB_ORIGIN` tam dış adresle eşleşmeli; protokol/port dahil. `RECAPTCHA_HOSTNAME` yalnız alan adı olmalı. Üretim site/secret anahtarının seçilen v2/v3 sürümü ve Google Console alan adı kaydı eşleşmeli. Gerçek anahtarlar bu rapora veya Git'e konulmamalı.
2. Ayrı canlı veritabanı yedeği alınmalı. v1.7.1'in `20261208010000_v171_member_role` ve `20261208020000_v171_member_registration` migrationları uygulanmış olmalı. Bu düzeltme yeni migration eklemiyor; reset gerektirmiyor.
3. API ve web birlikte derlenip yeniden başlatılmalı; eski web derleme anahtarına güvenilmemeli. Test ortamı değerleri veya sentetik fixture'lar canlıya taşınmamalı.
4. Canlı Google doğrulamasında gerçek bir kullanıcı denemesi, sunucudan Google erişimi ve yeni güvenli takip kaydı kontrol edilmeli. Bu bilgisayardan anahtarsız Google siteverify erişimi HTTP 200 ile doğrulandı; canlı sunucunun erişimini kanıtlamaz.
5. Kontrollü bir adresle doğrulama e-postasının gelen kutusuna teslimi, kod ekranı ve tek hesap oluşturma; gerçek Süper Admin oturumuyla araç çerezi ve bir PDF çıktısı kontrol edilmeli.
6. Canlı logda verilen eski takip kodu araştırılmalı; yeni hata varsa yalnız güvenli kategori/SQLSTATE/takip bilgisiyle karşılaştırılmalı. Eski yarım üyelik kayıtları topluca silinmemeli.
7. Hedef Windows cihazlarında ve erişilebilir Edge/Firefox/Safari kurulumlarında açık/koyu tema ve renk yüzeyleri gözle kontrol edilmeli. Donanım hızlandırmasını kapatma zorunlu çözüm olarak önerilmedi.

## Değişen dosyalar

- `apps/api/src/config.ts`
- `apps/api/src/human-verification.ts`
- `apps/api/src/member-registration.ts`
- `apps/api/src/server.ts`
- `apps/web/app/api/tool-session/route.ts`
- `apps/web/app/hero-report.tsx`
- `apps/web/app/human-verification.tsx`
- `apps/web/app/layout.tsx`
- `apps/web/app/panel/help-controls.json`
- `apps/web/app/pdf-duzenleyici/editor.tsx`
- `apps/web/lib/human-token.ts`
- `docs/v139-help-inventory.json`
- `tests/run.ts`
- `tests/v127.test.ts`
- `tests/v128.test.ts`
- `tests/v166.test.ts`
- `apps/api/src/human-verification-response.ts`
- `apps/api/src/transaction-conflicts.ts`
- `apps/web/app/back-to-top.tsx`
- `apps/web/app/stabilization.css`
- `apps/web/lib/tool-session-origin.ts`
- `tests/e2e/stabilization-browser.cjs`
- `tests/e2e/stabilization-env.cjs`
- `tests/e2e/stabilization-extra.cjs`
- `tests/e2e/stabilization-http.cjs`
- `tests/e2e/stabilization-platform.cjs`
- `tests/e2e/stabilization-special-tools.cjs`
- `tests/stabilization.test.ts`
- `docs/stabilization-2026-12-08.md` — bu rapor.

## Testlerin yeniden çalıştırılması

Geçici PostgreSQL konteyneri çalışma sonunda durduruldu; verileri silinmedi. Yalnız bu test veritabanını başlatın. `stabilization-env.cjs`, farklı DATABASE_URL değerini reddeder; canlı `.env` değerleriyle kabul testlerini çalıştırmayın.

```sh
docker start ks-stabilization-20261208
node --import tsx tests/e2e/stabilization-http.cjs --serve
```

İkinci terminalde, mevcut üretim derlemesiyle web'i çalıştırın:

```sh
WEB_ORIGIN=http://localhost:3198 NEXT_PUBLIC_API_URL=http://localhost:4000 npm run start -w @optik/web -- --hostname 127.0.0.1 --port 3198
```

Diğer terminalde sırasıyla:

```sh
npm test
node --import tsx tests/e2e/stabilization-platform.cjs
node --import tsx tests/e2e/stabilization-extra.cjs
node tests/e2e/stabilization-browser.cjs
node tests/e2e/stabilization-special-tools.cjs
node scripts/verify-release.cjs --api http://localhost:4000 --web http://localhost:3198 --build-dir apps/web/.next
```

`stabilization-extra` öncesinde `stabilization-platform` yeni fixture üretmelidir; sınav teslimi tek kullanımlıdır. Tarayıcı betikleri bu makinedeki mevcut Playwright ve `/usr/bin/google-chrome` konumlarını kullanır; farklı CI makinesinde yollar uyarlanmalıdır. Test çalıştırma için üretim uygulamasına bağımlılık eklenmedi.
