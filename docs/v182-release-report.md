# KURUMSALSINAV v1.8.2 sürüm raporu

Çalışma: 14–15 Aralık 2026, Europe/Istanbul. Başlangıç v1.8.1. Ana/API/Web paketleri, lockfile ve HTML sürüm etiketi v1.8.2.

**Nihai durum (15 Aralık 2026):** İlk rapordaki 25 başarısız test tek tek incelendi ve giderildi. `npm test`: **506/506 başarılı; başarısız, atlanan, iptal ve todo 0**. API/Web TypeScript ve production build kontrolleri geçti. Sürüm v1.8.2 kaldı. Yerel uygulama/regresyon çalışması tamamlandı; kullanıcı yayın onayı vermedi. Commit, push, deploy, canlı DB bağlantısı/değişikliği ve migration yapılmadı.

## Gerçek kök nedenler ve düzeltmeler

- `evaluationReader` ve yükleme rotası, seçilmiş FMT’yi sistem/kayıtlı alternatifle değiştirebiliyordu. Artık tek FMT seçimi korunur. Her dosya/satır seçilen tek FMT ile ayrı kontrol edilir. Tamamı uyumsuzsa 422 döner. Sağlam kayıtlar varsa kontrollü önizleme hazırlanır; reddedilenler dosya adı, dosya sıra indeksi ve özgün satır numarasıyla gösterilir. Yalnız sağlam kayıtları kaydetmek ayrıca açık onay gerektirir. Öneri değerlendirme başlatmaz. Aynı doğrulanmış Özdebir ailesinin 9/1/2 kayıtları desteklenir.
- Özdebir özel okuyucusu birebir JSON eşitliğine bağlıydı. Kritik kimlik/header konumları, ders kimlikleri, fiziksel cevap alanları ve sabit belirteç birlikte doğrulanıyor. Sıra/etiket eşdeğerliği ve hizalama ipuçları okuyucuyu devre dışı bırakmaz. Yanlış kitapçık/TC konumları kabul edilmez. Özgün FMT’nin tam fiziksel tanımı da etiket/EOL farklılığından bağımsız karşılaştırılır; dosya adı ve cevap başarısı okuyucu seçmez.
- Sözel düzenin Din/Sosyal/İngilizce alanları LGS soru sayısı olan 10 karaktere kısıtlanmıştı. Özgün fiziksel alanlar 20 karakterdir. Yeni düzen 52/72/92/112 başlangıçlarını, 131 toplam genişliği korur; değerlendirilecek soru sayısını seçili anahtar belirler. Sayısal 52/72, 91 karakter; tek oturum 171 karakterdir. Sayısal SOSYAL ve sözel FEN eski kaynak etiketleri doğrulanmış fiziksel Özdebir eşleştirmesinde düzeltilir.
- Yeni yedi gerçek TXT’nin tamamında 26. karakter `8`; özgün FMT bunu sabit `S=D=8` üretir. Yalnız doğrulanmış Özdebir ailesinde 5–8 sınıf sınavı seçildiğinde bu sabit 8 yerine sınav sınıfı kullanılır ve açık uyarı verilir. 1/2/9 hiçbir yayınevinde genel sınıf/oturum kuralına dönüştürülmedi.
- `if (!chain.trim()) chains.delete(lesson)` boş katılımı eksik oturuma çeviriyordu. Fiziksel olarak mevcut boş alan korunur. Gerçekten gelmeyen/okunamayan ders `missingLessons` ile ayrılır; puanı null kalır. Boş net, sıfır puan ve eksik veri aynı kabul edilmez.
- Öğrenci numarasında adın birebir eşitliği, Türkçe karakter/boşluk ve küçük OCR farklılıklarını ayırıyordu. Numara başındaki sıfırlar, Türkçe harfler ve boşluklar normalize edilir; küçük yazım farkı veya optik alanın sonundan kırpılmış aynı ad destekleyici kabul edilir. Ad benzerliği tek başına öğrenci bulmaz. TC doğrulaması iki kontrol basamağını ve doğru pozitif mod hesabını kullanır.
- Geçersiz TC’yi sadece silmek çelişki kanıtını kaybettirebilirdi. Geçersiz değer TC eşleştirme anahtarı olmaz; yalnız korumalı HMAC kanıtı tutulur. Farklı kimlik kanıtları otomatik birleşmez. Ham TC, API yanıtı/log/fixture’a çıkarılmaz.
- FMT’ye/satırdaki ders sırasına bağlı oturum anahtarları ve “en çok işaretlemeyi seç” yaklaşımı çapraz yüklemelerde veri kaybettirebiliyordu. Dersler aynı sınavın kanonik soru/kitapçık düzeninde birleşir. Örtüşen cevaplar karşılaştırılır; çelişkide ilk mevcut veri korunur. Açık kontrollü güncelleme seçeneği önizleme ve kaydetmede aynı kararı taşır; önceki revizyon kalır.
- O8126 karne katsayıları bütün Özdebir 8. sınıflarına uygulanabiliyordu. Dahili profil yalnız O8126 sınav koduna bağlıdır. Kaydedilmiş O8126 adını taşıyan profil de bu kapsamda sınırlandırılır; mevcut özel anahtarlar topluca değiştirilmez.
- Affine puanda API ve Web 500 üstünü döndürebiliyordu. İki hesap aynı 0–500 sınırını kullanır. Katsayısız yeni 5–8 değerlendirmelerine genel 500 tahmini uygulanır; yöntem görünür. Eski katsayısız JSON snapshot’a yeni oturum eklenirken anahtarın anlamsal eşitliği denetlenerek bu geçiş desteklenir; özel katsayılı snapshot farklı profil ile sessizce birleşmez.
- `examView` karşılaştırma verilerini bütün kurumlar için okuyabiliyordu. Yönetici/bayi karşılaştırması yetkili kurum kapsamıyla, kamu/öğrenci çağrısı varsayılan olarak kendi kurumuyla sınırlıdır. Genel sıralama yayınevinin Türkiye geneli sırası diye sunulmaz.
- Oturum birleştirmede tanımsız `institutionId`/`rosterKey` alanlarının nesneye eklenmesi eski snapshot nesne biçimini değiştiriyordu. Bu alanlar yalnız gerçek değerleri varsa atanır. Aynı kanonik cevapların tekrarı ayrı teşhis edilir; uyarı, daha dolu kaydın seçildiğini artık iddia etmez.
- Ana sayfa üst bandında `design-system.css` ve `home-campus.css` eski maviyi yeniden uyguluyordu. Header, hero, buton ve kart geçişleri login’in ortak `--ks-night-*` değişkenleriyle bağlandı. Yerleşim, içerik, yıldız/cam katmanları ve animasyon akışları korundu.

