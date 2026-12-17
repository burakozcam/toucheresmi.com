# v2.0.0 — Aşama 2: YKS optik altyapısı ve TYT değerlendirme

17 Aralık 2026. Aşama 1 ve isteğe bağlı lise tarihi çalışmasının üzerine uygulanmıştır. Çalışma inceleme için çalışma ağacındadır; commit, push, deploy, hosting değişikliği veya canlı migration yapılmadı. Aiven bağlantısı kullanılmadı.

TYT değerlendirme, kurum kapsamındaki öğrenci oluşturma/eşleştirme, kaynak saklama, sürümlü sonuçlar ve açık onaylı yeniden değerlendirme çalışır. Gerçek 140 kayıt ile PDF'deki 1.753 aktif ders/test satırının doğru/yanlış/boş/net değerleri ve 140 genel toplam eşleşti. Alternatif felsefenin gerçek fiziksel konumu, AYT/YDT ve puanlama doğrulanmış kapsamda değildir.

## Optik 129 alan haritası

FMT ve gerçek DAT birlikte incelendi. DAT Windows-1254 kodlu, CRLF ayrılmış **140 × 222 bayt** kayıttan oluşur; dosya sonu CRLF ile toplam 31.360 bayttır. FMT 718 bayttır; YKS indirme uç noktasının çıktısı özgün FMT ile bayt düzeyinde aynıdır. Aşağıdaki konumlar 1 tabanlı ve uçlar dahildir. Windows-1254'te her hücre bir bayttır; UTF-8 aktarımında aynı fiziksel hücreler karakter konumlarıyla okunur.

| Alan | Konum | Uzunluk | Gerçek kaynaktaki gözlem |
| --- | --- | --- | --- |
| KOD-1 / KOD-2 / KOD-3 | 1 / 2 / 3 | 1'er | Her kayıtta sırasıyla `1`, `2`, `9` |
| Okul kodu | 4–11 | 8 | 19 dolu, 121 boş |
| Öğrenci numarası | 12–16 | 5 | 6 boş; baştaki sıfırlar kaynakta korunur |
| Ad soyad | 17–36 | 20 | 1 boş |
| TC/TEL | 37–47 | 11 | 43 yerel TCKN sağlama kontrolünü geçer; 2 telefon/belirsiz, 95 boş |
| Alan | 48 | 1 | `2`, `3` veya boş; muafiyet göstergesi olarak kullanılmadı |
| Sınıf | 49–50 | 2 | 137 adet `12`, 3 boş |
| Şube | 51 | 1 | FMT'deki tek karakterlik şube alanı |
| Grup | 52–54 | 3 | Tümü boş |
| Oturum | 55 | 1 | 133 adet `1`, 7 boş |
| Kitapçık | 56 | 1 | 72 A, 65 B, 3 boş |
| Fiziksel blok 1 | 57–96 | 40 | TYT Türkçe 1–40 |
| Fiziksel blok 2 | 97–142 | 46 | TYT Sosyal 1–20; kalan 26 hücre doğrulanmış aktif profile dahil değil |
| Fiziksel blok 3 | 143–182 | 40 | TYT Temel Matematik 1–40 |
| Fiziksel blok 4 | 183–222 | 40 | TYT Fen 1–20; kalan 20 hücre aktif profile dahil değil |

TCKN kontrolü dış kimlik doğrulaması değildir. Telefon/belirsiz değerler kimlik eşleştirmesinde kullanılmaz. Önizleme ve sonuç JSON'larında TC/TEL alanı bulunmaz; özgün değer yalnız yetkili indirmeye açık şifreli kaynakta kalır.

## Fiziksel format ve akademik profil

`yks:sekonic-129:v1` fiziksel formatı, `tyt:129:v1` akademik profilinden ayrıdır. Fiziksel cevap kapasitesi **166**, aktif TYT kapasitesi **120** sorudur:

| Test | Aktif dağılım |
| --- | --- |
| Türkçe | 40 |
| Sosyal Bilimler | Tarih 5 + Coğrafya 5 + Felsefe 5 + Din 5 veya onun yerine Alternatif Felsefe 5 |
| Temel Matematik | 40; alt dersler cevap anahtarındaki `subLesson` değerinden |
| Fen Bilimleri | Fizik 7 + Kimya 7 + Biyoloji 6 |

