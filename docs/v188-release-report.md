# KURUMSALSINAV v1.8.8 çalışma ve kabul raporu

16 Aralık 2026 · Europe/Istanbul. Başlangıç temiz v1.8.7. Manifestler ve HTML 1.8.8. Commit, push, deploy, migration veya canlı veritabanı işlemi yapılmadı. Yeni bağımlılık yok.

Talep eki 13. bölümde “Özdebir birleşik isim alanı” ifadesinde bitiyor. Bu noktadan sonraki talimatlar alınmadı. Teknik paket İndirilenler klasöründen okundu; dosya yollarının kök dışına çıkması, sembolik bağlantı ve büyük ZIP öğeleri denetlenerek `/tmp` altına açıldı. Python betiği çalıştırılmadan önce incelendi. Paketin tamamı anonim fixture ve kaynak tanımlarının tekrar çalıştırılabilmesi için `tests/fixtures/v188/` altında tutulur. Gerçek öğrenci satırları depoya eklenmedi.

## Teknik paket doğrulaması

`python3 tests/fixtures/v188/verify_fixtures.py`: **15 fixture, 12 byte-exact dönüşüm, 4 çalıştırılmış ret** başarılı. Ayrı listelenen **5 politika engeli çalıştırılmış test değildir**. Paket Python aracı üretim importer'ı olarak kullanılmadı.

Üretim TypeScript motorunun paketteki 15 fiziksel kaydı okuması ve 12 hedef TXT'yi birebir üretmesi ayrıca sınanır. Bu ikinci kontrol Python aracını beklenen çıktıyı üretmek için çağırmaz. Soru sayıları fixture senaryolarında fixture manifestinden, ürün API'sinde yetkili sınav anahtarının soru konumlarından gelir.