## FMT kütüphanesi ve kaynaklar

MUBA ve 3D yeni eklendi. Hız 26–27, Kurmay ve Dakika sağlanan dosyaları mevcut kaynaklarla SHA-256/byte düzeyinde aynıydı; yeni katalog kaydı oluşturulmadı. Kurmay/Dakika için özgün BLDM uzantılı byte kopyası eklendi; eski `.fmt` dosyaları eski referansları korumak için silinmedi. Farklı sürüm üzerine yazılmadı. 7108/8050 ve üç Özdebir tanımı korundu.

| Görünen ad | Kaynak dosya | TXT fiziksel genişliği | Gerçek TXT durumu |
|---|---|---:|---|
| 7108 – Ortaokul | `7108.fmt` | 171 | Mevcut doğrulanmış okuyucu; bu sürümün test kapsamı aşağıda |
| 8050 – Ortaokul | `8050.fmt` | 171 | Mevcut doğrulanmış okuyucu; bu sürümün test kapsamı aşağıda |
| Kurmay Yayınları – Ortaokul – SEKONIC 1858 | `kurmay-fenomen-1858.bldm` | 180 | Doğrulanmamış; yapısal/sentetik kontrol |
| Hız Yayınları – Ortaokul – SEKONIC 1923 (2026/2027) | `hiz-1923.fmt` | 167 | Doğrulanmamış; yapısal/sentetik kontrol |
| Dakika Yayınları – Ortaokul – LGS SEKONIC | `dakika-karekok.bldm` | 171 | Doğrulanmamış; yapısal/sentetik kontrol |
| Özdebir – Ortaokul – SEKONIC Tek Oturum | `ozdebir-ortaokul-tek-oturum.bldm` | 171 | Mevcut doğrulanmış okuyucu; bu sürümün test kapsamı aşağıda |
| Özdebir – Ortaokul – SEKONIC Sözel | `ozdebir-ortaokul-sozel.fmt` | 131 | Mevcut doğrulanmış okuyucu; bu sürümün test kapsamı aşağıda |
| Özdebir – Ortaokul – SEKONIC Sayısal | `ozdebir-ortaokul-sayisal.fmt` | 91 | Mevcut doğrulanmış okuyucu; bu sürümün test kapsamı aşağıda |
| MUBA Yayınları – Ortaokul – SEKONIC 502 | `muba-502.bldm` | 167 | Doğrulanmamış; yapısal/sentetik kontrol |
| 3D Yayınları – Ortaokul – SEKONIC | `3d-ortaokul.bldm` | 177 | Doğrulanmamış; yapısal/sentetik kontrol |

Bütün 10 format hazır seçimde ve özgün byte indirmesinde bulunur. Yayınevi/kademe/okuyucu/oturum metadata’sı kütüphane görünümünde gösterilir. Doğrulanmamış beş yayınevi formatına doğrulanmış/gerçek TXT ile test edildi etiketi verilmez. Sentetik test başarılı olması bu etiketi değiştirmez.

