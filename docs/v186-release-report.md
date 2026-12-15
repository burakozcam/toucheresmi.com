# KURUMSALSINAV v1.8.6 sürüm raporu

Çalışma: 16 Aralık 2026, Europe/Istanbul. Başlangıç: temiz `77b89a5` / v1.8.5. Ana paket, API, Web, lockfile ve HTML sürümü **1.8.6**.

İki geliştirme talimatı birlikte uygulandı. **Canlı veritabanı okunmadı veya değiştirilmedi. Commit, push, deploy ve migration yapılmadı.** Yeni bağımlılık eklenmedi. Prisma şeması/migration dosyaları, optik fiziksel alanlar, öğrenci eşleştirme motoru, Passenger, cPanel ve yayın yapılandırması değiştirilmedi.

## 1. Katsayı sorununun doğrulanan kapsamı

Canlı GİS-2 sınavının kayıtlı anahtarı, seçilmiş profili ve eski snapshot'ları bu çalışmada okunmadı. Bu nedenle o üretim olayında kullanıcının hangi düğmeye bastığı veya hangi değerlerin saklandığı kesinleştirilmiş değildir. Özgün GİS-2 anahtarı olmadan resmî GİS-2 puan doğrulaması da yapılmadı.

Kodda ve izole kabullerde şu yollar doğrulandı:

- v1.8.5 `ScoringSettings`, O8126'ya özgü küsuratlı referansı **“Varsayılan LGS Katsayıları”** diye etiketliyordu. Bu genel, resmî bir LGS profili değildir.
- Profil/500 hesabı, bileşenin özel `preview` durumunda kalabiliyordu. Kayıt işleyicileri bu uygulanmamış durumu denetlemiyordu; formdaki eski sorular gönderilebiliyordu.
- Elle toplu sınav girişindeki puanlama bileşenine `base` aktarılmıyordu. Önizleme, ayrı alandaki başlangıç puanı yerine sıfır kullanabiliyordu.
- Türkçe virgüllü metin katsayısı ve başlangıç puanı, standart Excel/CSV ayrıştırıcısında doğrudan `Number(...)` ile okunuyordu.
- Eski profil uygulama düğmesi seçilen profilin çoklu işaret kuralını taşımıyordu.

**Motorun açıkça verilmiş geçerli küsuratlı katsayıları sınav adına bakarak 4/1'e ezdiği bir hata doğrulanmadı.** `configuredNewExamProfile` / `missingExamProfile`, açık değerleri koruyor. Eksik katsayılarda mevcut otomatik profil kuralları çalışıyor; O8126'nın otomatik seçimi sınav koduyla sınırlı kalıyor. Genel 500 tahmini mevcut 4/1 bağıl ağırlıklarını soru sayısına göre normalize ediyor; bu katsayılar O8126 referansı değildir.

### Yeni davranış ve uçtan uca kanıt

Ortak puanlama bölümünde mevcut/manuel değerler, kayıtlı profiller, Genel 500 tahmini ve eşit soru ağırlıklı 500 hesabı ayrılıyor. Seçim önce önizleniyor; **uygula** veya **iptal et** işlemi gerekiyor. Uygulanmamış veya geçersiz sayı bulunan önizlemeyle tekli/toplu/mevcut sınav kaydı ve yeniden puanlama onayı engelleniyor. Başlangıç, ders katsayıları, tam doğru puanı, iptal etkisi ve uygulanacak yöntem gösteriliyor. Yanlış cezası sınavın mevcut seçiminden geliyor; yeniden puanlama ve mevcut anahtar düzenlemesinde aynı bölümde düzenleniyor.

Açık profil seçimi sınıf, sınav türü ve ders kapsamıyla doğrulanıyor. O8126 referansı, uyumlu 8. sınıf sınavına **açık seçimle** uygulanabiliyor; GİS-2 adına bakılarak geri alınmıyor. Otomatik kullanım bütün Özdebir sınavlarına genişletilmedi. Profil uygulandıktan sonra sınıf değiştirilirse API de uyumsuz seçimi reddediyor. Manuel değişiklikler profil kaynağını bilinçli olarak manuel hale getiriyor.

