# KurumsalSınav v1.6.6 — uygulama ve kabul raporu

**Durum: yerel uygulama ve kabul tamamlandı.** Çalışma 6 Aralık 2026 tarihinde yapıldı. Commit, push, canlı dağıtım ve üretim veritabanı işlemi yapılmadı. Fiziksel cihaz kabulü yoktur.

Başlangıç ve bitiş HEAD’i `910e9cb` (v1.6.5). Depo ve üst dizinlerde AGENTS.md bulunmadı; README, PROJECT_MEMORY, paket komutları ve v1.6.5 raporu incelendi. Kullanıcının başlangıçtaki belge/PDF değişiklikleri korundu. Node 22.23.5, mevcut paket sürümleri ve lockfile bağımlılıkları değişmedi. Root/API/Web, lockfile, statik etiket ve manifestten üretilen göstergeler 1.6.6 ile eşlendi. Yeni migration veya ücretli servis yoktur.

## Görev ve kabul karşılıkları

| Kapsam | Durum | Kanıt / sonuç |
|---|---|---|
| Proje, kullanıcı değişiklikleri ve sürüm | Uygulandı / doğrulandı | HEAD korundu; ilgisiz dosyalara müdahale yok; paket/lock/statik etiket eşleşir. |
| Devleşen kilit | Uygulandı / doğrulandı | Panel CSS engellenmiş 24 gerçek normal/MFA geçişi; bekleme ve doğrulanmış selamda 110×128 px, uzun Türkçe ad, iki tema/dört genişlik. |
| Ana sayfa etkileşimleri | Uygulandı / doğrulandı | Seçim→sonuç; gerçek örnek cevap hesabı; plan atama/sürükleme; modül akışı; güvenlik erişimi; PDF döndürme; tarama durdurma. |
| Ayrı kampüs ve kaynak ayrımı | Uygulandı / doğrulandı | Native yeni sekme bağlantısı `/kampus`; ilk ana sayfa HTML/ağında motor ve canvas yok. Gerçek açılış ve SPA çıkış/yeniden açılış. |
| Geniş harita ve dört görev | Uygulandı / doğrulandı | 40×41 birim sınır, bina engelleri, hedef rotaları, sıralı durum makinesi, 10 işaret, doğru zamanda tek otomatik karne. |
| Araç / mobil kontroller | Uygulandı / doğrulandı | F bin/in, Shift nitro, Space zıplama, L/Q/E; güvenli iniş, yakıt/hız sınırı, araç ve yaya ayrımı. Mobilde harita seçimden sonra kapanır. |
| Hayvanlar ve NPC’ler | Uygulandı / doğrulandı | İki hayvanla gerçek yakınlaşma/uzaklaşma; 10 bağımsız görev/sevinç/dolaşma; NPC çifti ve yakın T diyaloğu. |
| Görünürlük, hareket ve temizlik | Uygulandı / kontrollü olayla doğrulandı | Tek render döngüsü; pause/modal/Escape/odak; kaynak dispose ve tekrar giriş. Headless ortam gerçek gizli sekme durumu üretmedi; görünürlük dalı kontrollü olayla sınandı. |
| FMT dosya bırakma ve TXT | Uygulandı / doğrulandı | Gerçek parser/HTTP; 5 satırlık maske; aynı dosyada encoding/alan değişikliği kanıtı sıfırlar; Windows-1254/CRLF/boşluk/sıfırlar korunur. |
| Sözlük | Uygulandı / doğrulandı | 42 tamamlanmış kavram; Türkçe arama/alfabe/anchor/rehberler; JS kapalı HTML. |
| Blog ve içerik aktarımı | Uygulandı / doğrulandı | 10 tam yazı; mevcut API/CMS/id rotası; 10→0 tekrar aktarımı; düzenlenmiş taslak korunur. |
| Okuma ve SEO | Uygulandı / doğrulandı | Gerçek kelime sayısı; makale sınırına bağlı yüzde; TOC/resize; footer etkisiz; canonical/JSON-LD/sitemap/noindex. |
| Silik K ve hız | Uygulandı / ölçüldü | Gerçek SVG K, %5,5 opaklık; önce/sonra üçer koşum ve gerçek LCP öğesi aşağıda. |
| v1.6.5 koruması | Doğrulandı | 14 ana + 6 ek gerçek PostgreSQL/HTTP grup; özgün TXT, dönem/kurum eşleştirme, parola/grant, geçici erişim ve sınav kapanışı. |
| Fiziksel cihaz / canlı ortam | Bu yerel kabulün dışında | iOS/Safari/Android donanımı, canlı hosting ve saha Web Vitals verisi ölçülmedi. |

