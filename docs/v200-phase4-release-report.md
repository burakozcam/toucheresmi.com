# v2.0.0 — Aşama 4: AYT, Palme 8051 ve YKS FMT Merkezi

18 Aralık 2026. Aşama 1–3 üzerine uygulandı; inceleme için çalışma ağacındadır. Commit, push, deploy, hosting değişikliği veya canlı migration yapılmadı. Aiven bağlantısı kullanılmadı. Gerçek öğrenci kayıtları veritabanına aktarılmadı.

AYT değerlendirmesi, Palme 8051, kurum kapsamlı ve sürümlü özel YKS FMT yönetimi, açık TYT bağlantısıyla SAY/EA/SÖZ deneme profilleri ve özel formatla sentetik YDT değerlendirmesi eklendi. Gerçek 17 AYT kaydının 255 ders/test metrik grubu ve 17 toplamı bağımsız Python hesabıyla eşleşti. Yayınevi PDF'sindeki karşılaştırılabilir 93 basılı/birleştirilmiş ders/test satırında fark bulunmadı. Mevcut 140 kişilik TYT doğrulamasında 1.753 ders/test satırı ve 140 toplam korunur.

## Kaynaklar ve eşleştirme

Özgün FMT, TXT, 71 sayfalık sonuç PDF'si ve ZIP içindeki A/B kitapçık PDF'leri ile XLS salt okunur incelendi. ZIP, iki kitapçık PDF'si ve bir XLS içerir. A PDF'si iki sayfadır; ikinci sayfa boştur. XLS'nin dolu sayfasında test kodları 5–8, A soru konumu E, açık B soru konumu G, cevap I ve kazanım K sütunlarındadır. B anahtarı bu açık B konumlarından çıkarıldı; A sırasından tahmin edilmedi.

Her kitapçıkta 166 fiziksel soru vardır. A/B PDF ve XLS arasında **332/332 cevap hücresi** aynı; öğrenci raporlarındaki **1.360 cevap anahtarı hücresi** de aynı anahtarla uyumludur. Kitapçık ve cevap dizileriyle 17 kaynak satırı 17 tekil öğrenci raporuna bağlandı; yalnız ad benzerliğiyle eşleştirme yapılmadı. Bu karşılaştırma, kaynakların aynı sınava ait olduğuna ilişkin doğrulanabilir dayanağı oluşturur.

Kazanım kodları/açıklamaları korundu. XLS'de güvenilir, açık bir Matematik/Geometri alt ders alanı bulunmadığından `subLesson` boş bırakıldı. Raporda görülen 30/10 dağılımı, soru düzeyinde kanıt yerine kullanılmadı. Rapordaki Türkçe + Edebiyat değerleri anahtarın 24 soruluk Türk Dili ve Edebiyatıyla; Felsefe + Felsefe Grubu değerleri 12 soruluk Felsefe Grubuyla karşılaştırıldı. Matematik alt grupları yerine 40 soruluk Matematik test toplamı kullanıldı.

Özgün FMT: 561 bayt, SHA-256 `65cc09f8ced08518c8dab46ddbac5547905daedb7f08420cdaa286faf534233f`. TXT: 3.723 bayt, SHA-256 `019f6aec912b95adc459b9f3e760ad5fcba258b32ccabbf8f1e762f7875338d3`. Başlık, ad, kimlik ve kişi bağlantıları yalnız izinleri kısıtlı özel `/tmp` dizininde tutuldu; rapor/fixture/görüntülerde kullanılmadı.

## Gerçek Palme karakter konumları

Konumlar 1 tabanlı, kapsayıcıdır. Windows-1254 kaynakta 17 satırın tamamı **217 karakter** içerir. Satır başı/sonu boşlukları korunur; alanlara erişirken karakter konumu kullanılır.