| Ders / taban | Korunan değer |
|---|---:|
| Türkçe | 4,112247 |
| Matematik | 4,450104 |
| Fen | 3,776382 |
| Sosyal / İnkılap | 1,829886 |
| Din | 1,768433 |
| İngilizce | 1,418961 |
| Başlangıç | 203,05256 |

Yeni açık seçimlerde profil kimliği/adı, sınıfı ve kaynağı soru JSON'una ekleniyor. Geçmiş sonuçlar kendi soru/katsayı/taban verilerini koruyor. Standart Excel çıktısında eski sütunların ardından isteğe bağlı profil JSON sütunu var; katsayı, taban, çoklu işaret, seçenek sayısı ve kaynak metadata'sı tekrar içeri alınabiliyor. Toplu oluşturmanın ürettiği arşiv Excel'i de aynı ortak dönüştürücüyü kullanıyor.

Kanıt zinciri: **profil → önizleme → açık uygulama → form soruları → multipart/JSON isteği → schema/sınıf kontrolü → saklanan anahtar → worker/opticalSummary → snapshot → PDF/Excel/panel**. Tarayıcıda 90 soruluk tekli oluşturma isteğinde `4.112247`, `203.05256` ve `multipleMark: blank` doğrulandı. Tek öğeli ve çok öğeli sunucu oluşturma testlerinde aynı değerler Prisma double'ına ulaştı ve değerlendirmeye verildi. API düzenleme ve yeniden puanlama da aynı soru şemasını kullanıyor.

### Bağımsız matematik kontrolleri

90 soruluk **sentetik** örnek: Türkçe/Matematik/Fen 20'şer, diğer dersler 10'ar soru. Yanlış böleni 3.

`W = 20 × (4,112247 + 4,450104 + 3,776382) + 10 × (1,829886 + 1,768433 + 1,418961) = 296,94746`

| Durum | Ham hesap | Nihai puan |
|---|---|---:|
| Tam doğru | 203,05256 + W = 500,00002 | 500 |
| Tam boş | 203,05256 | 203,05256 |
| Tam yanlış | 203,05256 − W / 3 | 104,070073333… |
| İlk Türkçe sorusu iptal; kalanlar doğru | 203,05256 + W − 4,112247 | 495,887773 |
| Sözel veya sayısal oturum eksik | Eksik oturuma cevap üretilmez | Puan hesaplanmaz |

Mevcut 0–500 sınırı ve yuvarlama/gösterim kuralları korunur. Beklenen değerler üretim puanlama fonksiyonu çağrılmadan, ayrı aritmetikle karşılaştırıldı. Aynı tarihsel snapshot için PDF'deki üç ondalıklı gösterim, Excel'deki sayısal puan ve hesap ayrıntısındaki nihai puan birlikte test edildi. Bunlar resmî GİS-2 doğru/yanlış veya puan kabulü değildir.

## 2. Sınavı silmeden atomik yeniden puanlama

**Tekrar Değerlendir → sınav seç → Yeni puanlama ayarlarını hazırla → profili/manuel değerleri uygula → Yeniden değerlendirmeyi önizle → ONAYLA → Kapsamın tamamını yeniden değerlendir.**

Önizleme anahtarı veya sonuçları yazmaz. Eski/yeni katsayılar, taban ve yanlış kuralı; etkilenen yükleme/öğrenci/kurum/TXT sayıları; öğrenci puan ve yükleme içi sıra farkları gösterilir. Kurum/genel sıralaması yeni revizyonlardan rapor açılışında hesaplanır; önizlemedeki sıra başlığı yükleme kapsamını açıkça belirtir.

Genel sınav katsayılarını yalnız **SUPER_ADMIN**, bütün kurumlar kapsamında değiştirebilir. Kurum/bayi filtresiyle genel anahtarın kısmen değiştirilmesi reddedilir. Normal, mevcut anahtarla yeniden değerlendirmede önceki bayi/kurum izinleri ve kapsam kuralları korunur. Yetkisiz normal önizlemeye ham anahtar soruları eklenmez.

