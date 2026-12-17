# v2.0.0 — Aşama 3: YKS Katsayı ve Puanlama Merkezi

17 Aralık 2026. Aşama 1/2'nin üzerine uygulandı. Çalışma inceleme için çalışma ağacındadır. Commit, push, deploy, canlı migration veya hosting değişikliği yapılmadı; Aiven bağlantısı kullanılmadı.

YKS'ye bağımsız katsayı profilleri, seçime bağlı TYT deneme puanı, katsayı güncelliği, netleri değiştirmeyen yeniden puanlama, sunucu taraflı sayfalama ve Excel eklendi. Son test koşusu **653/653** başarılıdır. Gerçek 140 öğrencinin önceki net doğrulaması korunur: **1.753/1.753 ders/test satırı ve 140/140 genel toplam**, fark 0.

**Bilgi Sarmal'a ait yayımlanmış katsayı/formül kaynağı bulunmadı.** Referans puanlarına yakın doğrusal model bulundu, ancak bağımsız 40 öğrencinin 36'sında basılı üç ondalık puanı aynen üretir. Model yayınevinin kesin katsayıları olarak kaydedilmedi ve hiçbir sınava otomatik profil atanmadı. Resmî YKS puanlaması kapalıdır.

## Katsayı merkezi ve yöntemler

YKS sol menüsündeki “Katsayı ve Puanlama Yönetimi” yalnız sistem yöneticisine açıktır. LGS katsayı ekranı, kayıtları ve hesaplama motoru kullanılmaz. Genel, yayınevine özel ve sınava özel profiller ayrı kapsamlarla oluşturulabilir. Profil adı/açıklaması, kaynak, doğrulama durumu, ders/alt ders katsayıları, sabit terim, hassasiyet, yuvarlama, koşul, durum ve sürüm saklanır.

Oluşturma, düzenleme, kopyalama, bağlantı seçimi, örnek netlerle önizleme, geçmişi inceleme, etkinleştirme ve arşivleme çalışır. Düzenleme her zaman yeni profil revizyonu oluşturur; geçmiş revizyonlar salt okunurdur. Aynı güncel sürüm üzerinden eşzamanlı iki düzenlemeden biri 409 alır.

| Yöntem | Etiket ve gereklilik |
| --- | --- |
| `ESTIMATED` | Her zaman “KurumsalSınav tahmini deneme puanı”; yönetici tarafından girilen katsayılar |
| `PUBLISHER` | “Yayınevine özel doğrulanmış deneme puanı”; kaynak açıklaması, belgelenmiş doğrulama durumu ve yayınevi/sınav kapsamı gerekir |
| `EMPIRICAL` | “İlgili referans sınava ait ampirik deneme modeli”; yalnız ilgili sınava bağlanabilir, kaynak ve referans inceleme durumu gerekir |

Kaynak belgesinin değerlendirilmesi yöneticinin sorumluluğundadır; kaynak metni girilmesi otomatik belge, imza veya yayınevi onayı doğrulaması yapmaz. Bu çalışma gerçek yayınevi katsayısı yüklemedi. Tahmini yöntem belgelenmiş yayınevi etiketi taşıyamaz; ampirik yöntem genel/yayınevi kapsamına genişletilemez.

Veri modelinde TYT, SAY, EA, SÖZ ve DİL türleri vardır. **Yalnız TYT etkinleştirilebilir**; diğerleri taslak/arşiv olarak saklanabilir. Şu anki formül ve katsayı bileşenleri TYT içindir. Gelecekte AYT/YDT bileşenlerinin ve yeni formül türlerinin ayrıca eklenmesi gerekir; taslak tür oluşturulması bu hesaplamaların çalıştığı anlamına gelmez.

## Formül, hassasiyet ve koşullar

Desteklenen tek formül `LINEAR_NET`:

```text
Deneme puanı = sabit terim + Σ (seçilen test/ders/alt ders neti × katsayısı)
```

Serbest JavaScript/formül çalıştırılmaz; `eval` kullanılmaz. Katsayı ve sabit terim API'de ondalık metindir: en fazla yedi tam sayı hanesi ve dokuz ondalık basamak. Üstel gösterim, NaN, sonsuz, sayı dışı değer ve desteklenmeyen formül reddedilir. Ondalık katsayı tam sayıya çevrilmez veya sessizce kısaltılmaz. Hesaplama BigInt tabanlı sabit ölçekle, çarpımda 18 ondalık basamağı koruyarak yapılır; yalnız en sonda seçilen 0–6 basamakta yuvarlanır. Ham değer de sonuçta saklanır.

