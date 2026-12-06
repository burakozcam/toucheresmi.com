# KurumsalSınav v1.6.5 — uygulama ve kabul raporu

**Durum: yerel uygulama ve kabul tamamlandı.** Çalışma 5–6 Aralık 2026 tarihinde yerelde yapıldı. Canlı dağıtım, commit/push ve üretim veritabanı işlemi yapılmadı.

Başlangıç: `main`, `3b5a9f2` (Fix fullscreen campus and admin greeting). Depo ve üst dizinlerde AGENTS.md bulunmadı. Kullanıcının başlangıçtaki belge/PDF değişiklikleri ile önceki hız çalışması korundu. Paket yükseltmesi, yeni ücretli servis veya YouTube API bağımlılığı eklenmedi. Kök, API, Web, lockfile, statik giriş etiketi ve manifestten üretilen ekran sürümleri 1.6.5 ile eşlendi.

## Görev karşılıkları

| Görev | Uygulanan davranış | Yerel doğrulama |
|---|---|---|
| 1–2 Çalışma ve ortak tasarım | Mevcut altyapı/roller; kompakt sekmeler, okunaklı formlar, gerçek boş/yükleme/hata durumları, görünür odak ve azaltılmış hareket | API/Web derlemesi; dört çözünürlükte iki tema |
| 3 Hız | İlk HTML araması; bağımsız ana sayfa bölümleri; yalnız üç anonim widget için 15 sn önbellek; sıralı yayınevi → sınav → ayrıntı; oturuma bağlı TXT listesi; görünür sekmede birleştirilmiş yetki yenilemesi | Aşağıdaki üçer koşumlu karşılaştırma; önbellek/oturum testleri |
| 4 Özgün TXT | Kaynak adını ve şifreli arşivin gerçek baytlarını indirir; kurum/kullanıcı/indirme izni, bütünlük, no-store ve kaynak yok durumu | Gerçek HTTP: cp1254, boşluk, Türkçe ad, CRLF ve bayt eşitliği; 401/403/404/410 |
| 5–6 FMT Merkezi | Şablonlarım / Ekle ve Test Et / Dönüştür; alan–metin eşzamanlı seçim; sınırlı ve kimliği maskelenmiş TXT önizlemesi; ayrı okundu/test/değerlendirme durumları; kopya yerleşimi düzenleme | Gerçek FMT yükle/test/alan seçimi ve dönüşüm indirmesi; kanıt/yerleşim/çakışma HTTP testleri |
| 7 Öğrenci eşleştirme | Kurum+dönem+tam metin numara; değerlendirilmiş sonuçtan kayıt/hesap/portal bağlantısı; çelişki ve sıfır farkı incelemeye ayrılır; tekrar idempotent | Gerçek PostgreSQL/HTTP: aynı numara farklı kurum/dönem, tekrar Excel, kaynak aktarımı, korunmuş şifre/grant |
| 8 e-Sınav | Öğrenciler / Sınav Atamaları / PDF Paylaşımı; korunan kurum/dönem, arama/grup/sınıf, atama kontrol özeti, tarih/süre ve PDF alıcı/zaman bilgisi | Sekmeler ve dönem değişimi; gerçek dosya ve yetki; erken/geç giriş, kapanış ve süre bitiminde teslim |
| 9 Asistan | Küçük başlangıç; üç ana eylem; yardımcı sorular ayrı; sohbet ilk işlemle açılır, sınırlı kayar; gerçek yükleme/hata; son beş uygun sonuç ve 12 soru korunur | Gerçek öğrenci oturumu; eski sınav bağlamından son sınav video eylemine geçiş regresyonu |
| 10 Konu videoları | Ortak sınıf+ders+anlamlı konu sorgusu; katalog şartı kalktı; doğrudan tıklamayla ayrı YouTube penceresi; engelde bağlantı; kişisel kayıt/referrer yok | Masaüstü ve mobil pencerede URL, opener ve Referer denetimi; engellenmiş pencere |
| 11 Oyunlar | Kule Rotası / İz Takibi / Blok Atölyesi için kart, açıklama ve Oyna; mevcut motorlar, yükleme/hata/geri dönüş | Üç oyun 1366 ve 390 px’de başlatıldı, klavye girdisi verildi, seçime dönüldü |
| 12 Sınavlarım | Kompakt karne önizlemesi, varsa yayınevi logosu, ders mini grafikleri, karşılaştırılabilir fark; birincil karne/PDF/eksik konu; kompakt tasarım seçimi | Gerçek karne ve PDF indirme; uzun kazanımlı 18 sayfalık çıktı |
| 13 Karşılaştırma | Lacivert öğrenci, taralı turkuaz kurum; aynı lejant, gerçek yüzdeler ve yüzde puan; eksik oturum ayrı; koyu temada açık grafik zemini | Hesaplanan yüksek/eşit/düşük örneklerde HTML, iki tema, print ve PDF; eşit çubuk geometrisi |
| 14 Dashboard | Gerçek iletişim Gelen Kutusu ve okunmamış filtresi; destek ayrı; dönem/genel toplam açık; gerçek son işlemler ve hızlı hedefler | Filtreli gezinme, DB kaynaklı özet, ekran görüntüleri |
| 15 Sözler | Kaynaklı 20 kısa söz, yerel döngü, kalıcı son indeks, sabit alan | Benzersizlik/kaynak testi; otomatik ilerleme sonrası yeni girişte tekrar kontrolü |
| 16 Duyurular | İstanbul tarihleri; güncelleme ayrı, eski bilinmeyen tarih açık; gerçek dosya/yayın olayı; düzenleme+canlı öğrenci kartı; süre/özel bitiş/süresiz önceliği; sunucu durumuna göre başarı | Gerçek planlı duyuru/hedef; canlı önizleme; süresiz ve tarih regresyonları |
| 17 Giriş geçişi | Yalnız doğrulanmış ad, Matrix üstünde selam; gerçek işlem mesajları; yapay bekleme yok | Normal bayi, MFA bayi ve MFA yönetici girişi; geçişte görünür doğrulanmış ad |
| 18 Ana sayfa | Masaüstünde ilk viewport; hero/arama/karne/kampüs korunur; son sınavlar üstte; tek 3,8 sn Dosyadan Karneye; kompakt öğrenci/kurum/güvenlik; sabit Noel Baba ve müzik vagonu; silver burakweb.com | 1366/1920/390/320, iki tema; gerçek kampüs canvas, Escape ve odak dönüşü; arama geçişi |
| 19 Veri güvenliği | Gerçek işlem akışına bağlı açıklama, açık servis sınırları, kişisel veri içermeyen video sorgusu; harici model hizmeti beyanı kodla uyumlu | Kaynak incelemesi; URL/referrer testi; analitik özel yol dışlama testleri |
| 20 Kabul/rapor | Birim, gerçek HTTP/DB, yükseltme, tarayıcı, görsel, PDF ve statik dosya denetimleri; changelog ve sürüm | Ayrıntılar ve kanıt bağlantıları aşağıda |

