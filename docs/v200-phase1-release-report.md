# KurumsalSınav v2.0.0 — Aşama 1 çalışma raporu

Güncelleme: lise sınav tarihi artık isteğe bağlıdır; en güncel davranış, ek migration ve 640 test sonucu için [isteğe bağlı tarih raporu](v200-optional-exam-date-report.md). Aşağıdaki 639 test/50 migration değerleri ilk aşama kabul kaydıdır.

17 Aralık 2026. Temel: temiz v1.9.1 çalışma ağacı. Bu teslim lise/YKS **cevap anahtarı** oluşturma, düzenleme, Excel içe/dışa aktarma, taslak ve yayın altyapısıdır. YKS değerlendirme motoru değildir.

Commit, push, deploy, hosting veya canlı veritabanı işlemi yapılmadı. Gerçek Okulizyon dosyaları sağlanmadığından okunmadı ve dönüştürülmedi. Bağımlılık eklenmedi. Paket sürümleri, lock dosyasındaki yalnız proje sürümleri ve statik giriş sürüm etiketi 2.0.0 ile eşitlendi.

## Yönetim ve veri ayrımı

Sol menüde **LGS / Ortaokul** ve **YKS / Lise** kategorileri vardır. Eski değerlendirme, sonuç, yeniden değerlendirme ve sınav yönetimi yönlendirmeleri korunur. Yeni bölüm yalnız süper yöneticiye açıktır. Lise tarafında geliştirilmemiş değerlendirme düğmesi yoktur. Açık lise detayında mevcut ortaokul PDF ve değerlendirme tanıtımı gösterilmez; Excel indirme sunulur.

`PublishedAnswerKey.educationLevel` ayrımı API ve veritabanında uygulanır. Eski yönetim listesi ve değerlendirme kataloğu `MIDDLE`, yeni yönetim `HIGH` kapsamındadır. Eski cevap anahtarı kimliğiyle yeni API'de düzenleme, yeni lise kimliğiyle eski API'de düzenleme/silme reddedilir. Eski oluşturma ve metadata girişleri 1–8 aralığındadır. Yeni lise kayıtları için `OpticalKey` üretilmez; veritabanı tetikleyicisi lise yayınına optik anahtar bağlanmasını da reddeder.

Sınav türü `LISE_GENEL / TYT / AYT / YDT`, hedef sınıflar ise ayrı bir dizidir: 9, 10, 11, 12 ve mezun. Mezun dizide 13, Excel'de `Mezun` olarak temsil edilir. Tek sınıf zorunluluğu yoktur. Örneğin yalnız 11. sınıfa veya 11,12,Mezun grubuna yönelik TYT kaydedilebilir.

Eski `grade` sütunu ve tüketicilerinin sayı tipi korunur. **Yeni HIGH kayıtlarında bu sütun 0 ayıracıdır; gerçek sınıf değildir.** Gerçek hedefler yalnız `gradeLevels` içindedir. Veritabanı kısıtı HIGH için `grade=0` ve `showInEvaluation=false` şartını uygular. Açık sayfa, kapak, öneri, başlık, Open Graph ve sitemap bağlantıları yeni alanları kullanır. Eski ortaokul URL üretimi değişmez. Mevcut kayıtlardan sınıf/kademe tahmini yapılmadı; eski kayıtların sınıfları dönüştürülmedi.

## Dersler, sorular ve kitapçıklar

TYT: Türkçe 40; Sosyal Bilimler 20; Temel Matematik 40; Fen Bilimleri 20. Sosyalde tarih/coğrafya/felsefe/din 5'er; fende fizik/kimya/biyoloji 7/7/6. İsteğe bağlı 5 alternatif felsefe satırı saklanır; aktif kapasite **120** kalır.

AYT: Edebiyat-Sosyal Bilimler 1 için 24/10/6; Sosyal Bilimler 2 için 11/11/12/6; Matematik 40; Fen Bilimleri 14/13/13. İsteğe bağlı 6 alternatif felsefe satırı aktif toplamı artırmaz; kapasite **160** kalır. Bu bir anahtar bütünlüğü kontrolüdür; öğrencinin bütün testleri çözmesini isteyen bir işlem eklenmedi.

