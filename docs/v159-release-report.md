# KurumsalSınav v1.5.9 yerel teslimi

1 Aralık 2026. Temel canlı yayın commit’i `6c01c3a` (v1.5.8). Çalışma yerelde yapıldı. Başlangıçta değişmiş olan `docs/mobile-menu-fix.md`, `docs/v142-release-report.md` ve mevcut izlenmeyen dosyalar korundu. Git add/commit/push/pull/reset, dal değiştirme, PR veya Quick deploy yapılmadı. Veridyen, cPanel ve canlı veritabanında işlem yapılmadı.

## Kesintisiz numara erişimi ve yetki sınırı

Eski akışta numarayla sorgu yalnız özetleri istemcide tutuyordu. Panelin `reports`, `analysis`, `assistant` ve `games` geçişleri kişisel portal token’ı olmadığı için aynı kod kutusunu açıyordu. Bu kutu ve panel içindeki kodla yükseltme akışı kaldırıldı.

Yeni `POST /api/student-portal/login-number`, il/ilçe/kurum seçimini ve kurumun mevcut numarayla paylaşım iznini sunucuda denetler. Yayımlanmış sonuçlardaki tekil öğrenci eşleşmesini çözer ve **20 dakika geçerli**, yalnız o kurum/öğrenci/yıl kapsamına bağlı bir `STUDENT_NUMBER` erişimi verir. Kullanıcıya kod yazdırılmaz; e-posta, parola, yeni öğrenci hesabı veya `StudentPortal` kaydı oluşturulması gerekmez. Mevcut JWT doğrulama ve portal API/PDF altyapısı kullanılır.

İstemci önce Matrix geçişini gösterir; gerekli panel verileri hazır olunca Ana Sayfa ve sol menü açılır. Sabit animasyon beklemesi eklenmedi. Sınavlarım, Karnelerim, Karnemi Aç, PDF İndir, Analizim ve kişisel asistan aynı erişimle çalışır. Sayfa yenilenince aynı tarayıcı oturumu geri açılır. Giriş yöntemleri ve v1.5.8’in renkli tasarımı korunur. Eski 24 karakterli kişisel kodla doğrudan giriş ayrıca çalışmaya devam eder.

Her kişisel istekte kurumun etkinliği/numarayla paylaşım izni, akademik yıl, mevcut yayımlanmış sonuçlar ve öğrenci eşleşmesi tekrar denetlenir. İmzalı kapsamdaki öğrenci/kurum/yıl istemcinin sorgu veya gövde alanlarıyla değiştirilemez. Karne kimlikleri sınav, yıl ve eşleşen öğrenciye bağlıdır. Başka öğrencinin karne kimliği veya asistan bağlamı reddedilir. Bu token normal hesap ya da yönetici API’sinde kullanılamaz. Ad/kimlik kanıtı çelişkisi kapalı sonuç verir; yayından kaldırılan/silinen sonuçlar veri kümesinden çıkarılır.

**Kimlik doğrulama sınırı:** Kurum ve öğrenci numarası, tarayıcıdaki kişinin gerçekten o öğrenci olduğunu tek başına kanıtlamaz. Bu sürüm, istenen doğrudan numara erişimini **kurumun numarayla paylaşım iznine ve sunucunun tekil kayıt eşleşmesine** dayandırır; bunu gerçek kişi kimlik doğrulaması diye sunmaz. Aynı oturumdan başka öğrenciye geçiş testlerle engellendi. Ancak başka bir numarayla **yeni giriş yapan** kişinin kim olduğu, ek kimlik kanıtı olmadan ayırt edilemez. API kabulü iki ayrı numara girişinin birbirinden farklı kapsam aldığını da doğrular. Daha güçlü kişi doğrulaması isteyen kurumlar mevcut kodlu yöntemi kullanabilir; yönetici ayarındaki açıklama artık numara yönteminin karne/PDF/analiz/asistan erişimi verdiğini açıkça söyler. Kurumların kayıtlı yöntemi bu çalışma tarafından topluca değiştirilmedi.

Eski `POST /lookup-number` özet yanıtına yeni ad/kimlik alanı, cevaplar veya ayrıntılı analiz eklenmedi. Öğrenci adı, panelde zaten izinli olan kendi raporundaki addan; hesap yolunda mevcut hesap kaydından alınır. Tutarlı ad bulunmazsa sade karşılama gösterilir.

## Oyunların ayrı erişimi

`GET /api/student-portal/games/availability` yalnız etkin kurum/yılın izinli oyunlarını verir. Kişisel kod veya kişisel karne grant’i istemez; öğrenci verisi döndürmez. Kapatılmış yıl, olmayan/uygun olmayan yıl ve kurumun izin vermediği oyun reddedilir. Panel oyun için kod formu açmaz. Numara ile paylaşım kapatılsa da oyunların kendi izin denetimi bağımsızdır. Mevcut hesap oyun yolu korunur.