## Hız ölçümü

Aynı makinede yerel üretim Web derlemesi, Chromium, 1366×768, azaltılmış hareket ve her koşumda yeni tarayıcı bağlamı kullanıldı. Sentetik servislerde katalog 1.200 ms, TXT 80 ms ve oturum 25 ms gecikmelidir. Üçer koşumun ortancaları aşağıdadır. Önceki taban, bu görevin başındaki 1.6.4 + önceki hız düzeltmeleridir. Üretim kapasitesi veya internet gecikmesi ölçülmedi.

| Kullanıcıya hazır olma ölçütü | Önce (ms) | Sonra (ms) |
|---|---:|---:|
| Ana sayfa arama kutusu | 351 | 306 |
| Cevap Anahtarları arama kutusu | 1.300 | 69 |
| Panel ilk açılış: ilk TXT satırı | 836 | 837 |
| Panel ilk açılış: sınav seçicisi | 2.183 | 843 |
| Panel geri dönüş: ilk TXT satırı | 206 | 69 |
| Panel geri dönüş: sınav seçicisi | 1.486 | 95 |

İlk TXT gelişi zaten katalogdan bağımsızdı; bu ölçümde ilk açılışı iyileşmiş sayılmadı. Ana sayfadaki küçük fark tek başına anlamlı üretim kazancı olarak yorumlanmamalı. İstenen eski 1,46–2,03 sn / 1,94 sn ilk yanıt gözlemleri TTFB’dir; burada arama ve kontrolün kullanılabilir olma süreleriyle karşılaştırılmadı. Ham ölçümler `test-results/v165/performance-before.json` ve `performance-after.json` içindedir. Önce ölçümü eski derleme değiştirilmeden önce kaydedildi.

