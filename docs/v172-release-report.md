# KurumsalSınav v1.7.2 — teslim raporu

8 Aralık 2026. Mevcut proje üzerinde uygulandı; yeniden yazım, yeni uygulama bağımlılığı veya migration yok. **Canlı yayın ve push yapılmadı.**

## Korunan stabilizasyon

Kabul edilen v1.7.1 çalışması önce `56b65a1` (`Fix v1.7.1 registration, tool sessions and homepage stability`) commit'iyle korundu. Önceden mevcut `docs/v149-page-stage.patch` bu commit'e ve v1.7.2 kapsamına alınmadı. Önceki dosya yedeği ve [stabilizasyon raporu](stabilization-2026-12-08.md) korundu. Kaynak, API, Web, lockfile ve statik sürüm etiketi 1.7.2'ye eşitlendi.

## Yeni arayüz

- Ortalanmış özgün K işareti, oturumdan gelen gerçek ilk ad ve İstanbul saatine göre güncellenen karşılama. Başka bir markanın logosu/model seçicisi kullanılmadı. Bu iletide referans görsel dosyası bulunmadığı için görsele birebir karşılaştırma yapıldığı iddia edilmiyor; yazılı brief esas alındı.
- Canlı asistan ve ana sayfa tanıtımı aynı `AssistantSurface`, logo ve tasarım tokenlarını kullanır. Düşük yoğunluklu sabit nokta deseni, opak yüzeyler, lacivert/mavi/gri renkler ve açık/koyu tema. Blur, backdrop-filter, blend veya yoğun saydam katman eklenmedi.
- Yatay, yuvarlatılmış, 180 px'e kadar büyüyen textarea; 500 karakterlik mevcut sınır; Enter gönderir, Shift+Enter yeni satır ekler. IME composition sırasında Enter göndermez. Boş metinde gönderim kapalıdır.
- Beklerken soru ve yükleniyor göstergesi; mevcut AbortController ile **yanıt beklemeyi durdurma**. Bu, sunucudaki bir model üretimini durdurma özelliği olarak sunulmaz. Önceki mesajlar korunur ve iptalden sonra gecikmiş yanıt eklenmez.
- Kullanıcı sorusu ile sade asistan yanıtı ayrıldı. Başlık/liste/kalın metin/kod/HTTPS veya yerel bağlantı/tablo için sınırlı güvenli Markdown; ham HTML React metni olarak kaçışlanır. Yanıt ve yapılandırılmış sonuç satırları kopyalanabilir; başarısız kopyalama açıkça gösterilir.
- Mevcut 12 mesaj sınırı, mesaj kimlikleri, sınav bağlamı, soru örnekleri, sonuç/analiz/video eylemleri, yeni sohbet, tekrar deneme ve oturum değişiminde iptal korundu. Yeni sohbet mevcut bağlam temizleme işlemini kullanır.
- API/yetkilendirme/sonuç erişimi değiştirilmedi. Mevcut canlı asistan öğrenci akışıdır. Projede bağımsız bir öğretmen rolü veya öğretmen chatbot API'si bulunmadığı için yeni rol/servis oluşturulmadı. Ortak karşılama yardımcı fonksiyonu mevcut personel rollerine sınav odaklı metin sağlar; bu bir erişim yetkisi vermez.
- Asistan API'si dosya eki kabul etmiyor. Bu nedenle işlevsiz ekleme/kaldırma veya model seçimi kontrolü eklenmedi; başka modüllerin dosya yükleme yetkileri asistan eki gibi gösterilmedi.

## Ana sayfa tanıtımı

Mevcut tek Öğrenci Asistanı bölümü değiştirildi; sayfa sırası ve bağlantıları korundu. 11 saniyelik sonlu senaryo: karşılama → soru yazımı → gönderme göstergesi → kullanıcı mesajı → hazırlanıyor → kısa yanıt → öncelikli kazanım/çalışma önerisi → tekrar izle.

Tanıtımda “ÖRNEK GÖRÜNÜM · CANLI SOHBET DEĞİLDİR” etiketi bulunur. Yalnız sentetik içerik kullanır; asistan API isteği, model seçimi veya kişisel öğrenci verisi yoktur. Var olan tek ScenePlayer saati, görünürlükte duraklama ve azaltılmış hareket desteği kullanılır. Azaltılmış harekette ara yükleniyor/yazım adımları kaldırılır; nihai içerik okunur kalır.