YDT 80 sorudur; İngilizce, Almanca, Fransızca, Arapça, Rusça desteklenir. Genel lise türünde ders/test adları ve soru sayıları serbesttir. Aynı adlı dersler sınav/tür/test bağlamında saklanır; ortak LGS ders normalizasyonuna gönderilmez. Matematik/geometri ve felsefe grubu alt ayrımları `Alt Ders` alanındadır; 30/10 dağılımı dayatılmaz. Standart sınavlarda ana ders toplamları doğrulanır.

Her satır bağımsız kitapçık sorusudur. A–Z kitapçıkları, A–E cevapları, X iptal, H/T herkese doğru desteklenir; T saklamada H olur. Konu ve kazanım alanları isteğe bağlıdır. Ders soru numarası ve test içindeki genel soru sırası ayrıdır. A ve B'nin cevapları, alt dersleri, konuları ve kazanımları kopyalanmaz/eşleştirilmez. Kitapçıkların test/ana ders kapasiteleri karşılaştırılır; her birinde eksik/yinelenen numara reddedilir. Cevap tahmini, optik eşleştirme veya katsayı üretimi yapılmaz.

## Excel teslimi

Kesin klasör: **`/home/burak/Masaüstü/kurumsal sinav/apps/web/public/templates/v200/`**.

Bu klasörde `9`, `10`, `11`, `12`, `TYT`, `AYT`, `YDT` için yedi `*-bos.xlsx` ve yedi `*-sentetik.xlsx`, toplam **14 Excel** bulunur. Yönetim ekranından da indirilir. Ayrıntılı [doldurma kılavuzu](../apps/web/public/templates/v200/README.md) aynı klasördedir; her dosyada `Kılavuz` sekmesi de vardır. Bütün örnek cevaplar, yayınevi ve kazanımlar sentetiktir. Boş şablonlardaki dağılım satırları cevap içermez; doldurulmadan kabul edilmez. Genel lise dağılımları yalnız örnektir.

`Sorular` sayfası, ilk satırdan başlayan **tam 17 sütun** kullanır:

| Sütun | Başlık | İçerik |
| --- | --- | --- |
| A | Yayınevi | Tam ad; tüm satırlarda aynı |
| B | Sınav Adı | Tam ad; tüm satırlarda aynı |
| C | Sınav Türü | LISE_GENEL, TYT, AYT, YDT |
| D | Sınıf Seviyeleri | Virgüllü liste; ör. 11,12,Mezun |
| E | Sınav Tarihi | İsteğe bağlı; biliniyorsa metin YYYY-MM-DD, bilinmiyorsa boş |
| F | Dil | Yalnız YDT için zorunlu; diğerlerinde boş |
| G | Test | Standart test adı veya genel lisede serbest |
| H | Ders | Standart ana ders veya genel lisede serbest |
| I | Alt Ders | İsteğe bağlı yayınevi alt ayrımı |
| J | Kitapçık | A–Z tek büyük harf |
| K | Ders Soru No | Kitapçık/test/ders içinde 1'den başlayan sıra |
| L | Test Soru No | Kitapçık/test içinde 1'den başlayan genel sıra |
| M | Doğru Cevap | A–E, X, H, T; boş kabul edilmez |
| N | Konu | İsteğe bağlı |
| O | Kazanım Kodu | İsteğe bağlı |
| P | Kazanım Metni | İsteğe bağlı |
| Q | Alternatif Felsefe | EVET / HAYIR; boş HAYIR |

Test/ana derslerin kesin yazımları README'de verilmiştir. Alternatif felsefenin kendi ders numarası vardır; test numarası diğer sorularla çakışmaz. Bir dosya tek sınav taşır. Yalnız `Sorular` ve isteğe bağlı `Kılavuz` sekmeleri kabul edilir; formüller reddedilir. Sınırlar dosyada 5 MiB, anahtarda 6.000 satır ve test soru numarasında 300'dür. Üretilen dosyalarda sabit başlık/sütunlar, cevap açılır listeleri ve doldurma kılavuzu vardır. 14 dosyanın kaydedilmiş stil/formül kontrolleri geçti; şablonların render görüntüleri görsel olarak incelendi. Microsoft Excel masaüstünde açıp kaydetme kabulü yapılmadı.