## Kilit düzeltmesi

Yama mevcut kaynakta yoktu. SecurityLock ölçüsüzdü; temel yerleşim yalnız panel layout’undan gelen v146.css içindeydi. Prefetch’e güvenilmedi. Temel ekran/kart/kilit/durum/keyframe/reduced-motion kuralları `session-gate.css` dosyasına alındı; kök layout’ta v160 tema kurallarından önce yüklenir. Paneldeki tekrarlar kaldırıldı. SVG varsayılanı viewBox ile uyumlu 144×164; geçiş CSS ölçüsü 110×128’dir. Ana sayfa sahnesi kendi ölçüsünü kullanabilir.

Giriş, MFA, yetki ve yönlendirme mantığı değiştirilmedi. Testte gerçek sunucu doğrulaması bekletilerek ilk bekleme görüntüsü alındı; doğrulanmış selamın fotoğrafı için yalnız test ortamında rAF yönlendirme karesi tutuldu. Uygulamaya bekleme eklenmedi. Ad, gerçek doğrulamadan önce görünmez. Her MFA senaryosu ayrı sentetik hesap kullandı; tek kullanımlık kod tekrar koruması devre dışı bırakılmadı.

[320 koyu MFA](v166-gorseller/login-admin-mfa-320-dark.png) · [390 koyu MFA](v166-gorseller/login-admin-mfa-390-dark.png) · [1920 bekleme](v166-gorseller/login-wait-1920-light.png)

## Ana sayfa etkileşim tablosu

| Bölüm | Kullanıcı girdisi | Görsel / işlevsel tepki | Klavye / mobil ve kabul |
|---|---|---|---|
| Dosyadan Karneye | TXT, alan, FMT aralığı, A/B kitapçık, 10 cevap, Değerlendir | Alan vurgusu; doğru/yanlış/boş hesabı; gerçek öğrenci karne bileşeni; öğrenci/sınıf/kurum örnek görünümü | Native kontroller; seçim otomatiği durdurur; baştan dene ve yeniden oynat geçti. |
| Asistan / eksik konu | Üç eylem, önceki/son örnek, Türkçe/matematik | Farklı yanıt, aynı ölçekli oran ve değişen öneri | Dokunma/klavye; özel öğrenci API çağrısı oluşmadı. |
| Plan | Ders/mola seç→gün/saat veya kartı sürükle | Hücreye gerçek atama; sıfırlama | Gerçek drag/drop, Enter ve dokunma kabulü. |
| Sistem Mimarisi | Modül seçimi; durdur/oynat/yeniden oynat | İlişkili kaynak/hedef çizgileri, ayrı sonlu akış animasyonu ve açıklama | Seçim korunur; görünüm dışı/arka plan durur; reduced-motion’da statik vurgular. |
| Açık uçlu | Details aç, tam/eksik örnek, ölçüt satırı, durdur/devam | İsteğe bağlı görsel; eşzamanlı örnek metin; 10/10 veya 6/10; açıklama | Gerçek durdurma testi; kapatılınca unmount. OCR/AI servisi eklenmedi; geliştirme etiketi korunur. |
| Veri güvenliği | Adım; yetkili/yetkisiz; karneyi dene | Yetkilide gerçek anonim örnek karne; yetkisizde karne mount edilmez ve neden gösterilir | İki durum/odak; bunun sunucu yetki testinin yerine geçmediği açıklanır. |
| PDF | Örnek sayfa ve döndür | Seçili hafif sayfa 90° döner | Native düğmeler; ilk açılışta PDF motoru yok. |
| Zamanlanmış paylaşım | Şimdi / yarın | Yayında / Zamanlandı ve erişim açıklaması | Gerçek duyuru veya kayıt oluşturulmaz. |