Referans sınavın matematik alt dersleri PDF'de 30 Matematik-1 / 10 Geometri olarak doğrulandı. Motor bu dağılımı sabitlemez; ayrı sentetik 17/23 dağılımı testi geçti. Kullanılmayan fiziksel hücreler boş soru sayılmaz. Gerçek dosyada beş kayıtta sosyal 21–25 aralığında toplam 15, fenin aktif alanı dışında bir işaret bulunur; bunlar uyarı oluşturur ve aktif toplama eklenmez.

Muafiyeti güvenilir belirleyen kaynak alanı ve alternatif beş sorunun gerçek anahtarı bulunamadı. Sosyal blok 21–25 konumunun alternatif olduğu varsayılmadı. Varsayılan profilde `alternativeStart=null`, `alternativeVerified=false` kalır. Alternatif değerlendirme için yönetici sosyal blok içinde 21–42 arası başlangıcı ve cevap anahtarında beş gerçek alternatif cevabı sağlamalıdır. Her öğrenci için yalnız seçilen dal kullanılır; tanımlanmış alternatif alan ile din alanı birlikte işaretliyse ayrıca uyarılır. Bu dalın hesaplama davranışı sentetik veriyle sınandı; gerçek konum doğrulaması olarak sunulmaz.

A/B cevapları PDF'nin cevap anahtarı satırlarından çıkarıldı; ilgili sayfalardaki sekiz test/kitapçık dizisinin tutarlılığı kontrol edildi. Öğrenci cevaplarından anahtar üretilmedi. Kitapçığı boş/geçersiz öğrenciye A atanmaz. Referans karşılaştırmasında üç boş kitapçık PDF'deki açık bilgilerle çözüldü; üretim akışında aynı durum kullanıcı düzeltmesine kadar bekler.

## Hesaplama ve kaynak doğrulaması

Net `doğru − yanlış / 4` olarak hesaplanır; negatif değer korunur. Her ders/test/alt ders için kapasite, doğru, yanlış, boş, iptal ve net ayrı tutulur. `X` iptal sorusu doğru/yanlış/boşa eklenmez, iptal sayılır; `H` ve `T` cevap işaretinden bağımsız herkese doğru semantiğini kullanır. E normal seçenektir. Her aktif soruda doğru + yanlış + boş + iptal kapasiteyi verir.

Gerçek dosyadaki tek `*`, referansta yanlış ile uyumludur. Kullanıcı çoklu işaret için yanlış/boş kuralını açıkça seçebilir; farklı okuyucuların bilinmeyen çoklu işaret karakterlerinin doğrulandığı iddia edilmez. A–E, boşluk ve `*` dışındaki cevap işaretleri kontrol gerektirir.

Otomatik UTF-8/Windows-1254 ve açık kodlama seçimi, CRLF/LF, baştaki sıfırlar, Türkçe karakterler ve kaynak bütünlüğü desteklenir. Boş, kısa/uzun, yanlış sabit kodlu, bozuk kodlamalı ve geçersiz cevaplı satırlar sessizce atılmaz. Geçersiz numara/sınıf ancak açık düzeltmeyle giderilir; kaynak satırı değişmez. Dosya sınırı 5 MiB / 5.000 satırdır; bu üst sınırda yük testi yapılmadı.

## Gerçek PDF ile karşılaştırma

286 sayfalık referansın altı okul özeti dışındaki öğrenci sonuçları incelendi. Tekrarlanabilir PDF çıkarıcısı döndürülmüş filigran metnini ayırır; cevap anahtarları, soru cevap hücreleri ve sonuç satırlarını koordinatlarıyla okur. Öğrenci yanıt dizileri DAT ile **tekil ve birebir** eşleştirilir; puan veya net benzerliğinden eşleşme yapılmaz. İlk özel incelemede 139 dolu ad da eşleşmeyi destekledi; bir adsız kayıt tekil cevap dizisiyle eşleşti. Bu karşılaştırma yöntemi üretimde otomatik öğrenci kimliği atamak için kullanılmaz.

| Ölçüm | Sonuç |
| --- | --- |
| DAT kaydı / PDF öğrencisi | 140 / 140 |
| Tekil güvenilir cevap eşleşmesi | 140 |
| Eşleşmeyen kayıt | 0 |
| Karşılaştırılan ders/test satırı | 1.753 |
| Tam eşleşen doğru / yanlış / boş / net | Her biri 1.753; toplam 7.012 metrik |
| Genel toplamı eşleşen öğrenci | 140 / 140 |
| Farklı sonuç | 0 |
| PDF'de bulunmayan aktif ders/test satırı | 67 |
| Açık kaynak kontrolü | 3 kitapçık ve 1 adsız satır |