| Bulgu | Sınıf | Karar ve kanıt |
|---|---|---|
| MUBA 167 / 206 farkı | Mevcut sistemde yanlış | Paket BLDM'si ile depodaki `muba-502.bldm` **aynı baytlar**, SHA-256 `e7a645621896ccd4e992babf84336bb7d8c223c1da14ba7cf27c51b1ac246b5e`. Genel analiz `01=40=02=02=K=Y= =X2=header` satırını 1 konum saymış; 40 olunca 39 konum farkı kapanır. Bu dosyada farklı cihaz varyantı kanıtı yok. |
| MUBA 206 fiziksel harita | Mevcut sistemde eksik | Ayrı `system-fmt-muba-502-206` tanımı eklendi; ad 41–59, kitapçık 69, oturum 70, altı ders 87–206. Exact BLDM analizi bu haritayı verir. Eski `system-fmt-muba-502` ID'si ve 167 yerleşimi JSON olarak korunur, etiketi eski/doğrulanmamış olarak ayrılır. Hiçbir kayıt taşınmadı. |
| MUBA sınıflar | Henüz doğrulanmamış kapsam ayrıca ayrılır | 6/7/8 anonim sözel ve sayısal fixture'ları çalıştırılır. 5, BLDM seçeneklerinde var; gerçek 5. sınıf TXT kabulü yok. Fiziksel alan aynı, soru sayısı sınıfa göre sabitlenmez. |
| 7108 sayısal | Mevcut sistemde zaten doğru | 171 konum, sabit 7108, oturum 50, kitapçık 51, matematik 132–151, fen 152–171 korunur. |
| 7108 sözel / Özdebir tek oturum paket kapsamı | Önceki doğrulanmış bulguyla çelişiyor / pakette doğrulanmamış | Paketin bunları dışarıda bırakması destek kaldırma gerekçesi yapılmadı. Mevcut `layout-7108.json`, `ozdebir-layout.ts`, v165/v182 ve önceki testler esas alınır. 7108 İngilizce 112–131; talepteki 92–111 çakışması uygulanmadı. |
| Özdebir 131/91, oturum/sınıf/cinsiyet ve semantik ders sırası | Mevcut sistemde zaten doğru | Paketin iki BLDM'si de mevcut sözel/sayısal dosyalarla birebir aynı. Türkçe/Din/Sosyal/İngilizce ve Matematik/Fen korunur; BLDM etiketlerinden ders adı türetilmez. |
| Özdebir 6/7 aday ifadesi | Önceki doğrulanmış bulguyla kapsam farkı | Önceki 5–8 aile davranışı ve tek oturum desteği kaldırılmadı; yeni paketin aday fixture'ları önceki gerçek dosya kanıtı olarak sunulmaz. |
| Kodlama | Mevcut sistemde zaten doğru | `decodeOptical` UTF-8 fatal doğrulaması, CP1254 geri dönüşü, UTF-16 BOM desteğini korur. Fiziksel motor decoded karakter konumlarıyla çalışır. CP1254 kayıtlarda bir bayt bir konum; UTF-8 171 karakter çıktıları 171 bayta zorlanmaz. Çıktıda temsil edilemeyen karakter hata verir. |
| Satır terminatörü | Mevcut sistemde eksik | Dönüştürücü varsayılanı artık kaynak LF/CRLF/CR ve son terminatör varlığını korur. İstenen LF/CRLF ayrı seçilebilir. Arşiv baytları değiştirilmez. |
| Birleşik ad → ayrı ad/soyad | Mevcut sistemde yanlış | Bütün adı ilk alana yazıp soyadı boş bırakmak engellendi. Satır no;ad;soyad girdisi birleşik kaynak adla karşılaştırılır; sığmama ve yanlış eşleştirme engellenir. Otomatik son kelime bölmesi yok. |
| Kurum kodu genişlik farkı | Mevcut sistemde eksik | Dolu 6/8 konum kurum koduna kanıtsız hizalama uygulanmaz; dönüşüm engellenir. Boş kod boş kalır. Baştaki sıfırlar string olarak korunur. |
| Fiziksel kapasite / aktif soru sayısı | Mevcut sistemde zaten doğru; yeni MUBA kabulü eklendi | Değerlendirme anahtar sorularını kullanır; MUBA fazla işaret konumlarını da bildirir. Dönüştürmede sınav planı gerekir; overflow korunur, ayrı inceleme onayı olmadan indirme engellenir. İptal soruları fiziksel kayıttan çıkarılmaz. |
| `*` | Henüz doğrulanmamış anlam | Eski puanlama politikası korunur. Format dönüşümünde ham işaret korunur ve doğrulanmamış hedef anlamı veri kaybı/uyumluluk önizlemesinde açık onay ister. Boşa çevrilmez. |
| Kimlik ve oturum eşleştirmesi | Mevcut sistemde zaten doğru | Mevcut TC kontrolü, kurum kapsamı, çatışma, idempotency, manuel düzeltme ve grant motoru korunur. Yeni MUBA bu motoru kullanır. Her dersin kaynak kitapçığı korunur. |
| Otomatik tanı | Mevcut sistemde zaten doğru; MUBA imzası eksikti | Tüm satırlar zaten inceleniyordu. Yeni 206 harita için oturum, kitapçık, cinsiyet, numara/kimlik yapısı, cevap alanı ve uzunluk birlikte denetlenir. Header dolu diye atılmaz. Öneri açık kullanıcı işlemiyle uygulanır. |

Paket manifestinde anılan 9 gerçek TXT, paket içinde bulunmaz. İndirilenler altında boyut/hash karşılaştırmasıyla da bulunamadı. Dolayısıyla 32 MUBA, 421+421 Özdebir ve 8 adet 7108 gerçek kayıt sayıları **paketin kaynak raporudur**, bu çalışmada tekrar çalıştırılmış gerçek dosya testi değildir. Kayıt testi kanıtı 15 anonim fixture'dır. 167 uzunluğunda gerçek MUBA kaynak dosyası görülmedi; eski kayıtlara yeni offset uygulanmaz.

## Ürün davranışları

Beş eski SVG gövdesi kaldırıldı. `promo-product-scenes.tsx` ve `v188.css`, sabit tuvalde beş ayrı kompozisyon sunar: aynı dört sayfanın ayrılıp toplanması ve döndürülmesi; kurum/sınıf/şube → sınav → sonuç → analiz → rapor; karne → sohbet → görevler → kullanıcının haftalık planı; belgeler ve hareketli metal mandal; TXT alanları → cevap karşılaştırması → tutarlı örnek sonuç → karne/çıktı.