Güvenlik ve bütünlük:

1. HMAC onayı kullanıcı, kapsam, eski anahtar parmak izi, hedef puanlama, kaynak sonuç/snapshot sürümleri ve 15 dakikalık süreye bağlıdır. Süreyi sunucu belirler; istemcinin önizleme için daha uzun süre istemesi geçersizdir. Başka kullanıcı/kapsam, değişen katsayı/ceza, eski veri veya süresi biten token reddedilir.
2. Puanlama taslağı yalnız katsayı, başlangıç, profil ve değerlendirme kurallarını değiştirebilir. Ders/soru kimliği, doğru cevap, kitapçık konumu, kazanım ve kaynak yapısı değiştirilirse sunucu reddeder.
3. Anahtar revizyon kaydı, yeni anahtar ayarı, güncel cevap PDF'si ve bütün sonuç revizyonları **aynı Serializable transaction** içindedir. Snapshot'lar mevcut worker ile hesaplanır.
4. Öğrenci/cevap/kitapçık kayıtları aynen korunur; eksik oturum tamamlanmış gibi gösterilmez. Eski sonuçlar ve anahtar ayarları silinmez. TXT içeriği değiştirilmez; mevcut arşiv bağlantıları yeni revizyonlara da bağlanır.
5. Hesap ve portal grant'leri mevcut doğrulanmış aktarım yoluyla taşınır. Eski ve yeni öğrenci yayını kontrol için kapanır; mevcut yayınlama akışı kullanılır.
6. Transaction hata verirse yeni PDF dosyası temizlenir. Grant aktarımı hatasında anahtarın, sonuçların ve arşiv/PDF kaydının birlikte geri alınması transaction double'ında test edildi.

Mevcut güvenli sınır **100 yükleme / 5.000 öğrenci kaydı**. Yeni genel katsayı işlemi bu sınırı aşarsa işlem bekletilir; kısmi güncelleme yapılmaz. Gerçek PostgreSQL transaction/hosting kabulü yapılmadı; testler bellek içi Prisma double'ları, dosya sistemi ve gerçek CPU worker kullanır.

Anahtar geçmişi mevcut sınav editöründe okunabiliyor. Önceki ayarlar taslağa alınabiliyor; kayıt yeni revizyon üretir. Eski sonuçlar ayrıca sürüm seçicisinde korunur. Önceki katsayılar yeni puanlama taslağına girilip aynı onaylı akışla uygulanabilir; geçmiş kayıtlar yerinde yeniden yazılmaz.

## 3. Yönetim ekranları, taslak ve kopyalama

- **Tekli oluşturma:** Sınav bilgileri → anahtar/kitapçıklar → puanlama → kazanımlar → son kontrol. Aşamalar arasında alanlar ve dosya bileşenleri korunur. Mevcut Excel/PDF/elle giriş, yayınevi, kapak, yayın seçenekleri ve onaylar devam eder. Sınav tarihi ile yayın tarihi ayrı alanlardır.
- **Son kontrol:** Sınıf, yayınevi, ders/soru sayısı, kitapçıklar, gerçek katsayılar, taban, yanlış kuralı, hata listesi ve yayın seçimleri gösterilir. Sınav kaydı ile öğrenci sonuç yayını ayrı kalır.
- **Toplu dosya yönetimi:** Kompakt özet tablosu; dosya/sınav, yayınevi/sınıf, soru/kitapçık, profil, durum ve işlemler. Düzenleme alanları tam genişlikli ayrıntı satırında açılır. Mobilde özet satırları okunabilir kayıt düzenine geçer. Hataların tamamı gruplu ve açılabilir biçimde korunur.
- **Toplu işlemler:** Seçili dosyalara yayınevi, sınıf ve yanlış kuralı; uyumlu profile açık önizleme/uygulama. Etkilenecek dosyalar gösterilir. Hazır, bekleyen, hatalı ve kaydedilen dosyalar ayrı sayılır. Excel/kitapçık doğrulamaları kaldırılmadı.
- **Mevcut sınav:** Genel bilgi, yayınevi aktarımı, kapak ve dosya/yayın işlemleri korunur. Anahtar editörü puanlama, kitapçık/sorular, kazanımlar, değişiklik özeti ve geçmiş bölümlerine ayrılır. Dört kitapçıklı tablo masaüstünde iç yatay taşma olmadan; mobilde etiketli soru kayıtlarıyla kontrol edildi. Kaydetme alanı erişilebilir kalır; kaydedilmemiş değişiklikler sayfa/panel ayrılışında uyarılır.
- **Taslak:** Mevcut IndexedDB altyapısı kullanılır. Anahtar kullanıcı `sub` + kurum/bayi kapsamına bağlıdır. Oturum değiştiğinde önceki kullanıcının açık form/draft durumu sıfırlanır. Sınav tanımı ve soru tablosu otomatik saklanır; açma ve silme vardır. Öğrenci sonuçları saklanmaz. Özgün dosya nesneleri saklanmaz; yeniden seçme gereği açıklanır. Sorular geri açıldığında elle giriş olarak korunur. Taslak yayına dönüşmez.
- **Sınav kopyalama:** Sunucu yalnız sınav tanımını, soruları, kitapçıkları, kazanımları, katsayıları, tabanı ve değerlendirme kuralını döndürür. Yeni kayıt ayrı ad/ID ile oluşturulur. Kaynak sınav ID'si, öğrenciler, optik TXT'ler, sonuçlar, geçmiş, erişim grant'leri ve yayın bağlantıları kopyalanmaz. Yayın seçimleri kapalı başlar.