Dönüştürücü `.fmt`/`.bldm`, UTF-8, Windows-1254, BOM’lu UTF-16, CRLF/LF/CR, S/K, D/Y, X2, seçenek içi boşluklar ve tekrar alanları işler. Eksik Türkçe/ASCII adlar (`isim`, `mat`, `ing`, `meb kodu`, `tc kimlik` vb.) tamamlandı. MUBA’nın boş `header` alanı ders sanılmıyor. Dakika’nın bitişik iki şube hücresi iki karakterlik alanda korunur. Özdebir tekrar SINIF/KITAPCIK alanları yalnız doğrulanmış fiziksel düzenle oturum, sınıf, A/B kitapçığı ve E/K cinsiyet olarak ayrılır. Genel, doğrulanmamış tekrarlar kaynak seçimi ister.

Özgün bytes/base64 korunur; indirmede kaynağın uzantısı ve anlamlı seçenek boşlukları değiştirilmez. TXT işleme sonunda yalnız satır sonları çıkarılır; sabit genişliği tamamlayan anlamlı boşluklar kesilmez. Eksik kaynak adına göre şablon üretilmedi. MUBA kaynağında başlık sütun sayısı ile bazı son fiziksel sütunlar arasında kaynak farkı bulunur; gerçek okuyucu TXT’si olmadığı için koordinat yorumunun cihaz doğrulaması açık kalır.

## Son öğrenci eşleştirme ve çapraz FMT davranışı

1. Yetkili kurum ve akademik yıl önce belirlenir. Farklı kurum kimlikleri birleşmez; FMT adı eşleştirme anahtarı değildir.
2. Geçerli TC’nin korumalı HMAC’i benzersiz eşleşmede kullanılır. İki farklı geçerli TC veya çelişen kimlik kanıtı otomatik birleşmez.
3. Kurum içindeki normalize öğrenci no, destekleyici ad/sınıf/şube ve benzersizlik ile kontrol edilir. Numara boşsa geçerli TC çalışır; TC boşsa numara çalışır.
4. Aynı kurum/yıla ait güvenilir `StudentPortal` kaydı numara–TC bağlantısını sağlar. Böylece TC ile gelen oturum ve sadece numarayla gelen oturum aynı kurumsal kişiye bağlanır. Kimlik ve numara farklı kurumsal kişileri gösterirse manuel inceleme uyarısı çıkar. Başka kurumun numarası/portal kaydı sorgulanmaz.
5. Güvenilir eşleştirmesi olmayan satırlar ayrı kalır; ad benzerliğinden öğrenci kimliği üretilmez. Mevcut sonuç düzenleyicisindeki yeni manuel seçim iki kaydı önizlemeye ekler. TC/sınıf/cevap çelişkisini otomatik çözmez; kayıt yeni revizyona gider, eski kayıt ve hesap erişim bağlantıları korunur.

Özdebir–7108, ters sıra, 8050–7108, Özdebir sözel–sayısal ve tek/parçalı kombinasyonları test edilir. Tam 7108/8050 formundaki boş ders grubu tek başına “oturum yok” kabul edilmez; tamamlayıcı güvenilir kayıt geldiğinde parçalı oturum olduğu belirlenebilir. Aynı TXT/satır tekrarında benzersiz öğrenci sayısı artmaz. Farklı kitapçıkların cevapları A kanonik soru sırasına taşınır. Ders bazındaki boş cevaplar korunur. Çelişkili güncelleme checkbox’ı kapalı gelir; kullanıcı açıkça seçerse önizlenen değişiklik yeni revizyona yazılır.

## Gerçek TXT çalıştırması

`node --import tsx scripts/verify-v182-local.cjs <yerel-İndirilenler-klasörü>` çalıştırıldı. Betik kendi izole test ortamını kurar, DB istemcisi/bağlantısı açmaz; ham öğrenci alanlarını yazdırmaz. İkinci sınavın doğrulanmış cevap/çapraz anahtarı olmadığı için **yapısal prob anahtar** kullanılır. Bu çalışma ikinci sınavın gerçek cevap/puan doğruluğu iddiası değildir.

| Kaynak | Sınıf / oturum | Satır | Genişlik | Reddedilen |
|---|---|---:|---:|---:|
| `fb5syslozdebir.txt` | 5 / numeric | 22 | 91 | 0 |
| `fb6sozozdebir.txt` | 6 / verbal | 75 | 131 | 0 |
| `fb6syslozdebir.txt` | 6 / numeric | 84 | 91 | 0 |
| `fb7sozozdebir.txt` | 7 / verbal | 300 | 131 | 0 |
| `fb7syslozdebir.txt` | 7 / numeric | 289 | 91 | 0 |
| `fb8sozozdebir.txt` | 8 / verbal | 340 | 131 | 0 |
| `fb8syslozdebir.txt` | 8 / numeric | 342 | 91 | 0 |

Toplam yedi gerçek dosyada 1.452 kayıt satırı kontrol edildi. Tümünde oturum belirteci/alan konumu uyumlu. 5. sınıf sözel TXT bulunmadı; varmış gibi test yapılmadı.

