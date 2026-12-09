# KurumsalSınav v1.7.3 — geliştirme ve yayın raporu

10 Aralık 2026. Kullanıcının `173` metin belgesi ve ek 26. madde esas alındı. Başlangıç commit’i `63492714bdbc17b9e909e83d3f2fa9505e8aa682`. Önceki oturumun 15 değiştirilmiş + 2 yeni kaynak dosyası, 192 ekleme / 54 silme çalışması korundu. Başlangıçtaki `docs/v149-page-stage.patch` korunur ve bu sürümün dosya listesine katılmaz.

**Bu çalışma canlı yayın, Git commit/push veya canlı DB işlemi yapmadı. Yerel kabul, gerçek hosting kabulü değildir.** Kaynak henüz commit edilmediği için yerel build bilgisi başlangıç HEAD’ini gösterir. Sunucudaki yayın kapısı temiz `main` ve sabit commit zorunlu tutar.

## Düzeltilen sorunlar

| Alan | Kök neden ve son davranış |
|---|---|
| Öğrenci PDF giriş döngüsü | Numara/kod girişi `kurumsal-student-portal-token`, hesap girişi `kurumsal-auth-token` kullanıyordu. Araç ekranı yalnız ikinciyi okuyordu. Portal oturumu kendi sunucu doğrulayıcısından geçirilerek HttpOnly araç çerezine aktarılır. Middleware ve iframe aynı oturum türünü doğrular. Portal yetkisi genel hesap JWT’sine dönüştürülmez. |
| Yetkisiz/bozuk oturum | Otomatik giriş yönlendirmesi yerine görünür hata gösterilir. Normal hesap, bayi yetki istisnaları, MFA, kurum etkinliği, portal kodu/sürümü/yıl ve numara paylaşım kapıları korunur. Öğretmen adıyla yeni rol oluşturulmadı; mevcut kurum yöneticisi ayrı doğrulanır. |
| Araç kataloğu | Önceki yarım değişiklikte `mode==='pdf'` filtresi editör/metin düzenleme/taramayı gizliyordu. Gruplama `group`, erişim kontrolü tam araç ID’sini kullanır. Eski `image-image` reddi kırpma/boyutlandırmada açık bireysel izin verilmedikçe korunur. Kırpma, boyutlandırma, bulanıklaştırma ve ses kesici doğru izinle açılır. |
| Şifreler | Normal MEMBER/STUDENT/PARENT/DEALER için istenen 6 karakter; SUPER_ADMIN/SCHOOL_ADMIN için 15 karakter. 8 karakter alternatifi değerlendirildi; kullanıcının açık 6 karakter talebi uygulandı. 128 üst sınır, scrypt, eski hash uyumu, rate limit, MFA ve oturum iptali korunur. Rol politikası yazım transaction’ında da doğrulanır. Mevcut şifreler topluca değiştirilmez. |
| Güvenlik göstergesi | Kırmızı/sarı/yeşil yanında açıklayıcı metin vardır. Uzunluk, yaygın sözcükler, ardışık/tekrarlı desenler ve karakter çeşitliliği değerlendirilir. Minimum uzunluk güçlü şifre demek değildir. Şifre dış servise, loga veya analitiğe gönderilmez. |
| Asistan | Noktalı zemin yerine hafif gri/beyaz/mavi, koyu temada sade koyu geçiş; çerçevesiz K asistan simgesi. Boş ve aktif durum ayrı; aktif durumda karşılama/öneriler daraltılır. İçerik ve mesaj kutusu 820 px ortak genişliktedir. Eski v158 `!important` form marjının hizalamayı bozması da giderildi. |
| Kaydırma | Aktif sohbet tek dikey bölgedir; composer bu bölgenin dışındadır. Eski mesajı okuyan kullanıcı aşağı çekilmez. Yeni yanıt düğmesi, durdurma, yeni sohbet, güvenli Markdown, sonuç/video eylemleri korunur. VisualViewport yüksekliği ve üst menü alanı hesaba katılır. Gerçek telefon klavyesi testi yapılmadı. |
| Düşünme ve demo | FMT işlemlerindeki `action-spinner` ile ortak “Düşünüyor…” göstergesi. Ana sayfa ve gerçek asistan aynı simge/zemin/göstergeyi kullanır; demo asistan API isteği yapmaz. Azaltılmış hareket ve sahne duraklatması korunur. |
| Yerel medya | Önceki ses kesici korunup çıktı değiştiğinde eski indirme geçersizleştirildi, object URL temizliği eklendi. Blob sesini engelleyen CSP’ye yalnız `media-src` yerel izin eklendi. Diğer CSP kuralları ve özel hosting yönlendirmeleri korunur. |
| E-postalar | 580 px, tablo/inline CSS, lacivert/mavi ortak şablon; tek CID logo, sade kod alanı, okunabilir plain-text alternatif ve alt bilgi. Doğrulama/kurtarma süreleri ve deneme sınırları değişmez. İletişim mesajı da ortak HTML alternatifi alır. SMTP ayarları değiştirilmedi. |