Yeni şema veya migration gerekmedi.

## 4. Mevcut yıldızlar, hero ve cam menü

`login-sky.tsx`, özgün yıldız SVG'si, v180/v181 yıldız değerleri ve özel kilit çizimi değiştirilmedi. Aynı bileşen kök yerleşimde **bir kez** tutulur. Hero'da yalnız üst bölümde kırpılır; girişte tam görünür. Alt açık/koyu sayfa bölümleri korunur.

Giriş bağlantısında hero içeriği söner ve gökyüzünün kırpması genişler. Yıldızlar yeniden üretilmez. `/login`, tip sorguları, doğrudan erişim, yenileme, geri/ileri, MFA ve panel yetki kapıları mevcut akışı kullanır. İlk sunucu HTML'inde de gece yüzeyi vardır; görünüm istemci geometrisini beklerken beyaza dönmez.

Teknik kabul:

- Hareketli kayan yıldız **doğal olarak görünürken** geçiş başlatıldı.
- Gökyüzü DOM nesnesi, yıldızın `Animation` nesnesi ve `startTime` değeri aynı kaldı; `currentTime` ilerledi. İzinin doğal bitişi ayrıca kontrol edilir.
- Geri/ileri geçişinde aynı gökyüzü DOM nesnesi korundu.
- 1366/768/375 × açık/koyu için 22 yıldız öğesinin animasyon adı, süre, gecikme, boyut ve iz arka planı v1.8.5 referansıyla eşleşti. Bu, altı farklı görünür yıldız sayısı iddiası değildir; mevcut mobil CSS bazı öğeleri gizler.
- v1.8.5'in beş giriş senaryosunda yıldızsız kart, rota iskeleti, boş ekran ve yetki öncesi panel karesi **0**.

Menüde v169 geçmişindeki blur/glint ve mevcut kaydırma histerezisi incelenip kullanıldı. Üstte geniş, aşağıda yuvarlatılmış cam kapsül olur. Kenar ışığı kısa sürer; sürekli neon değildir. Logo, bağlantılar, tema, bayrak ve giriş düğmesi korunur. Yeni hareketler azaltılmış hareket tercihine uyar; görünmeyen gökyüzü durur.

## 5. LGS sayacı

Hero kısayollarının altında, sağa hizalı ayrı bir cam katmandır. Karneyi/aramayı kapatmaz; mobilde altlarına yerleşir. Gün/saat/dakika/saniye istemcide gerçek saatten hesaplanır; saniyelik ağ isteği veya ana sayfa yeniden render'ı yoktur. Görünmeyen sekmede sayaç zamanlayıcısı durur; dönüşte saat yeniden hesaplanır. Süre negatife düşmez, ilk istemci çıktısı sunucuyla uyumludur.