Yarıda sıfırdan uzağa (`HALF_UP`), yarıda çift sayıya (`HALF_EVEN`) ve sıfıra doğru kesme (`TRUNCATE`) desteklenir. Negatif net ve negatif puan sıfıra kırpılmaz. `0.000000001` gibi küçük örnek netler ayrıca sınandı. Mevcut TYT motorunun çeyrek netleri değiştirilmez.

Bir testin toplamı ile aynı testin dersleri/alt dersleri birlikte toplanamaz. Seçilen kitapçığın aktif soruları katsayılarla tam ve yalnız bir kez kapsanmalıdır. Eksik kapsam, olmayan ders veya güvenilir ayrıştırılamayan alt ders puan yerine açıklama üretir. Matematik/Geometri ayrımı cevap anahtarının gerçek alt ders adlarına dayanır; sabit 30/10 eklenmedi.

İsteğe bağlı profil koşulu, Türkçe veya Temel Matematikten en az 0,5 net ister. Bu bir deneme profili ayarıdır; resmî puan hesaplandığı anlamına gelmez. Koşul sağlanmıyorsa, profil seçilmediyse veya satır hazır değilse puan `null` kalır; ekranda “Hesaplanmadı” ve nedeni gösterilir. Hesaplanmış gerçek sıfır puan ile hesaplanmamış puan ayrıdır.

## TYT akışı ve güvenli yeniden puanlama

Mevcut `yks-core.ts`, `yks-format.ts` ve öğrenci eşleştirme dosyası Aşama 3 başlangıcındaki baytlarıyla aynıdır. Puan, doğrulanmış net snapshot'ı üzerinden ayrı katmanda eklenir.

Uygulanabilir profiller sınava özel → yayınevi → genel sırasıyla listelenir. **Liste önceliği otomatik seçim değildir.** Yeni değerlendirme profilsiz başlar; net hesabı çalışır. Kullanıcı profil ve sürümü açıkça seçer. Daha özel profil eklenince veya katsayı güncellenince mevcut seçim değiştirilmez. Eski sürümle işlem istenirse 409 ve yeni önizleme gerekir.

Sonuçta test netleri, toplam net, deneme puanı veya hesaplanmama nedeni, profil/sürüm, yöntem, doğrulama durumu, formül, kaynak ve hassasiyet görülebilir. Her sonuç revizyonunda profilin tam tanımı ve puanlama motoru sürümü saklanır. Eski tarihsiz lise anahtarları kullanılabilir.

Katsayı/formül/durum değişikliği önceki puanları yerinde değiştirmez. Seçilen profilin güncel revizyonu farklıysa sonuç eski olarak işaretlenir. “Yalnız puanlamayı değiştir” akışı:

1. Güncel sonuç ve seçili profil sürümünü kontrol eder.
2. Aynı net snapshot'ıyla eski/yeni puanı önizler.
3. Neden, süreli önizleme kanıtı ve açık onay ister.
4. Güncelliği işlem içinde tekrar denetleyip yeni sonuç revizyonu ekler.

HTTP testinde 250 öğrencinin puan dışındaki bütün öğrenci snapshot alanları aynı kaldı; eski revizyon birebir korundu. Tarayıcıda da profil sürüm 3 açıkça seçilerek sonuç sürüm 3 oluşturuldu. Profil seçiminin gönderilmemesi mevcut puanı sessizce kaldırmaz; yalnız puanlamada açık seçim gerekir. Profilsiz yeni değerlendirme ve eski profilsiz kayıtlar desteklenir.

Cevap anahtarı/net motoru/profil eşlemesi eskimişse yalnız puanlama reddedilir; önce kaynaktan yeniden değerlendirme gerekir. Aynı dosyanın tekrar yüklenmesi mevcut sonucu döndürmeye devam eder; profil değişikliği mükerrer kaynak yükleyerek uygulanmaz.

## Sonuç listesi ve Excel