Optik örnek: 8 cevapta 6 doğru, 1 yanlış, 1 boş; dört yanlış cezasıyla 5,75 net, 100 taban ve 4 katsayıyla 123 örnek puan. Karnede de bu değerler kullanılır. Gerçek sınav profili iddiası yok. Kurum grafiğinde 8-A %80, 8-B %70, 8-C %75, eşit şube ağırlığıyla %75 ortalama gösterilir. Rapor/sohbet ve plan sahneleri temsili; otomatik planlama veya yeni AI hizmeti yok.

Kontroller kompakt ikon düğmeleridir; erişilebilir ad, duraklatma ve tekrar oynatma korunur. IntersectionObserver, sekme görünürlüğü ve reduced motion durumu korunur. Reduced motion son kompozisyonu gösterir. Tuval yüksekliği sabittir; API çağrısı yapılmaz. Görsel kalite için kullanıcı kabulü henüz alınmadı; geometri başarısı tasarım onayı sayılmaz.

Öneri kartlarının kendi uygulama düğmeleri kartların içinde, birleşik düğme alttadır. FMT/sınav/birleşik seçili halleri gerçek seçili ID'lerden hesaplanır. Ayrı ayrı uygulama birleşik seçimi oluşturur; manuel FMT değişimi onu kaldırır. Analiz yüklenirken kartlar ve alt işlem alanı yer ayırır. Eski istek iptali/kaynak sürümü kontrolü korunur.

## Kaydırma hatasının nedeni ve kabulü

Önceki CSS, sabit gökyüzünün clip-path değerine **650 ms transition** uyguluyordu. Kaydırma sırasında her yeni hero sınırına gecikerek ulaşıyor, açık içerik arkasında mavi alan bırakıyordu. v178'in `:root[data-theme]` seçicisi menünün cam yüzeyini de laciverte eziyordu. Header/hero'nun 100vw genişlikleri scrollbar içeren viewport hesabına bağlıydı.

Yeni CSS gökyüzü kırpmasını anlık yapar; SharedSky scroll handler'ı sınırı aynı güncellemede yazar. Yıldız DOM'u/animasyon saati yeniden kurulmaz. Menü tema kuralı yeterli özgüllükte yazıldı; hero tam genişliği artık kendi kapsayıcısından gelir. Genel overflow-x gizleme eklenmedi. İlk testte 1366 açık temada 245 karenin **138'inde** gökyüzü hero dışına taşmış ve menü scrolled=true iken de `rgb(6,28,80)` kalmıştı.

v187 testi hero top/yüksekliğini yalnız başta ve 550 ms sonra ölçüyor, gerçek kırpma sınırını ve menü rengini ölçmüyordu. Bu nedenle hatayı kaçırdı. Yeni test yavaş/hızlı aşağı-yukarı kaydırma, eşik çevresinde tekrarlar, tekerlek ve 375 px'de Chrome touch gesture uygular. Dört boyut × iki temada **2.783 kare**, hero geometrisi sabit; gökyüzü kaçışı ve yatay taşma **0**. Cam yüzeyi, köşe yarıçapı ve backdrop-filter ayrıca denetlenir. Gerçek telefon donanımı kabulü değildir.

## Kontroller ve tekrar çalıştırma

- Paket Python: 15 / 12 / 4 başarılı, 5 yalnız listelenmiş politika engeli.
- Üretim optik testleri: 15 fiziksel fixture, 12 byte-exact çıktı; eski/yeni MUBA ayırımı, 6/7/8 oturumları, missing session, overflow, özel işaret ve ad/soyad engelleri.
- Kaydırma: 8 koşul, 2.783 kare başarılı; aynı sky DOM ve Animation nesnesi korunur.
- Öneri etkileşimleri: 4 koşul, ayrı/birleşik/manüel seçim akışı başarılı.
- Sahne kayıtları: iki tema × iki genişlik × beş animasyon × beş an = 100 kare; reduced motion ayrıca denetlenir. Açık temada her sahnenin doğal tam döngüsü video olarak kaydedilir. Ara kareler görsel olarak incelendi; karne/kilit belgesi kırpılmaları düzeltildi.
- Son Node, build ve tip kontrolleri aşağıdaki son kabul satırında tamamlanır.