| Sınıf | Benzersiz katılımcı / inceleme kaydı | Eksik ders/oturumlu kayıt | Ters sıra / tekrar |
|---|---:|---:|---|
| 5 | 22 | 22 | Sıra bağımsız; tekrar sayıyı artırmadı |
| 6 | 84 | 9 | Sıra bağımsız; tekrar sayıyı artırmadı |
| 7 | 302 | 15 | Sıra bağımsız; tekrar sayıyı artırmadı |
| 8 | 343 | 4 | Sıra bağımsız; tekrar sayıyı artırmadı |

Çelişkili kimlikler katılımcı diye zorla tek kişiye indirilmedi: 7. sınıftaki 2 ve 8. sınıftaki 1 numara/kimlik çelişkisi inceleme için ayrı tutulur. Dolayısıyla bu sayılar manuel inceleme öncesi güvenli sonuç kayıt sayısıdır; kesin fiziksel kişi sayısı iddiası değildir. İkinci sınavdaki eksiklerin hepsinin gerçek devamsızlık olduğu söylenemez; gelmeyen dosya/satır veya kimlik çelişkisi de olabilir.

Gerçek `ÖZDEBİR TEK OPTİK (1).txt`: 171 karakter, 1 kayıt, 1 katılımcı, 0 reddedilen. Mevcut 67 sayfalık PDF’de bu TXT’nin fiziksel cevap zincirine birebir karşılık bulunamadı (**0 doğrudan TXT–karne eşleşmesi**). Bu TXT için orijinal karneyle puan doğrulandı denmiyor. Eski 169 karakterli 5/6 dosyaları yeni 171 düzeni diye kabul edilmez; bu ayrı kaynak varyantı bu sürümde uydurularak eklenmedi.

Kalıcı regresyonda yedi TXT anonimleştirildi: kurum/no/ad değiştirildi; TC’ler geçerli kimlik taşımayan opak harf tokenlarıyla değiştirildi; cevaplar A→C/B→D/C→A/D→B döndürüldü. Fiziksel uzunluklar, cevap boşlukları, kitapçık ve oturum belirteçleri korunur. Gerçek TC eşleştirmesi kalıcı TC fixture’ı yerine çalışma anında üretilen sentetik kimlikle sınanır. Ham TXT/PDF depoya eklenmedi.

## İlk sınav karne kontrolü

Yerel `downloadreport.pdf` bu çalışmada **67 sayfa O8126** içeriyor; önceki raporlardaki 427 sayfalık dosyayla aynı dosya olduğu varsayılmadı. PDF’nin cevap tablosu görsel olarak kontrol edildi; bütün 67 sayfadan yalnız anonim cevap yuvaları, D/Y sayıları ve puan çıkarıldı. Tekrar üretim: `python3 scripts/extract-v182-card-reference.py <PDF> <anonim-json>`.

- 67 karne × 6 ders = **402 ders D/Y/net kontrolü birebir geçti**.
- T/herkese doğru ve çoklu işaretin boş değerlendirilmesi karne profilindeki açık kuralla işlendi.
- O8126 türetilmiş katsayılarla **65/67** puan üç ondalıkta aynı; en büyük mutlak fark **0,000652000000116 puan**. Katsayılar bu farkı gizlemek için yeniden uydurulmadı; resmî evrensel profil iddiası yok.
- Eski 427 anonim O8126 karne regresyonu da hedefli test paketinde geçti; bu eski fixture sonucu yeni gerçek 427 PDF çalıştırması diye raporlanmıyor.
- İkinci sınavın orijinal karneleri yok; ikinci sınav için karne/puan/cevap doğruluğu tamamlandı denmiyor. Yerelde bulunan ikinci sınav Excel’leri yalnız KAZANIM içeriyor; cevap/çapraz sekmesi varmış gibi içe aktarılmadı.

## Puanlama ve raporlar

Genel 500 deneme tahmini: başlangıç 100, aktif soru katsayıları toplamı 400 puana normalize edilir. 5/6/7’de eşit katsayı; 8’de Türkçe/Matematik/Fen 4, diğer dersler 1. Yanlış götürme bölümü seçili sınavın `penalty` değeridir. Tam doğru 500; iptal soruları genel profil paydasından çıkarılır; tüm sorular iptalse puan üretilmez. Sonuç 0–500 sınırındadır. Mevcut özel ağırlık/başlangıç/multiple-mark ayarı genel profille değiştirilmez. Kısmen eksik özel katsayı varsa uyarı/null korunur. Bu hesap **resmî LGS puanı değildir**.