| Alan | Başlangıç–bitiş | Gerçek kaynak bulgusu |
| --- | --- | --- |
| Kurum kodu | 1–8 | 17 kayıtta boş |
| Öğrenci numarası | 9–14 | 17 kayıtta boş |
| Sınıf | 15–16 | MZ: 5; 12: 1; boş: 11 |
| Şube | 17 | 17 kayıtta boş |
| TC/kimlik alanı | 18–28 | 16 yerel TCKN checksum uyumu; 1 telefon/belirsiz |
| Kitapçık | 29 | A: 8; B: 9 |
| Ad soyad | 30–49 | 20 karakter; tamamı dolu |
| Cevap bloğu 1 | 50–89 | 40 fiziksel konum |
| Cevap bloğu 2 | 90–135 | 46 fiziksel konum |
| Cevap bloğu 3 | 136–175 | 40 fiziksel konum |
| Cevap bloğu 4 | 176–215 | 40 fiziksel konum |
| Alan | 216 | `1`: 2; `2`: 12; `3`: 3 |
| Oturum | 217 | `2`: 17 |

FMT'deki sınıf alanı fiziksel olarak tek sütundur; `09~10~11~12~MZ~` seçenekleri TXT'de **iki karakter** üretir. Fiziksel koordinat genişliğini doğrudan metin genişliği saymak alanları bir karakter kaydırır. İçe aktarıcı bu seçeneği ve Optik 129'un paylaşılan fiziksel sınıf koordinatlarını işler; özgün fiziksel metni ayrıca korur. Geçerli fiziksel paylaşım, TXT karakter çakışması sayılmaz.

TC kontrolü yalnız yerel biçim/checksum kontrolüdür; dış kimlik doğrulaması değildir. Geçersiz değer kimlik birleştirmesinde kullanılmaz. Numarası boş kayıtlar yalnız adla birleştirilmez. Aynı kaynağın yeniden değerlendirilmesinde önceki kaynak/satır öğrenci kimlikleri korunur.

Alan kodlarının SAY/EA/SÖZ anlamları kaynaklarda doğrulanamadı. Kodlar ham olarak gösterilir ve uyarı üretilir; cevaplanmış testler alan nedeniyle yok sayılmaz. `2` oturumu bu gerçek dosyanın AYT anahtar ve sonuçlarıyla doğrulandı. `1` = TYT eşlemesi yalnız tanım/sentetik senaryoyla sınandı; gerçek Palme TYT dosyası sunulmadı. Dosya/format adından sınav türü atanmaz.

## Akademik değerlendirme

Fiziksel FMT ile akademik profil ayrıdır. Palme'nin AYT profili gerçek kaynakla doğrulanmıştır; TYT profili açıkça doğrulanmamış gösterilir. Optik 129 yalnız mevcut TYT profiline yönlenir; özgün okuyucu ve net motoru değiştirilmedi. Hazır formatlara YDT uyumu atanmadı.

| AYT testi | Dersler | Aktif soru |
| --- | --- | ---: |
| Edebiyat-Sosyal Bilimler 1 | Türk Dili ve Edebiyatı 24, Tarih-1 10, Coğrafya-1 6 | 40 |
| Sosyal Bilimler 2 | Tarih-2 11, Coğrafya-2 11, Felsefe Grubu 12, Din Kültürü 6 | 40 |
| Matematik | Matematik 40; kanıtsız Geometri ayrımı yok | 40 |
| Fen Bilimleri | Fizik 14, Kimya 13, Biyoloji 13 | 40 |

Toplam **160 aktif / 166 fiziksel** konum. Alternatif Felsefe, ikinci bloğun **41–46** konumlarıdır; TXT'de 130–135. Konumlar XLS/PDF'deki altı alternatif anahtar ve FMT blok kapasitesiyle doğrulandı. Alternatif seçildiğinde Din'in altı sorusunun yerini alır; iki dal birlikte kapasiteye eklenmez. Gerçek 17 öğrencide bu altı alternatif konumda işaret yoktur; alternatif dalın hesaplanması sentetik işaretlerle sınandı. Güvenilir muafiyet göstergesi olmadığı için yönetici açık din/alternatif tercihi yapar.

Dört yanlış bir doğruyu götürür; negatif netler korunur. E cevabı, iptal/herkese doğru kuralları, çoklu işaretin yanlış/boş tercihi, yanlış oturum, boş/geçersiz kitapçık ve kaynak dışı işaretler sınandı. Boş kitapçığa A atanmaz. Belirsiz/bozuk satırlar kontrol bekler; kaynak satırları sessizce atılmaz.