Öğrenci sonuçları için yeni `/api/yks/results/rows` sorgusu yalnız yetkili kurumlar içindeki en son, kaldırılmamış sonuç revizyonlarını açar. Arama, sınıf/şube, sınav/kurum, güncellik, net/puan/ad sıralaması ve 25/50/100 seçenekleri SQL'de uygulanır. Sayfa ile toplam sayı aynı SQL snapshot'ından gelir. Eşit değerler kurum/kaynak/satır/sonuç ID'siyle tutarlı sıralanır; puanı olmayanlar sonda kalır. Türkiye sıralaması üretilmez.

Kaynak listesi de 25/50/100 ile sunucudan sayfalanır. Eski istemciler için parametresiz `/results` yanıtının önceki dizi biçimi ve 200 sınırı korunur; yeni panel sayfalama parametrelerini kullanır. HTTP testinde **207 kaynak** üzerinden üçüncü 100'lük sayfa ve **456 öğrenci sonucu** üzerinden global sıralama doğrulandı. İlk yüklenmiş sayfa dışındaki en yüksek netli/puanlı öğrenci ilk sıraya gelir; sayfalar çakışmaz.

Excel `/api/yks/results/rows/export` üzerinden aynı filtrelerin **bütün** sonuçlarını içerir. Testte 50/100'lük sayfalama seçiliyken 250 filtrelenmiş öğrenci dışa aktarıldı. Ders/test netleri, toplam net, puan/durum, profil adı/sürümü, yöntem/doğrulama, hassasiyet ve sonuç sürümü yer alır. Puan metin hücresi olarak aktarılır; seçilen ondalık basamaklar ve tam değer korunur. Puan hesaplanmadıysa hücre boştur; sahte 0 yazılmaz.

Seçimde eski sonuç varsa Excel 409 ile reddedilir. Kullanıcı güncel sonuçları filtreleyebilir veya açıkça yeniden değerlendirebilir/puanlayabilir. Dışa aktarımda kurum, yayın ve profil kilitleri altında güncellik tekrar denetlenir. İndirme izni, kurumun Excel yetkisi ve bayi dışa aktarım yetkisi korunur. Excel üst sınırı 100.000 öğrencidir; bu büyüklükte yük testi yapılmadı.

## Gerçek Bilgi Sarmal puan incelemesi

Kullanıcının özgün DAT/FMT/PDF dosyaları salt okunur tekrar kullanıldı. DAT/FMT alanları ve TYT netleri değiştirilmedi. PDF 286 sayfa boyunca puan/formül başlıkları bakımından tarandı; bireysel TYT puanları sayı hücrelerinden çıkarıldı ve önceki tekil yanıt eşleştirmeleriyle aynı öğrenci netlerine bağlandı. Sayısal puan tablosu özel `/tmp` dizininde tutuldu; ad, numara, TC veya kimlik bağları analiz çıktısına alınmadı. Örnek puan hücresinin kişisel başlıkları içermeyen kırpımı görsel olarak kontrol edildi.

PDF'de üç ondalıklı TYT puanları, genel/okul ortalamaları ve test ortalamaları var. Örnek genel puan ortalaması **292,620**; genel test net ortalamaları Türkçe **23,05**, Sosyal **11,12**, Matematik **10,46**, Fen **6,20** olarak basılıdır. Bu yuvarlanmış genel ortalamalar tam aday dağılımı değildir. Katsayı, taban puan, formül, standart sapma veya iç yuvarlama açıklaması bulunmadı. Bunların varlığını sınamak için yapılan tam metin taramasında ilgili beş anahtar sözcük 0 eşleşme verdi; ayrıca puan tabloları incelendi. Bu sonuç yayınevinin başka bir belgede formül yayımlamadığı iddiası değildir.

### Matematiksel model

Önceden belirlenmiş model beş değişkenlidir: sabit + Türkçe neti + Sosyal neti + Matematik neti + Fen neti. Ders ve test toplamları aynı modele birlikte eklenmedi. Tasarım matrisinin rank'ı **5/5**, ham ölçekli koşul sayısı **144,34**; bu gözlemlerde model belirlenebilir. Bununla birlikte üç ondalığa basılmış puanlar katsayıları tek bir kesin değere indirgemez.