**Varsayılan tarih boş, sayaç kapalıdır.** MEB tarihi bu çalışmada kesinleştirilmedi veya rakip siteden alınmadı. Eski kullanılmayan sabit tarih yeni hero sayacına bağlanmadı. Tarihsiz durumda sayı yerine açıklama gösterilir.

**Ana Sayfa İstatistikleri → LGS geri sayımı**: SUPER_ADMIN tarih, Europe/Istanbul saati, kaynak ve resmî doğrulama durumunu düzenler. Resmî işaretlemede MEB alan adlı HTTPS kaynak gerekir; doğrulama yöneticinin sorumluluğundadır. Planlanan tarih açıkça resmî olarak doğrulanmadığı etiketiyle gösterilir. Ayar mevcut özel depolama dizininde `settings/lgs-countdown.json` olarak, 0600 izinle; revizyon kontrolü, kilit ve atomik yeniden adlandırmayla tutulur. Veritabanı tablosu eklenmez.

## 6. On iki ayrı tanıtım sahnesi

Ortak büyük dış kart, tekrar eden logo ve aynı dört kutulu iş akışı kaldırıldı. Ortak palet/çizgi dili korunur; sahneler farklı nesneler ve hareketler kullanır:

| Tür | Kompozisyon / hareket |
|---|---|
| Optik | Optik form üzerinde tarama ışığı, algılanan cevaplar ve D/Y/B karnesi |
| Karne | Eğik kâğıt, ders çubukları ve bağımsız doğru oranı halkası |
| Analiz | Açık eksenler, net çubukları ve çizilen sınav eğrisi |
| Asistan | Çalışma masası, kitaplar, öğrenci, bilgisayar ve karşılıklı plan balonları |
| Güvenlik | Katmanlı kalkan/kilit, koruma alanındaki iki belge |
| Kurum | Okul binası, öğrenci grubu ve sınav yoklama düzeni |
| PDF | Ayrılan/birleşen eğik sayfalar ve döndürme işareti |
| TXT/FMT | Sabit sütun bandı, fiziksel alan cetveli ve ham kayıt şeridi |
| Açık uçlu | Çözüm kâğıdı, hareketli kalem ve öğretmen ölçütleri |
| Duyuru | Megafon, yayılan dalgalar ve duyuru bildirimi |
| Rehber | Ekran–örnek–uygula rotası, soru işareti ve imleç |
| Paylaşım | Saat, kaynak belge ve zamanlı alıcı zarfı |

Gerçek araç/panel ekranları illüstrasyonla değiştirilmedi. Ortak wrapper görünürlük, sekme, durdurma/yeniden izleme ve azaltılmış hareket kurallarını uygular. Yeni video, WebGL veya animasyon bağımlılığı yoktur.

## 7. Öğrenci Asistanı

Sadece renk yaması yapılmadı: karşılama bileşeni, tek K simgesi, mesaj gövdesi, ilerleyen yanıt, ayrıntı görünümü ve giriş alanı yeniden düzenlendi. Merkezde saat bazlı selamlama ve yalnız yetkili oturumdan gelen ad bulunur. Gerçek desteklenen üç kısa başlangıç önerisi korunur. Analiz ilk açılışta otomatik tabloya dönüşmez; **Analizim** ayrı, kompakt bir işlemdir.

Sohbet 820–900 px içinde; öğrenci mesajları sağda, asistan solda ve tek küçük K ile gösterilir. Büyük yanıt dış kartları kaldırıldı. Cam kapsül çok satırlıdır: Enter gönderir, Shift+Enter yeni satır açar, IME korunur. İlk gönderimde giriş alanı alt konuma animasyonla taşınır; kabuk yüksekliği korunur. Desteklenmeyen yükleme/model düğmesi eklenmedi.

### Çakışma incelemesi