TXT listesi yalnız sayfa belleğinde, oturum sahibiyle tutulur; localStorage’a yazılmaz. Kullanıcı, oturum veya yetki kapsamı değişince temizlenir. Yetki kapsamı menü izinleri, işlem izinleri, bölgeler ve kotayı kapsar. Genel sayfa önbelleği özel API yollarını kabul etmez. Katalog/FMT GET isteklerinde gecikme sonsuz iskelete dönüşmez; süre aşımı ve tekrar deneme vardır.

## Doğrulanan kök nedenler

**Geçici bayi:** Gerçek kod oluşturma ve `/api/temporary/login`, eski şemayla Prisma P2022 / HTTP 500 verdi. `TemporaryAccess` modeline migration karşılığı olmayan dört StudentPortal alanı eklenmişti. Yalnız yanlış model alanları kaldırıldı; `codeHash` zorunluluğu mevcut migration’a eşlendi. Tablo/sütun/veri silinmedi. Aynı geçici bayiyle FMT TXT önizlemesi eski derlenmiş API’de yönetici kontrolü yüzünden 403 olarak da yeniden üretildi. Salt okunur testte bu gereksiz kısıt kaldırıldı; mevcut rol/kapsam, güncel bayi izinleri ve kurum sınırları korundu. İptal edilen geçici kod ve açık oturum yeni istekte reddedildi.

**Öğrenci aktarımı:** Eski hesap araması User/StudentResultAccess üzerinden ilerliyor, TXT değerlendirmesinin oluşturduğu StudentPortal ve sonuç kimliğini e-Sınav enrollment’ına bağlamıyordu. Benzersizlik yalnız kurum/numaraydı; ad çelişkisi kontrolü de eksikti. Yeni akış tam numarayı kurum/dönem içinde doğrular, kaybolmuş sıfırları tahmin etmez. Dolu TXT okul kodu çelişiyorsa durur; boş kodda yetkili sonuç kaydının kurum ilişkisini esas alır. Kaynak/hesap/portal kimlik çelişkilerinde işlem geri alınır. Başarılı tekrar parola veya eski sonuç erişimini sıfırlamaz. Dönem seçicisi sonuç bulunmayan geçmiş öğrenci/grup/atama/PDF dönemlerini de listeler; ilk seçim kurumun aktif dönemidir. Hesap analizindeki aynı anahtarın farklı dönemleri de ayrı tutulur; eski string-JSON sonuçlar desteklenir.

**Video eylemi:** Tam “Son sınavımın konu videolarını göster” metninde sonuç niyeti video niyetinin önüne geçiyordu. Gerçek öğrenci HTTP/tarayıcı akışında bulundu. Video isteği doğru eyleme gider; açık son sınav isteği eski sınav/konu bağlamını temizler. Hazır 100 soru eşleştirmesi ve çalışma önerisi gibi farklı niyetler korunur.

**Söz döngüsü:** Elle ilerleme son indeksi saklıyor, otomatik ilerleme saklamıyordu. Otomatik ilerlemeden sonraki giriş aynı sözü gösterebiliyordu. İki yol aynı ilerleme işlevini kullanır.