```sh
python3 tests/fixtures/v188/verify_fixtures.py
npm test
npm run build -w @optik/api
NEXT_PUBLIC_API_URL=http://127.0.0.1:4184 npm run build -w @optik/web
npx tsc -p apps/web/tsconfig.json --noEmit --incremental false
node tests/e2e/v188-scroll.cjs
node tests/e2e/v188-suggestions.cjs
node tests/e2e/v188-films.cjs
node scripts/lint-v183-changes.cjs
node scripts/help-inventory.cjs --check
node scripts/static-assets-preflight.cjs --with-build
node tests/verify-release.test.cjs
git diff --check
```

Web build ve Web tsc sıralı çalışır. Scroll testi port 3185'te yerel Web, 4184'te kendi sentetik API fixture'ını kullanır. Suggestions testi 3185 Web üzerinde istekleri tarayıcıda yanıtlar. Chrome ve Playwright gerekir. Artifact'ler Git dışındaki `test-results/v188/` altındadır; video WebM biçimindedir. Hiçbir test gerçek hesap veya DB kullanmaz. Geçmiş v187 raporundaki diğer kısmi işler bu sürümle tamamlanmış sayılmaz.

## Son kabul

Node paketi **626/626**, başarısız/skip/cancel/todo **0**. API production build ve Web production build başarılı; Web ayrı TypeScript başarılı. Release HTTP fixture testi **13/13** başarılı. Dar lint **23 takipli JS/TS dosyasında 0 hata**; yeni dosyalar TypeScript/build ve doğrudan Node/tarayıcı testlerinden geçer. Bu araç tam React ESLint değildir. Yardım envanteri 1.230 kontrol; statik izinlerde public 126 dosya/15 klasör ve build static 168 dosya, hata yok. Git whitespace kontrolü başarılı.

Son ana sayfa regresyonu: erişilebilir kontroller, sekme/görünüm alanı dışında durma, reduced motion, doğal kayan yıldızın aynı Animation nesnesi ve startTime ile ilerlemesi, altı genişlik/tema yıldız parametresi karşılaştırması başarılı; pageerror yok. `LoginSky`, `SecurityLock`, `BrandMark`, v180/v181 CSS kaynakları HEAD ile bayt olarak aynı. Kanıt: `test-results/v188/protected-sources.json`.

Son görsel turda optik karnenin 6/1/1, 5,75 net ve 123 puanı cevap karşılaştırmasıyla eşitlendi; yeni 100 kare/reduced motion/video turu tekrar geçti. Cam kapsülün arkasındaki açılış pseudo katmanı scrolled durumda tamamen kaldırıldı; eski dikdörtgen arka planın geçiş boyunca kalması engellendi. Bu son CSS değişimi yıldız veya hero geometrisini değiştirmez.

Görseller: [PDF bölünmesi](../test-results/v188/films/pdf-640-light-4000.png), [asistan](../test-results/v188/films/assistant-640-light-4000.png), [optik karşılaştırma](../test-results/v188/films/optical-640-light-7000.png), [öneri kartları](../test-results/v188/suggestions-1366-light.png). Tam döngü videoları `test-results/v188/films/*.webm` altındadır.

Üretim yayını yapılmadı. Gerçek hosting/DB/cihaz ve eksik özgün TXT kaynaklarının tekrar kabulü yoktur. Görsel kullanıcı onayı veya eksik talep devamının yerine geçmez.

Son cam katmanı değişiminden sonra dört masaüstü/mobil × tema koşulunda **1.556 ek kare** geçti; scrolled menünün açılış pseudo katmanı her ilgili karede kapalı. Son belge çerçevesi kontrolü mobil tek karne taşmasını da buldu; sahnelerde karne ölçeği düzeltilip dış çerçeveleri kapsayan **100 kare** yeniden geçirildi. İlk başarısız denemeler kabul sayılmadı. Makine özeti: `test-results/v188/acceptance.json`.

Korunan yedi SVG sahne için eski test HTML ürün filmlerinden ayrıldı; son CSS ile **280 sahne/boyut/tema/an** kontrolü geçti. Bu tur kompakt kontrollerin eski SVG üzerinde bindirmesini buldu; kontrollerin normal akışı korunarak düzeltildi. Beş yeni filmde kompakt kontroller sabit tuvalin alt şeridindedir.

[Beş animasyonun son tam döngü videosu](../test-results/v188/product-films.webm). Son Web build, ayrı TypeScript, statik izin ve whitespace kontrolleri de başarılı.
