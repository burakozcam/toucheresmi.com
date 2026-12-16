# KURUMSALSINAV v1.9.0 çalışma raporu

17 Aralık 2026. Başlangıç temiz v1.8.9. Commit, push, deploy, migration ve canlı veritabanı işlemi yapılmadı. Bağımlılık eklenmedi.

## Yapılanlar

- **Arama alanı:** Sekiz örnek sırayla yazılır, bekler ve silinir. Katman input değerinden ayrıdır; odaklanınca veya kullanıcı yazınca gizlenir. Ekran dışında/sekme gizliyken durur. Reduced motion sabit placeholder'ı kullanır. Örnekler arama/API/istatistik kaydı oluşturmaz.
- **Arama eşleştirmesi:** Türkçe harfler, noktalama ve boşluklar normalize edilir. Genel yayıncılık sözcükleri ayıklanır; anlamlı bütün sözcükler yayınevi + sınav + sınıf üzerinde birlikte aranır. “Fenomen Ankara” için yalnız Fenomen bağlamında güvenli takma ad uygulanır; “Ankara Yayıncılık” ayrı kalır. Tam ad/güçlü eşleşmeler sayfalama öncesinde sıralanır. Yayınevi adları, kimlikleri ve ilişkileri değiştirilmedi.
- **Örnek karne:** Aynı görseller üzerinde hafif hover büyümesi/gölge ve açıklama eklendi. Erişilebilir native dialog ile büyür; Escape, kapatma düğmesi ve mobil tıklama çalışır. Görsel oranı önceden ayrılır; hover hero yüksekliğini değiştirmez.
- **Ziyaretçi metinleri:** Optik tanıtımındaki “Gerçek API isteği yapılmaz” geliştirici notu kaldırıldı. Gizlilik ve erişim açıklamaları korundu.
- **Son sınavlar:** Yatay koleksiyon korundu; kart çerçevesi, yüzey, gölge, sabit kapak alanı, başlık hiyerarşisi ve ince scrollbar düzenlendi. Uzun başlıklar üç satırda sınırlanır; tam özgün ad `title` ve bağlantının erişilebilir adında bulunur. Logo görselleri değiştirilmedi/kırpılmadı; kayıtsız logoda mevcut temalı kapak korunur.
- **Açık uçlu tanıtım:** Kompakt kâğıt/örnek cevap, öğretmen ölçütleri, vurgu ve geri bildirim kompozisyonu eklendi. Geliştirme aşamasında etiketi görünürdür. OCR/AI puanlama veya yeni değerlendirme motoru yoktur.
- **Güvenlik kilidi:** Ana sayfa kilidinde ayrı kalın yan yüz, fırçalanmış ön yüz, metal kenar, kalın mandal ve derin anahtar deliği kullanıldı. Mandal önce açılır/döner, hizalanır ve gövdeye oturur; mevcut ışık/gölge ve belge izin kapsamı korunur. Giriş kilidi değiştirilmedi.
- **Sayaçlar:** Aynı cam tasarımda LGS/YKS çifti; ortak saniyelik zamanlayıcı. Masaüstünde eşit kartlar, dar mobilde alt alta. Kapalı sayaç DOM'a girmez; diğeri boşluğu doldurur. İkisi kapalıysa kapsayıcı da yoktur.
- **Öğrenci Asistanı:** Mevcut ortalı sohbet etrafında ince cam çerçeve, hafif yüzey ve derinlik eklendi. Gerçek mevcut K maskotu karşılama alanında kullanılır; karakter çizimi değiştirilmedi. Saat bazlı selamlama ve güvenli oturumdan gelen ad korunur. Karşılama sözü görsel olarak yazılır; API çağrısı yapmaz, her render'da başlamaz. Yeni sohbette yeniden görünür.
- **Cevap sunumu:** Gerçek yüklenme → giriş metni → kazanım/kart/tablo/eylem → takip önerileri. Metin ile bağlı içerik tek sunum durumuna bağlandı; eski bağımsız `ready` bayrağı kaldırıldı. Kullanıcı yazmayı tamamlayabilir. Eski mesajlar yeniden yazılmaz; yeni sohbet zamanlayıcıları temizler. Reduced motion gecikmesizdir. Kullanıcı eski mesajları okurken zorla alta kaydırılmaz.

Mobil görsel incelemede eski genel form kuralının oval mesaj alanını sütuna çevirdiği görüldü. Asistan composer'ı kendi satır düzenini ve tam genişlikli textarea'sını açıkça tanımlar; boş placeholder satırları yüzünden şişmez. Mesaj yazarken doğal büyüme ve mevcut üst sınır korunur. Duyurular bölümü kaldırılmadı.

## Aramanın nedeni ve sınırları

Önceki halka açık endpoint, tüm sorguyu tek `contains` ifadesiyle sınav veya yayınevi adına uyguluyordu. “Fenomen Yayınları”, kayıt “Fenomen Ankara” olduğunda eşleşmiyordu; karışık yayınevi/sınıf/sınav sorgusu da tek alan içinde aranıyordu.