Karşılaştırılan satırlar: Türkçe 140; Tarih, Coğrafya, Felsefe, Din ve Sosyal toplamı ayrı ayrı 138; Matematik-1, Geometri ve Matematik toplamı ayrı ayrı 137; Fizik, Kimya, Biyoloji ve Fen toplamı ayrı ayrı 128. PDF bazı tamamen boş testlerin satırlarını basmaz; 67 eksik satır için bağımsız karşılaştırma iddia edilmez. PDF'deki 138 etkin olmayan seçmeli felsefe satırı aktif ders karşılaştırmasına dahil edilmedi.

Ders satırlarında boş sayısı PDF'deki kapasite − doğru − yanlış üzerinden türetilir; 140 genel toplamın boş sayısı ayrıca PDF başlığında basılıdır ve bağımsız kontrol edildi. Genel toplam karşılaştırması kapasite/doğru/yanlış/boş/net alanlarının tamamını kapsar. Üç kitapçık düzeltmesi ve adsız satıra açıklayıcı geçici etiket yalnız karşılaştırmanın açık kontrolleridir; kaynak DAT veya öğrenci cevapları değiştirilmedi.

Gerçek DAT SHA-256: `4f7b7650dbdbe9ffb13fa91eef63310ad806ea8cae9a85bb710a17820237172a`.

## Çalışan işlevler ve güvenlik

- YKS menüsünde değerlendirme, sonuçlar, tekrar değerlendirme, önceki lise cevap anahtarı yönetimi, veri düzenleme, veri silme ve FMT merkezi ayrı girişlere bağlandı. Kurum yöneticisi için yalnız yetkili değerlendirme/sonuç/FMT girişleri açılır.
- Değerlendirme kurum → TYT → yayınevi/sınav → YKS FMT → dosya → kaynak ve ders/test sonucu önizlemesi → açık kontrol → onaylı kayıt akışını izler. Bekleyen, hazır, bekletilen ve uyarılı kayıt sayıları görünür; hatalı satır kullanıcı nedeni olmadan atılmaz. Çalışan istek durumu gösterilir; sunucudan satır bazlı canlı ilerleme akışı yoktur.
- FMT önerisi yalnız doğrulanan YKS fiziksel adayını döndürür. Sınav, erişilebilir HIGH/TYT kataloğundan açıkça seçilir; benzer isim veya belirsiz dosya verisiyle otomatik sınav bağlanmaz. Bu aşamada otomatik sınav önerisi yoktur.
- Numara + tam normalize ad + sınıf/şube veya kurum içindeki yerel sağlama kontrolünden geçen kimlik kullanılır. Kimlik/numara çelişkileri ve birden fazla eşleşme açık kontrol ister. Boş numaralı öğrenciler yalnız adla birleştirilmez. Açık öğrenci ID seçimi de seçilen kuruma ait olmak zorundadır. Ham TC yerine HMAC belirteçleri tutulur.
- Ayrı `YksStudent`, `YksBatch`, `YksKeyRevision`, `YksEvaluation` kayıtları ve `yks-optical` depolama alanı kullanılır. Kaynak AES-GCM ile şifrelenir; dosya modu 0600'dür. İndirmede boyut ve SHA-256 kontrol edilir. Kurum yöneticisine ham kaynak indirme açılmaz.
- Aynı kurum/sınav/kaynak satırları yeniden yüklenirse mevcut kayıt döner. CRLF/LF farkı yeni sonuç üretmez. Kurum ve yayın kilitleri eşzamanlı kaydı sıralar; benzersiz indeksler ikinci güvenlik katmanıdır. Yeni kurallarla aynı kaynağın tekrar değerlendirilmesi ayrı onaylı revizyon akışındadır.
- Önizleme kanıtı 15 dakika geçerlidir; kullanıcı, kaynak, seçimler, anahtar, motor ve profil sürümüne bağlıdır. Kayıtta yetki/kapsam/kota/anahtar tekrar kontrol edilir. İşlem başarısızsa veritabanı ve oluşturulan kaynak dosyası geri alınır.
- Anahtar, format, motor veya profil sürümü değişirse sonuç güncellik uyarısı verir. Düzeltme/yeniden değerlendirme neden, güncel sonuç ID'si, yeni önizleme ve açık onay ister. Kaynak ve eski sonuçlar korunur. Numarasız öğrencilerin yeniden değerlendirmede aynı kaynak/satır kökeni korunur.
- Silme, sonuç listesinden geri alınabilir kaldırmadır; geçmiş ve kaynak fiziksel olarak silinmez. Kapsam ve son revizyon kontrolü uygulanır. Kalıcı imha işlevi bu aşamada yoktur.
- Bayi menü yetkileri, işlem izinleri, bölge sınırları, günlük kota ve kurum yetkileri uygulanır. Eski menüdeki ret yeni YKS menüsüyle aşılamaz. Yanıtlarda `private, no-store` kullanılır.