**Test kaydı:** Mevcut yedi kampüs/giriş testi ana test dosyasında kayıtlı değildi. Ayrıca çalışma anında adlandırılan iki FMT/BLDM testi statik Test Merkezi kataloğunda görünmüyordu. Yedi test ana pakete eklendi; raporlayıcı, gerçek Node test olayındaki güvenli kaynak konumuyla dinamik testleri de sayar. Çalıştırılmamış testi başarılı işaretlemez.

## Veri modeli ve yükseltme

- `20261205010000_result_lookup_index`: sınav/oluşturulma zamanı indeksi; önceki hız işinden korundu.
- `20261205020000_v165_year_scoped_roster`: öğrenci enrollment, grup, dijital sınav ve PDF paylaşımı için akademik yıl; sınav başlangıç/bitişi; yükleme/alıcı/paylaşım metadata’sı. Kimliği belirsiz geçmişi topluca birleştirmez.
- Kanıtlanan tek geçmiş dönem geri doldurulur; çok dönemli/belirsiz kayıt `legacy` kalır. Eski enrollment, User, grant ve grup üyesi ID’leri korunur. Bilinmeyen paylaşım tarihi uydurulmaz.
- Yalnız bu görev için açılan atılabilir PostgreSQL 16 ortamı kullanıldı. Hem boş veritabanına migration hem eski şemaya sentetik kayıt ekleyip yükseltme doğrulandı. Eski parola özeti, üç sonuç erişimi ve iki grup üyeliği korundu. Yükseltilmiş DB ile Prisma modeli arasında fark yok (`No difference detected`).
- Canlıya migration uygulanmadı. Yerel localhost adresli Web derlemesi canlı yayın paketi değildir; yayın bu görevin dışındadır.

## FMT/TXT kaynağı

Kullanıcının yerel `OPTİK -7108 (2).fmt` ve `7108 yenisahra.txt` dosyaları salt okunur incelendi. Gerçek kişi bilgileri repoya, rapora, görsellere veya test loglarına kopyalanmadı. Mevcut genel parser 171 karakterlik yerleşimi çıkarabiliyordu; konumlar 7108’e özel yeni sabitler olarak kodlanmadı.

TXT 51 kayıt, her kayıt 171 karakter, CRLF, BOM yok; Windows-1254 ile okunur. Boş okul kodu 48, oturum 12, soyadı 1 kayıtta; `*` işaretleri mevcut okuyucu ve çoklu işaret kurallarıyla ele alındı. 20 karakterlik ders kapasitesi sınavın gerçek soru sayısından ayrı tutulur; oturum satırları doğrudan ayrı öğrenci sayılmaz. `tests/fixtures/v165` yalnız genel FMT tanımı ve tamamen üretilmiş kişi/cevap kayıtlarını içerir; kökeni provenance.json’da açıklanır.

TXT test kanıtı kullanıcı, kaynak ve yerleşime bağlıdır. Alan/encoding değişikliği testi geçersiz kılar. Testin başarılı olması gerçek bir anahtarla değerlendirmede doğrulanmış olma anlamına gelmez. Desteklenmeyen BLDM kaynağı için başarı beyanı yoktur.

## Gerçek veri akışı ve dış hizmetler

| İşlem | Veri ve sınır |
|---|---|
| Yetkili optik/e-Sınav/karne | Kurum ve öğrenci kapsamındaki sunucu DB/dosya alanı. TXT şifreli arşivlenir; indirme oturum/kurum/işlem izniyle denetlenir. |
| Öğrenci Asistanı | Uygulamanın kendi sonuç/niyet kuralları; yalnız açılmış son beş uygun sonuç. Sohbet/kimlik/cevap/puan harici yapay zekâ modeline gönderilmez. |
| Video | Tıklanan YouTube aramasına yalnız sınıf, ders, anlamlı konu. Opener sıfır, Referer yok. YouTube kendi sayfasında teknik bağlantı/hesap verisi işleyebilir. |
| Hava durumu | Yalnız istenince Open-Meteo’ya il/ilçe/koordinat. Öğrenci kaydı gönderilmez. |
| CAPTCHA | Etkinse Google’a doğrulama tokenı/işlem; sağlayıcı bağlantı bilgisi işleyebilir. |
| İsteğe bağlı analitik | Önce izin; tanımlı kamusal yollar. Özel sonuç/hesap yolları ve URL sorgu/parçaları analitiğe alınmaz. |
| E-posta | Yapılandırılmış SMTP ile talep edilen hesap/iletişim işlemleri. Test ortamında SMTP kapalıdır. |
| Kamusal PDF/OCR araçları | Mevcut tarayıcı işleme akışı; kütüphane/yazı tipi yüklemesi teknik bağlantı verisi doğurabilir. Belgeyi harici modele gönderen yeni bir yol eklenmedi. |