Önceki ekran görüntüsünde robot SVG'si ile K logosunun üst üste çizilmesi doğrulandı ve tek simgeyle düzeltildi. Eski `SequentialDetails`, React'in yönettiği metin düğümlerini ikinci bir RAF döngüsüyle boşaltıp geri yazıyordu. Bu mekanizma kaldırıldı. Yeni yazım tek React metin düğümünü en fazla 45 ms aralıklarla parçalar halinde büyütür; yazım bitince Markdown tek kez yerleşir. Gizli sekmede yazım zamanlayıcısı durur, temizle/unmount işlemi onu iptal eder.

**Önceki sürümde harf/satırların fiziksel olarak üst üste binmesini yeniden üreten bir örnek elde edilemedi.** Bu yüzden doğrulanmamış bir satır çakışması kök nedeni iddia edilmiyor. Doğrulanan simge çakışması ve iki ayrı metin yazıcısı giderildi; yeni sürümde yazım boyunca ve nihai paragraflarda çakışma ölçülmedi.

Mesaj alanı tek kaydırma bölgesidir. Eski mesaj okuma konumu korunur; yeni yanıta dönme düğmesi vardır. Kazanım/soru grupları ve gerçek YouTube arama bağlantıları korunur. Yeni sohbet, iptal edilen/eski isteğin cevabını kabul etmez. Hata/iptalde soru tekrar düzenlenebilir. Mevcut motor, veri erişimi ve oturum başına 12 soru sınırı değişmedi.

## 8. Kontroller

| Kontrol | Sonuç |
|---|---|
| Başlangıç `npm test` | **579/579** |
| Nihai `npm test` | **606/606**, fail/skipped/cancelled/todo **0** |
| Yeni testler | **27**, eski 579 korunarak eklendi |
| API / Web TypeScript | Geçti; Web kontrolü build'den sonra ayrı çalıştırıldı |
| API / Web production build | Geçti; Node **22.23.5** |
| Mevcut release doğrulama testleri | **13/13**; yerel HTTP fixture'ları |
| GİS-2 kaynak regresyonu | **42 satır → 22 güvenli kayıt / 20 tam**, ters sıra ve tekrar aynı; **1.890/1.890** fiziksel cevap |
| Önceki üç PDF / okuyucu döngüsü | **75/75 öğrenci, 6.735/6.735 cevap**; AKBİM **67/67** |
| Ek Özdebir kaynakları | Yedi dosyada **1.452** satır; tek oturum **1 kayıt**, ret **0**; resmî puan kabulü değildir |
| Üretim Chrome / gerçek PDF.js worker | **11 worker oturumu**, pageerror **0**, öğrenci verili ağ isteği **0** |
| SVG geometri | **12 × 3 boyut × 2 tema × 5 an = 360**; taşma/metin çakışması **0** |
| Ana sayfa/giriş | Altı boyut/tema, doğal kayan yıldız, DOM/saat sürekliliği, geri/ileri ve doğrudan giriş |
| Asistan | Altı boyut/tema; uzun giriş/yanıt, yazım, iki ders, YouTube, hızlı gönderim, yavaş yanıt sırasında yeni sohbet, hata/limit ve dar viewport |
| Yönetim | Tekli aşamalar, uygulanmamış önizleme engeli, taslağı geri açma, dört kitapçıklı tablo, toplu liste, eski profilin geri açılması ve puanlama onayı |
| Dar lint | Geçti; tam TypeScript/React ESLint paketi değildir |
| Statik varlık izinleri | Public **126 dosya / 15 klasör**, derlenmiş static **168 dosya / 54 klasör**; hata **0** |
| `git diff --check` | Geçti |

Gerçek PDF/TXT kabulünde ham satır/kimlik/cevap dizileri depoya eklenmedi. GİS-2 yapısal prob anahtarı resmî puan anahtarı diye sunulmadı. Ek tek oturum dosyası için O8126 karne eşleşmesi yine **0**; bu kaynağın resmî puan doğruluğu iddia edilmez.

### Önce / sonra görsel kanıt

Ekran görüntüleri Git dışındaki `test-results/v186/` dizinindedir; öğrenci ekranlarında yalnız sentetik **Deniz Örnek** kullanılır. Gerçek PDF kabulü ekran görüntüsü üretmez.