Optik 129 LGS listesi/otomatik aday/indirme/inceleme/şablon yazma ve değerlendirme girişlerinden engellenir. YKS API'si yalnız kendi format ve profil kimliğini kabul eder. Eski HIGH → LGS `OpticalKey` yasağı kaldırılmadı. Ortaokul hesaplama kuralları değiştirilmedi; eski FMT/parser dosyalarındaki değişiklikler YKS sınır kontrolleridir.

## Migration ve korunan alanlar

Yeni dosya: [`20261217030000_v200_yks_evaluation/migration.sql`](../apps/api/prisma/migrations/20261217030000_v200_yks_evaluation/migration.sql). Dört yeni tablo, ilişkiler, benzersiz indeksler ve YKS yayın/sürüm/kaynak bütünlüğü tetikleyicilerini ekler. HIGH TYT dışındaki yayın reddedilir; anahtar/sonuç snapshot'ları yerinde güncellenemez. Kaynak ve kurum taşınamaz; yeni revizyon gerekir.

Yalnız görev için oluşturulan `ks-v200-phase2-db`, `127.0.0.1:55491`, `ks_v200_p2` üzerinde çalışıldı. Önce ilk 51 migration uygulandı, sentetik mevcut ortaokul anahtarı ve kurum eklendi, ardından 52. migration uygulandı. Önceki **51 checksum**, **80 mevcut tablonun satır sayıları** ve örnek eski yayın/anahtar alanları aynı kaldı. Mevcut tüm tabloların tüm alanları üzerinde bir veri karşılaştırması yapıldığı iddia edilmez. Önceden alınmış yerel 51 dosya özeti de son dosyalarla tekrar karşılaştırıldı. Yeni tablolar başlangıçta boştur; hiçbir eski öğrenci/sonuç YKS'ye taşınmadı.

Aşama 1'in 17 sütunlu Excel şablonları ve tarihsiz lise anahtarı desteği korundu. Bu aşamada Excel dosyaları/üreticileri değiştirilmedi. SharedSky, login gökyüzü ve görseli, K logosu, sayaçlar ve login sayfasının sekiz temel dosyası HEAD ile aynı doğrulandı. YKS tablo stili yalnız `.yks-workspace` kapsamında eklendi; animasyon ve logout/login bildirimi değiştirilmedi.

## Testler ve kanıtlar