## Üyelik ve ileti tercihleri

Kullanım Koşulları ve mevcut veri işleme/gizlilik açıklaması ayrı bağlantılardır. Yeni kullanım metni mevcut hizmet davranışını açıklar; uydurma şirket/MERSİS/adres bilgisi eklenmedi. Mevcut güvenlik açıklaması **tam hukuki KVKK aydınlatma metni olarak onaylanmış sayılmaz**. Veri sorumlusu kimliği, hukuki sebep/aktarımlar/saklama ve çocuk/yasal temsilci süreçlerini proje sahibi gerçek işletme bilgileriyle tamamlamalıdır. Bu, yayına hazırlıkta açık içerik maddesidir.

Tanıtım izni varsayılan boş, üyelikten bağımsız ve yalnız yetişkinlik beyanıyla alınır. Yeni bir öğrenci pazarlama listesi oluşturulmaz. Kayıt ve Hesabım ekranında tercih değiştirilebilir. Tarih, kaynak, metin sürümü ve yetişkinlik beyanı mevcut `AuditLog` üzerinde `EMAIL_MARKETING_PREFERENCE` iş geçmişi olarak tutulur. Bu olaylar hem JS hem SQL saklama kuralında teknik log temizliğinden korunur. Eski kullanıcıda kayıt yoksa izin **false** kabul edilir. Yeni tablo/migration gerekmez.

İmzalı, amaç/alıcı adres özeti/süre ile bağlı abonelikten çıkma tokenı URL fragment’indedir; sunucuya query olarak gönderilmez. Sayfa açılması tek başına tercih değiştirmez; kullanıcı düğmesi giriş gerektirmeden yalnız pazarlama tercihini kapatır. Tekrarlanan işlem idempotenttir. Hesap, oturum ve güvenlik e-postaları etkilenmez. E-posta adresi değişirse eski bağlantı geçmez.