## Görseller

Görseller bu oturumdaki son üretim derlemesinden Chrome ile alındı. Canlı hesaplar yerine önceki izole test veritabanındaki sentetik öğrenci kullanıldı; ekrandaki ad uygulamaya sabit yazılmadı.

| Görünüm | Görsel |
|---|---|
| Karşılama — masaüstü / açık | [Aç](v172-gorseller/welcome-desktop-light.png) |
| Sohbet — masaüstü / açık | [Aç](v172-gorseller/chat-desktop-light.png) |
| Tanıtım — karşılama aşaması | [Aç](v172-gorseller/home-animation-welcome.png) |
| Tanıtım — tamamlanmış / masaüstü | [Aç](v172-gorseller/home-animation-1440-light.png) |
| Mobil karşılama — 390 px / açık | [Aç](v172-gorseller/welcome-390-light.png) |
| Mobil sohbet — 390 px / koyu | [Aç](v172-gorseller/chat-390-dark.png) |
| Masaüstü karşılama — koyu | [Aç](v172-gorseller/welcome-1440-dark.png) |
| Mobil tanıtım — koyu / azaltılmış hareket | [Aç](v172-gorseller/home-animation-390-dark.png) |

![Yeni karşılama](v172-gorseller/welcome-desktop-light.png)

![Yeni sohbet](v172-gorseller/chat-desktop-light.png)

![Mobil koyu sohbet](v172-gorseller/chat-390-dark.png)

## Test sonuçları

- Tam mevcut regresyon: **441 geçti, 0 başarısız**. Kabul edilen 438 test korunur; üç yeni test kişiselleştirme/saat/rol, güvenli Markdown ve geçmiş sözleşmesini doğrular.
- Son UI düzeltmeleri sonrasında 21 hedefli envanter/asistan/stabilizasyon kontrolü geçti.
- Dağıtım, migration kapısı ve sürüm doğrulama betiklerinin **41 sentetik yerel testi** geçti. İlk kısıtlı ortam koşusu soket/alt süreç gereksinimlerinde tamamlanamadı; uygun çalışma izinleriyle aynı yerel testler geçti. Canlı deploy betiği çalıştırılmadı.
- API TypeScript ve son Next.js üretim derlemesi başarılı. `check:static` ve `git diff --check` başarılı.
- Yerel `verify-release` API **1.7.2**, panel HTML ve son JS chunk hash'inin eşleştiğini doğruladı. Betiğin standart “Canlı yayın doğrulandı” çıktısı burada localhost hedefleri içindir; canlı doğrulama yapıldığı anlamına gelmez.
- İzole veritabanında **44 migration**, checksum zinciri ve üretilmiş Prisma Client uyumu salt okunur doğrulandı; yeni migration eklenmedi.

8 tarayıcı senaryo grubu geçti: gerçek öğrenci karşılama/API yanıtı; multiline/Enter/Shift+Enter; kopyalama; önceki mesaj kimliğinin korunması; beklemeyi durdurma/geç gelen yanıt; açık bağlantı hatası ve gerçek API'ye tekrar deneme; yeni sohbet/soru seçici; temalar/mobil ve sonlu ana sayfa tanıtımı. Ayrıntılar `test-results/v172/browser.json` içindedir.

320, 390, 768 ve 1440 px ile açık/koyu temalarda yatay taşma kontrol edildi. Eski mobil flex-direction ve koyu tema seçenek renkleri görsel incelemede yakalanıp giderildi; textarea alanının form genişliğinin %60'ından büyük ve yönünün yatay olduğu, seçenek arka planlarının eşit olduğu son testte ölçüldü. Durdur düğmesinin durum değişirken formu yeniden gönderme hatası da testte yakalandı; ayrı düğme kimliği ve preventDefault ile giderildi.

Beklenmeyen tarayıcı konsol/çalışma zamanı hatası yok. Yalnız arayüz hata/tekrar deneme testi için bilinçli üretilen 503 ayrı `expectedErrors` kaydındadır. Başarılı sohbet ekran görüntüleri gerçek yerel API yanıtlarıdır; hata/iptal testinde yalnız ilgili isteğin cevabı/gecikmesi test aracıyla kontrol edildi.