| Ekran | Önce | Sonra |
|---|---|---|
| Giriş 1366 / açık | [v1.8.5](../test-results/v186/before/login-1366-light.png) | [v1.8.6](../test-results/v186/login-1366-light.png) |
| Asistan karşılama | [v1.8.5](../test-results/v186/before/assistant-welcome-1366-light.png) | [v1.8.6](../test-results/v186/assistant-1366-light-welcome.png) |
| Mobil yanıt | [v1.8.5 yazım](../test-results/v186/before/assistant-writing-375-light.png) | [v1.8.6 yazım](../test-results/v186/assistant-375-light-writing.png) |
| Yeni yönetim | Önceki yapı Git'te incelendi; ayrı eski yönetim görüntüsü alınmadı | [Mobil sorular](../test-results/v186/question-editor-375-light.png), [toplu liste](../test-results/v186/bulk-375-light.png), [editör](../test-results/v186/stored-editor-375-dark.png), [puanlama](../test-results/v186/reevaluation-preview.png) |

Giriş, asistan, hero, SVG'ler ve yönetim görüntüleri ayrıca görsel olarak incelendi. Test sırasında fark edilen eski hero arka planının yıldızları örtmesi ve koyu yönetim yazılarının düşük kontrastı giderildi. Gerçek mobil klavye/cihaz testi yapılmadı; viewport daraltma ve odak görünürlüğü kontrol edildi.

## 9. Performans

Ölçüm üretim Chrome'da localhost yanıtlarıyla, yeni context, 1,2 saniye ısınma ve 2 saniye ön planda bekleme koşulunda yapılır. Her boyut/tema için tek örnektir; internet/gerçek kullanıcı performansı veya istatistiksel anlamlı hız farkı değildir. `TaskDuration` ana iş parçacığı görev süresidir; toplam cihaz CPU/GPU ölçümü değildir.

| Genişlik / tema | LCP önce → sonra (ms) | 2 sn görev süresi önce → sonra (ms) |
|---|---:|---:|
| 1366 / açık | 168 → 260 | 109,47 → 150,51 |
| 1366 / koyu | 132 → 156 | 100,34 → 147,02 |
| 768 / açık | 140 → 152 | 102,07 → 145,81 |
| 768 / koyu | 124 → 152 | 116,92 → 136,57 |
| 375 / açık | 160 → 152 | 81,34 → 95,21 |
| 375 / koyu | 120 → 136 | 82,43 → 94,19 |

Ana sayfanın ölçülen JavaScript aktarımı **133.928 → 138.083 bayt** (+4.155 bayt, yaklaşık %3,1); JavaScript istek sayısı **9 → 10**. Bunlar bütün uygulamanın toplam paket boyutu değildir. Ön plandaki 2 saniyelik görev süresi artışı bu örneklerde yaklaşık **12–47 ms**. Azaltılmış hareket, ekran dışı ve gizli sekme durdurmaları ayrıca işlevsel olarak doğrulandı.

CLS ve yatay taşma altı koşulda **0**. Yeni yıldızlı hero'nun maliyeti vardır: JavaScript aktarımı ve bazı masaüstü ana iş parçacığı süreleri artmıştır. Daha hızlı olduğuna dair genel bir iddia yoktur. FPS, gerçek mobil GPU, uzun süreli bellek sızıntısı ve alan performansı ölçülmedi. Ham ölçümler `performance-before.json` / `performance-after.json` içindedir.

## 10. Dosyalar, sınırlar ve teslim