Yeni okuyucu UTF-8, Windows-1254, ISO-8859-9, UTF-16LE/BE ve otomatik algılamayı destekler. Otomatik UTF-16 için BOM gerekir. UTF-8 geçersizse Windows-1254 denenir. Kontrol, bozuk kodlama ve surrogate karakterler reddedilir. Optik 129'un mevcut kodlama davranışı korunur; açık UTF-16 seçimi bu hazır okuyucuda reddedilir, özel kopya kullanılabilir.

## 17 kayıt ve bağımsız doğrulama

İkinci hesaplama TypeScript motorunu çağırmayan `scripts/v200-palme-independent.py` ile yapıldı. Her öğrenci için dört test ve on bir dersin kapasite/doğru/yanlış/boş/iptal/net alanları, ayrıca genel toplam hesaplandı. **255/255 test/ders metrik grubu ve 17/17 toplam** uygulamayla aynı; fark 0. Gerçek kaynaklar uygulama motorunda yalnız bellekte işlendi. HTTP, veritabanı ve tarayıcıda kişi başlıkları değiştirilmiş ve sırası karıştırılmış 17 anonim kayıt kullanıldı.

Yayınevi PDF'sinde basılı veya açık alt gruplardan toplanabilen **93 satırın doğru/yanlış/net değerleri** karşılaştırıldı: 279 metrikte fark 0. Boş sayısı, basılı kapasite − doğru − yanlış olarak türetildi. Bu PDF önceki TYT verileri de içerir; PDF genel puan/net alanları 160 soruluk AYT genel toplamı gibi karşılaştırılmadı. AYT genel toplamları bağımsız hesaplamayla doğrulandı. Bu çalışma yayınevinin puan formülünü doğrulamaz.

Aşağıdaki kimlikler kurmacadır; sıralama özgün dosya sırası değildir. Ayrıntılı ders/test D/Y/B/net alanları [anonim doğrulama fixture'ında](../tests/fixtures/v200-phase4/palme-anonymous.json), anahtar [ayrı fixture'da](../tests/fixtures/v200-phase4/palme-key.json) bulunur.

| Anonim kayıt | Kitapçık | Alan / oturum | Edebiyat-Sosyal 1 net | Sosyal 2 net | Matematik net | Fen net | Toplam D / Y / B | Toplam net |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | ---: |
| OGR AYT 01 | B | 1 / 2 | 23,75 | 23,0 | 0,0 | 0,0 | 51 / 17 / 92 | 46,75 |
| OGR AYT 02 | A | 2 / 2 | 0,0 | 0,0 | 24,25 | 18,75 | 46 / 12 / 102 | 43,0 |
| OGR AYT 03 | B | 2 / 2 | 0,0 | 0,0 | 3,75 | 10,75 | 16 / 6 / 138 | 14,5 |
| OGR AYT 04 | B | 3 / 2 | 21,75 | 0,0 | 8,0 | 0,0 | 32 / 9 / 119 | 29,75 |
| OGR AYT 05 | B | 2 / 2 | 0,0 | 0,0 | 28,0 | 19,25 | 51 / 15 / 94 | 47,25 |
| OGR AYT 06 | A | 2 / 2 | 0,0 | 0,0 | 2,75 | 6,25 | 11 / 8 / 141 | 9,0 |
| OGR AYT 07 | B | 2 / 2 | 0,0 | 0,0 | 7,25 | 0,25 | 11 / 14 / 135 | 7,5 |
| OGR AYT 08 | A | 2 / 2 | 0,0 | 0,0 | 15,0 | 22,25 | 40 / 11 / 109 | 37,25 |
| OGR AYT 09 | B | 3 / 2 | 16,25 | 0,0 | 0,75 | 0,0 | 21 / 16 / 123 | 17,0 |
| OGR AYT 10 | B | 2 / 2 | 0,0 | 0,0 | 8,5 | 17,25 | 31 / 21 / 108 | 25,75 |
| OGR AYT 11 | A | 2 / 2 | 0,0 | 0,0 | 3,0 | 1,0 | 7 / 12 / 141 | 4,0 |
| OGR AYT 12 | A | 1 / 2 | 17,0 | 16,25 | 0,0 | 0,0 | 37 / 15 / 108 | 33,25 |
| OGR AYT 13 | B | 3 / 2 | 17,25 | 0,0 | 4,0 | 0,0 | 24 / 11 / 125 | 21,25 |
| OGR AYT 14 | A | 2 / 2 | 0,0 | 0,0 | 9,25 | 7,75 | 20 / 12 / 128 | 17,0 |
| OGR AYT 15 | B | 2 / 2 | 0,0 | 0,0 | 4,75 | 0,75 | 7 / 6 / 147 | 5,5 |
| OGR AYT 16 | A | 2 / 2 | 0,0 | 0,0 | 10,25 | 15,5 | 29 / 13 / 118 | 25,75 |
| OGR AYT 17 | A | 2 / 2 | 0,0 | 0,0 | 1,0 | 0,25 | 5 / 15 / 140 | 1,25 |