Tanıtım şablonu otomatik çıkış bağlantısı ve ayrı `marketing` kategorisi üretir. **Gönderim bu sürümde kod tarafından engellenir** (`MARKETING_DISABLED_PENDING_LEGAL_IYS_REVIEW`). Kampanya/İYS entegrasyonu veya toplu gönderim başlatılmadı. Yerel izin kaydı tek başına ticari ileti gönderme yetkisi sayılmaz. Aydınlatma ve açık rıza ayrımı [KVKK Tebliği](https://www.kvkk.gov.tr/Icerik/4132/aydinlatma-yukumlulugunun-yerine-getirilmesinde-uyulacak-usul-ve-esaslar-hakkinda-teblig), onay/ret bildirimlerinin İYS süreci [Ticaret Bakanlığı açıklaması](https://ticaret.gov.tr/haberler/entegratorluk-yetkisi-basin-aciklamasi) ve [İYS SSS](https://iys.org.tr/iys/sss) esas alınarak ayrı açık işletim işi olarak bırakıldı.

## Asistan sınırları, maliyet ve loglar

- İki mevcut asistan ucu 30 istek / 60 saniye sınırını korur. Sayaç anahtarı yol ve IP’dir; üretimde `RATE_LIMIT_STORE=database` PostgreSQL üzerinden Passenger süreçleri arasında paylaşır. Yeni bir model/ücretli API eklenmedi.
- Girdi 500 karakter; bağlamda sınav/konu alan sınırları; en fazla 12 istemci mesajı ve erişime açık son beş uygun sonuç sözleşmesi korunur. Başka sınav bağlamı API’de reddedilir.
- Yanıtlar mevcut yerel kural/analiz motorundan gelir; LLM token tüketimi/model faturası yoktur. Hava durumu isteği gerekirse öğrenci verisi olmadan Open-Meteo’ya gider; mevcut iki ağ adımının her biri 5 saniye ile sınırlıdır.
- İstemci welcome/insights/assistant istekleri 20 saniye ile sınırlanır. Durdurma istemcinin beklemesini iptal eder; başlamış DB işini veya harici sunucu işini zorla durdurduğu iddia edilmez. API sağlık sorgusunda ayrıca DB statement/transaction süre sınırı vardır.
- Merkezi hata kayıtları kategori, sabit rota şablonu, güvenli hata kodu ve takip referansı kullanır. İstek gövdesi, query, token, şifre, öğrenci sonuçları veya ortam değerleri eklenmedi. Üyelik challenge temizliğindeki ham hata nesnesi loglaması kaldırıldı. Hosting/proxy/SMTP sağlayıcısının kendi kayıt politikası bu depodan doğrulanamaz.

## E-posta teslimatı: doğrulananlar ve sınırlar

10 Aralık 2026 salt okunur DNS gözlemi: SPF `v=spf1 include:_spf.protection.veridyen.com ~all`; DMARC `v=DMARC1; p=none;`; `default._domainkey` altında RSA DKIM kaydı bulunur. Hiçbir DNS kaydı değiştirilmedi. DKIM’in gerçek e-postada kullanıldığını ve SPF/DMARC hizalamasını DNS varlığı tek başına kanıtlamaz.

Depo şablonlarında “Company logo” alanı yoktu; yeni ortak şablonda da yoktur. Kullanıcının gördüğü bozuk alanın uygulama dışı imza/sağlayıcı kaynaklı olduğu **kanıtlanmadı**. Kesin neden için gerçek `.eml` içindeki MIME/Content-ID ve Authentication-Results, DKIM-Signature, Return-Path ile SMTP teslim kayıtları gerekir. Bu oturumda bunlara erişilmedi. Outlook spam nedeni, gönderen IP itibarı, gerçek SPF/DKIM/DMARC sonucu ve Gmail/Outlook gelen kutusu teslimatı açık kalır. DNS’e tahmini IP/anahtar/sert politika yazılmadı.

## Quick Deploy son davranışı

Yeni kısa giriş: `scripts/quick-publish.cjs`. Mevcut `quick-deploy.cjs` motorunu kullanır; install/generate/migration/seed/reset/db push eklemez.

1. `wx` kilidi derleme, dosya aktarımı ve yayın doğrulaması boyunca tutulur. İkinci işlem reddedilir. Eski kilit otomatik silinmez; PID/izin açıklaması verilir.
2. Node 22, kaynak/API/Web/lock sürümü, temiz `main`/commit, çalışma dizinleri, kurulu kilitli bağımlılıklar ve en az 1 GiB kullanılabilir staging/API/Web disk alanı kontrol edilir. `statfs` hesabın cPanel disk/CPU/RAM kotasının tamamını kanıtlamaz.
3. Kaynak ayrı geçici alanda hazırlanır. Canlı site durdurulmaz. DB/secret değerleri build çocuklarına verilmez. Mevcut 44 migration checksum’u ve Client uyumu salt okunur doğrulanır; transfer öncesinde kapı tekrarlanır.
4. İki derleme/artifact hazır olduktan sonra değişecek eski API/Web dosyaları özel `/home/kurums22/release-backups/quick-*` alanına 0700/0600 izinle alınır; manifest ve checksum’lar doğrulanır. Yedek için kendi boyutu + 1 GiB marj aranır. Storage/nodevenv/ortam dosyaları her yayında tekrar kopyalanmaz.
5. Eski route cache geri alınabilir şekilde ayrılır. Hash’li eski JS/CSS dosyaları silinmez; açık eski sekmelerin varlıkları korunur. Dosyalar aktarılır ve iki Passenger restart işareti yazılır. Aktarım bütün release düzeyinde atomik/sıfır kesinti değildir.
6. API/DB health, API/Web sürümü, tam API SHA / Web 32 haneli SHA, panel HTML’i ve gerçek JS/CSS MIME/hash’leri birlikte doğrulanır. Passenger açılışı için sınırlı tekrar vardır. Başarısız kontrol başarı raporu üretmez.
7. Aktarım öncesi hatada çalışan dosyalar korunur. Aktarım/health hatasında yedek yolu ve kurtarma adımları verilir. Otomatik rollback yoktur. Son uygulama geri dönüş kaydı `release-backups/latest-quick.json` içindedir; sır içermez.

Özel canlı Next config ve yönlendirmeleri korunur; yalnız staging config sarmalayıcısı düşük kaynak build ayarını ve dar kapsamlı release güvenlik başlıklarını uygular. Host startup dosyaları/özel dosyalar korunur.

### Kullanıcının onayından sonra minimum yayın komutları

Yerelde proje kökünde, değişiklikleri onayladıktan sonra aşağıdaki komutları çalıştırın. İlk komut yalnız bu raporun dosya listesini seçer; eski `docs/v149-page-stage.patch`, `.env` ve test-results içeriğini eklemez. Commit/push bu oturumda yapılmadı.

```sh
git add -- .gitignore CHANGELOG.md PROJECT_MEMORY.md README.md apps/api/assets/test-center-report.json apps/api/lib/dealer-capabilities.ts apps/api/lib/password-policy.ts apps/api/package.json apps/api/scripts/copy-assets.cjs apps/api/src/audit-maintenance.ts apps/api/src/audit-retention.ts apps/api/src/auth.ts apps/api/src/email-preferences.ts apps/api/src/mail-service.ts apps/api/src/mail-template.ts apps/api/src/member-registration.ts apps/api/src/password-mail.ts apps/api/src/password-recovery-routes.ts apps/api/src/passwords.ts apps/api/src/server.ts apps/api/src/student-portal.ts apps/web/app/api/release/route.ts apps/web/app/api/tool-session/route.ts apps/web/app/assistant-surface.tsx apps/web/app/assistant-thinking.tsx apps/web/app/assistant-v172.css apps/web/app/audio-cutter.tsx apps/web/app/email-preferences.tsx apps/web/app/eposta-tercihleri/page.tsx apps/web/app/home-scenes.tsx apps/web/app/image-tools.tsx apps/web/app/kullanim-kosullari/page.tsx apps/web/app/login/page.tsx apps/web/app/panel/help-controls.json apps/web/app/panel/page.tsx apps/web/app/panel/password-setup.tsx apps/web/app/panel/registration-requests.tsx apps/web/app/password-field.tsx apps/web/app/pdf-duzenleyici/editor.tsx apps/web/app/pdf-duzenleyici/tool-catalog.ts apps/web/app/student-account-password.tsx apps/web/app/student-workspace.tsx apps/web/app/styles.css apps/web/app/tools-dashboard.tsx apps/web/app/uye-ol/page.tsx apps/web/app/verilerinizin-guvenligi/page.tsx apps/web/lib/tool-icons.json apps/web/middleware.ts apps/web/next.config.ts apps/web/package.json apps/web/scripts/release-headers.cjs docs/v139-help-inventory.json docs/v173-release-report.md index.html package-lock.json package.json scripts/quick-deploy.cjs scripts/quick-publish.cjs scripts/verify-release.cjs tests/e2e/v173-browser.cjs tests/e2e/v173-http.cjs tests/e2e/v173-serve.cjs tests/quick-deploy.test.cjs tests/run.ts tests/v114.test.ts tests/v167.test.ts tests/v173.test.ts tests/verify-release.test.cjs
git diff --cached --stat
git commit -m "Release v1.7.3: student tools and safe quick publish"
git push origin main
```

cPanel terminalinde, siteyi önceden durdurmadan:

```sh
cd /home/kurums22/github-deploy
git pull --ff-only
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs
```

Komut gerekirse cPanel’deki gerçek DATABASE_URL’yi **görünmeyen girişle bir kez** ister. Değer komut geçmişine/argv’ye/dosyaya yazılmaz; çocuk DB kontrolüne yalnız ortamdan geçer, program çıkınca geçici kopya temizlenir. Canlı API `.env` dosyası aranması şart değildir. Bilinen API/Web origin’leri komutta varsayılandır. cPanel runtime değişkenleri uygulama yöneticisinde korunmalıdır. Eski kaynakta public Web ayarı varsa mevcut çözümleyici kullanır; CAPTCHA için API public yapılandırması korunur.

Passenger kendiliğinden açılmazsa cPanel’den API/Web’i yeniden başlatın; ardından yalnız doğrulamayı tekrarlayın:

```sh
/home/kurums22/nodevenv/web/22/bin/node /home/kurums22/github-deploy/scripts/verify-release.cjs --api https://api.kurumsalsinav.com --web https://kurumsalsinav.com --build-dir /home/kurums22/web/.next --version 1.7.3 --attempts 6
```

Kritik hata sürerse son eşleşen API/Web dosyalarını birlikte geri almak için:

```sh
cd /home/kurums22/github-deploy
/home/kurums22/nodevenv/web/22/bin/node scripts/quick-publish.cjs rollback
```

Belirli eski Quick Deploy yedeği gerekiyorsa `rollback` sonrasında hata çıktısındaki tam `quick-*` klasörünü verebilirsiniz. Restore önce bütün backup checksum’larını/yollarını ve güncel dosyaların beklenmedik değişiklik taşımadığını kontrol eder. Sonradan değişmiş dosyada otomatik üzerine yazmaz. Yalnız bu release’in yeni oluşturduğu, hash’i hâlâ eşleşen dosyaları kaldırır. Storage, güncel kullanıcı dosyaları, DB ve nodevenv silinmez. Eski API sürümü yeni health alanlarını içermeyebilir; geri dönüşün ardından eski sürümün gerçek giriş/sonuç/DB kabulü ayrıca yapılmalıdır.

## DB yedeği ve gerçek hosting kapıları

**Yeni bağımlılık veya DB migration yoktur.** Mevcut 44 migration ve üretilmiş Client salt okunur doğrulandı. Bu yüzden bu sürümün uygulama geri dönüşü ters migration veya DB restore gerektirmez. İleride şema değişirse uyumlu DB yedeği/restore provası tamamlanmadan yayın yapılmamalıdır; Quick Deploy eksik migration/Client’ı atlamaz veya otomatik uygulamaz.

Kullanıcının bildirdiği eski yedek `/home/kurums22/release-backups/pre-v172-20261208-233245` API/Web/nodevenv/storage içerir. PostgreSQL yedeği alınamamış, pg_dump/pg_restore bulunamamış ve restore provası yapılmamıştır. Yeni uygulama yedeği bu eksikliği kapatmaz.

[cPanel’in SQL backup ayarı PostgreSQL’i kapsamaz](https://docs.cpanel.net/whm/backup/backup-configuration/). [Tam hesap arşivi şemasında `psql` alanı tanımlıdır](https://docs.cpanel.net/knowledge-base/backup/backup-tarball-contents/); bunun gerçek Metis hesabında etkin/erişilebilir olduğu veya harici DB’yi kapsadığı varsayılmaz. Sağlayıcıdan bu PostgreSQL’in yerel/harici konumuna uygun geri yüklenebilir yedek yöntemi ve ayrı boş DB’de restore kanıtı alınmalıdır. Bu işlem için uydurma pg_dump yolu veya çalıştığı doğrulanmamış komut verilmedi.

Yayın öncesi açık işletim işleri: hukuki metinlerin gerçek işletme bilgileriyle tamamlanması; cPanel runtime ortamının korunması; gerçek öğrenci/üye/MFA ve CAPTCHA/SMTP kabulü. Eski `cf10a08c-b57d-4ac8-b323-ffe1645e19be` CAPTCHA takibi kendiliğinden kapanmış sayılmaz. Yayına kullanıcı onayı gerekir.

## Test sonuçları

- **449/449** Node regresyonu: önceki 441 + 8 yeni. Test Merkezi raporu güncel kaynak digest’iyle üretilir.
- **54/54** sentetik yayın testi: önceki testler korunur; kilit, disk, commit/DB/Web sürüm hataları, eski/bozuk CSS, backup/restore, bozuk yedeğin yazmadan reddi ve health sırasında kilidin korunması dahil.
- Gerçek yerel PostgreSQL/HTTP: mevcut üyelik/SMTP/MFA **8 grup**, platform/kurum izolasyonu **14 grup**, yeni portal/şifre/tercih/health **6 grup** geçti. SMTP testi gerçek localhost konuşmasıdır; internet gelen kutusu teslimatı değildir.
- API TypeScript/üretim build ve Next.js üretim build başarılı. Önceden var olan v164/v167 autoprefixer uyarıları raporda gizlenmez. Prisma validate, 44 migration checksum/Client kapısı, static preflight ve `git diff --check` başarılı.
- `verify-release` yalnız **http://localhost:4000 / http://localhost:3198** hedeflerinde API/DB/Web/commit/JS/CSS doğruladı. Betiğin “Canlı yayın doğrulandı” satırı bu testte canlı alan adına yönelik değildir.
- E-posta HTML’i üç şablon × 390/700 px: **6 yerel Chromium görünümü**; tek logo, okunur metin ve taşma kontrolü geçti. CID görüntüsü yerel render için data URL’ye çevrildi. Gmail/Outlook motorları veya teslimatı test edilmedi.
- **13 tarayıcı senaryo grubu geçti.** Son sonuç `test-results/v173/browser.json`; gerçek portal/numara/üye/admin/öğrenci araç akışları, yeni yerel medya, eski kartların görünürlüğü, ortak layout, eski mesajı okuma/yeni yanıt, durdurma, yeni sohbet, dört genişlik/temalar/azaltılmış viewport, demo ve şifre göstergesi kontrol edilir. Uzun cevap ve üyelik UI geçişleri açıkça sentetik yanıtlardır; gerçek üyelik/OTP ayrıca HTTP/SMTP testinden geçmiştir.

Çalıştırılmayanlar: canlı deploy/health, gerçek cPanel disk/Passenger yeniden başlatma/rollback provası, production DB yedeği/restore, gerçek Google CAPTCHA, harici SMTP teslimatı, Gmail/Outlook istemcileri, fiziksel iOS/Android klavyesi, Firefox/Safari ve geniş yük testi. Mevcut bağımlılıklar için yeni npm audit/pentest yapıldığı iddia edilmez.

Son derleme temiz başlatılarak commit/DB/JS/CSS doğrulaması ve portal/üye tarayıcı duman testi de geçti. İş sonunda bu oturumun API/Web servisleri ve başlatılan sentetik PostgreSQL konteyneri durduruldu; test verileri silinmedi.

Ham sentetik kanıtlar `test-results/v173/` ve `test-results/stabilization/` altındadır; token/SMTP fixture içerdiğinden Git’e eklenmez.

## Değiştirilen dosyalar

- `.gitignore`
- `CHANGELOG.md`
- `PROJECT_MEMORY.md`
- `README.md`
- `apps/api/assets/test-center-report.json`
- `apps/api/lib/dealer-capabilities.ts`
- `apps/api/lib/password-policy.ts`
- `apps/api/package.json`
- `apps/api/scripts/copy-assets.cjs`
- `apps/api/src/audit-maintenance.ts`
- `apps/api/src/audit-retention.ts`
- `apps/api/src/auth.ts`
- `apps/api/src/email-preferences.ts`
- `apps/api/src/mail-service.ts`
- `apps/api/src/mail-template.ts`
- `apps/api/src/member-registration.ts`
- `apps/api/src/password-mail.ts`
- `apps/api/src/password-recovery-routes.ts`
- `apps/api/src/passwords.ts`
- `apps/api/src/server.ts`
- `apps/api/src/student-portal.ts`
- `apps/web/app/api/release/route.ts`
- `apps/web/app/api/tool-session/route.ts`
- `apps/web/app/assistant-surface.tsx`
- `apps/web/app/assistant-thinking.tsx`
- `apps/web/app/assistant-v172.css`
- `apps/web/app/audio-cutter.tsx`
- `apps/web/app/email-preferences.tsx`
- `apps/web/app/eposta-tercihleri/page.tsx`
- `apps/web/app/home-scenes.tsx`
- `apps/web/app/image-tools.tsx`
- `apps/web/app/kullanim-kosullari/page.tsx`
- `apps/web/app/login/page.tsx`
- `apps/web/app/panel/help-controls.json`
- `apps/web/app/panel/page.tsx`
- `apps/web/app/panel/password-setup.tsx`
- `apps/web/app/panel/registration-requests.tsx`
- `apps/web/app/password-field.tsx`
- `apps/web/app/pdf-duzenleyici/editor.tsx`
- `apps/web/app/pdf-duzenleyici/tool-catalog.ts`
- `apps/web/app/student-account-password.tsx`
- `apps/web/app/student-workspace.tsx`
- `apps/web/app/styles.css`
- `apps/web/app/tools-dashboard.tsx`
- `apps/web/app/uye-ol/page.tsx`
- `apps/web/app/verilerinizin-guvenligi/page.tsx`
- `apps/web/lib/tool-icons.json`
- `apps/web/middleware.ts`
- `apps/web/next.config.ts`
- `apps/web/package.json`
- `apps/web/scripts/release-headers.cjs`
- `docs/v139-help-inventory.json`
- `docs/v173-release-report.md`
- `index.html`
- `package-lock.json`
- `package.json`
- `scripts/quick-deploy.cjs`
- `scripts/quick-publish.cjs`
- `scripts/verify-release.cjs`
- `tests/e2e/v173-browser.cjs`
- `tests/e2e/v173-http.cjs`
- `tests/e2e/v173-serve.cjs`
- `tests/quick-deploy.test.cjs`
- `tests/run.ts`
- `tests/v114.test.ts`
- `tests/v167.test.ts`
- `tests/v173.test.ts`
- `tests/verify-release.test.cjs`