## Performans ve kapsam sınırları

Tanıtımın asistan uçlarına **0 isteği** ölçüldü. Ekran dışında ScenePlayer `data-playing=false` oldu ve zamanının 200 ms boyunca değişmediği doğrulandı. Döngüsüz bitiş ve tekrar davranışı geçti. Demo için yeni zamanlayıcı/AI servisi eklenmedi. Son build'de ana sayfa First Load JS 121 kB; `/sonuclarim` 147 kB'dır. Bu build çıktıları hızlanma veya gerçek cihaz Core Web Vitals kanıtı olarak sunulmuyor.

Daraltılmış mobil viewport ile klavye açılmasına benzer alan kontrolü yapıldı; gerçek iOS/Android yazılım klavyesi ve fiziksel cihaz testi yapılmadı. Bu sürümde Edge, Firefox ve Safari işlevsel testleri tekrarlanmadı. Gerçek Windows GPU/DPI/renk profili sorunu ve canlı Google CAPTCHA/SMTP teslimatı doğrulanmış sayılmıyor.

## Canlı yayın hazırlığı ve açık maddeler

[Yayın, DB yedeği, log erişimi, migration kapısı ve geri dönüş planı](v172-live-readiness.md) hazırdır. Mevcut quick-deploy yedek/otomatik rollback yapmadığından önce çalışan iki artifact ve ayrı DB/storage yedeği gerekir. Eski manual-deploy içindeki v1.4.x doğrulamaları v1.7.2 için hazırmış gibi kullanılmadı.

Canlı ayarlar, gerçek log yolu ve migration durumu erişim olmadan onaylanmadı. `cf10a08c-b57d-4ac8-b323-ffe1645e19be` CAPTCHA maddesi açık. Canlı kullanıcı kaydı/CAPTCHA/SMTP ve gerçek Süper Admin araç erişimi kontrollü kabulü yayın kapısıdır. **Kullanıcı onayı olmadan canlı yayın yapılmayacak.**

v1.7.2 DB değişikliği içermediği için geri dönüş, yayından önce alınan çalışan API/Web artifact'larının birlikte geri konulmasıdır. Veritabanı reseti, ters migration veya kullanıcı kayıtlarının silinmesi gerekmez. `56b65a1` kaynak karşılaştırma noktasıdır; canlıda çalışmış artifact olarak varsayılmaz. Yeni yazımları kaybettirebilecek dump restore ayrı veri kurtarma kararıdır.

## Değiştirilen dosyalar

- `CHANGELOG.md`
- `PROJECT_MEMORY.md`
- `README.md`
- `apps/api/package.json`
- `apps/web/app/assistant-composer.tsx`
- `apps/web/app/assistant-content.tsx`
- `apps/web/app/assistant-surface.tsx`
- `apps/web/app/assistant-v172.css`
- `apps/web/app/home-scenes.tsx`
- `apps/web/app/layout.tsx`
- `apps/web/app/panel/campus-settings.tsx`
- `apps/web/app/panel/help-controls.json`
- `apps/web/app/student-assistant-question-picker.tsx`
- `apps/web/app/student-result-panel.tsx`
- `apps/web/app/student-workspace.tsx`
- `apps/web/app/ui-icon.tsx`
- `apps/web/lib/assistant-presentation.ts`
- `apps/web/package.json`
- `docs/v139-help-inventory.json`
- `docs/v172-gorseller/chat-390-dark.png`
- `docs/v172-gorseller/chat-desktop-light.png`
- `docs/v172-gorseller/home-animation-1440-light.png`
- `docs/v172-gorseller/home-animation-390-dark.png`
- `docs/v172-gorseller/home-animation-welcome.png`
- `docs/v172-gorseller/welcome-1440-dark.png`
- `docs/v172-gorseller/welcome-390-light.png`
- `docs/v172-gorseller/welcome-desktop-light.png`
- `docs/v172-live-readiness.md`
- `index.html`
- `package-lock.json`
- `package.json`
- `scripts/help-inventory.cjs`
- `tests/e2e/v172-browser.cjs`
- `tests/e2e/v172-serve.cjs`
- `tests/run.ts`
- `tests/v172.test.ts`
- `docs/v172-release-report.md` — bu rapor.