## 17 sütunlu cevap anahtarı Excel'i

Teslim dosyası: [`palme-ayt-1-cevap-anahtari.xlsx`](../outputs/v200-phase4/palme-ayt-1-cevap-anahtari.xlsx). Mevcut boş AYT şablonu üzerinden üretildi. 17 sütun ve rehber düzeni korunur; rehberde sentetik örnek açıklaması gerçek kaynak bilgisiyle değiştirildi ve doğrulama sınırları eklendi. A/B toplam 332 soru, kazanım kodu/açıklaması ve altı alternatif soru yer alır. Tarih kaynakta bilinmediği için **Sınav Tarihi hücreleri boştur**; otomatik tarih atanmadı.

Dosya tekrar okunup mevcut `parseHighSchoolRows` doğrulamasından geçirildi: 17 sütun, 332 soru, A/B anahtarının tam eşitliği, boş tarih ve sıfır hata doğrulandı. Artifact önizlemesi görsel incelendi ve formül hata taraması geçti; masaüstü Excel uygulamasında açma testi yapılmadı. Mevcut 14 şablon ve üreticileri değiştirilmedi.

Üretim yayınevi kataloğuna bağlanılmadı. İçe aktarma mevcut aktif yayınevi seçimini ister; yeni yayınevi otomatik yaratmaz. İzole HTTP testinde önceden oluşturulmuş aktif Palme kaydı bulundu, açıkça seçildi ve içe aktarma boyunca yayınevi sayısı değişmedi. Canlı Palme kaydının varlığına ilişkin iddia yoktur.

## YKS FMT merkezi ve güvenlik

Hazır Optik 129 ve Palme 8051 salt okunurdur; özgün FMT baytları indirilebilir. Palme indirmesi özgün 561 baytla birebir karşılaştırıldı. Hazır tanımı değiştirmek için özel kopya oluşturulur. Özel formatta oluşturma, SEKONIC FMT/taşınabilir JSON içe aktarma, kopyalama, açıklama, alan başlangıç/bitişleri, cevap blokları, kodlama, sınav profili/oturum eşleme, örnek TXT ayrıştırma, sürüm geçmişi, dışa aktarma ve arşivleme çalışır.

SEKONIC içe aktarma sınav türü atamadan taslak açar; örnek dosya ve açık akademik eşleme gerekir. Özel format dışa aktarımı, uygulamaya yeniden alınabilir veri içeren **YKS JSON paketidir**. Düzenlenmiş özel tanımdan cihazın fiziksel SEKONIC koordinat dosyasını yeniden üreten bir yazıcı yapılmadı. Hazır format indirmeleri özgün `.fmt` olarak korunur.

Geçersiz, çakışan veya sınır dışı karakter alanları ve akademik blok taşmaları reddedilir. Yerel FMT metni 64.000, JSON paket zarfı 256.000 karakterle sınırlıdır; 64.000 karakterlik özgün tanımın dışa/içe aktarım turu ayrıca sınandı. İçerik veri şemasıyla sınırlıdır; JavaScript/eval çalıştırılmaz. FMT güncellemesi yeni değişmez revizyon oluşturur; eşzamanlı eski sürüm kaydı 409 alır. Değerlendirme tam FMT tanımını, FMT revizyonunu ve akademik profil sürümünü saklar. Sonradan değişen/arşivlenen format sonucu eski işaretler; geçmiş snapshot değiştirilmez. Yeniden değerlendirme, açık yeni format/sürüm seçimi ve önizleme/onay ister.