Demo verileri üretilmiştir. Görünüm altındaki modüller `home-deferred.tsx` ile yakın viewport’ta yüklenir; kapalı tarama içeriği mount edilmez. Ana başlık ve arama ilk HTML’dedir. Noel Baba, müzik vagonu, kapatma ve izin kontrolleri korunur. Kullanılmayan eski sahneler sayfaya eklenmedi.

## Kampüs

Görev sırası: **Sınav Teslim Noktası → kurumsalsinav.com → Türkiye Geneli Sonuç → Karne Binası**. Form ilk teslimden önce görünmez; işlem bölgesindeyken 10 balon sırayla dolar. Bölgeden ayrılınca işaretleme ilerlemez. Türkiye örneği anonimdir. Karne yalnız önceki görevler tamamlanınca bir kez açılır; bölgede kalmak tekrar açmaz. Açık karne hareketi durdurur, Escape kapatır ve odak oyuna döner. Ayrı yeniden göster/baştan dene vardır. Yaya ve araç görevleri kabul edildi.

| Kontrol | Sonuç |
|---|---|
| WASD / yönler | Yaya veya araç, tek aktif mod; normalize hareket, engel/sınır ve rota kontrolleri. |
| F | Yakında binme; güvenli noktaya inme. Yakın değilken istem yok. |
| Shift | Sınırlı nitro, tüketim/dolum, üst hız ve kısa görsel; bitince tuş bırakma/dolum gerekir. |
| Space | Tek hava zıplaması; yer çekimi; havadayken tekrar zıplama yok. Araçtan inince de araç yere döner. |
| L | Gerçek far nesneleri/ışıkları ve görünür durum. |
| Q / E | Tek sol/sağ sinyal; diğeri kapanır. Hareket tuşları kesilmez. |
| T | Yalnız yaya ve en yakın uygun NPC. Araçtayken çalışmaz. |
| Mobil | Yön/gaz/geri, bin/in ve mevcut moda uygun eylemler. Harita isteğe bağlı açılır; hedef seçilince kapanır. |

10 NPC’nin her birinde ayrı görev/form/işaret/karne/sevinç/dolaşma durumu vardır. Rota yalnız hedef değişiminde hesaplanır; takılma yeniden hedeflenir. Konuşma ilgili NPC’nin başına projekte edilir; Devam/Kapat/Escape vardır. 22 kurgusal replik ve sınırlı çift sohbeti gerçek kullanıcı yorumu gibi sunulmaz. Kedi/köpek yakınlıktan güvenli hedefe kaçar, süre ve bekleme eşiğiyle normale döner. İki hayvanın uzaklaşması gerçek klavye hareketiyle sınandı.

Statik aynı materyalli geometriler birleştirilir; form işaretleri instancing kullanır. Tek render döngüsü, 50 ms delta sınırı, kaynak/texture/geometry/audio/listener temizliği vardır. Mobilde piksel oranı/gölge yükü sınırlıdır. İlk 24 karenin ortalaması yüksekse gölgeler ve render çözünürlüğü sadeleşir; NPC sayısı azaltılmaz.

Son Chromium / **SwiftShader yazılımsal WebGL** örnekleri (30 kare, kısa ısınma, reduced-motion):

| Genişlik / tema | Görünüm | Ortanca ms | p95 ms |
|---|---|---:|---:|
| 1920 · light | economy | 33.3 | 50.1 |
| 1920 · dark | economy | 33.4 | 50.0 |
| 1366 · light | economy | 33.3 | 50.0 |
| 1366 · dark | economy | 33.3 | 33.4 |
| 390 · light | standard | 16.7 | 33.3 |
| 390 · dark | economy | 16.7 | 16.7 |
| 320 · light | economy | 16.7 | 16.7 |
| 320 · dark | standard | 16.7 | 16.7 |