Eksik oturum puanı null; tam, sıfır netli katılım hesaplanabilir. Yeni oturum birleştirildiğinde ders D/Y/B/net, toplam, puan ve görünüm sıralamaları yeniden hesaplanır. Katılım satır sayısı değil sonuçtaki benzersiz, güvenilir eşleştirilmiş kişi sayısıdır. Belirsiz kayıt sayısı ayrıca inceleme gerektirir. Genel karşılaştırma yalnız erişim kapsamındaki sistem verisidir; dış yayınevi sırası üretilmez.

## Nihai kontroller

| Kontrol | Sonuç |
|---|---|
| `npm test` | **506/506 geçti; fail 0, skipped 0, cancelled 0, todo 0** |
| `node --import tsx tests/v182-run.cjs` ile kapsanan v1.8.2 senaryoları | **26 senaryo**; tam pakette de tamamı geçti |
| API `npx tsc -p apps/api/tsconfig.json --noEmit --incremental false` | Geçti |
| Web `npx tsc -p apps/web/tsconfig.json --noEmit --incremental false` | Geçti |
| `npm run build -w @optik/api` | Geçti |
| Yerel API adresiyle `npm run build -w @optik/web` | Geçti; Node.js 22.23.5 |
| `git diff --check` | Geçti |
| `v182-browser.cjs` | 1366/375 px, açık/koyu tema, header/hero/login aynı palet, taşma/yıldız DOM: geçti; pageerror 0 |
| `v181-browser.cjs` | Altı giriş formu, sabit kutu, gökyüzü/çerez, MFA hata dönüşü, mobil/footer, asistan/logo: geçti; pageerror 0 |
| `v182-partial-upload.cjs` | 1366/375 px; dosya/satır görünür, checkbox öncesi save kapalı, açık onaydan önce evaluate isteği 0, onaydan sonra tek FMT/tek save: geçti; pageerror 0 |
| Gerçek yerel TXT betiği | 1.452 ikinci sınav satırı ve 1 tek oturum satırı tekrar kontrol edildi; yukarıdaki gerçek dosya sınırları geçerli |

Testler silinmedi, `skip`/`only` filtresi eklenmedi. İlk paketin 500 senaryosu korundu; 6 yeni senaryo eklendi. `tests/test-environment.ts` test başında yalnız izole `127.0.0.1:1` datasource ve test anahtarı kurar; `npm test` canlı datasource’u devralmaz. API transaction/portal/grant doğrulamaları bellek içi Prisma double’larıyla çalışır; gerçek Aiven testi değildir.

### İlk rapordaki 25 başarısızlığın tek tek incelemesi

Aşağıdaki sıra ilk raporla aynıdır. Bütün satırların nihai sonucu **geçti**. “Beklenti” denilen yerlerde testin yeni sözleşmesi açıkça doğrulanır; sadece beklenen sayı değiştirilip hata gizlenmedi.