Ortak özel FMT yönetimi sistem yöneticisinindir; kurum özel formatları yetkili kurum/bayi kapsamıyla sınırlandırılır. Başka kurumun formatı, indirmesi ve kaynağına erişim reddedildi. FMT ve değerlendirme yetenek kontrolleri korunur. Önizleme ham satır/TC alanını yanıta eklemez; ad ve diğer ayrıştırılmış alanlar yalnız yetkili önizleme bağlamında gösterilir, yeni öğrenci kaydı oluşturmaz.

Akıllı öneri bütün satırların uzunluk, kitapçık, cevap karakteri, öğrenci alanı, blok ve oturum uyumunu değerlendirir. Birden fazla adayda seçim boş kalır. Tek adayın otomatik seçimi de seçili sınav türünün doğrulanmış hazır profiliyle sınırlıdır. Gerçek kaynakla doğrulanmamış TYT/özel eşleme kendiliğinden seçilmez. LGS adaylarına YKS eklenmedi; eski FMT girişlerinde Palme/Optik 129 sınır kontrolü bulunur.

## Sonuçlar, ilişkilendirme ve puanlama

AYT anahtarları yalnız AYT akışında seçilir. TYT/AYT/YDT kaynak ve öğrenci sonuç sorguları sınav türüyle ayrılır. Ders/test D/Y/B/net ayrıntısı, sınıf/şube, sunucuda arama/sıralama/sayfalama, bütün filtrelenmiş güncel sonuçların Excel'i, kaynak görüntüleme, kontrollü düzeltme, yeniden değerlendirme, geçmiş ve kaldırma/geri alma AYT'de çalışır. Excel test adlarını seçili akademik profile göre üretir; AYT'ye sahte Türkçe TYT sütunu eklenmez. Güncel olmayan sonuçlar için Excel 409 döndürür. Önceki aşamanın 25/50/100 ve global SQL sıralaması korunur.

TYT bağlantısı açık bir sonuç revizyonu ID'siyle seçilir. Aynı kurum, güncel/kaldırılmamış TYT kaynağı ve **aynı kurum öğrenci ID'si** gerekir; isim benzerliğiyle birleştirilmez. Kaynak/anahtar/FMT güncelliği işlem içinde tekrar denetlenir. Numarası boş 17 öğrencinin açık eşleştirme ve sonraki revizyonlarında gereksiz yeni öğrenci açılmadı. İzole okulda önceki bir kayıt + 17 anonim öğrenci = 18 kayıt korundu.

Katsayı merkezinde SAY = TYT dört test + AYT Matematik/Fen; EA = TYT dört test + AYT Edebiyat-Sosyal 1/Matematik; SÖZ = TYT dört test + AYT Edebiyat-Sosyal 1/Sosyal 2 tanımlanabilir. Ders/alt ders kapsamı, çift saymama, sabit ondalık hassasiyet ve profil revizyon kuralları korunur. TYT ve AYT aynı test adlarını taşısa da formülde sınav türü ayrı tutulur. Üç türün hesaplaması sentetik katsayılarla sınandı; HTTP'de açık SAY bağlantısı ve yalnız puan değişiminde netlerin korunması doğrulandı.

Profil veya güvenli TYT bağlantısı yoksa birleşik puan `null` ve açıklamalıdır; sahte 0 üretilmez. TYT'nin yeni revizyonu/kaldırılması veya kaynak FMT değişikliği bağımlı AYT puanını eski işaretler. Yeni kaynak açıkça seçilip önizleme/onayla yeni revizyon üretilir. Eski puan/net snapshot'ları değişmez. Dört örnek TYT netiyle çalışan katsayı merkezi önizlemesi birleşik profillerde kapalıdır; birleşik önizleme gerçek bağlı TYT/AYT değerlendirme akışındadır.

Palme'ye doğrulanmış katsayı yüklenmedi. HTTP'deki tahmini profil yalnız anonim izole test içindir. Bilgi Sarmal araştırma katsayıları Palme'de kullanılmadı; önceki ampirik analiz dosyaları korunur. Resmî ÖSYM puanı, OBP, yerleştirme veya Türkiye sıralaması hesaplanmaz. DİL puanlama etkin değildir. YDT'nin 80 soruluk akademik hesabı yalnız özel sentetik FMT ile sınandı; gerçek YDT veya hazır format uyumu iddiası yoktur.