Bunlar fiziksel telefon/GPU FPS garantisi değildir. İlk tanılamadaki yaklaşık 83 ms masaüstü kare aralığı akıcı sayılmadı; batch/instancing, çoklu örnekleme maliyetinin kaldırılması ve ölçüme bağlı kalite azaltımı uygulandı. Kalite eşiğinin altında kalan donanımda da aynı hız garanti edilmez.

Headless Chromium diğer sekmeye geçişte ve pencereyi küçültmede `document.hidden=true` üretmedi. Bu nedenle gerçek görünürlük olayı üretildiği iddia edilmez. Gizleme dalı kontrollü `visibilitychange` ile, durma/geri dönüş ve sıçramasız konumla doğrulandı. Fiziksel tarayıcı sekmesi bu ortamın sınırıdır. WebGL kapalı mobil/reduced-motion senaryosu açıklama, metin rotası ve tekrar dene sunar.

## FMT/TXT

Dosya bırakma alanı ve klavyeyle kullanılabilir dosya seçimi aynı inspect akışını kullanır. Tek şablon sınırı, tür/64 KB boyut, çoklu dosya hatası, işlem durumu ve kaldırma vardır. Dışarı düşen dosyanın sayfayı açması yalnız bu ekran mount edilmişken engellenir. Toplu yükleme ayrı kalır.

Örnek TXT aynı ekranda, isteğe bağlıdır. Orijinal File/ArrayBuffer korunur; otomatik/UTF-8/Windows-1254 değişiminde yerel önizleme tekrar çözülür. Alan değişiminde dosyayı yeniden seçmek gerekmez. İlk 5 kayıt, sabit genişlik, alan çipleri ve çift yönlü seçim; maskeli kimlik ve yerel ayrıştırılmış örnekler vardır. Sunucu testi tüm sınırlı dosyayı kontrol eder. Dosya/encoding/yerleşim/kaynak değişince eski kanıt düşer; FMT Okundu, TXT ile Test Edildi ve Değerlendirmede Doğrulandı ayrımı korunur. BLDM için parser’ın desteklemediği yapıda başarı üretilmez. Kaynak baytları, CRLF, son boşluklar ve sıfırlar değiştirilmez. Dönüştürme/kayıt/paylaşım/indirme korunur.

## İçerik envanteri ve aktarım

**42 sözlük maddesi**; ana açıklamalar 61–76 boşlukla ayrılan kelime aralığında, ayrıca gerçek kelime sayısı alt sınır testi vardır. Türkçe I/İ/ı/i, alfabetik sıralama, boş harfler, arama, sabit anchor ve rehber bağlantıları doğrulandı. Tüm metinler sunucudan HTML gelir.

**10 tamamlanmış yazı**; gövde, özgün örnekler, sonuç/uygulama ve kaynaklar içerir. Kaynak metinler kopyalanmadı. Aşağıdaki sayılar API’nin kullandığı gerçek kelime sayımı ve 200 kelime/dk yukarı yuvarlama hesabıdır; sabit dakika etiketi değildir.

| Başlık | Slug / mevcut BlogPost ID | Kelime | Okuma |
|---|---|---:|---:|
| Boş bırakmak mı, işaretlemek mi? Beklenen değerle karar verme. | `bos-birakmak-mi-isaretlemek-mi` | 909 | 5 dk |
| Neden 4 yanlış 1 doğruyu götürür? Şans başarısı düzeltmesinin mantığı. | `neden-dort-yanlis-bir-dogruyu-goturur` | 943 | 5 dk |
| Madde analizi nasıl yapılır? Güçlük ve ayırt edicilik indeksleri. | `madde-analizi-nasil-yapilir` | 907 | 5 dk |
| Optik form nedir, optik okuyucu nasıl çalışır? | `optik-form-ve-optik-okuyucu` | 957 | 5 dk |
| LGS’de 3 yanlış 1 doğru: net hesabı ve uygulama stratejisi. | `lgs-uc-yanlis-bir-dogru` | 927 | 5 dk |
| Deneme sonuçları nasıl okunur? Net takibi ve hata defteri. | `deneme-sonuclari-nasil-okunur` | 958 | 5 dk |
| Optik kodlamayı ne zaman yapmalı? Soru soru mu, toplu mu? | `optik-kodlamayi-ne-zaman-yapmali` | 960 | 5 dk |
| TYT’de zaman yönetimi: güncel sınav süresini planlama. | `tyt-zaman-yonetimi` | 961 | 5 dk |
| Çeldirici analizi: yanlış seçenekler ne anlatır? | `celdirici-analizi` | 955 | 5 dk |
| Ham puan, net ve standart puan: aynı net neden her testte aynı anlama gelmez? | `ham-puan-net-standart-puan` | 962 | 5 dk |