Başlıca API değişiklikleri: `scoring-selection.ts`, `scoring-revision.ts`, `score-adjustment.ts`, `answer-key-rows.ts`, standart Excel importer, `optical-core.ts` (isteğe bağlı profil metadata'sı / yöntem etiketi; puan formülü korunur), `scoring-profile.ts`, `score-details.ts`, `batch-reevaluation.ts`, `optical-routes.ts`, `result-routes.ts`, `exam-authoring.ts`, `server.ts`, `countdown-settings.ts`, `home-statistics-routes.ts`.

Başlıca Web değişiklikleri: `shared-sky.tsx`, kök yerleşim ve mevcut giriş kapıları, `hero-countdown.tsx`, `countdown-management.tsx`, `promo-illustration.tsx`, `v186.css`, `assistant-welcome.tsx`, `assistant-avatar.tsx`, `assistant-progressive.tsx`, `assistant-composer.tsx`, `student-workspace.tsx`; ortak puanlama/sayı/koruma bileşenleri, aşamalar, taslaklar, tekli/toplu/mevcut sınav editörleri, yeniden puanlama ve puan ayrıntısı. Yardım envanteri mevcut betikle güncellendi; sürüm manifestleri birlikte artırıldı.

Testler: `tests/v186.test.ts`, `tests/run.ts`, `tests/e2e/v186-browser.cjs`, `v186-illustrations.cjs`, `v186-performance.cjs`. Eski test dosyaları veya beklentileri değiştirilmedi; test silinmedi, skip/only eklenmedi. Yeni bağımlılık yok; lockfile değişiklikleri sürüm alanlarıdır.

Kalan doğrulama sınırları:

- Canlı GİS-2'nin seçilmiş/kayıtlı ayarları ve resmî anahtarı yok; üretim olayının kullanıcı/kayıt geçmişi kesinleşmedi.
- Gerçek PostgreSQL, canlı kurum/öğrenci hesabı, gerçek MFA sağlayıcısı, cPanel/Passenger ve deploy kabulü yapılmadı.
- Tarayıcı API yanıtları kontrollü fixture'lardır. Sunucu testleri gerçek PostgreSQL'in transaction kilitleme/rollback davranışını kanıtlamaz.
- Genel katsayı değişimindeki 100 yükleme / 5.000 kayıt sınırı korunur. Daha büyük sınavlar otomatik parçalanmaz.
- Cihaz taslakları merkezi/yedeklenmiş sınav kaydı değildir. Tarayıcı verileri silinirse kaybolur; özgün dosyalar saklanmaz.
- Eski snapshot'larda profil adı/kaynağı bulunmayabilir; güncel profil geçmişte kullanılmış gibi gösterilmez. Hesapla uyuşmayan tarihsel ayrıntı “mevcut değil” olarak döner.
- Tam fiziksel mobil klavye, gerçek ağ gecikmesi, uzun süreli bellek ve GPU kabulü yapılmadı.

Kullanıcı onayı bekleyen işlem **yayına alma kararıdır**. Bu çalışma commit/push/deploy veya canlı veriye müdahale yetkisi olarak kullanılmadı.

## Tekrar çalıştırma

```sh
npm test
npx tsc -p apps/api/tsconfig.json --noEmit --incremental false
npm run build -w @optik/api
NEXT_PUBLIC_API_URL=http://127.0.0.1:4184 npm run build -w @optik/web
npx tsc -p apps/web/tsconfig.json --noEmit --incremental false
node scripts/lint-v183-changes.cjs
node scripts/static-assets-preflight.cjs --with-build
node tests/verify-release.test.cjs
git diff --check
```

Web TypeScript'i build ile aynı anda çalıştırmayın. Tarayıcı için Web'i `NEXT_PUBLIC_API_URL=http://127.0.0.1:4184 npm run start -w @optik/web -- --hostname 127.0.0.1 --port 3184` ile açın. Ardından sırayla:

```sh
node tests/e2e/v186-browser.cjs
node --import tsx tests/e2e/v186-illustrations.cjs
node tests/e2e/v185-browser.cjs --login-only
node --import tsx tests/e2e/v184-browser.cjs /home/burak/Masaüstü
node tests/e2e/v186-performance.cjs after
```

4184 fixture portunu açan testleri eşzamanlı çalıştırmayın. Playwright ve Chrome gerekir. Yerel gerçek kaynak kabulünün komutları v1.8.5 raporundakiyle aynıdır; Poppler çıktısı bu çalışmada `/tmp/v186-report-source.txt` olarak yeniden üretildi. `performance ... before` önceki v1.8.5 üretim derlemesinde çalıştırıldı; mevcut v1.8.6 üzerinde yeniden çalıştırılması v1.8.5 referansı üretmez.