## Migration ve koruma

Yeni 54. migration: [`20261218010000_v200_yks_ayt_formats/migration.sql`](../apps/api/prisma/migrations/20261218010000_v200_yks_ayt_formats/migration.sql). `YksFormat`, değişmez `YksFormatRevision` ve değerlendirmede nullable FMT revizyonu/açık TYT sonuç bağlantısı ekler. Kapsam, güncel revizyon ilişkisi, aynı kurum TYT bağlantısı ve etkin puan türleri için veritabanı kontrolleri vardır. Eski sonuçlara FMT/puan/bağlantı doldurulmaz.

Yalnız `ks-v200-phase4-db`, `127.0.0.1:55493`, `ks_v200_p4` izole PostgreSQL kullanıldı. Önce 53 migration ve eski biçimde anonim TYT/öğrenci/LGS anahtarı/katsayı kaydı oluşturuldu; sonra 54. migration uygulandı. **53 eski checksum ve 86 mevcut tablodaki bütün sentetik alanlar** aynı kaldı. Eski değerlendirmenin iki yeni ilişkisi null, eski snapshot birebir aynı, yeni format sayısı 0 kaldı. Küçük sentetik migration verisi canlı yedeğin kapsamına eşdeğer değildir.

Başlangıç dosya özetleriyle koruma kontrolü yapıldı. `yks-core.ts`, `yks-format.ts`, öğrenci eşleştirme, lise anahtar domain/API'si, 14 Excel ve üreticileri, Bilgi Sarmal analizleri, LGS net/katsayı motorları, SharedSky/login/logo/sayaçlar ve mevcut CSS aynı kaldı. LGS tarafındaki altı dosyaya yalnız YKS formatlarının eski akışa girmesini engelleyen sınır kontrolü eklendi. Panelin sonuç alt başlığı TYT/AYT/YDT kapsamını gösterecek şekilde güncellendi; kapsam dışı tasarım değişikliği yapılmadı.

## Doğrulama ve sınırlar

- Son `npm test`: **664/664 başarılı**, başarısız/atlanan/iptal/todo 0; önceki 653 ve 11 yeni test. Süre **62,6 saniye**. Yeni testler içinde SAY, EA ve SÖZ bileşenleri ayrı ayrı sınandı.

- API/Web TypeScript ve production build geçti. Son Web build'inden sonra ayrı TypeScript ve üç salt okunur tarayıcı ekran kontrolü yapıldı. Önceden mevcut CSS autoprefixer `start` uyarısı sürer.
- Gerçek 17 AYT kaynak kaydı: 255 ders/test grubu + 17 toplam, fark 0. PDF karşılaştırması 93 uygun satır; A/B anahtar 332 hücre, öğrenci anahtarı 1.360 hücre, fark 0.
- Gerçek 140 TYT kaynak regresyonu: 1.753/1.753 ders/test satırı, 140/140 toplam; fark 0. Ayrıca yeni yönlendirme ile eski motor çıktısının tam eşitliği sınandı.
- İzole HTTP/PostgreSQL: eşzamanlı aynı kaynakta tek kayıt; kurum/yetenek retleri; tarih boş mevcut yayınevi içe aktarması; FMT içe/dışa aktarma, sürüm çakışması, eski sonuç/Excel retleri; kaynak revizyonunda öğrenci kimliklerinin korunması; açık TYT bağı, puanlama, kaldırma/geri alma geçti.
- Son derlenmiş API: 64.000 karakterlik FMT JSON paketi turu, UTF-8/UTF-16LE/UTF-16BE ile 17'şer anonim satırın toplamları, FMT profil metadata'sı ve güncel AYT Excel'i doğrulandı.
- Production Chrome: **1366 × 900 / 390 × 900**, açık/koyu tema; dört koşul, sayfa hatası 0 ve yatay sayfa taşması yok. FMT içe aktarma/kopyalama/geçmiş, belirsiz adayda boş seçim, 17 AYT önizlemesi, kitapçık düzeltmesiyle sonuç sürüm 7, kaldırma/geri alma, MZ filtresinde 5 sonuç ve Excel indirme geçti. Mobil tablolar kendi alanında yatay kaydırılır.
- `git diff --check`, koruma ve kişisel veri taraması geçti. Ham kişi verileri Git/public'e aktarılmadı; fixture başlıkları tamamen değiştirildi ve sıra karıştırıldı. Test kanıtları anonim veya topludur.