İki arama ekranı aynı `/api/answer-keys` endpoint'ini kullanmaya devam eder. Yeni SQL normalizasyonu PostgreSQL'in mevcut translate/lower/regexp işlevlerini kullanır; extension/migration gerekmez. Değerler Prisma SQL parametreleriyle bağlanır. `published=true`, sınıf/yayınevi/dosya filtreleri, sayfalama ve toplam korunur. Genel “yayınları” sorgusu ilgisiz tüm kayıtları döndürmez. Kimlik, URL veya öğrenci sonucu taşınmaz. Arama geçmişinin kişisel bilgi filtresi ve 30 günlük politikası değiştirilmedi.

Normalizasyon/takma ad/sorgu parametreleri ve yayın filtresi test edildi. Canlı DB üzerinde sorgu veya performans ölçümü yapılmadı; gerçek kataloğun tamamıyla sonuç kabulü üretim sonrasına kalır.

## LGS ve YKS

LGS'nin `STORAGE_DIR/settings/lgs-countdown.json` dosyası ve 13 Haziran 2027 09.30 varsayılanı korunur; kayıtlı yönetici tercihi ezilmez. YKS `yks-countdown.json` dosyasında bağımsız revision ve atomik kaydetme/yayınlama kullanır. Yönetim panelinde iki ayrı form vardır. Kaynak bağlantısı manuel tarihte zorunlu değildir; resmî doğrulama MEB/ÖSYM alan adıyla ayrı doğrulanır.