| # | İlk başarısız test / dosya | Sınıflandırma, neden ve yapılan düzeltme |
|---:|---|---|
| 1 | 7108 dört satır/iki öğrenci — `optical.test.ts` | **Fixture hatası.** Anonim TC kontrol basamakları geçersizdi; numarası boş oturum eşleşemiyordu. Geçerli sentetik kimlik yalnız bellekte üretilir. İki kişi, karma A/B, D/Y/B ve netin bütün eski sayısal kontrolleri korundu. |
| 2 | 7108 yinelenen/çelişkili oturum — `optical.test.ts` | **Fixture + bilinçli güvenlik sözleşmesi.** TC başka, numara başka kişiyi gösterdiğinde eski test iki kişiye zorla indirmeyi bekliyordu. İki sağlam kayıt ve bir çelişkili kayıt ayrı tutulur; üç benzersiz ID ve manuel inceleme uyarısı açıkça sınanır. |
| 3 | API preview/save — `optical.test.ts` | **Fixture hatasının zincir etkisi.** Aynı runtime sentetik TC düzeltildi. Önizleme writes=0, token zorunluluğu, kayıt ve güvenli snapshot kontrolleri korunarak geçti. |
| 4 | Başka öğrencinin verisi özel karnede görünmez — `reader-portal.test.ts` | **Fixture kaynaklı katılım sayısı hatası; kişisel veri sızıntısı değildi.** İki katılımcı düzeltildi. Ek testler diğer kişinin ad/no/HMAC/cipher/roster/özel iç içe metadata’sını işaretleyip API özel-karne çıktısında bulunmadığını doğrular. Üretilen özel PDF’nin tüm metni de seçili öğrenci ve net içerirken diğer kişi işaretlerini içermiyor. |
| 5 | Kontrol özeti — `optical-workflow.test.ts` | **Fixture hatası.** Geçersiz TC’nin yanlış üçüncü kişi/uyarı üretmesi giderildi; numara tekrarı, sınıf farkı ve çoklu işaret kontrolleri korunuyor. |
| 6 | Soru analizi — `optical-workflow.test.ts` | **Fixture hatası.** Katılımcı sayısı ikiye dönünce dağılım, sınıf ortalaması, kazanım ve H/X kontrolleri özgün sayılarla geçti. |
| 7 | Boş FMT deposu, upload/reopen — `v116-upload.test.ts` | **Eski katalog beklentisi + fixture.** Beş yerine on açık format ID’si ve birinin pasif edilmesinden sonraki dokuz ID birebir sınanıyor. Save/reopen/idempotent tekrar, kaynak şablon ve eski anahtar kontrolleri kaldırılmadı. |
| 8 | Ayrı dosyada TC/no ile birleşme — `result-workflow.test.ts` | **Fixture + değişen tekrar sözleşmesi.** Geçerli runtime TC ile numarasız oturum birleşir. “En dolu seçildi” metni yerine tekrar teşhis sayısındaki kesin artış sınanır; cevaplar aynı kalır. Kimlik çelişkisi/kurum izolasyonu ve özel alanların maskelenmesi korunur. |
| 9 | Kurum raporunda toplama — `result-workflow.test.ts` | **Fixture hatası.** Aynı kişinin iki oturumu TC ile bağlanır; eski revizyon/silinmiş kayıt katılımı artırmaz. Özgün cevap/net ve benzersiz katılımcı beklentisi korundu. |
| 10 | Format aileleri ve sınıf filtresi — `v119.test.ts` | **Fixture hatası.** Runtime sentetik TC ile yanlış ek öğrenci kalktı. Farklı rapor şablonları ve kesin sınıf/şube filtreleri aynen doğrulanır. |
| 11 | Windows-1254 dört kayıt — `v119.test.ts` | **Fixture hatası.** Orijinal 692 byte ve UTF-8’e uygunsuzluk kontrolleri kaldı; decode sonrasında yalnız TC alanı bellekte düzeltilir. Türkçe adlar, dört kaynak satırı, iki kişi ve özgün netler korunur. |
| 12 | Yanlış kayıtlı 7108 konumunda fallback — `v119.test.ts` | **Bilinçli sözleşme.** Otomatik alternatif artık yasak. Eski yanlış kitapçık konumu 422, veri/token yok şeklinde sınanır; başka FMT ile değerlendirme yapılmaz. |
| 13 | Orijinal 7108 FMT + Windows TXT — `v119.test.ts` | **Fixture hatası.** Aynı güvenli runtime TC kullanılır; analiz edilen ve kod tanımındaki bütün öğrenci cevapları birebir eşit kalır. FMT/Windows kaynak byte’ları değiştirilmedi. |
| 14 | Daha dolu çelişkili oturum — `txt-permissive.test.ts` v123 | **Fixture + bilinçli sözleşme.** TC güvenilir olduğunda ad farkı uyarılır; çelişen cevapta ilk bütün oturum/kitapçık korunur. Tekrar satırı, kaynak satırları, ad ve ayrı-oturum modu kontrolleri korundu. |
| 15 | Ayrı yüklemede daha dolu ders — `txt-permissive.test.ts` v123 | **Bilinçli sözleşme.** Varsayılan birleştirme mevcut cevapları ve iki tarafın uyarılarını korur. Açık güncelleme verilince yeni cevap dizisi bütünüyle seçilir; ters sırada da mevcut kayıt korunur. |
| 16 | Katı okumada daha dolu kayıt — `txt-permissive.test.ts` v124 | **Fixture + bilinçli sözleşme.** TC güvenilir hale getirildi. Varsayılan A kitapçığı/ilk cevap korunur; kontrollü update B kitapçığının çaprazını doğru uygular. Ad/şube, boş ad, ilk ad ve ayrı-oturum kontrolleri kaldı. |
| 17 | Mükerrer oturumda daha dolu bütün kayıt — `v125.test.ts` | **Bilinçli sözleşme.** İlk bütün kayıt korunur; varsayılan ve açık güncelleme ayrı ayrı tam cevap dizileriyle sınanır. Farklı satırlardan ders seçme/karıştırma beklenmez. |
| 18 | Yanlış FMT’de yapısal alternatif — `v125.test.ts` | **Bilinçli sözleşme.** Seçili 7108 aynı kalır, matched=0 ve warning=null; otomatik Özdebir seçilmez. Açık doğru seçimde bozuk/kısa/boş satırların ayrıldığı ve sağlam çiftin cevaplarının değişmediği ayrıca sınanır. |
| 19 | Bir bozuk satır 105 karneyi engellemesin — `v125.test.ts` | **Gerçek ürün regresyonu.** Tüm grubun 422 ile durması giderildi. Yanlış FMT tamamıyla reddedilir; açık doğru FMT’de 209 sağlam satır/105 kişi önizlenir, 210. bozuk satır dosyasıyla gösterilir. Ayrı API/UI testleri, onaysız save=0 ve onaylı save=1 koşullarını doğrular. |
| 20 | Üç Özdebir seçim/ad/indirme — `v125.test.ts` | **Bilinçli katalog sözleşmesi.** Ortaokul/SEKONIC içeren üç tam görünen ad beklenir. Üç özgün kaynak byte eşitliği, 131/91 genişlikleri, tek aile önerisi ve karma 105 kişi kontrolleri aynen korunur. |
| 21 | Orijinal BLDM + eski manuel FMT — `v127.test.ts` | **Bilinçli tek-FMT sözleşmesi.** Seçilen eski layout otomatik değiştirilmez. Orijinal BLDM’den doğrulanan layout açıkça kullanılarak 90 cevap, sınıf, önizleme ve kitapçık kontrolü yapılır. |
| 22 | Gerçek kaynaklı anonim TXT/Excel save — `v127.test.ts` | **Eski otomatik düzeltme beklentisi, yanlış ders/puan riski.** Eski manuel şablon önce 422 ile durur; kullanıcı doğru sistem FMT’sini açıkça seçer. 225,26170733333333 puan, net=5, önizleme/token/save ve PDF/Excel kontrolleri korunur; eski şablon değişmeden kalır. |
| 23 | Optimize parser eski motorla eşit — `v136.test.ts` | **Fixture + iki bilinçli mesaj değişikliği.** Kaynak TC’ler bellekte geçerli sentetik yapılır. Eski motorun yalnız iki sabit tekrar mesajı yeni sözleşmeye çevrilir; diğer bütün JSON alanları, cevaplar, teşhisler, uyarı sayısı/sırası ve sonuçlar tam `deepEqual` ile karşılaştırılır. 4.995 kayıt testi de korunur. |
| 24 | İndeksli merge eski motorla eşit — `v136.test.ts` | **Nesne biçimi regresyonu + tekrar mesajı.** Tanımsız kurum/roster alanlarının gereksiz eklenmesi kodda düzeltildi. Sadece açık mesaj sözleşmesi uyarlanır; tam sonuç eşitliği ve indeksli matcher’ın tüm adaylarla karşılaştırılması korunur. |
| 25 | BLDM kaynak alan sırası — `v151.test.ts` | **Bilinçli doğrulanmış FMT sözleşmesi.** SINIF 1 artık literal oturum, SINIF 26 sınıf, KITAPCIK 28 A/B ve 29 gender olarak ayrı sınanır. Doğrulanmış kaynağın gereksiz manuel belirsizlik üretmemesi beklenir. Genel tekrarlı alanların manuel seçimi `v152-fmt.test.ts` içinde değişmeden test edilir. |