Ana HTTP senaryosu yaklaşık **2.368 ms**, gerçek 17 satırın uygulama motoru karşılaştırması **19,2 ms** sürdü. Bunlar yerel ölçümlerdir; canlı p95/büyük veri garantisi değildir. Kaynak sınırı 5 MiB/5.000 satır, önceki Excel sınırı 100.000 öğrencidir; bu üst sınırlarda yük testi yapılmadı. Açık TYT kaynak seçicisi en fazla ilk 100 kaynağı sunar; daha büyük kaynak kataloğu için seçiciye ayrı arama/sayfalama eklenmesi gerekir.

Kabul sırasında bulunan yönetici özel FMT listeleme kapsamı hatası düzeltildi; yeniden test edildi. İlk eşzamanlılık testinin belirli isteğin önce tamamlanacağını varsayan kontrolü ve testteki `SOZ` yerine `SÖZ` enum yazımı düzeltildi; bunlar başarılı test olarak sayılmadı. Son durumdaki sonuçlar aşağıdaki kanıtlardır.

Altı anonim ekran görüntüsü:

1. [AYT önizleme](../test-results/v200-phase4/ayt-preview-desktop-light.png)
2. [Özel FMT geçmişi](../test-results/v200-phase4/fmt-history-desktop-light.png)
3. [Mobil koyu hazır FMT](../test-results/v200-phase4/fmt-mobile-dark.png)
4. [Masaüstü koyu AYT sonuçları](../test-results/v200-phase4/ayt-results-1366-dark.png)
5. [Mobil açık AYT sonuçları](../test-results/v200-phase4/ayt-results-390-light.png)
6. [AYT sonuç geçmişi](../test-results/v200-phase4/ayt-history-desktop-dark.png)

Git dışındaki `test-results/v200-phase4/`: `independent-reference.json`, `real-engine.json`, `tyt-net-regression.json`, `excel.json`, `migration.json`, `http.json`, `final-http.json`, `browser.json`, `final-browser.json`, `preservation.json`, `privacy.json`, `changed-files.json`, anonim Excel ve test/build kayıtları. Önceki aşamaların değişiklikleri de çalışma ağacında commit edilmemiştir; aşamaya özel dosya listesi başlangıç özetine göre çıkarıldı.

## Tekrar çalıştırma

Migration testi boş izole veritabanı, HTTP/browser testi temiz sentetik veri ister. HTTP ve browser testleri bilinçli yeni revizyonlar üretir; aynı veritabanında tekrar kabul testi için başlangıç verisi yenilenmelidir.

```sh
docker run --rm -d --name ks-v200-phase4-db -p 127.0.0.1:55493:5432 -e POSTGRES_USER=ks_v200_p4 -e POSTGRES_PASSWORD=isolated-v200-phase4-only -e POSTGRES_DB=ks_v200_p4 postgres:16-alpine
node tests/e2e/v200-phase4-migration.cjs
node tests/e2e/v200-phase4-http.cjs
node tests/e2e/v200-phase4-serve.cjs
```

Production Web, `NEXT_PUBLIC_API_URL=http://127.0.0.1:4189` ile derlenip 3189'da açılır; `node tests/e2e/v200-phase4-browser.cjs` çalıştırılır. Gerçek anahtar/rapor çıkarımı `scripts/v200-palme-source.cjs`, bağımsız hesaplama `scripts/v200-palme-independent.py` ile özel `/tmp` dizinine yapılır. Kaynak çıkarımı Poppler `pdftotext` ister; Python hesaplaması standart kütüphane kullanır. Özgün dosyalar kullanıcıdaki yerlerinde korunur.

Gerçek Palme TYT, gerçek YDT, işaretli alternatif felsefe öğrenci örneği, alan kodu sözlüğü, soru düzeyinde güvenilir Geometri eşlemesi ve doğrulanmış yayınevi puan formülü sağlanmadı. Bu alanlarda gerçek doğrulama veya resmî hesaplama iddiası yoktur. Yalnız bu göreve ait yerel API/Web sunucuları ve PostgreSQL konteyneri teslim öncesi kapatıldı.