2027 TYT günü **19 Haziran 2027**, [ÖSYM sınav takviminden](https://osym.gov.tr/Sayfa/SinavTakvimi) ve [ÖSYM açıklamasından](https://osym.gov.tr/yks-19-20-haziran-2027de-yapilacak) doğrulandı. Bu kaynaklarda başlangıç saati doğrulanamadığı için YKS **ilk kullanımda kapalıdır**. Panelde tarih 19.06.2027, saat 10.15 bir başlangıç önerisidir; saat resmî olarak doğrulanmış sayılmaz. Yönetici saati kontrol edip gösterimi açarak yayınlamalıdır. Sonraki ayarlar varsayılan tarafından ezilmez. LGS'nin mevcut kapalı kaydı da zorla açılmaz. Gerçek hosting ayar dosyaları okunmadı/değiştirilmedi.

## Ek görev: lokal yıldız etkileşimi

`SkyInteraction`, SharedSky altında boş bir etkileşim katmanıdır. Sabit SVG'nin **165 gerçek yıldız koordinatı**, SVG ile birebir karşılaştırılmış bir veri tablosundan okunur; CSS arka planının gerçek ölçeği/döşemesi hesaba katılır. Parlayan DOM yıldızları tıklama anında ölçülür. Kayan yıldızlar etkilenmez.

95 CSS px içinde en yakın en fazla 16 yıldız seçilir. Kendi konumlarında belirgin ışık ve merkezden dışarı giden küçük parçacıklar oluşturulur; etki mesafeyle azalır. Dağılma 720 ms, orijinal konumda geri belirme 1,8 s. Sabit yıldızlar küçük alfa maskeleriyle, DOM yıldızları geçici filter animasyonuyla gizlenir; doğal opacity/transform animasyonu ve saati değiştirilmez. Maske/filtreler tamamlanınca geri alınır.

Tek seferde en fazla bir efekt ve 64 geçici öğe vardır. Seri tıklamalar birikmez. Yeni sürekli rAF/interval, her kare yıldız taraması veya ağ isteği yoktur. Kaydırma, resize, rota değişimi, sekmenin gizlenmesi ve reduced motion geçişi efekti temizler. Tıklanmadan önce overlay boştur ve yıldız kaynakları aynıdır. Maske desteği olmayan tarayıcıda efekt kapalı kalır.

Yalnız gerçek fare tıklaması ve boş hero/giriş arka planı kabul edilir. Sürükleme/modifier hareketi, mobil dokunma, menüler, formlar, arama, karne, sayaçlar, maskot, giriş kartı, başlık/alt bilgi ve oturum içeriği dışarıda bırakılır. Giriş ve ana sayfa geçişinde aynı sky DOM/Animation nesneleri korunur; tıklama sırasında doğal startTime değerleri değişmez. Önceden mevcut ekran dışı duraklama davranışı korunur.

## Kontroller ve kanıt

- Node **632/632**, fail/skip/cancel/todo **0**; yeni arama/sorgu güvenliği ve bağımsız sayaç dosyası testleri dahil.
- API TypeScript/production build, Web TypeScript/production build başarılı. Release HTTP fixture **13/13**.
- Hedefli production tarayıcı turu: 1366×768 açık, 1920×1080 koyu ve 375×900 iki tema; gerçek ana sayfa, gerçek yönetim/asistan bileşenleri ve üretim sayaç handler'ları. Yalnız testte auth atlanır; geçici dosyalar/sentetik kullanıcılar kullanılır.
- Input değerine yazmama, örnekler için ağ/istatistik oluşturmama, karne dialog/Escape, hero/menü/kırpma geometrisi, sayaç bağımsız kaydetme/yayınlama/yenileme/kapatma, cevap sırası, atlama, eski mesajı okurken kaydırmayı koruma, yeni sohbet temizliği ve reduced motion doğrulandı.
- Dar lint ve yardım envanteri/statik dosya izinleri kontrol edildi; tam React ESLint değildir. `git diff --check` başarılı.

Seçilmiş **15 görsel** `test-results/v190/` altındadır. Değişmeyen eski tanıtım filmleri yeniden kaydedilmedi. İlk başarısız denemeler kabul sayılmadı; fixture yerleşimi, CSS inset kısaltmasının testte okunması, placeholder çakışması ve mobil sayaç/composer sorunları ayrıştırıldı.

- [Ana sayfa](../test-results/v190/home-1366-light.png), [mobil koyu tema](../test-results/v190/home-375-dark.png), [karne önizleme](../test-results/v190/report-expanded.png).
- [Son sınavlar](../test-results/v190/recent-exams.png), [açık uçlu tanıtım](../test-results/v190/open-ended.png), [metal kilit](../test-results/v190/security.png).
- [Asistan karşılama](../test-results/v190/assistant-welcome.png), [metin yazılırken](../test-results/v190/assistant-writing.png), [tamamlanmış cevap](../test-results/v190/assistant-complete.png), [mobil asistan](../test-results/v190/assistant-mobile.png).
- [Ana sayfa: yazma/silme, karne, yıldız ve tanıtımlar · 31 s](../test-results/v190/home-experiences.webm) · [Asistan karşılama ve cevap sırası · 12 s](../test-results/v190/assistant-welcome-replies.webm). Videoların doğal ara kareleri görsel olarak incelendi.

`protected-sources.json`: LoginSky, sabit SVG, giriş kilidi, BrandMark, v180/v181/v189 CSS ve beş mevcut ürün filminin TSX kaynağı HEAD ile birebir aynı. Mevcut v189 yıldız sıklığı ve üst menü kaynakları değişmedi. Hedef kitle/araç kartları, optik/FMT/dönüştürme/eşleştirme/puanlama ve asistan veri yetkisi kodu değiştirilmedi. Karne görselleri aynı dosyalardır; yalnız sunum etkileşimi eklendi.

Canlı DB/katalog, hosting ve gerçek telefon donanımı kabulü yoktur. Asistan uçları sentetik yanıtlarla sınanır; yeni AI hizmeti veya gerçek streaming yoktur. Görsel kullanıcı onayı yerine geçmez. Commit/push/deploy yapılmadı.

## Son kabul

Son build üzerinde **6 gökyüzü koşulu** (1366/1920/375 × iki tema) geçti: 95 px yerellik, en fazla 64 öğe, seri tıklamada birikmeme, temizlenme, tıklamaya bağlı ağ isteği olmaması, kontrol dışlamaları, mobil/reduced motion engeli ve aynı sky/Animation nesneleri. Bu tur ek görsel/video üretmedi. Mevcut LGS yönetim → handler → disk → ana sayfa regresyonu geçti; eski test yalnız iki formlu panelde LGS formunu seçmek üzere güncellendi. FMT/sınav öneri etkileşimleri **4/4** başarılı. Yeni YKS yönetim uçları için anonim **401** ve öğrenci **403** testleri eklendi; dosya/DB erişimine ilerlemezler.

Web build sonrası dar kapsamda bulunan boş arka plan sınırı ve mobil composer düzeltmeleri derlenip yalnız ilgili testler tekrarlandı. Son Web ayrı TypeScript, release HTTP **13/13**, public/build statik izin ve whitespace kontrolleri başarılı. Dar lint **24** takipli JS/TS dosyasında **0** hata; yeni dosyalar build ve doğrudan testlerden geçti. Yardım envanteri **1.230** kontrol. Makine özeti: [acceptance.json](../test-results/v190/acceptance.json).

Tekrar çalıştırma: `npm test`, `npm run build -w @optik/api`, `NEXT_PUBLIC_API_URL=http://127.0.0.1:4184 npm run build -w @optik/web`, Web build bittikten sonra `npx tsc -p apps/web/tsconfig.json --noEmit --incremental false`. 3185'te yerel Web açıkken `node tests/e2e/v190-targeted.cjs`, `node tests/e2e/v190-sky.cjs`, `node tests/e2e/v189-countdown.cjs` ve `node tests/e2e/v188-suggestions.cjs` **sırayla** çalışır; 4184 fixture portunu paylaşırlar. `--assistant-only` yalnız asistan düzeltmelerini hedefler. Tarayıcı testleri Chrome/Playwright ve yerel socket izni gerektirir. Kanıtlar Git dışındaki `test-results/v190/` altındadır.