Sabit tohum `348217` ile 100 eğitim / 40 bağımsız doğrulama ayrımı yapıldı. Katsayılar yalnız 100 eğitim öğrencisinden en küçük karelerle çıkarıldı; doğrulama puanları katsayı ayarlamak için kullanılmadı. Yaklaşık araştırma modeli:

```text
P ≈ 144.94493225879933
  + 2.908443448051294 × Türkçe
  + 2.936755308369357 × Sosyal
  + 2.925475570141421 × Matematik
  + 3.148164429713044 × Fen
```

Bu sayılar uygulamada kurulu bir katsayı profili değildir; araştırma çıktısıdır.

| Küme | Öğrenci | Üç ondalıkta tam eşleşme | Ortalama mutlak hata | En büyük mutlak hata |
| --- | ---: | ---: | ---: | ---: |
| Eğitim | 100 | 96 | 0,000251653 | 0,000589643 |
| Bağımsız doğrulama | 40 | 36 | 0,000260353 | 0,000621660 |
| Aynı eğitim modelinin tüm tahminleri | 140 | 132 | 0,000254139 | 0,000621660 |

Ayrı beş bölümlü doğrulamada her model 112 öğrenciyle eğitildi, dışarıda kalan 28 öğrencide sınandı:

| Bölüm | Üç ondalık eşleşme / 28 | Ortalama mutlak hata | En büyük mutlak hata |
| --- | ---: | ---: | ---: |
| 1 | 26 | 0,000261281 | 0,000605907 |
| 2 | 28 | 0,000266284 | 0,000490450 |
| 3 | 27 | 0,000256168 | 0,000501381 |
| 4 | 27 | 0,000286723 | 0,000617320 |
| 5 | 27 | 0,000246729 | 0,000512889 |

İlk modelin sekiz öğrencide basılı son haneyi aynen üretememesi gizlenmedi. Ham puan farkı en fazla yaklaşık 0,000622; üç ondalıkta görünen fark 0,001'dir. Yuvarlanmış hedeflerden tahmin ve yayınevinin bilinmeyen iç hassasiyeti olası açıklamalardır; kesin teknik neden saptanmış değildir. Öğrenciye özel katsayı/düzeltme tablosu kullanılmadı; daha çok değişkenle 140 kişiye zorla tam uyum aranmadı.

### Yuvarlama belirsizliği

Tüm 140 gözlemin basılı puanı çevresinde ±0,0005 aralığı kabul edilerek doğrusal programlama ile uyumlu katsayı aralıkları ayrıca araştırıldı:

| Terim | Yaklaşık alt sınır | Yaklaşık üst sınır |
| --- | ---: | ---: |
| Sabit | 144,945079802 | 144,945370809 |
| Türkçe | 2,908424925 | 2,908433411 |
| Sosyal | 2,936739579 | 2,936762147 |
| Matematik | 2,925477377 | 2,925486430 |
| Fen | 3,148156902 | 3,148168622 |

Bunlar istatistiksel güven aralığı değildir; yuvarlama varsayımına ve çözücünün sayısal toleransına bağlı, tüm 140 gözlemi kullanan tanımlayıcı aralıklardır. Bu ikinci analizden katsayı seçilip bağımsız doğrulama başarısı yeniden yazılmadı. Eğitim en küçük kareler katsayılarının bu aralıkların dışında kalabilmesi, o yöntemin son hane eşleşmesini zorunlu kılmamasından kaynaklanır.

Sonuç: Dört netli doğrusal model referansa çok yakındır, **kesin yayınevi formülü veya resmî puanlama doğrulanmış değildir**. Üretim sınavına doğrulanmış katsayı atanmadı. Bu sınavda gerçek yayınevi puanı istenirse yayınevinin formül, hassasiyet, koşul ve kaynak belgesi gerekir. Yönetici isterse ayrı, açıkça etiketli tahmini/ampirik profil tanımlayabilir.

## Resmî YKS gereksinimleri

