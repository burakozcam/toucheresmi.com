# Kurumsal Sınav — SEO geliştirme sonuç raporu

20 Aralık 2026. Temel commit `e457ebc98bbfdf0bd7d9e63da6f0e302be6313aa`, sürüm **2.0.2** korundu. Çalışma yerelde tamamlandı; commit, push, yayın, migration, canlı DB bağlantısı veya Search Console hesabında işlem yapılmadı. BurakWeb projesine erişilmedi.

## 1. Önceki durum ve doğrulanmış sorunlar

[Başlangıç raporu](seo-2026-12-20-initial.md) önce yazıldı. Mevcut `v210-*` raporlarındaki marka/canonical/404/503/noindex ve beş hizmet rehberi incelendi, korundu. Önceki çalışmanın sonuçları yeni kazanım sayılmadı.

Canlı salt okunur kontrolde ana sayfa 200, tek H1 ve HTTPS/www'siz canonical; robots ve sitemap 200 bulundu. Sitemap **1.375 URL** içeriyordu. Kullanıcının verdiği 7 indeks / 1.322 keşfedilmiş ama indekslenmemiş / son ana sayfa taraması 9 Kasım verileri hesap erişimi olmadan yeniden doğrulanamadı. Teknik testlerin geçmesi, bu sayıların değiştiği anlamına gelmez.

| Konu | Başlangıç | Yerel sonuç |
| --- | --- | --- |
| `/index.html` | Canlı 404; kaynakta yönlendirme yok | `/` adresine 308 |
| `/login.html` | Canlı 404; kaynakta yönlendirme yok | `/login` adresine 308 |
| `/cgi-sys/suspendedpage.cgi` | Canlı **200 Account Suspended** | Uygulama 410; cPanel kuralı ayrıca hazır |
| API kesintisi | Katalog/blog ilk sayfası veya yayınevi dizini hata mesajıyla 200 üretebiliyordu | Ön kontrol 503 ve Retry-After: 15 |
| Takvim detayı | Gerçek 404/503 ön kontrolünün dışında | Ön kontrolde 404/503 |
| Sitemap kesintisi | Başarısız kaynak boş diziye çevrilip eksik XML 200 dönebiliyordu | Tam XML veya geçici 503 |
| Cevap anahtarı OG görseli | Olmayan detay alt rotasına işaret ediyordu | Mevcut `/opengraph-image` kullanılıyor |
| Anahtar açıklaması | Kazanım dosyası yokken de dosya vaat ediyordu | Gerçek dosya/kapsam bilgisi kullanılıyor |
| Sözlük | 42 açıklama, detay rotası yok | 42 açıklama korundu; dört kavram ve 15 detay eklendi |
| Hesaplama | Excel aracı mevcut; dosyasız araç yok | Tarayıcıda net, doğru/yanlış/boş ve iki deneme karşılaştırması |

Canlı HTTP ana alan adı **301**, HTTP WWW ve HTTPS WWW **308** ile HTTPS/www'siz adrese gidiyor. Önceki tarihsel rapordaki HTTP/WWW açığı güncel canlı kontrolde görülmedi; mevcut kurallar korundu. Yerelde Host ve X-Forwarded-Proto ile query parametrelerinin korunması ayrıca doğrulandı.

## 2. Teknik uygulama

Sitemap adresi `/sitemap.xml` olarak korundu; Next metadata dosyasından aynı adreste açık durum kodu üreten route handler'a taşındı. Yalnız izin verilen canonical yollar üretiliyor; özel/filtre URL'leri alınmıyor. Kaynak tarihleri geçerliyse kullanılıyor, eski statik sayfalara bugünün tarihi yazılmıyor. Bu çalışmada gerçekten yazılan yeni içeriklerin güncellemesi 20 Aralık. İki ardışık istek ve bir kesinti sonrası XML eşit bulundu.

Anahtar başlıklarına yalnız mevcut ve geçerli sınav tarihi ekleniyor. Eski slug'lar değiştirilmedi. Yayınevi, sınıf/tür, ilgili denemeler, net aracı ve kitapçık rehberi arasında bağlantılar eklendi. LGS/ortaokul ile TYT/AYT/YDT/lise ayrımı mevcut katalogdan korunuyor. Temel sınav bilgileri, kitapçık ve indirme bağlantıları sunucu HTML'inde bulunuyor; özel kaynak/soru dizileri SEO uğruna genel API'ye taşınmadı.