## İl, ilçe ve kurum seçicileri

**Önceki ani kapanmanın kesin canlı nedeni doğrulanamadı.** Değişiklik öncesi v1.5.8 üretim derlemesi yerel Chrome’da denendi: ilin ilk tıklaması, il seçenekleri yanıtından sonrası, ilçenin ilk tıklaması ve kurumun ilk tıklamasında `:open=true` ölçüldü. Önceki canlı kapanma bu oturumda yeniden üretilemedi. [Değişiklik öncesi ölçüm](../test-results/v159/select-before.json); bu ölçüm betiği v1.5.8 derlemesi gerektirir.

Kaynakta bağımlı seçimlerin `useEffect` içinde temizlenmesi, yükleme sırasında kurum seçicisinin devre dışı kalması, yer değiştiren durum paragrafları ve sonradan değişen native seçenek listeleri vardı. Bunların canlı kapanmanın kesin nedeni olduğu iddia edilmedi. v1.5.9 bu davranışları şu şekilde değiştirdi:

- Üç alan, açık durumu React tarafından tutulan erişilebilir combobox/listbox bileşenini kullanır. Popup, kırpılan kartın dışında bir portalda durur; tetikleyici düğüm veri gelince yeniden oluşturulmaz. Seçenek yanıtı açık durumu veya odağı kapatmaz.
- Açılma tıklama/dokunmayla; kapanma seçim, dışarı tıklama, Tab/odak ayrılması ve Esc ile olur. Oklar, Home/End, Enter/Space ve yazıyla seçenek arama desteklenir.
- İl değişince ilçe ve kurum; ilçe değişince kurum **olay anında** temizlenir. Eski ağ istekleri iptal edilir; geç yanıtlar güncel seçenekleri değiştiremez. İl listesi yanıtında da iptal kontrolü vardır.
- Kurum yüklenirken listesi açılıp yükleniyor durumu görülebilir; sadece yükleniyor olması kontrolü devre dışı bırakmaz. Durum alanı sabittir. Boş liste, hata ve yeniden deneme görünürdür.

Gerçek Chrome’da üç alanın **ilk fare tıklaması** ve **ilk mobil dokunması** ayrı ayrı açık kaldı. Açık kurum listesine yanıt gelirken liste açık, odak aynı düğümde kaldı. Öğrenci numarası alanının yükleme öncesi/sonrası konum farkı **0 px** ölçüldü. Yeniden açma, dışarı tıklama, Esc, klavye seçimi, geciken eski ilçe yanıtı, hata/yeniden deneme ve boş liste de denendi. Mobil test 390 px Chrome dokunma emülasyonudur; fiziksel iOS/Safari veya canlı ortam kabulü yapılmadı.

## Ana Sayfa, ad ve duyurular

Karşılama “Merhaba, Deniz! Hoş geldin ✨” biçimindedir. Sol menüde büyük başlık öğrencinin adı, altında küçük kurum/yıl bilgisi vardır. Farklı veya belirsiz adlardan yanlış bir öğrenci adı seçilmez. Yeni kişisel ad alanı istemek için numara özeti kapsamı genişletilmedi.

Asistan karşılama kartının hemen altındadır. Harf harf metin, üç hızlı soru ve serbest soru alanı korunur. Karşılama bitmeden soru gönderilebilir. Duyurular asistanın altındadır; ilk görünümde tarihe göre **en yeni 3** kısa satır, “Tüm duyuruları gör” ile diğerleri gösterilir. Mobilde uzun adlar yatay taşma üretmez.

- **Yeşil / Yeni Sonuç:** yalnız oturumun kendi yayımlanmış sonucundan oluşturulur; Karnemi Aç ilgili karneye gider.
- **Sarı / Cevap Anahtarı:** mevcut duyuru görünürlük kurallarına uyar; yayımlanmış/etkin anahtar varsa Cevap Anahtarını Aç mevcut detay sayfasını açar.
- **Mor / Yeni Sınav:** ilgili sınav duyurusunu ayırır. Türler ikon ve kısa etiketle de gösterilir.

Duyurulara başka öğrencinin sonuçlarından kişisel satır eklenmez. Manuel kurum duyuruları ve mevcut hedef/tarih/yayın kuralları korunur. Kurumun kendi numarayla erişim, kapalı yıl ve oyun ayarları geçerlidir.

## Doğru web karnesi

Karnemi Aç, sunucudan güncel rapor yetkisini yeniden okur ve **ilgili tek sınavın** renkli web karnesini panelde açar. Genel listeye veya başka sınava düşmez. Listeye dönüş ayrı düğmedir. Bayat bir duyurunun sonucu arada yayından kaldırılmışsa hata gösterilir; başka bir rapor açılmaz ve kod istenmez.