### Kontrollü kısmi yükleme ve güvenlik kanıtları

- `reviewOpticalUpload` aynı seçili layout ile her fiziksel satırı doğrular. Seçilen FMT’yi değiştirmez; kitapçık/anahtar nedeniyle parser’ın reddettiği ek satırlar da onay özetine katılır. Sağlam satırlar sıkıştırılarak işlense de öğrenci `sourceLines`, oturum `sourceLine` ve teşhisler dosyadaki/global özgün konumlarına geri taşınır. Aynı adlı iki dosya sıra indeksiyle ayrılır.
- Reddedilenler varken `confirmWarnings=true` tek başına yetmez: `confirmRejectedRecords=true` ve geçerli önizleme tokenı gerekir. Dosya, reddedilen satırın içeriği, sınav, FMT veya sonuç değişirse token geçersiz olur. Test, reddedilen satırı sonradan değiştirmenin 409 verdiğini ve writes sayısının artmadığını da doğrular. Bütün kayıtlar bozuksa onayla dahi sonuç üretilemez.
- Arayüz reddedilen dosya/satır/gerekçeleri gösterir. Onay kutusu kapalı gelir; onay düğmesi kapalıdır. Checkbox işaretlenmeden evaluate isteği gönderilmez. Kaynak seçimleri değişirse önceki onay yeniden kullanılamaz.
- Çelişkili oturumun kontrollü güncellemesi ayrı testte gerçek route/worker/transaction akışından geçirilir: varsayılan yükleme eski sonucu reuse eder; update seçimi eski tokenla 409 alır; yeni önizleme sonrası ikinci revizyon aynı series/supersedes bağlantısıyla oluşur. İlk snapshot tamamen aynı kalır ve öğrenci erişim grant’i yeni revizyona taşınır.
- Geçersiz anonim TC’ler kalıcı geçerli TC’ye dönüştürülmedi. `synthetic-optical-identity.ts` yalnız bellekte geçerli kontrol basamakları üretir. Kaynaklar dosya üzerinde değişmez; alan uzunluğu, EOL, boşluk ve Windows-1254 kaynak byte’ları sınanır. Üretilen test kimliklerinin birbirine çakışmadığı da denetlenir. Üretim kodunun geçersiz/çelişen TC’ye karşı güvenlik koşulları gevşetilmedi.