Yeni içerik mevcut `/api/blog`, `/blog/[id]` ve BlogPost yönetimine bağlıdır. Eski cuid bağlantıları ve düz metinler korunur; ikinci blog yoktur. Paket içeriği, aynı ID’de yönetilen kayıt yoksa API’den sunulur. Yönetilen taslak, paket içeriğiyle yeniden açılmaz. Web, API hatasında paket içeriğini yeniden yayımlamak yerine hata/tekrar deneme gösterir. Aktarım öncesi yerel içerik hazırlığı; aktarım sonrası gerçek yayın tarihi ve kurum yazarlığı görünür. Hayalî uzman/yazar kullanılmadı.

İsteğe bağlı aktarım; varsayılan **DB’ye bağlanmayan dry-run**:

```sh
node scripts/import-v166-blog.cjs
# Yalnız kullanıcı tarafından seçilen hedefte, aktif SUPER_ADMIN kimliğiyle:
DATABASE_URL='<hedef bağlantısı>' node scripts/import-v166-blog.cjs --apply --actor-id '<yönetici kimliği>'
```

`.env` otomatik okunmaz. `createMany(skipDuplicates:true)` mevcut ID’leri, içerikleri ve taslakları ezmez. Geçici test DB’sinde ilk aktarım 10, tekrar 0; düzenlenmiş/gizlenmiş bir kayıtta tekrar 0 ve içerik koruması doğrulandı. Üretimde çalıştırılmadı. Migration veya yeni yapılandırma zorunluluğu yoktur.

## Kaynak doğrulaması ve SEO