Yayınevi sayfalarında yayımlanmış kayıtlar sınıf ve sınav türüyle filtrelenebiliyor. Filtreler noindex; sayfalama filtreleri koruyor. Gerçek takvim kayıtları yayınevi kimliğiyle en fazla 100 kayıt olarak alınıyor. Takvim kesintisi, kayıt yokmuş gibi açıklanmıyor. Tanıtım için mevcut kayıt açıklaması kullanılıyor; iş ortaklığı veya puan uydurulmadı.

Öğrenci/kurum sonuçları, panel ve dosya/paylaşım rotalarının noindex ve erişim kuralları korundu. PDF tanıtımları halka açık; araç dosyaları mevcut yetki denetiminde. Anonim araç HTML istekleri 401 dönüyor. `robots.txt` tarayıcının noindex'i görmesini engellemiyor. Bot ve normal ziyaretçide temel metin eşitliği kontrol edildi.

## 3. İçerik ve araçlar

- **15 sözlük detayı:** net, ham puan, standart puan, ağırlıklı puan, yüzdelik dilim, başarı sırası, madde güçlüğü, ayırt edicilik, çeldirici analizi, optik form, kazanım, kitapçık türü, kurumsal deneme, Türkiye geneli deneme ve OBP. Tanım, ayrı örnekler, ilgili terimler ve gereken formüller bulunuyor.
- **Dört uygulamalı eğitim rehberi:** LGS sonucu yorumlama, kazanım analizi, öğrenci gelişimi takibi ve sınıf başarı analizi. `/rehberler`, bunları mevcut beş kurum/LGS/YKS/optik/sonuç rehberiyle bir araya getiriyor. Mevcut blog ve kaliteli sözlük açıklamaları silinmedi.
- **Dört PDF rehberi:** birleştirme, bölme, sayfa düzenleme ve metin düzenleme. Katalog, editor yönlendirmeleri ve mevcut korumalı araç kaynakları incelendi. Metin katmanı/OCR farkı, sayfa sırası ve çıktı kontrolü anlatıldı; desteklenmeyen OCR, şifre açma, imza koruma veya güvenli karartma özelliği vaat edilmedi.
- **Net aracı:** LGS, TYT, AYT tek test, YDT ve özel deneme seçimi; 0/3/4 yanlış kuralı; tam sayı/toplam sınırı; negatif neti koruma; doğru yüzdesi ve boş hesabı. İki denemenin soru sayısı farklıysa doğrudan net farkı gösterilmiyor. Öğrenci adı/dosya/üyelik gerekmiyor, hesaplama girdisi sunucuya gönderilmiyor. Resmî puan, OBP katkısı, yüzdelik veya başarı sırası üretilmiyor.