Mevcut ortaokul şablonunun dokuz temel sütunu ve mevcut parser değiştirilmedi. Lise şablonu ayrı sürümlü akıştır: bağımsız A/B cevap ve kazanımlarını eski tek satırlı eşleştirme biçimine zorlamamak için kitapçık başına satır kullanır. Mevcut Excel okuma kütüphanesi ve dosya güvenliği kontrolleri kullanılır.

## Tekli/toplu yükleme ve güvenlik

Dosyalar aynı çoklu seçim alanından tekli veya toplu yüklenir. Önizleme API'si hiçbir sınav kaydetmez. Başlık, metadata tutarlılığı, soru/cevap, kitapçık sırası ve kapasite kontrolleri dosya bazında yapılır. Hata ve nedenleri kendi satırındadır. Yayınevi tam ad üzerinden tek ve kesin eşleşirse seçilir; benzer ad, dosya adı veya en yakın aday kullanılmaz. Belirsiz eşleşme bekler. Farklı yayınevinin elle seçilmesi ayrıca eşleştirme onayı ister.

Kullanıcı önizlemede metadata ve her soru alanını düzenleyebilir; kaydetmeden önce son yayın/kayıt onayı gerekir. Varsayılan taslaktır. Var olan kayıt açıldığında üzerine yazma onayı ve `expectedUpdatedAt` denetimi gerekir. Tarihi geçmiş düzenleme 409 alır. Aynı içerik tekrar yüklenirse digest ile atlanır; tekrar yükleme yayın durumunu değiştirmez. Yayın değişikliği mevcut kayıt açılarak yapılır.

Benzer adlar birleştirilmez. Tam sınav adı, yayınevi, tür, sıralanmış hedef sınıflar, sınav tarihi ve dil kayıt kimliğidir. Aynı kimlik/farklı içerik, mevcut kayıt açılmadan kaydedilmez. Advisory lock ve benzersiz içerik indeksi aynı anda gönderilen kopyaları da sınırlar. İstemci tek işlem kilidi kullanır. Ağ yanıtı kaybolursa aynı içerikle yeniden deneme ikinci kayıt oluşturmaz. Kayıt/silme süper yönetici yetkisi ve mevcut oturum doğrulamasından geçer; silme ayrıca güncellik ve bağlı kayıt denetimi kullanır.

Yükleme/önizleme ve kayıt sırayla yürür. Gösterilen ilerleme sunucunun yanıtladığı dosya sayısıdır; yapay zaman veya sunucu işi yüzdesi yoktur. Başarılı, hatalı, bekleyen ve atlanan durumlar ayrıdır. Tüm batch tek bir atomik işlem değildir; her dosya ayrı transaction ile kaydedilir.

## Açık katalog ve arama

Mevcut cevap anahtarları ekranında kademe, sınav türü ve sınıf/mezun filtreleri vardır. Sorgular hem API filtrelerinde hem SQL aramasında uygulanır. Ana sayfa araması ve önerileri sınav türünü ve hedef sınıf listesini de tarar. Taslaklar, gelecek yayın tarihleri ve pasif yayınevi kayıtları açık liste/arama/önerilere girmez. Lise Excel indirmesi aynı yayın/yayınevi koşulunu sunucuda yeniden kontrol eder.

Yeni yönetim mutasyonları mevcut açık içerik önbelleğini geçersiz kılar. Yayından kaldırma sonrasında detay, liste ve önerilerin kapanması gerçek HTTP ile doğrulandı. Yayınevi sayfaları ve mevcut ortaokul adresleri korunur. Yeni lise URL'leri `lise-<tür>` öneki kullanır; kimlik aynı detay API'sine gider. Filtreli katalog metadata'sının noindex/canonical davranışı yeni filtreleri de kapsar.

## Migration

Dosya: [20261217010000_v200_high_school_keys/migration.sql](../apps/api/prisma/migrations/20261217010000_v200_high_school_keys/migration.sql).