Mevcut puan/net/sıralama kartları, ders kartları, doğru–yanlış–boş dağılımı, uygun geçmiş grafiği, açılabilir kazanımlar ve ayrı PDF İndir korunur. Katsayısız puan sıfır yapılmaz. PDF sunucuda mevcut erişimi yeniden denetler. Açık/koyu tema, 1440 px masaüstü, 390 px telefon ve azaltılmış hareket kontrol edildi.

## Kabul sonuçları

- `npm test`: **361/361 başarılı**.
- API ve Web üretim derlemeleri/tür kontrolleri: **başarılı, v1.5.9**.
- `npm run check:static` ve `git diff --check`: başarılı.
- `node tests/e2e/v159-http.cjs`: **7 grup başarılı**. Numara erişimi, özet kapsamının korunması, aynı erişimle gerçek PDF/analiz/asistan, diğer öğrenci/bağlam/JWT/yetki yolu reddi, yayın kaldırma, kurum/yıl ve oyun kısıtları, eski kod yolu, hesap/portal gerektirmeyen **akademik yılı boş eski kayıt** ve kimlik belirsizliği. [HTTP kanıtı](../test-results/v159/http.json), [gerçek PDF](../test-results/v159/number-report.pdf).
- `node tests/e2e/v159-browser.cjs`: **7 grup başarılı**. Fare/klavye ve dokunma seçici kabulü, dört ekran/tema görünümünde numarayla kesintisiz panel, doğru karne/PDF, en fazla üç duyuru, gerçek cevap anahtarı detay sayfası, analiz/asistan/oyun ve oturumu geri açma; ayrıca mevcut kişisel kodla giriş. Her numara görünümünde **1 giriş / 0 kişisel kod isteği** ölçüldü. [Tarayıcı kanıtı](../test-results/v159/browser.json).
- `node tests/e2e/v159-panel.cjs`: **3 grup başarılı**. Yazı animasyonu bitmeden serbest soru, bağlamlı matematik takibi, bayat duyurunun güncel yayın kontrolü, aynı sınava dönüş, azaltılmış hareket, mobil uzun duyurular ve açılabilir kazanımlar. [Ek panel kanıtı](../test-results/v159/panel.json).

Bütün veriler sentetiktir. Mevcut 37 migration yalnız `127.0.0.1:55455 / ks155 / v159` ayrı şemasına uygulandı. `tests/e2e/v159-env.cjs` farklı DATABASE_URL değerini reddeder. API 4160, Web `NEXT_PUBLIC_API_URL=http://127.0.0.1:4160` ile 3160 portunda çalıştırıldı. Tarayıcı ağı localhost/127.0.0.1 dışına kapalıdır. Yerel kabulde insan doğrulama sağlayıcıları kapalı, istek sınırı deposu bellektedir; bunlar yayın ayarı değildir. Fixture yalnız `/tmp/ks159-fixture.json` dosyasında 0600 izinlidir; token’lar kanıt JSON’larına veya rapora yazılmadı.

Kabul sonunda bu görevde açılan API/Web süreçleri durduruldu; `ks155-local-test` konteyneri başlangıçtaki durdurulmuş durumuna geri getirildi. Sentetik test verileri ve kanıt dosyaları korundu.

Bu sürüm **yeni migration gerektirmez**. Yerel adresler yayın ayarı değildir. Yayın sırasında v1.5.9 API/Web mevcut yayın ortamı değişkenleriyle yeniden derlenmelidir. Canlı yayın kullanıcıya aittir.

## Görsel kanıtlar

| Ana Sayfa | Açık tema | Koyu tema |
| --- | --- | --- |
| Masaüstü | [1440 px](v159-gorseller/ana-sayfa-masaustu-acik.png) | [1440 px](v159-gorseller/ana-sayfa-masaustu-koyu.png) |
| Telefon | [390 px](v159-gorseller/ana-sayfa-telefon-acik.png) | [390 px](v159-gorseller/ana-sayfa-telefon-koyu.png) |

[İlk tıklamada açık il](v159-gorseller/il-ilk-tiklama.png), [dokunma ve yanıt sonrasında açık kurum](v159-gorseller/kurum-yanit-sonrasi-dokunma.png), [tek sınavın web karnesi](v159-gorseller/karne-masaustu-koyu.png), [telefon karnesi](v159-gorseller/karne-telefon-koyu.png), [kompakt renkli duyurular](v159-gorseller/duyurular-telefon-koyu.png), [serbest soru ve takip](v159-gorseller/asistan-serbest-takip.png), [açılan cevap anahtarı detayı](v159-gorseller/cevap-anahtari-detayi.png).