- `npm test`: **645/645**, başarısız/atlanan/iptal/todo 0. Önceki 640 testin tamamı ve beş yeni YKS testi çalıştı. Gerçekten çıkarılmış, yeniden sıralanmış ve kişisel başlıkları değiştirilmiş 140 anonim satır; 1.753 referans satırı; A/B, E/X/H/T, negatif net, boş, çoklu işaret, alternatif tek dal, 17/23 alt ders, fiziksel hatalar, kodlama, kimlik kapsamı ve açık düzeltmeler sınandı. Son olarak mevcut testlere açık T, Türkçe Windows-1254/UTF-8 ve geçersiz kontrol/cevap işareti beklentileri eklendi; odaklı YKS koşusu **5/5** geçti. Bu son eklemeler üretim kodunu değiştirmedi.
- API/Web TypeScript kontrolleri ve iki production build başarılı. Web build sonrasında ayrıca TypeScript çalıştırıldı. Önceden mevcut CSS `autoprefixer: start` uyarısı sürer; build hatası değildir.
- Gerçek HTTP/PostgreSQL: 140 anonim kayıt, üç çözülmemiş kitapçık, önizleme onayı, tekrar yükleme, çift gönderim, eşzamanlı ilk kayıt, kurum/bayi/üyelik kapsamı, eski ve yeni menü reddi, kurum yetkisi, kota geri alma, bölge reddi ve kurum dışı öğrenci ID'si kontrolü geçti.
- Şifreli kaynağın byte bütünlüğü, yetkisiz ham indirme reddi, LGS/YKS listeleri ve ilişkileri, yerinde revizyon/kaynak taşıma yasağı, anahtar eskimesi, açık onaylı sürüm 2, değişmeyen sürüm 1, eski ID ile işlem reddi, listeden kaldırma ve geri alma geçti. FMT'nin özgün 718 baytı aynıdır.
- Son build üzerinde production Chrome: **1366 × 900 ve 390 × 900**, açık/koyu tema, dört koşul geçti. Önizleme/bekleyen kayıtlar, açık kitapçık düzeltmesi, çift tıklamayla mükerrer oluşturmayan kayıt, sonuç ve geçmiş, FMT ekranı kontrol edildi. Sayfa hatası 0, yatay taşma yok. Düzenleme/yeniden değerlendirme/silmenin güvenliği HTTP düzeyinde sınandı; her birinin ayrı uçtan uca tarayıcı senaryosu çalıştırılmadı.
- Son numara/sınıf düzeltmesi ayrıca HTTP'de geçersiz kaynak → bekleyen kayıt → açık düzeltme → hazır kayıt olarak doğrulandı; kaynak kaydedilmedi.
- `git diff --check` başarılı. Yeni fixture/rapor/kod ve toplu JSON sonuçlarında gerçek tam adlar (en az altı karakter), TC/TEL, okul kodları ve özgün kişisel başlıklar ayrıca tarandı; eşleşme 0. Kısa adlar metin alt dizisi taramasından dışlandı; özgün kişisel başlık karşılaştırması ayrıca yapıldı. Sentetik sıra numaralarının kaynak numaralarıyla tesadüfi sayısal benzerliği kimlik aktarımı sayılmadı. Gerçek öğrenciler test veritabanına yazılmadı.

Yerel kanıt dizini Git tarafından dışlanan `test-results/v200-phase2/` altındadır: `real-comparison.json`, `migration.json`, `http.json`, `edge.json`, `corrections.json`, `browser.json`, `preservation.json`, `privacy.json`, test/build/TypeScript kayıtları. Altı anonim ekran:

1. [Masaüstü kaynak önizlemesi](../test-results/v200-phase2/preview-desktop-light.png)
2. [Mobil koyu tema açık kontroller](../test-results/v200-phase2/controls-mobile-dark.png)
3. [Masaüstü koyu tema sonuçları](../test-results/v200-phase2/results-1366-dark.png)
4. [Mobil açık tema sonuçları](../test-results/v200-phase2/results-390-light.png)
5. [Korunan sonuç geçmişi](../test-results/v200-phase2/revision-history.png)
6. [Mobil YKS FMT merkezi](../test-results/v200-phase2/fmt-mobile-dark.png)

Son gerçek 140 kayıtlık motor + karşılaştırma ölçümü **31,0 ms**; dosya okuma/PDF çıkarma/veritabanı dahil değildir. HTTP ana senaryosundaki çok sayıda istek toplam **1.443 ms** ölçüldü; tek değerlendirme süresi veya p95 değildir. Test paketi yaklaşık **83,8 saniye** sürdü. Bunlar tek yerel koşunun ölçümleridir; canlı sistem veya 5.000 satırlık yük performansı olarak sunulmaz.

## Değişen dosyalar

Bu liste yalnız Aşama 2 kapsamıdır; çalışma ağacında önceki Aşama 1/tarih değişiklikleri de henüz commit edilmemiştir.

| Alan | Dosyalar |
| --- | --- |
| Yeni YKS motoru ve formatı | `apps/api/lib/yks-format.ts`, `apps/api/lib/yks-core.ts` |
| Yeni API ve öğrenci eşleştirme | `apps/api/src/yks-routes.ts`, `apps/api/src/yks-students.ts` |
| Şema ve migration | `apps/api/prisma/schema.prisma`, yeni `20261217030000_v200_yks_evaluation/migration.sql` |
| Yetki ve API bağlama | `apps/api/lib/institution-capabilities.ts`, `dealer-capabilities.ts`, `apps/api/src/member-activity.ts`, `server.ts`, `high-school-routes.ts` |
| LGS sınır kontrolleri | `apps/api/src/fmt-analyze.ts`, `fmt-authoring.ts`, `fmt-bulk.ts`, `fmt-inference.ts`, `optical-core.ts`, `optical-routes.ts` |
| Panel | `apps/web/app/panel/yks-workspace.tsx`, `panel/page.tsx`, `apps/web/lib/panel-navigation.ts`, `apps/web/app/styles.css` |
| Kaynak karşılaştırma araçları | `scripts/v200-reference-extract.cjs`, `scripts/v200-compare-reference.cjs` |
| Anonim testler | `tests/yks-v200.test.ts`, `tests/run.ts`, `tests/fixtures/v200-phase2/{key.ts,reference-anonymous.json}` |
| İzole doğrulama | `tests/e2e/v200-phase2-{env,migration,http,edge,serve,browser}.cjs` |
| Rapor | `docs/v200-phase2-release-report.md` |