Migration gereklidir: tek `grade` ve optik değerlendirmeye bağlı eski soru yapısı, bağımsız tür/çoklu hedef sınıf/bağımsız kitapçık verisini güvenle ayıramıyordu. `PublishedAnswerKey` tablosuna `educationLevel`, `examType`, `gradeLevels`, `language`, `highSchoolQuestions`, `highSchoolDigest` eklenir. İki indeks, kademe bütünlüğü CHECK'i ve lise yayınına optik anahtar bağlanmasını reddeden tetikleyici oluşturulur. Mevcut satırlara yalnız yeni sütunların varsayılanları gelir; eski sınıf, cevap, sonuç ve ilişki alanlarına UPDATE/DELETE uygulanmaz.

Yalnız bu iş için oluşturulan, localhost **55490** üzerindeki `ks-v200-phase1-db` Docker konteynerinde test edildi. Başlangıçta boş `ks_v200` veritabanına önce eski 49 migration uygulandı, anonim ortaokul/yayınevi/optik örnekleri eklendi, ardından yeni migration uygulandı. Eski 49 checksum aynı, toplam migration 50; **80 tablonun kayıt sayıları**, eski yayın alanları ve optik JSON verisi aynı kaldı. Canlı veritabanına bağlanılmadı. Mevcut veri üstünde kademe tahmini veya dönüştürme yapılmadı. Kabul sonunda görev konteyneri ve yerel API/Web test süreçleri durduruldu; geçici PostgreSQL verisi silindi, rapor ve kanıtlar korundu.

Bu kod mevcut şemaya karşı migration olmadan çalıştırılmamalıdır. Teslim migration hazırlığıdır; canlıya uygulanması bu çalışmanın parçası değildir.

## Test sonuçları ve performans

- **Node: 639/639 geçti**, fail/skip/cancel/todo 0. Eski 633 test ve altı yeni v200 testi aynı pakette çalıştı. İlk koşuda yeni kademe filtresi nedeniyle eski bir katalog testinin beklediği sorgu güncellendi; başarısız koşu kabul sayılmadı.
- API production build ve ayrı TypeScript kontrolü geçti. Web production build, build sonrası ayrı TypeScript kontrolü geçti. Son Web build'inde mevcut `styles.css` 1012. satırdaki `start` için autoprefixer uyumluluk uyarısı var; build hatası değildir. Tam ESLint taraması yapıldığı iddia edilmez.
- Gerçek HTTP/PostgreSQL kabulü: eski ortaokul Excel önizlemesinde E, iptal ve A/B eşleştirmesi; yeni dosyalarda tam doğrulama; formül reddi; yetkisiz erişim; iki yönlü kademe sınırı; eşzamanlı kopya; onaysız/eski sürümlü düzenleme; kontrollü silme; yayın ve arama güvenliği geçti.
- **102 dosyalık API/DB batch:** 96 başarılı, 3 hatalı, 2 kopya atlandı, 1 belirsiz yayınevi bekledi. Üç hata bozuk Excel, boş cevap ve aynı kimlikte farklı içeriktir. Son koşu **11.125 ms**, dosya p95 **178 ms**. Bu sentetik yerel koşunun süresidir; eşzamanlı build/test yükü vardı. İlk geliştirme koşusu yaklaşık 7,2 sn idi; ikisi saha performansı değildir.
- Aynı API koşusunda başlangıç Node heap'i 70.910.120 bayt, örneklenen en yüksek heap 183.692.840 bayttır. Sürekli profiler, GC sonrası sızıntı veya tarayıcı heap ölçümü değildir.
- **Production Chrome:** 1366×900 ve 390×900, açık/koyu tema. Kademe/tür/mezun filtreleri, doğru başlık, açık detay ve indirme, ana sayfa TYT önerisi, yönetim ekranı ve yatay taşma kontrolleri geçti. Sayfa JavaScript hatası 0.
- **102 dosyalık gerçek tarayıcı akışı:** önizlemede kayıt sayısı değişmedi; 99 yeni kayıt, 1 kopya atlama, 1 bozuk dosya ve 1 belirsiz yayınevi ayrıldı. Çift tıklama ikinci gönderim üretmedi. Bu akış **23.550 ms** sürdü. Son production düzeltmeleriyle aynı 102 dosya yeniden seçildi: **0 yeni kayıt, 100 atlama, 1 hata, 1 bekleyen**, **23.588 ms**. Kayıt sayısı sabit kaldı.
- Son mobil kabulde elle yeni genel lise sınavı oluşturma, E cevabı ve konu/kazanım kaydı; mevcut kaydı açık üzerine yazma onayıyla düzenleyip kazanımı yeniden kaydetme geçti. Soru tablosu mobilde kendi içinde kayar. `final.json` bu kabulü içerir.
- 14 teslim dosyasının yeniden okunması, yedi sentetik dosyanın kabulü ve yedi boş dosyanın cevapsız kaydedilememesi kontrol edildi. Beş YDT dili, 11. sınıf TYT/çoklu sınıf, bağımsız kitapçık kazanımları, ek kitapçık harfi, alternatif kapasite ve alt dersler Node testinde vardır.
- Public statik dosya izin kontrolü ve `git diff --check` geçti. LoginSky, SharedSky, BrandMark, v180/v181/v189 CSS, mevcut sayaç, optik çekirdek/rotalar ve eski Excel parser kaynakları HEAD ile byte düzeyinde aynı: [kaynak kontrolü](../test-results/v200/protected-sources.json).