- [MEB 2026 LGS Kılavuzu](https://odsgm.meb.gov.tr/meb_iys_dosyalar/2026_04/69cfb9daaf8f2557696260_LGS_Basvuru_ve_Uygulama_K%C4%B1lavuzu_2026.pdf), bölüm 11: üçte bir yanlış cezası ve standartlaştırma kapsamı. 2027 kuralı varsayılmaz.
- [ÖSYM 2026 YKS kılavuz sayfası](https://www.osym.gov.tr/2026yuksekogretim-kurumlari-sinavi-yks-kilavuzu) ve [2026 TYT kitapçığı](https://dokuman.osym.gov.tr/pdfdokuman/2026/yks/tsk/yks_tyt_2026_kitapcik_d350.pdf): 165 dakika, normal cevap yükü 120 soru, dörtte bir ceza. Kitapçıktaki alternatif sosyal sorular nedeniyle basılı toplam ile cevap yükü farklıdır. Doğrudan PDF açma aracı hata verdiğinde resmî belgenin indekslenmiş açıklamasıyla doğrulama yapıldı; tüm PDF okunmuş gibi raporlanmaz.
- [Çek Bilimler Akademisi ölçme kitabı](https://www.cs.cas.cz/comps/PsychometricsBook/chapters/chapter5/chap5_item_analysis.html), [Washington Üniversitesi](https://www.washington.edu/assessment/scanning-scoring/scoring/reports/item-analysis/) ve [Wisconsin–Madison](https://testing.wisc.edu/whatdonumbersmean.html): kullanılan doğru oranı/üst-alt farkı/çeldirici tanımlarının ayrımı. Örnekler özgündür.
- [Google Search Central Article](https://developers.google.com/search/docs/appearance/structured-data/article) ve [canonical rehberi](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls): görünür yazar/tarih ile tutarlı BlogPosting ve breadcrumb, tek canonical, dahili bağlantılar. Sahte puan/yorum ve sıralama garantisi yoktur.

Okuma ilerlemesi yalnız `#article-body` ve viewport geometrisinden gelir; header/TOC/footer/ilgili yazılar paydada değildir. ResizeObserver, visualViewport ve rAF ile DOM çubuğu güncellenir; her scroll’da React sayfası render edilmez. Makale sonu %100; footer büyütme yüzdesi değiştirmez. Güvenli alan ve çerez yüksekliği hesaba katılır. Özel panel/öğrenci noindex ve mevcut analitik izin sınırları korunur. Yeni davranış analitiği yoktur.

## Önce / sonra hız

Aynı makine, Chromium 158.0.8127.36, 1366×768, yeni context, devre dışı tarayıcı önbelleği, azaltılmış hareket; ağ/CPU throttling yok, sentetik kamusal API 40 ms. Her sürüm üç koşum. TTFB navigation başlangıcından `responseStart`’a kadardır; sunucu yanıt aralığı ham kayıtta ayrıca tutulur. Başlangıçta mevcut üretim derlemesinin ölçümü ayrıca saklandı. Eşleştirilmiş taban `910e9cb` arşivinin /tmp kopyasıdır; bağımlılıklar aynı kurulumdan kullanıldı. Bu benchmark kopyasında ortamın sessiz çıkan type-check worker’ı nedeniyle yalnız tabanın tip kontrolü atlandı; uygulama JS’si değiştirilmedi. Son 1.6.6 derlemesinde API/Web tip kontrolü atlanmadı.

Değerler **ortanca (min–maks)**:

| Ölçüt | 1.6.5 | 1.6.6 |
|---|---:|---:|
| TTFB · ms | 18.9 (14.9–164.2) | 20.1 (15.8–181.4) |
| FCP · ms | 268.0 (268.0–444.0) | 300.0 (280.0–604.0) |
| LCP · ms | 268.0 (268.0–444.0) | 300.0 (280.0–604.0) |
| CLS | 0.0013 (0.0010–0.0013) | 0.0011 (0.0010–0.0011) |
| Arama girdisinden sonraki kare · ms | 1.1 (1.1–1.2) | 1.5 (1.4–1.6) |
| Uzun görev toplamı · ms | 0.0 (0.0–60.0) | 0.0 (0.0–76.0) |
| Başlangıç transferi · bayt | 559234.0 (559234.0–559844.0) | 557609.0 (557609.0–559281.0) |
| JS transferi · bayt | 192813.0 (192813.0–192813.0) | 190278.0 (190278.0–190278.0) |
| CSS transferi · bayt | 92414.0 (92414.0–92414.0) | 92920.0 (92920.0–92920.0) |
| Ağ isteği sayısı | 34.0 (34.0–34.0) | 35.0 (35.0–35.0) |

LCP öğesi her koşumda **`home-report.webp?v=2` örnek karne görselidir**; kampüs değildir. Soğuk ilk sunucu koşumu ile sonraki iki koşum ham kayıtlarda ayrı görülebilir. Küçük ortanca fark anlamlı üretim kazancı olarak sunulmaz; soğuk koşum gerilemesi de gizlenmez. Yeni etkileşimlere rağmen ilk kaynak bütçesi yakın tutuldu; kampüs ve görünüm altı demo kodu ihtiyaçla ayrıldı. Başlangıçta ve sonda canvas sayısı 0; ağdaki JS metinleri incelenerek kampüs motorunun ana sayfaya girmediği ayrıca doğrulandı.

Kullanıcının gördüğü 212 ms değerinin metrik türü doğrulanmadığından LCP veya tam hazır olma süresi sayılmadı.

Yerel LCP, 1,2 saniyelik iddialı laboratuvar hedefinin altında kaldı. [GTmetrix](https://gtmetrix.com/largest-contentful-paint.html) hedefi, [Google’ın iyi LCP eşiği](https://web.dev/articles/lcp) olan mobil/masaüstü ayrı değerlendirilmiş yüklemelerin yüzde 75’inde 2,5 saniye ile karıştırılmaz. Canlı saha INP verisi yoktur. Arama girdisinden sonraki kare laboratuvar örneğidir; INP diye adlandırılmaz. Yerel localhost sonuçları internet/üretim kapasitesi garantisi değildir.

## Doğrulama ve teslim

- Son kaynakla offline test raporu: **414/414 geçti**, başarısız/atlanan/çalıştırılmamış 0. Önceki 406 ve 8 yeni anlamlı regresyon grubu. İlk keşfedilen araç T/iniş ve yardım envanteri sorunları düzeltildi; başarısız denemeler başarı sayılmadı.
- API/Web üretim derlemesi, TypeScript ve Prisma validate başarılı. `check:static -- --with-build` temiz. Ayrı lint komutu yoktur; çalıştırılmış gibi gösterilmez.
- PostgreSQL 16: yalnız `ks-v166-acceptance`, localhost:55486/ks_v166. Mevcut tüm migration’lar boş geçici DB’ye uygulandı. Yeni şema yoktur. 14 ana + 6 ek HTTP/DB grup; blog aktarımının 4 grubu ayrıca geçti.
- Tarayıcı kabulü: **56 adlandırılmış koşul** (hata-denetimi satırları hariç); kaydedilen parçalar ve koşullar [makine özeti](v166-acceptance.json) içindedir. Yardım envanteri **1.018 kontrol**, etiket incelemesi bekleyen 0. `git diff --check` temiz.
- **134 gerçek ekran görüntüsü**, 1920×1080, 1366×768, 390×844 ve 320×844; açık/koyu, uzun Türkçe metin, odak ve reduced-motion. Temas sayfaları ve örnek tam ekranlar görsel incelendi. [Galeri](v166-gorseller/README.md).

Ham ölçümler, sentetik oturumlar ve özel test çıktıları Git dışında `test-results/v166` altındadır. Rapor/görsellerde gerçek öğrenci, parola, token veya MFA anahtarı yoktur. Başlangıçtaki ilgisiz kullanıcı belge/PDF dosyaları değiştirilmedi. Test sunucuları ve bu göreve ait konteyner iş sonunda durduruldu; örnek veriler silinmedi.

Fiziksel iOS/Safari/Android, Windows okuyucu programları, üretim hosting/TLS/SMTP/CAPTCHA, gerçek üretim verisi ve saha Web Vitals kabulü yapılmadı. Bunlar yerel sonuç gibi sunulmaz. Kampüs görünürlük testinin headless sınırlaması yukarıda ayrıca belirtilmiştir. OCR/AI puanlama gerçek servis olarak eklenmedi.

## Yeniden çalıştırma

`npm run test:report`, `npm run build`, `prisma validate --schema apps/api/prisma/schema.prisma` ve `npm run check:static -- --with-build` kullanıldı. Tarayıcı betiği `V166_PART=public|demo-access|fmt|campus|life|animals|campus-visual|seo|visibility` parçalarıyla çalıştırıldı. Giriş matrisi oran sınırlarını kapatmadan, `V166_PART=login V166_WIDTH=1920|1366|390|320` için dört ayrı süreçte tamamlandı. Performans betiği `before` ve `after` ile üçer koşum alır; before için `V166_WEB_CWD` ayrı taban derlemesini seçer.

HTTP betikleri yalnız `tests/e2e/v166-env.cjs` içindeki atılabilir localhost veritabanını kabul eder. Mevcut üretim `.env` veya veritabanı bu testlere verilmemelidir. `v166-env.cjs` ve `v166-serve.cjs` yardımcıları bağımsız başarılı test gibi işaretlenmedi; eski e2e betikleri de kendiliğinden başarılı sayılmadı.