Yerel tekrar: API’yi derleyip `node tests/e2e/v159-serve.cjs` ile fixture/API hazırlayın; Web’i yerel API adresiyle derleyip başlatın. HTTP kabulünden sonra, gerçek istek sınırlarını değiştirmeden ayrı tarayıcı oturumları denemek için yalnız test API süreci `--reuse` ile yeniden başlatılabilir. Ardından tarayıcı ve ek panel betikleri çalıştırılır. `v159-select-before.cjs` yalnız değişiklik öncesi v1.5.8 derlemesine ait karşılaştırma ölçümüdür.

## Ek kurum seçeneği — numara varsayılanı / kod tercihi

Admin → Kurumlar listesine her kurum için **Öğrenci sonuç erişimi** seçeneği eklendi: **Öğrenci numarası (varsayılan)** veya **Erişim koduyla giriş**. Değişiklik yalnız o kurumun mevcut paylaşım alanını kaydeder; kurum bilgilerini, aktif yılı veya yılın kapanma durumunu yeniden yazmaz. Kod seçilince **Erişim kodu ver** bağlantısı mevcut kod oluşturma ekranını açar. Geri dönüldüğünde liste güncel tercihi tekrar okur.

Yeni kurumların mevcut veritabanı varsayılanı zaten numaradır. Yeni migration veya eski kurumları topluca sıfırlayan işlem eklenmedi. Sınav kaydı sırasında açık yıldaki numara yöntemi sonuçları otomatik yayımlar; açıkça seçilmiş kod yöntemi sonraki sınav okumasında korunur. Kodlu yöntemin mevcut yayın onayı kuralları değişmez.

`node tests/e2e/v159-school-access.cjs` gerçek yerel API, TXT önizleme/değerlendirme ve admin tarayıcısı ile başarılı: yeni kurumda numara varsayılanı ve ilk TXT’nin otomatik yayını; adminin kod tercihi; ikinci TXT’de kod tercihinin korunması ve numara girişinin kapanması; iki erişim kodunun oluşturulması ve kodla giriş; yeniden numara yöntemine dönüş. Token veya kodlar kanıt JSON’una/görsele yazılmadı. [Kabul kaydı](../test-results/v159/school-access.json), [kurum seçeneği](v159-gorseller/kurum-erisim-secimi.png). Bu ek sonrası **361 test ve API/Web üretim derlemeleri** yeniden başarılıdır. Canlı işlem yapılmadı.

## Bu sürümde değişen dosyalar

- `CHANGELOG.md`
- `apps/api/lib/student-notices.ts`
- `apps/api/package.json`
- `apps/api/src/reader-routes.ts`
- `apps/api/src/server.ts`
- `apps/api/src/student-number-access.ts`
- `apps/api/src/student-portal.ts`
- `apps/api/src/student-services.ts`
- `apps/web/app/layout.tsx`
- `apps/web/app/panel/help-controls.json`
- `apps/web/app/panel/school-management.tsx`
- `apps/web/app/panel/student-code-management.tsx`
- `apps/web/app/student-arcade.tsx`
- `apps/web/app/student-location-select.tsx`
- `apps/web/app/student-portal.tsx`
- `apps/web/app/student-result-panel.tsx`
- `apps/web/app/student-workspace.tsx`
- `apps/web/app/v159.css`
- `apps/web/package.json`
- `docs/v139-help-inventory.json`
- `docs/v159-gorseller/ana-sayfa-masaustu-acik.png`
- `docs/v159-gorseller/ana-sayfa-masaustu-koyu.png`
- `docs/v159-gorseller/ana-sayfa-telefon-acik.png`
- `docs/v159-gorseller/ana-sayfa-telefon-koyu.png`
- `docs/v159-gorseller/asistan-serbest-takip.png`
- `docs/v159-gorseller/cevap-anahtari-detayi.png`
- `docs/v159-gorseller/duyurular-telefon-koyu.png`
- `docs/v159-gorseller/il-ilk-tiklama.png`
- `docs/v159-gorseller/karne-masaustu-koyu.png`
- `docs/v159-gorseller/karne-telefon-koyu.png`
- `docs/v159-gorseller/kurum-erisim-secimi.png`
- `docs/v159-gorseller/kurum-yanit-sonrasi-dokunma.png`
- `docs/v159-release-report.md`
- `index.html`
- `package-lock.json`
- `package.json`
- `tests/e2e/v159-browser.cjs`
- `tests/e2e/v159-env.cjs`
- `tests/e2e/v159-http.cjs`
- `tests/e2e/v159-panel.cjs`
- `tests/e2e/v159-school-access.cjs`
- `tests/e2e/v159-select-before.cjs`
- `tests/e2e/v159-serve.cjs`
- `tests/run.ts`
- `tests/v159.test.ts`