Son production rota çıktısı: ana sayfa 22,4 kB / First Load 130 kB; panel 41,2 kB / First Load 154 kB; paylaşılan First Load 105 kB. Yeni yönetim bileşeni dinamik yüklenir. Paket küçülmesi veya genel hızlanma iddiası yoktur.

## Kanıtlar

Git dışında `test-results/v200/` altında Node, build/TypeScript ve HTTP kayıtları; `migration.json`, `http.json`, `bulk-102.json`, `browser.json`, `browser-repeat.json`, `workbook-checks.log` ve korunan kaynak özeti vardır. **Sekiz** kritik ekran görüntüsü tutulmuştur; yeni video üretilmedi:

- [Masaüstü açık katalog](../test-results/v200/catalog-1366-light.png), [koyu katalog](../test-results/v200/catalog-1366-dark.png).
- [Mobil açık katalog](../test-results/v200/catalog-390-light.png), [koyu katalog](../test-results/v200/catalog-390-dark.png).
- [Masaüstü lise yönetimi](../test-results/v200/admin-1366-light.png), [mobil lise yönetimi](../test-results/v200/admin-390-dark.png).
- [Soru/metadata editörü](../test-results/v200/editor-desktop.png), [102 dosya tekrar yükleme](../test-results/v200/bulk-102-desktop.png).

## Değişen dosyalar

Tam dosya listesi [v200-phase1-changed-files.txt](v200-phase1-changed-files.txt) içindedir. Ana gruplar:

- Veri/domain: `apps/api/prisma/schema.prisma`, yeni migration, `apps/api/lib/high-school-key.ts`.
- API: yeni `high-school-routes.ts`; `server.ts`, `catalog-search.ts`, `optical-catalog.ts`, `publisher-pages.ts`, `public-response-cache.ts`; eski girişlerin sınıf sınırı için `exam-authoring.ts` ve `exam-metadata.ts`; navigasyon kaydı için `member-activity.ts`.
- Yönetim: yeni `apps/web/app/panel/high-school-keys.tsx`; `panel/page.tsx`, `bulk-answer-keys.tsx`, `exam-metadata-editor.tsx`, `lib/panel-navigation.ts`; yalnız yeni editörün taşmasını sınırlayan `styles.css` kuralları.
- Açık sayfalar: `cevap-anahtarlari/page.tsx`, `library.tsx`, `search.tsx`, `[slug]/page.tsx`, `[slug]/opengraph-image.tsx`; `yayinevleri/[slug]/page.tsx`, `app/page.tsx`, `exam-cover.tsx`, `search-suggestions.tsx`, `lib/answer-key.ts`.
- Şablonlar: `apps/web/public/templates/v200/` içindeki 14 Excel ve README; yeniden üretim için `scripts/v200-template-data.ts`, `scripts/v200-template-workbooks.mjs`.
- Testler: `tests/v200.test.ts`, `tests/fixtures/v200-high-school.ts`, `tests/e2e/v200-{env,migration,http,serve,browser,final}.cjs`; `tests/run.ts` ve kademe beklentisi güncellenen `tests/v116-upload.test.ts`.
- Sürüm/teslim: kök/API/Web `package.json`, `package-lock.json`, `index.html`, bu rapor ve değişen dosya listesi.