Kurallar [2026 ÖSYM YKS Kılavuzu](https://www.osym.gov.tr/2026yuksekogretim-kurumlari-sinavi-yks-kilavuzu) ve [2026 MEB LGS Kılavuzu](https://odsgm.meb.gov.tr/meb_iys_dosyalar/2026_04/69cfb9daaf8f2557696260_LGS_Basvuru_ve_Uygulama_K%C4%B1lavuzu_2026.pdf) kapsamında ele alındı; sonraki yıl için varsayım yapılmadı. Temel madde analizi yöntemleri [Washington Üniversitesi açıklaması](https://www.washington.edu/assessment/scanning-scoring/scoring/reports/item-analysis/) ve [Wisconsin–Madison rehberi](https://testing.wisc.edu/whatdonumbersmean.html) ile kontrol edildi. Örnekler gerçek öğrenci verisi değildir.

## 4. Yeni URL listesi

Aşağıdaki **25 URL**, yeni üretim derlemesinde 200, tek H1, canonical, açıklama ve iç bağlantıyla doğrulandı. Henüz canlıya yayımlanmadı:

- `https://kurumsalsinav.com/net-hesaplama`
- `https://kurumsalsinav.com/pdf-araclari/pdf-birlestirme`
- `https://kurumsalsinav.com/pdf-araclari/pdf-bolme`
- `https://kurumsalsinav.com/pdf-araclari/pdf-metin-duzenleme`
- `https://kurumsalsinav.com/pdf-araclari/pdf-sayfa-duzenleme`
- `https://kurumsalsinav.com/rehberler`
- `https://kurumsalsinav.com/rehberler/kazanim-analizi`
- `https://kurumsalsinav.com/rehberler/lgs-deneme-sonuclari`
- `https://kurumsalsinav.com/rehberler/ogrenci-gelisimi-takibi`
- `https://kurumsalsinav.com/rehberler/sinif-basari-analizi`
- `https://kurumsalsinav.com/sinav-sozlugu/agirlikli-puan`
- `https://kurumsalsinav.com/sinav-sozlugu/ayirt-edicilik-indeksi`
- `https://kurumsalsinav.com/sinav-sozlugu/celdirici-analizi`
- `https://kurumsalsinav.com/sinav-sozlugu/gucluk-indeksi`
- `https://kurumsalsinav.com/sinav-sozlugu/ham-puan`
- `https://kurumsalsinav.com/sinav-sozlugu/kazanim`
- `https://kurumsalsinav.com/sinav-sozlugu/kitapcik-turu`
- `https://kurumsalsinav.com/sinav-sozlugu/kurumsal-deneme-sinavi`
- `https://kurumsalsinav.com/sinav-sozlugu/net`
- `https://kurumsalsinav.com/sinav-sozlugu/obp`
- `https://kurumsalsinav.com/sinav-sozlugu/optik-form`
- `https://kurumsalsinav.com/sinav-sozlugu/siralama`
- `https://kurumsalsinav.com/sinav-sozlugu/standart-puan`
- `https://kurumsalsinav.com/sinav-sozlugu/turkiye-geneli-deneme-sinavi`
- `https://kurumsalsinav.com/sinav-sozlugu/yuzdelik-dilim`

## 5. Rakip karşılaştırması

20 Aralık'ta herkese açık HTML/robots/sitemap ve seçili cevap anahtarı/blog detayları okundu. İçerik kopyalanmadı. Tablo tarama anındaki kaynak HTML'ini anlatır.

| Gözlem | Kurumsal Sınav canlı | Anında Sınav | Ada Sınav (.com.tr) |
| --- | --- | --- | --- |
| Ana sayfa başlığı | Kurumsal Sınav / Sınav Değerlendirme ve Cevap Anahtarları | Anında Sınav / Sınav Seninle Her Yerde | Ada Sınav Merkezi / Ölçme, Değerlendirme ve Sınav Merkezi |
| Ana sayfa H1 sayısı | 1 | 1 (boş) | 10 |
| Ana sayfa canonical | HTTPS/www'siz | Kaynakta görülmedi | Kaynakta görülmedi |
| Ana sayfa JSON-LD blokları | 1, Organization/WebSite dizisi | 0 | 0 |
| Sitemap URL sayısı | 1.375 | 80 | 346 |
| Yayınevi sunumu | Ayrı dizin ve detay rotaları mevcut | Ana sayfada yayın vitrini ve yayınevi konulu blog örneği | Ana sayfada yayın vitrini; paket/cevap anahtarı bağlantıları |
| Cevap anahtarı | Sınıf/tür/yayınevi filtreli katalog ve ayrı detay | Liste ve ayrı detay; incelenen detayda canonical yok, boş H1 öğesi var | Liste ve ayrı detay; incelenen detayda canonical yok, birden çok H1 var |
| Rehber örneği | Mevcut ürün rehberleri; bu çalışmayla yeni eğitim merkezi | Fenomen Yayınları denemeleri yazısı | Kurumsal Deneme Sınavı yazısı |
| İç bağlantılar | Katalog/yayınevi/takvim/sözlük/araçlar | Paket/anahtar/blog ve detay bağlantıları | Mağaza/paket/anahtar/blog ve sonuç servisleri |

Kaynaklar: [Kurumsal Sınav](https://kurumsalsinav.com/), [Anında anahtarlar](https://anindasinav.com.tr/cevap_anahtarlari), [Anında yayınevi yazısı](https://anindasinav.com.tr/blog/fenomen-yayinlari-denemeleri-nasil), [Ada anahtarlar](https://adasinav.com.tr/cevap_anahtarlari), [Ada kurumsal deneme yazısı](https://adasinav.com.tr/blog/kurumsal-deneme-sinavi). Ayrı yayınevi dizini bulunamaması, sitenin tamamında böyle bir sayfa olmadığı kanıtı değildir.

Arama aracında iki rakibin anahtar ve rehber sayfaları bulunabildi. Bu, kesin Google sırası, arama hacmi veya trafik ölçümü değildir. Search Console/Analytics/backlink servisine erişilmedi; sıralama, backlink veya görünürlük artışı rakamı üretilmedi.

Mobil/masaüstü Chrome'da birer laboratuvar gezinmesi, aynı 1,5 saniyelik gözlemle:

| Site / genişlik | LCP ms | CLS | TTFB ms | Kaynak isteği |
| --- | ---: | ---: | ---: | ---: |
| anindasinav.com.tr / 1366 | 932 | 0.01 | 78.8 | 29 |
| anindasinav.com.tr / 390 | 1088 | 0 | 93.7 | 29 |
| adasinav.com.tr / 1366 | 408 | 0.11 | 58 | 81 |
| adasinav.com.tr / 390 | 512 | 0 | 63.9 | 62 |

Her iki rakipte viewport meta var ve bu örneklemde yatay taşma yok. Bunlar tek gezinme örnekleri; saha Core Web Vitals, Lighthouse puanı veya sıralama nedeni değildir. Yerel sentetik performans sonuçlarıyla doğrudan hız sıralaması yapılamaz.

## 6. Aynı koşullarda önce/sonra performans

Her sürümde **18 koşum**: üç rota × 1366/390 × üç soğuk tarayıcı bağlamı. Üretim Chrome, aynı sentetik API, açık tema, 900 px yükseklik, 1,5 saniye gözlem; ağ/CPU yavaşlatması yok. Hücreler üç koşumun medyanıdır. HTML gezinmesi kaynak isteği/JS aktarım sayımına dahil değildir.

| Sayfa / genişlik | LCP ms önce → sonra | CLS önce → sonra | TTFB ms önce → sonra | JS aktarım baytı önce → sonra | İstek önce → sonra | Uzun görev toplamı ms önce → sonra |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| / / 1366 | 228 → 236 | 0.000001 → 0.000001 | 15.6 → 32.6 | 146013 → 146013 | 33 → 33 | 65 → 62 |
| /cevap-anahtarlari / 1366 | 108 → 104 | 0.000514 → 0.000514 | 11.3 → 15.1 | 210802 → 210802 | 33 → 33 | 0 → 0 |
| /sinav-sozlugu / 1366 | 100 → 112 | 0.000000 → 0.000000 | 3.1 → 5.5 | 137661 → 127577 | 24 → 25 | 0 → 0 |
| / / 390 | 176 → 180 | 0.000004 → 0.000004 | 20.8 → 20 | 146013 → 146013 | 33 → 33 | 65 → 62 |
| /cevap-anahtarlari / 390 | 108 → 96 | 0.000000 → 0.000000 | 10.7 → 12.8 | 210802 → 210802 | 33 → 33 | 0 → 0 |
| /sinav-sozlugu / 390 | 84 → 84 | 0.000000 → 0.000000 | 3.7 → 4.6 | 137661 → 127577 | 24 → 25 | 0 → 0 |

Sözlük tanımları sunucuda oluşturuluyor; tarayıcı mevcut HTML'i filtreliyor. Açılan JavaScript boyutu **437.622 → 406.509 bayt**, aktarım **137.661 → 127.577 bayt**: 31.113 açılmış / 10.084 aktarılmış bayt azalma. Yeni küçük CSS dosyası bir ek kaynak isteği getiriyor. Ana sayfa ve katalog JS boyutu aynı kaldı. LCP/TTFB karışık yönde değişti; genel hız artışı veya istatistiksel anlamlılık iddia edilmez.

Sözlük araması için Playwright işlem+görünür güncelleme medyanı masaüstünde **30,59 → 28,35 ms**, mobilde **25,01 → 26,59 ms**. Bu ölçüm test sürücüsü masrafını içerir. Event Timing'de 16 ms eşiğini geçen örnek raporlanmaması, gerçek kullanıcı INP'sinin sıfır olduğu anlamına gelmez. INP/CrUX/saha CWV ölçülmedi.

Sunucu tarafı tek HTML isteğinde son sentetik API sayımları: ana sayfa 9; katalog 3 (2 anahtar + 1 yayınevi); yayınevi detayı 4 (2 anahtar + 1 yayınevi + 1 takvim); statik sözlük ve net sayfası 0. Katalog ilk sayfasının yeni ön kontrolü bir ek public API çağrısı getiriyor; yayınevi takvimi bir ek sınırlı çağrı kullanıyor. Mevcut API cache ve yayın invalidation korunuyor; **DB sorgu sayısı veya DB yükünde azalma ölçülmedi**. Canlı veya yerel gerçek DB'ye bağlanılmadı. Hesaplama etkileşimlerinde 0 API isteği doğrulandı.

## 7. Kabul sonuçları

- Başlangıç **683/683**, son **689/689** test geçti; 0 başarısız/atlanan/iptal. Son tam koşum 67,2 sn. Yeni altı test hesap doğruluğu, tarih/slug davranışı, 503, sitemap bütünlüğü ve API filtre sınırlarını kapsıyor.
- API ve Web TypeScript kontrolleri, iki production build ve statik varlık ön kontrolü geçti. Statik kontrolde 135 dosya / 17 dizin, hata 0. Yeni bağımlılık yok.
- Sentetik sitemap'teki **51/51** sayfa 200; benzersiz başlık, açıklama, tek H1, canonical ve parse edilebilir JSON-LD kontrol edildi. **25/25** yeni sayfanın iç bağlantısı var. 51 sayısı canlı katalog sayısı değildir.
- **11** özel yolda meta ve HTTP noindex; **10** olmayan/aralık dışı URL'de gerçek 404; **7** kesinti yolunda gerçek 503; eski iki HTML yolunda 308; eski CGI yolunda yerel 410 geçti.
- Googlebot ve normal ziyaretçi için dört temsilî rotada temel metin eşit. JavaScript kapalıyken sözlük listesi ve detay içeriği HTML'de mevcut.
- **48** görünüm koşulu: 12 sayfa × iki ekran × iki tema. 0 sayfa hatası, 0 yatay taşma. Ayrıca her dört koşulda sözlük arama/kategori/temizleme/hash, net hesabı/karşılaştırma/hatalı girdi ve yayınevi filtresi geçti. Klavye bağlantı odağı kontrol edildi; bu tam WCAG denetimi değildir.
- **169** korunan mevcut dosyada değişiklik yok: değerlendirme yardımcıları, 54 migration SQL'i ve lock dosyası, eski global CSS, yıldız/gökyüzü, giriş/çıkış, PDF yetki ve araç kaynakları ile package-lock kapsamı. Ana sayfa görsel kimliği değiştirilmedi; footer'a iki anlamlı bağlantı eklendi.
- `git diff --check` temiz. İlk bazı tarayıcı seçicileri ve laboratuvar arama varsayımı düzeltilerek testler yeniden çalıştırıldı; başarısız denemeler kabul sayısına eklenmedi.

Kanıtlar yerel, Git dışındaki `test-results/seo-growth/` dizinindedir: `tests-before.log`, `tests-after.log`, `targeted.log`, `types-api.log`, `types-web.log`, `api-build.log`, `build-before.log`, `build-after.log`, `static-preflight.log`, `http.json`, `browser.json`, `performance-{before,after}.json`, `external-browser.json`, `live-redirects.json`, `api-load-and-redirects.json`, `preservation.json`, HTML tarama klasörleri ve ekran görüntüleri. HTTP kabulü tüm yerel indexlenebilir rotaları sentetik kayıtlarla sınar; canlıdaki 1.375 URL'nin tamamı toplu taranmadı.

## 8. Yayın sonrası ve Search Console

1. Ayrı yayın onayından sonra temiz production build kullanın. `/sitemap.xml` artık route handler'dır; eski `app/sitemap.ts` silinmiştir. Quick Publish/Passenger çalışma düzenini koruyun; canlı next.config'in mevcut `seoRedirects` yüklemesini sürdürdüğünü doğrulayın.
2. [Örnek cPanel 410 kuralı](seo-2026-12-20-cpanel.conf) mevcut vhost/Passenger kurallarıyla incelenmeli. CGI cPanel tarafından uygulamadan önce sunuluyorsa uygulama yayını tek başına canlı 200'ü düzeltemez; hosting tarafındaki doğru katmanda 410 gerekir. Bu dosya canlıya kurulmadı.
3. Eski HTML yolları, CGI, anahtar örnekleri ve sitemap'i canlıda yeniden kontrol edin. Sitemap'in kesintide uzun süre 503 kalması giderilmesi gereken işletim sorunudur; bağımlılıkları izleyin. Durum kodlarının taramaya etkisi [Google HTTP açıklamasında](https://developers.google.com/crawling/docs/troubleshooting/http-status-codes) anlatılır.
4. Search Console'da mevcut `https://kurumsalsinav.com/sitemap.xml` adresini kontrol edin; gerekirse yeniden gönderin. Tarihleri her istekte yenilemeyin. [Google sitemap yönergesi](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap).
5. `/rehberler`, `/net-hesaplama`, bir sözlük detayı, bir yayınevi ve temsilî gerçek cevap anahtarında URL Denetimi canlı testi yapın. Render edilen HTML, seçili canonical ve kaynak erişimini inceleyin; öncelikli yeni/güncellenmiş URL'ler için indeksleme isteyin. Ana sayfaya daha önce gönderilmiş talebin sonucu ayrıca izlenmeli. [URL Denetimi açıklaması](https://support.google.com/webmasters/answer/9012289).
6. Soft 404 grubundaki gerçek URL'leri ayrı inceleyin. Gerçekten kaldırılmış URL'leri indeksletmeye çalışmayın. Eski 5xx kaydının son tarama tarihini ve güncel erişimini karşılaştırın. API kökünün beklenen 404'ünü içerik arızası olarak değerlendirmeyin.
7. Sayfa indeksleme ve performans raporlarını aynı sayfa/sorgu/ülke/cihaz ve tarih aralıklarıyla takip edin. Yeni yayın ve yeniden tarama gerçekleşmeden organik büyüme sonucu çıkarılamaz. İndeksleme veya zengin sonuç garantisi yoktur.

## 9. Kalan sınırlar

Search Console hesabı, indekslenmeyen 1.322 URL'nin tek tek Google gerekçeleri ve gerçek kullanıcı CWV erişimi yok. Bu yüzden indekslenmemenin kesin nedeni veya organik büyüme ölçülmedi. Canlı 1.375 kaydın tamamının veri kalitesi sentetik testle kanıtlanamaz. Resmî Rich Results Test çalıştırılmadı; JSON-LD yerelde parse edildi. Rakiplerin saha performansı, backlink toplamı ve kesin Google sırası doğrulanmadı.

Bilinmeyen slug'larla yapılan negatif HTTP testlerinde Next.js 15.5.29, mevcut `[service]` ve yeni statik detay rotalarında sunucu stderr'ine `Internal: NoFallbackError` yazdı. Kontrol edilen yanıtlar gerçek 404, tarayıcıdaki sayfa hatası sayısı 0 kaldı. Bu sunucu log davranışı giderilmiş sayılmıyor; üretimde log hacmi izlenmeli. Framework sürümü veya mevcut statik fallback mimarisi bu çalışma kapsamında değiştirilmedi.

Sitemap bağımlılıklarına kesinti durumunda 503 dönmesi, kısa süreli tam sitemap kullanılamazlığına yol açabilir; eksik bir kataloğu başarılı sitemap olarak yayımlamaz. Katalog ön kontrolü ek API maliyeti taşır. Yayınevi takviminde en fazla 100 kayıt gösterilir; tam takvime bağlantı bulunur. Lastmod, API'nin kayıt güncelleme zamanlarına dayanır; ayrı kayıtların tarihleri editoryal kalite veya Google'ın yeniden tarama zamanını kanıtlamaz.

[Değişen/eklenen/silinen dosyaların tam listesi](seo-2026-12-20-files.txt). Sürüm artırılmadı; yayıma veya Git işlemine ilişkin onay varsayılmadı.