**Kalan başarısız test: yok.** Canlı Aiven/gerçek kurum hesabı üzerinde entegrasyon ve cPanel/Passenger deploy testi yapılmadı. İkinci sınav cevap/çapraz anahtarı, orijinal karne ve 5. sınıf sözel TXT eksikleri; yeni beş yayınevi formatının gerçek cihaz TXT doğrulaması önceki bölümlerdeki sınırlarıyla açık kalır. Bunlar başarılı gerçek-dosya testi diye raporlanmadı. Kullanıcı yayın onayı vermedi; onay istenmedi ve yayın işlemi yapılmadı.

## Veritabanı, yayın altyapısı ve değişen dosyalar

Şema/Prisma Client/migration değişikliği yok. Yeni alanlar yalnız sonuç JSON metadata’sındadır. Kullanıcı/kurum/sınav/FMT/sonuç silinmedi. Eski sonuç üzerine yerinde yazmak yerine mevcut revizyon zinciri kullanılır; işlem geçmişi ve öğrenci hesap bağları korunur. cPanel, Passenger, Aiven, Node 22 ve quick-publish betikleri değiştirilmedi. Yayına alma kullanıcı onayı olmadan yapılmadı; **bu çalışma otomatik deploy için onaylı değildir**.

İlgisiz başlangıç dosyaları `docs/v149-page-stage.patch` ve `docs/v178-visual-revision.md` korundu.

Değiştirilen/eklenen dosyalar:

- `apps/api/assets/templates/3d-ortaokul.bldm`
- `apps/api/assets/templates/catalog.json`
- `apps/api/assets/templates/dakika-karekok.bldm`
- `apps/api/assets/templates/kurmay-fenomen-1858.bldm`
- `apps/api/assets/templates/muba-502.bldm`
- `apps/api/lib/ozdebir-profile.json`
- `apps/api/lib/score-profile-selection.ts`
- `apps/api/lib/student-number.ts`
- `apps/api/package.json`
- `apps/api/src/cpu-jobs.ts`
- `apps/api/src/cpu-worker.ts`
- `apps/api/src/evaluation-reader.ts`
- `apps/api/src/evaluation-templates.ts`
- `apps/api/src/fmt-analyze.ts`
- `apps/api/src/fmt-authoring.ts`
- `apps/api/src/fmt-display-library.ts`
- `apps/api/src/fmt-inference.ts`
- `apps/api/src/optical-core.ts`
- `apps/api/src/optical-readers.ts`
- `apps/api/src/optical-review.ts`
- `apps/api/src/optical-routes.ts`
- `apps/api/src/optical-student-matching.ts`
- `apps/api/src/optical-upload-validation.ts`
- `apps/api/src/ozdebir-layout.ts`
- `apps/api/src/result-data.ts`
- `apps/api/src/result-edit-core.ts`
- `apps/api/src/result-edit.ts`
- `apps/api/src/result-identity.ts`
- `apps/api/src/result-routes.ts`
- `apps/api/src/scoring-profile.ts`
- `apps/api/src/verified-fmt.ts`
- `apps/web/app/design-system.css`
- `apps/web/app/home-campus.css`
- `apps/web/app/panel/exam-results.tsx`
- `apps/web/app/panel/help-controls.json`
- `apps/web/app/panel/optical-evaluation.tsx`
- `apps/web/app/panel/result-editor.tsx`
- `apps/web/app/v178.css`
- `apps/web/app/v181.css`
- `apps/web/lib/evaluation.ts`
- `apps/web/package.json`
- `docs/v139-help-inventory.json`
- `docs/v182-release-report.md`
- `index.html`
- `package-lock.json`
- `package.json`
- `scripts/extract-v182-card-reference.py`
- `scripts/verify-v182-local.cjs`
- `tests/e2e/v182-browser.cjs`
- `tests/e2e/v182-partial-upload.cjs`
- `tests/fixtures/v182/first-exam-cards-anonymous.json`
- `tests/fixtures/v182/grade-5-numeric.txt`
- `tests/fixtures/v182/grade-6-numeric.txt`
- `tests/fixtures/v182/grade-6-verbal.txt`
- `tests/fixtures/v182/grade-7-numeric.txt`
- `tests/fixtures/v182/grade-7-verbal.txt`
- `tests/fixtures/v182/grade-8-numeric.txt`
- `tests/fixtures/v182/grade-8-verbal.txt`
- `tests/fixtures/v182/manifest.json`
- `tests/fmt-library-files.test.ts`
- `tests/optical-workflow.test.ts`
- `tests/optical.test.ts`
- `tests/ozdebir.test.ts`
- `tests/reader-portal.test.ts`
- `tests/result-workflow.test.ts`
- `tests/run.ts`
- `tests/synthetic-optical-identity.ts`
- `tests/test-environment.ts`
- `tests/txt-permissive.test.ts`
- `tests/v116-upload.test.ts`
- `tests/v119.test.ts`
- `tests/v125.test.ts`
- `tests/v126.test.ts`
- `tests/v127.test.ts`
- `tests/v136.test.ts`
- `tests/v151.test.ts`
- `tests/v182-run.cjs`
- `tests/v182.test.ts`