## Kabul sınırı ve sonraki aşama

Gerçek 102 Okulizyon dosyasının dönüşümü/karşılaştırması yapılmadı. Kaynaklar geldiğinde her dosyanın ders adı, kitapçık, iptal ve kazanım sırası bu şablona açıkça dönüştürülmelidir. Native Okulizyon lise dosyasını yeni parser'ın kendiliğinden tanıyacağı iddia edilmez. Eski ortaokul Okulizyon parser'ı korunur.

Yeni lise indirmesi Excel'dir; ayrı lise PDF çıktısı eklenmedi. Büyük katalogda yönetim listesi tüm lise anahtarlarını yükler; 102 dosya sınandı, binlerce sınav için sayfalama/ayrı detay yükleme ve profil ölçümü sonraki çalışmadır. Arama normalize metin taramasını kullanmaya devam eder; yeni trigram/GIN arama indeksi, EXPLAIN/ANALYZE veya canlı performans ölçümü yapılmadı.

Gerçek telefon, ekran klavyesi, Firefox/Safari, düşük donanım ve gerçek kurum hesabıyla uçtan uca kabul yapılmadı. Her mevcut kurum sayfası tekrar gezilmedi; LGS regresyonları mevcut Node paketi, eski Excel HTTP kabulü ve korunan kaynak karşılaştırmasına dayanır. Saha CLS/INP/FPS veya bellek sızıntısı kabulü yoktur.

YKS puan/katsayı, SAY/EA/SÖZ/DİL, OBP/yerleştirme, YKS optik motoru, 129 formatı, YKS karnesi, logout/login değişikliği ve yeni animasyon bu teslimde yoktur. Mevcut sonuç/puan/net/FMT/öğrenci eşleştirme motorları değiştirilmedi. Görsel kullanıcı incelemesi bu testlerin yerine geçmez.

## Yeniden çalıştırma

`npm test`; `npm run build -w @optik/api`; `NEXT_PUBLIC_API_URL=http://127.0.0.1:4186 npm run build -w @optik/web`; build sonrasında `npx tsc -p apps/api/tsconfig.json --noEmit` ve `npx tsc -p apps/web/tsconfig.json --noEmit --incremental false`.

Boş görev konteynerini yeniden oluşturma: `docker run --name ks-v200-phase1-db --rm -d -p 127.0.0.1:55490:5432 -e POSTGRES_USER=ks_v200 -e POSTGRES_PASSWORD=isolated-v200-only -e POSTGRES_DB=ks_v200 postgres:16-alpine`. Bu kimlik bilgileri yalnız geçici yerel test içindir.

İzole test için yalnız `tests/e2e/v200-env.cjs` içindeki sabit localhost:55490/ks_v200 adresi kullanılır. Migration testi **boş** görev veritabanı ister: `node tests/e2e/v200-migration.cjs`. Ardından `node --import tsx tests/e2e/v200-http.cjs`. Bu scriptler canlıya yönlendirilemez. Üretim şeması veya mevcut gerçek veritabanı bu test için silinmemelidir.

Derlenmiş izole API için `node tests/e2e/v200-serve.cjs`; production Web 3186'da açıkken `node tests/e2e/v200-browser.cjs`, aynı batch'i yeniden sınamak için `node tests/e2e/v200-browser.cjs --repeat`, teslim dosyası/mobil elle giriş için `node tests/e2e/v200-final.cjs`. Yerel socket ve Chrome çalıştırma izni gerekir. Tarayıcı oturumu yalnız izole HTTP testinin `/tmp` altında ürettiği sentetik test oturumudur.

Şablon üreticisi uygulama bağımlılığı değildir; dış artifact runtime'ını `ARTIFACT_RUNTIME_ENTRY` üzerinden kullanır. Önce `node --import tsx scripts/v200-template-data.ts > /tmp/v200-template-data.json`, sonra runtime sağlanarak `node scripts/v200-template-workbooks.mjs` çalıştırılır. Sonrasında kaydedilmiş stil/formül kontrolleri yeniden uygulanmalıdır. Örneklerin uygulama içinden Excel dışa aktarımı mevcut SheetJS bağımlılığını kullanır.