## Tamamlanmayan kapsam ve sonraki aşama

FMT merkezi doğrulanmış Optik 129'u gösterir/indirir; genel YKS FMT oluşturma/düzenleme/paylaşma arayüzü yoktur. Fiziksel/profil ayrımı gelecek profillere temel sağlar, ancak yeni profil yönetimi veya AYT çalıştırma işlevi sunulmaz. Sonuç düzenleme, kaynak satır düzeltmelerini yeni değerlendirme revizyonuna kaydeder; bağımsız ana öğrenci sicili düzenleme ekranı değildir. Sonuç listesi en çok 200 kayıt döndürür; sayfalama bu aşamada yoktur.

AYT desteği için gerçek okuyucu FMT'si, aynı formdan gerçek DAT/TXT, kitapçık bazında doğrulanmış cevap anahtarı ve ders bazında referans sonuçlar gerekir. Alternatif dal için ayrıca muafiyet/seçim göstergesinin teknik tanımı, gerçek fiziksel konumlar ve beş gerçek cevap gerekir. Bu kaynaklar olmadan doğrulandı etiketi verilmez.

TYT/YKS puan katsayıları, SAY/EA/SÖZ/DİL, OBP, yerleştirme puanı, Türkiye sıralaması ve öğrenci karne/PDF tasarımı sonraki aşamadadır. Sonuç ekranında puan sütunu veya sahte sıfır puan yoktur.

## Tekrar çalıştırma

`v200-phase2-env.cjs` yalnız sabit yerel test veritabanına izin verir. Migration testi **boş veritabanı** ister; HTTP ve edge testleri sabit sentetik ID'ler oluşturur ve temiz test ortamında birer kez çalıştırılır. Örnek izole kurulum:

```sh
docker run --rm -d --name ks-v200-phase2-db -p 127.0.0.1:55491:5432 -e POSTGRES_USER=ks_v200_p2 -e POSTGRES_PASSWORD=isolated-v200-phase2-only -e POSTGRES_DB=ks_v200_p2 postgres:16-alpine
node tests/e2e/v200-phase2-migration.cjs
node tests/e2e/v200-phase2-http.cjs
```

Sonra derlenmiş API `node tests/e2e/v200-phase2-serve.cjs` ile 4187'de, `NEXT_PUBLIC_API_URL=http://127.0.0.1:4187` ile derlenmiş production Web 3187'de açılır. API açıkken `node tests/e2e/v200-phase2-edge.cjs`, iki sunucu açıkken `node tests/e2e/v200-phase2-browser.cjs` çalıştırılır. Edge testinin ek kurumu ana sonuç listesini değiştirmemesi için kendi kaydını listeden kaldırır. Tarayıcı senaryosu anonim ana kaydı yeniden kullanır.

Gerçek referans tekrarı, kişisel çıktı üretmeden yalnız özel `/tmp` ara dizini ve toplu sonuç dosyasıyla yapılır:

```sh
node scripts/v200-reference-extract.cjs "$PRIVATE_DAT" "$PRIVATE_PDF" /tmp/ks-v200-phase2-reference
node scripts/v200-compare-reference.cjs "$PRIVATE_DAT" /tmp/ks-v200-phase2-reference/matched-reference.json test-results/v200-phase2/real-comparison.json
```

Özgün DAT/FMT/PDF salt okunur kullanıldı. Kimlik içeren ilk inceleme metinleri Git/public dışında, erişimi 0700 olan özel `/tmp` dizinindedir; tekrarlanabilir çıkarıcının çıktısı ad/TC içermez, yine de `/tmp` ile sınırlandırılır. Yerel test sunucuları ve geçici PostgreSQL konteyneri teslim öncesi durduruldu.