ÖSYM yönteminde netler tek başına sabit katsayılarla resmî puana dönüşmez. İlgili yılın tanımladığı aday kümesine ait test ortalama/standart sapmalarıyla standart puan, test ağırlıkları, puan hesaplanabilme koşulları ve ağırlıklı puanı sınav puanına dönüştüren parametreler gerekir. Ortaöğretim başarı puanı ve yerleştirme puanı ayrı aşamadır. Teknik yöntem için [ÖSYM 2025 kılavuzu, 3.10.1](https://dokuman.osym.gov.tr/pdfdokuman/2025/YKS/kilavuz11062025.pdf#page=33) ve [2021 değerlendirme raporu](https://dokuman.osym.gov.tr/pdfdokuman/2021/GENEL/yksdegrapor24122021.pdf) incelendi. [ÖSYM 2026 değerlendirme duyurusu](https://www.osym.gov.tr/2026-yuksekogretim-kurumlari-sinavi-2026yks-degerlendirme-islemleri) ayrıca iptal edilen sorularda geçerli soruların puan değerlerinin yeniden belirlenmesine işaret eder.

[2026 kılavuz sayfası](https://www.osym.gov.tr/2026yuksekogretim-kurumlari-sinavi-yks-kilavuzu) doğrulandı; bağlı tam PDF'nin doğrudan erişimi başarısız, yerel indirmesi zaman aşımına uğradı. Bu nedenle 2026'nın bütün özel koşullarının eksiksiz doğrulandığı iddia edilmez. Referans denemenin genel ortalamaları da resmî ÖSYM aday istatistikleri yerine kullanılmadı. Resmî hesaplamanın gerektirdiği tam veri ve uygulama olmadığı için API'de etkin bir resmî yöntem yoktur. SAY/EA/SÖZ/DİL, OBP, yerleştirme puanı veya Türkiye sıralaması hesaplanmaz.

## Veritabanı ve korunan sistemler

Yeni migration: [`20261217040000_v200_yks_scoring/migration.sql`](../apps/api/prisma/migrations/20261217040000_v200_yks_scoring/migration.sql). Bağımsız `YksScoreProfile` ve değiştirilemeyen `YksScoreProfileRevision` tablolarını ekler. `YksEvaluation` yalnız nullable `scoringProfileRevisionId` ilişkisi kazanır. Güncel profil işaretçisi gerçek revizyona ertelenmiş FK ile bağlıdır. Aktif TYT ve sınav/yayınevi kapsamı için ek veritabanı kontrolleri vardır. Önceki sonuçların puan alanları doldurulmaz; eski snapshot'lar güncellenmez.

Yalnız `ks-v200-phase3-db`, `127.0.0.1:55492`, `ks_v200_p3` izole PostgreSQL ortamı kullanıldı. Önce ilk 52 migration ve önceki aşama biçiminde anonim puansız TYT sonucu oluşturuldu; sonra 53. migration uygulandı. Önceki **52 migration checksum'ı**, **84 mevcut tablonun bütün sentetik satır alanları** ve puansız sonuç snapshot'ı aynı kaldı. Yeni profil sayısı 0, eski sonuç FK'si null kaldı. Bu küçük sentetik migration veri kümesi canlı veri yedeğiyle eşdeğer kapsamda değildir.

Aşama 3 başında alınan dosya özetleriyle 52 migration ve 31 korunan dosya tekrar karşılaştırıldı. TYT net motoru, Optik 129, eşleştirme, lise anahtar domain/API'si, 17 sütunlu 14 Excel, şablon üreticileri, SharedSky/login/logo/sayaçlar aynıdır. LGS katsayıları/değerlendirmesi, şifreli kaynak saklama ve önceki kaynak/snapshot değişmezlik kuralları korunur. Bu aşamada CSS veya ana sayfa dosyaları değiştirilmedi.

## Doğrulama ve performans

- Son `npm test`: **653/653**, başarısız/atlanan/iptal/todo 0; önceki 645 test ve sekiz yeni puanlama testi. Son küçük ondalık düzeltmesinden sonra tam paket tekrar geçti. Süre **69,8 saniye**.
- Gerçek DAT net regresyonu: 140 kaynak, 140 tekil referans, 1.753 ders/test satırında dört metrik ve 140 toplam eşleşir; fark 0. Puan analizinde 140 sayısal öğrenci karşılaştırılabilir. Gerçek öğrenciler veritabanına yazılmadı.
- API/Web TypeScript ve production build başarılı. Web build sonrasında ayrı TypeScript kontrolü yapıldı. Son küçük net düzeltmesi API katmanındadır; ilgili sekiz test, API build ve son derlenmiş API HTTP kontrolü geçti. Önceden mevcut CSS autoprefixer `start` uyarısı sürer.
- HTTP/PostgreSQL: kapsam önceliği, profilesiz değerlendirme, 250 anonim öğrenci kaydı, onay, ondalık/ders-alt ders önizlemesi, sürüm çakışması, 250 net snapshot'ının korunması, eski revizyon, eski profil reddi, kaynak anahtarı eskimesi, kurum/bayi/üyelik ayrımı ve Excel retleri geçti.
- 207 kaynak / 456 öğrenci sonucunda 25/50/100 sorgu doğrulaması, 100'lük kaynak listesinin üçüncü sayfası, global puan/net sıralaması, eşitlerin tutarlılığı, arama/sınıf/şube ve güncellik filtresi test edildi. 250 satırlık Excel yeniden okunarak alanları ve kapsamı doğrulandı.
- Production Chrome **1366 × 900 / 390 × 900**, açık/koyu tema: dört koşul, sayfa hatası 0, yatay sayfa taşması yok. Profil geçmişi/kopyalama/etkinleştirme, örnek puan, açık profil sürümü seçimi, eski/yeni puan, kayıt, global sayfalama/sıralama ve Excel indirme geçti. Tablolar mobilde kendi içinde yatay kaydırılır. Belge kaynağının dış doğrulaması veya resmî puanlama test edildiği iddia edilmez.
- Son derlenmiş API'de `0.000000001` örnek netinin ham puanı aynen korundu; puanlama seçimi gönderilmeden yeniden puanlama isteği 400 aldı.
- `git diff --check`, koruma özetleri ve kişisel veri taraması başarılı. Test kanıtları yalnız anonim/sayısal/toplu içeriktir.

Ana HTTP senaryosu (kurulum/kayıt/profil değişikliği/Excel ve çok sayıda istek dahil) **8.128 ms** sürdü. Son production API üzerinde 456 sonuç içinden 250 filtrelenmiş kayıt, 100'lük sayfalarla 12 istek ölçüldü; bir ısınma isteği dışarıda bırakıldı: **medyan 556,4 ms**, ortalama **558,2 ms**, en küçük **518,2 ms**, en büyük **588,1 ms**. Bunlar yerel uçtan uca istek süreleridir; canlı p95 veya büyük veri garantisi değildir.

Sayısal 140 puanlık model analizi yaklaşık **20,2 ms** sürdü; PDF çıkarma hariçtir. Son net regresyonunun ayrı süresi `net-regression.json` içindedir. Büyük ölçek için JSON snapshot açılımının maliyeti ayrıca ölçülmelidir; bu aşamada materyalize öğrenci sonuç tablosu veya 100.000 satırlık yük testi yoktur.

## Kanıtlar ve değişen dosyalar

Git tarafından dışlanan `test-results/v200-phase3/` altında `score-model.json`, `net-regression.json`, `migration.json`, `http.json`, `final-http.json`, `browser.json`, `preservation.json`, `privacy.json`, anonim Excel ve test/build/TypeScript kayıtları bulunur. Altı anonim görüntü:

1. [Katsayı merkezi](../test-results/v200-phase3/profile-desktop-light.png)
2. [Profil geçmişi](../test-results/v200-phase3/profile-history.png)
3. [Mobil koyu tema profil](../test-results/v200-phase3/profile-mobile-dark.png)
4. [Eski/yeni puan önizlemesi](../test-results/v200-phase3/rescore-preview-desktop-light.png)
5. [Masaüstü koyu tema sonuçlar](../test-results/v200-phase3/results-1366-dark.png)
6. [Mobil açık tema sonuçlar](../test-results/v200-phase3/results-390-light.png)

Önizleme görüntüsü mevcut iki profilin karşılaştırmasını gösterir; bu görüntüyü iyileştirmek için alınan son önizleme kaydedilmedi. Önceki tarayıcı kabul senaryosunda sürüm 3 kaydı ayrıca doğrulandı. İlk tarayıcı koşusunda tam hücre metni seçicisi yöntem alt metni nedeniyle bulunamadı; satır seçicisi düzeltildi ve dört koşul başarıyla tamamlandı. Bu test seçicisi hatası uygulama kabul sonucu olarak sayılmadı.

| Alan | Aşama 3 dosyaları |
| --- | --- |
| Yeni profil doğrulama ve puan motoru | `apps/api/lib/yks-scoring-schema.ts`, `apps/api/lib/yks-scoring.ts` |
| Yeni profil API/depolama ve sonuç sorgusu | `apps/api/src/yks-score-profile-routes.ts`, `yks-scoring-store.ts`, `yks-result-query.ts` |
| Entegrasyon | `apps/api/src/yks-routes.ts`, `apps/api/lib/institution-capabilities.ts`, `dealer-capabilities.ts`, `apps/api/src/member-activity.ts` |
| Şema | `apps/api/prisma/schema.prisma`, yeni `20261217040000_v200_yks_scoring/migration.sql` |
| Yeni panel bileşenleri | `apps/web/app/panel/yks-scoring.tsx`, `yks-result-list.tsx` |
| Panel bağlama | `apps/web/app/panel/yks-workspace.tsx`, `panel/page.tsx`, `apps/web/lib/panel-navigation.ts` |
| Sayısal inceleme | `scripts/v200-score-reference.cjs`, `scripts/v200-score-model.py` |
| Testler | `tests/yks-scoring-v200.test.ts`, `tests/fixtures/v200-phase3.ts`, `tests/run.ts`, `tests/e2e/v200-phase3-{env,migration,http,serve,browser}.cjs` |
| Rapor | `docs/v200-phase3-release-report.md` |

Çalışma ağacında önceki Aşama 1/2 değişiklikleri de henüz commit edilmemiştir. Tam Aşama 3 dosya listesi `test-results/v200-phase3/changed-files.json` içindedir.

## Eksikler ve tekrar çalıştırma

Gerçek yayınevi formülünün belgesi, kesin yuvarlama ve puan hesaplanma koşulları eksiktir; bu nedenle Bilgi Sarmal için doğrulanmış profil kurulmadı. Ampirik yakın model kesin formül etiketi taşımaz. Resmî yıl istatistikleri/dönüşüm ve tam hesaplama şartları olmadan resmî yöntem açılmaz. Genel kullanıcı formülü, gerçek AYT/YDT, SAY/EA/SÖZ/DİL, OBP/yerleştirme, Türkiye sıralaması, YKS PDF karneleri, alternatif felsefe konum doğrulaması, genel YKS FMT düzenleme ve logout/login bildirimi bu kapsamda yapılmadı.

Migration testi boş veritabanı ister; HTTP testi sabit sentetik ID'leri bir kez oluşturur. Örnek izole ortam:

```sh
docker run --rm -d --name ks-v200-phase3-db -p 127.0.0.1:55492:5432 -e POSTGRES_USER=ks_v200_p3 -e POSTGRES_PASSWORD=isolated-v200-phase3-only -e POSTGRES_DB=ks_v200_p3 postgres:16-alpine
node tests/e2e/v200-phase3-migration.cjs
node tests/e2e/v200-phase3-http.cjs
```

Sonra derlenmiş API `node tests/e2e/v200-phase3-serve.cjs` ile 4188'de açılır. `NEXT_PUBLIC_API_URL=http://127.0.0.1:4188` ile derlenmiş production Web 3188'de açılır; `node tests/e2e/v200-phase3-browser.cjs` bir kez çalıştırılır. Tarayıcı testi anonim profil ve sonuç revizyonlarını bilinçli olarak artırır; tekrar için temiz test veritabanı gerekir.

Gerçek inceleme, önceki referans çıkarıcısından gelen özel eşleştirme dosyasıyla tekrarlanabilir:

```sh
node scripts/v200-score-reference.cjs "$PRIVATE_PDF" /tmp/ks-v200-phase2-verify-extract/matched-reference.json /tmp/ks-v200-phase3-private/numeric-samples.json
python3 scripts/v200-score-model.py /tmp/ks-v200-phase3-private/numeric-samples.json test-results/v200-phase3/score-model.json
```

Analiz Python ortamında NumPy ve SciPy ister; uygulamanın çalışma zamanı bağımlılığı değildir. Kişisel kaynaklar ve ilk inceleme metinleri Git/public dışında, 0700 özel `/tmp` dizinlerinde tutuldu. Yeni sayısal çıkarıcı hiçbir kişisel alan dışa aktarmaz. Yerel test sunucuları ve yalnız bu görev için açılan PostgreSQL konteyneri teslim öncesi kapatıldı.