Kamusal güvenlik sayfası ve ana sayfa bu sınırlarla eşlendi. “Hiç veri dışarı çıkmaz”, uçtan uca şifreleme veya doğrulanmamış sertifika iddiası eklenmedi. Kaynak incelemesi: student-services.ts, student-assistant.ts, student-weather.ts, learning-search.ts, learning-search-link.tsx, analytics-policy.ts, analytics-consent.tsx ve human-verification.ts.

Söz havuzu, üç birincil metnin kısa Türkçe çevirilerine ve bölüm notlarına dayanır: [Bacon / Of Studies](https://www.gutenberg.org/cache/epub/575/pg575-images.html), [Descartes / Yöntem Üzerine Konuşma I–II](https://www.gutenberg.org/files/59/59-h/59-h.htm), [Epiktetos / El Kitabı XII](https://www.gutenberg.org/cache/epub/45109/pg45109-images.html). Açılışta bu sitelere istek gönderilmez.

## Kabul kanıtı

- Son kaynakla `npm run test:report`: **406/406 geçti, 0 başarısız, 0 atlandı, 0 çalıştırılmamış**. Önceki 386 test, 13 yeni regresyon ve ana pakete eklenen mevcut 7 kampüs/giriş testi.
- API/Web üretim derlemeleri ve TypeScript kontrolü başarılı. Prisma validate başarılı. `check:static -- --with-build`: kaynak ve derleme dosyalarında hata yok. Depoda ayrı bir lint komutu yok; varmış gibi raporlanmadı.
- Gerçek PostgreSQL/HTTP ana kabul: **14 senaryo grubu**. Ek kabul: **6 grup** (sonuçsuz geçmiş dönem, karne dönemi/kurum grafiği, anonim/iptal edilmiş indirme, iptal edilen geçici erişim, sınav kapanış/teslim, eski JSON).
- Yükseltme kabulü: **4 veri koruma/şema denetimi**.
- Chromium etkileşimleri: **15 grup**; FMT test/dönüşüm indirme, e-Sınav sekmeleri/yıl, duyuru düzenleme, iki genişlikte video/PDF/üç oyun, iki temada karşılaştırma/print, kampüs/arama, söz döngüsü ve normal/MFA girişler.
- Görsel matris: **88 ekran**, 1366×768, 1920×1080, 390×844 ve 320×740; açık/koyu. Tam sayfa yatay taşma ve tarayıcı çalışma zamanı hatası yok. Matris komutları ortamın uzun süreç sınırı nedeniyle ekran/tema başına ayrı çalıştırıldı; birleştirilmiş sonuç visual.json’dadır.
- PDF: üç karne şablonunda 3/6/18 sayfa. Son uzun kazanım işareti metinde doğrulandı; 18 sayfa Poppler ile render edilip temas sayfası ve ayrıntı sayfaları görsel incelendi. Üç katılımcının gerçek hesaplanan ortalamasıyla yüksek/eşit/düşük karşılaştırma PDF’si de üretildi. HTML’de eşit değerlerin çubuk yükseklikleri eşit; lejant/renk/tarama ve yüzde puan PDF/print ile tutarlı.
- Yardım envanteri yeniden üretildi: **1.017 kontrol, etiket incelemesi bekleyen 0**. `git diff --check` temiz.
- Test Merkezi, bu sürümün kaynak özeti ve yalnız çalıştırılan betiklerin kabul kaydıyla güncellendi. Ayrı eski e2e betikleri kendiliğinden başarılı sayılmadı.

Makine tarafından okunabilir temiz kabul özeti: [v165-acceptance.json](v165-acceptance.json). Ham/özel test çıktıları `test-results/v165` altında Git dışında tutulur. Sentetik token, parola ve MFA anahtarları teslim raporuna eklenmedi.

## Görseller ve PDF

[Tüm ekran galerisi](v165-gorseller/README.md) · [PDF karşılaştırma örneği](../output/pdf/v165/comparison-cases.pdf) · [18 sayfalık uzun kazanım PDF’si](../output/pdf/v165/detailed-card.pdf) · [18 sayfanın temas görünümü](../output/pdf/v165/detailed-contact-sheet.png)

| Alan | Örnek |
|---|---|
| Ana sayfa | [1366 açık](v165-gorseller/home-1366-light.png), [1920 koyu](v165-gorseller/home-1920-dark.png), [390 mobil](v165-gorseller/home-390-light.png) |
| Yönetim / FMT | [Dashboard](v165-gorseller/dashboard-1366-light.png), [FMT](v165-gorseller/fmt-1366-light.png), [TXT alan seçimi](v165-gorseller/fmt-txt-field-selection.png) |
| e-Sınav / duyuru | [Atamalar](v165-gorseller/e-exams-1366-light.png), [PDF paylaşımı](v165-gorseller/e-files-flow.png), [Canlı duyuru kartı](v165-gorseller/announcement-live-preview.png) |
| Öğrenci | [Mobil koyu](v165-gorseller/student-390-dark.png), [Video](v165-gorseller/student-video-390.png), [Yüksek/eşit/düşük](v165-gorseller/comparison-high-equal-low-dark.png) |
| Gerçek etkileşim | [Kampüs](v165-gorseller/campus-fullscreen.png), [Blok oyunu](v165-gorseller/game-blocks-390.png), [MFA yönetici](v165-gorseller/login-admin-mfa.png) |

## Dashboard önerilerinin durumu

| Öneri | Sonuç |
|---|---|
| Sınav yükleme/değerlendirme kısayolu | Mevcut akışa gerçek bağlantı var. |
| Eşleştirme sorunları | Gerçek portal inceleme kayıtlarının sayısı ve mevcut inceleme ekranına bağlantı var; tahmini öğrenci birleştirmesi yok. |
| Bekleyen/yayınlanmamış sınavlar | Mevcut kayıt filtresine bağlantı var; destek, iletişim kutusu ve üyelik bekleyenleri ayrı. |
| Excel/öğrenci aktarımı | Gerçek audit olayından son işlem ve kurum/dönemli öğrenci akışına bağlantı var. |
| Son işlemler | Yayın/toplu yükleme/değerlendirme kaynağından tarih, kullanıcı ve varsa kurum; gerçek kayıtlara gezinme var. |

## Sınırlar

Bu kabul yerel Chromium ve atılabilir PostgreSQL içindir. Fiziksel iOS/Safari/Android, Windows optik okuyucu programları, canlı cPanel/Passenger, gerçek üretim verisi, TLS/SMTP/CAPTCHA yapılandırması ve ağ yükü bu ortamda doğrulanmadı. YouTube gezinmesi/referrer davranışı gerçek pencereyle, hedef isteği testte karşılanarak denetlendi; dış sitenin güncel video sonuçları veya bir videonun oynatılabilirliği garanti edilmedi. Açık uçlu OCR/puanlama demosu geliştirme aşamasında olarak kalır; bu görev yeni bir OCR/AI puanlama ürünü teslimi değildir.

İstenen yerel uygulama dışında öneri olarak bırakılmış zorunlu bir geliştirme yoktur. Üretim uygulaması ve fiziksel cihaz kabulü yapılmış gibi gösterilmedi. Kullanıcının başlangıçtaki ilgisiz belge/PDF dosyalarına müdahale edilmedi.
