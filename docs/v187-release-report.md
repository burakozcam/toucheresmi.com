# KURUMSALSINAV v1.8.7 çalışma ve kabul raporu

16 Aralık 2026 · Europe/Istanbul. Başlangıç temiz v1.8.6. Manifestler v1.8.7 olarak birlikte güncellendi. **Bu çalışma, 29 maddenin tamamlanmış sürüm teslimi değildir; yayın adayı eksiktir.** Özellikle 22. madde uygulanmadı; 19, 20, 23, 25, 26, 27 ve 29. maddelerin aşağıda açıklanan kabul/geliştirme eksikleri vardır. Yayın önerilmez.

Canlı veritabanı okunmadı/değiştirilmedi. Migration, commit, push, deploy, yeni bağımlılık, harici servis veya depolama değişimi yapılmadı. Öğrenci eşleştirme, puan formülü, FMT fiziksel alanları, Passenger ve yayın betikleri korunur. Testlerde yalnız sentetik hesaplar kullanıldı.

## 29 maddelik kapsam tablosu

Dosyalar `apps/web/app/` ve aksi belirtilmedikçe `panel/` altındadır. **Kısmen** olan satırlar tamamlanmış özellik olarak kabul edilmemelidir.

| No | Değişiklik / dosyalar | Doğrulama | Durum / kalan |
|---|---|---|---|
| 1 | `student-workspace.tsx`, `student-assistant-question-picker.tsx`, `v187.css`; API `student-assistant.ts`, `student-assistant-questions.ts`, `student-welcome.ts`. Temaya göre açık mesaj rengi; mevcut tek kaydırma korunur. Öneriler erişilebilir farklı sınav sayısına bağlıdır. Aynı sorunun kendisi yeniden önerilmez. | Yeni öneri testi; asistan uzun giriş/yanıt/yazım/eski isteği iptal matrisi | Kısmen: farklı anlama yakın önerilerin sohbet boyunca tamamen tekrarlanmaması için anlamsal geçmiş filtresi yok. 12 soru ve mevcut motor korunur. |
| 2 | API `home-statistics-routes.ts`, `home-statistics.tsx`. HTTP `no-store`; görünmez kartlar istemcide de filtrelenir. Taslak/yayın ayrımı korunur. | Dosya mağazasında yayın/taslak ve route başlığı testi; sekiz public koşulda kapalı bölüm DOM dışında | Tamamlandı. Açık duran bir sayfaya canlı ayar yayını için periyodik sorgu eklenmedi; yeni sayfa isteği/yenileme günceldir. |
| 3 | `v187.css`: küçük kart dolguları, lacivert/mavi uyumlu yazı, tema değişkenleri. Gerçek sayılar ve animasyon tercihi korunur. | DOM gizlilik testi; public ekran görüntüleri | Kısmen: bütün etkin kart kombinasyonları için ayrı ekran kabulü yok. |
| 4 | `v187.css`: menüye sabit yerleşim yüksekliği; küçülme genişlik/köşe üzerinden, mevcut histerezis korunur. İlk konumda açık yazı, kapsülde tema rengi. | Public matriste hero üst konumu/yüksekliği kaydırmadan önce/sonra aynı | Tamamlandı; cihaz GPU performansı ölçülmedi. |
| 5 | `promo-illustration.tsx`, `v187.css`: kırmızı PDF belgeleri, 1–2/3–4 sayfa bölümü, birleşik belge, döndürme/görsel işlemleri | SVG geometri matrisi; görseller | Kısmen: işlem sırasının öznel anlaşılabilirlik kabulü yapılmadı; hareketler hafif CSS sahneleridir. |
| 6 | Aynı bileşende kurum yönetim ekranı, sınıf/şube, sınav, sonuç, analiz ve PDF/Excel | SVG geometri matrisi | Tamamlandı; temsili illüstrasyon, gerçek yönetim ekranı yerine kullanılmaz. |
| 7 | Aynı bileşende hareketli kilit mandalı ve yetki alanındaki iki belge; giriş kilidi değiştirilmedi | SVG geometri; kaynak koruma karşılaştırması | Tamamlandı; yeni şifreleme/sertifika iddiası yok. |
| 8 | Aynı bileşende anonim sonuç, soru, eksik konu ve üç adımlı çalışma önerisi | SVG geometri matrisi | Tamamlandı; sentetik içerik. |
| 9 | Aynı bileşende TXT, FMT, sınav/anahtar seçimi ve sonuç ekranı; fiziksel tarayıcı ışığı kaldırıldı | SVG geometri matrisi | Tamamlandı. |
| 10 | `hero-countdown.tsx`, `countdown-management.tsx`; API `countdown-settings.ts`. Kapalı/geçersiz sayaç null; manuel tarih için kaynak şartı yok. Kaynak notu kaydı engellemez; yalnız HTTP(S) kaynak tıklanabilir. Resmî işareti ayrı ve MEB HTTPS denetimli. | Mağazadan yeniden okuma, kaynaksız tarih, geçersiz tarih, resmî kaynak ve boş DOM testleri; tarayıcı sayaç/sekme kabulü | Tamamlandı. Gerçek MEB tarihi araştırılmadı/varsayılmadı; otomatik resmî tarih iddiası yok. |
| 11 | `shared-sky.tsx`: mevcut sayfa hedef rota hazır olana kadar görünür; yapay 220 ms boşaltma kaldırıldı. `page.tsx`: sözlük açıklaması/düğmesi. `v187.css`: yardım maskotuna yüksek özgüllükte fixed köşe kuralı | Public geri/ileri, doğrudan login ve DOM/Animation kimliği; kaynak parametre matrisi | Kısmen: bütün MFA/401/yavaş ağ geçişlerinde kare kare içerik ölçümü yok; maskotun bütün sabit katmanlarla fiziksel cihaz kabulü yok. |
| 12 | `support-workspace.tsx`; API `support.ts`: numara, tarih, durum, oluşturan, son mesaj yazarı, konu/kategori, son işlem tablosu. Sunucuda arama/sıralama/sayfa; son yazar tek ilişkili sorguda | Route kapsam/sayfalama/rol testi; ek panel tarayıcı kabulü | Kısmen: modelde öncelik, departman ataması, görevli ve dahili not yok; çalışıyormuş gibi eklenmedi. |
| 13 | `v187.css`: masaüstünde 88svh hedefi, menü yüksekliği ayrılmış; mobil otomatik içerik yüksekliği. K ve yıldızlar aynı | 1920×1080, 1366×768, 768/375 ekran görüntüleri, kaydırma geometrisi | Tamamlandı; içerik sığması için minimum gerçek yükseklik aşılabilir. |
| 14 | `login-visual.tsx`, `v187.css`: yalnız etkin rol görseli mount edilir; 180 ms kayma korunur | Ek rol/MFA tarayıcı matrisi | Tamamlandı: sekiz boyut/tema koşulunda rol değişimi, tek görsel ve MFA geri dönüşü; gerçek MFA sağlayıcısı test edilmedi. |
| 15 | `v187.css`: MFA kartı auto yükseklik/flex; geri düğmesi daralmaz, metinler içeride | Ek rol/MFA matrisi, düğme/kart geometri kontrolü | Tamamlandı: sekiz boyut/tema koşulunda düğme kart içinde; gerçek MFA sağlayıcısı test edilmedi. |
| 16 | `fmt-guess.tsx`, `optical-evaluation.tsx`, `v187.css`: iki alan birlikte oluşturulur; kaynak değişince yeniden mount/istek iptali, eski yükleme sonucu seçim uygulayamaz | Ek öneri alanı testi; TypeScript | Kısmen: gerçek algoritmada sınav önerisi FMT’ye bağlıdır; FMT bulunamayınca sınav önerisi yapılamaz ve elle seçme açıklanır. Çoklu FMT sonuç kartlarında yükseklik büyüyebilir; bütün CLS kombinasyonları ölçülmedi. |
| 17 | `v187.css`: birleşik uygulama üstte tam genişlik, iki ikincil düğme eşit, mobil tek sütun | Yeni/miras tarayıcı kabulü | Kısmen: bütün yükleme/yenileme düğmelerinin durum matrisi ayrıca ölçülmedi. |
| 18 | `catalog-browser.tsx`: mevcut `SearchableSelect` ile yayınevi arama. Yayınevi değişince dıştaki sınav da temizlenir. Seçili sınav özeti değerlendirmede de görünür. Mevcut FMT/sınav araması korunur | TypeScript ve mevcut değerlendirme regresyonu; ek öneri ekranı | Kısmen: bütün klavye/mobil katalog senaryoları için yeni ayrıntılı kabul yok. |
| 19 | `exam-results.tsx`: mevcut sınav/kurum/rapor sütunları ve bütün rapor türleri korunur; eski sonuçlarda çıktı kontrolleri kapalı, yeniden değerlendirmeye bağlantı | Eski sonuç PDF/XLSX/ZIP route testi | Kısmen: eğitim yılı filtresi, bütün rapor kombinasyonları ve yeni hiyerarşik seçim geliştirmeleri tamamlanmadı. |
| 20 | API `result-routes.ts`, `result-freshness.ts`, `student-portal.ts`; `stored-key-editor.tsx`, `exam-results.tsx`, `reevaluation-center.tsx`. Güncel rapor dışa aktarımında 409; yayınlı `examView` eski sonucu döndürmez. Kodla portal PDF’si de fingerprint kontrol eder. Editörde kayıttan sonra sorular/taban/katsayı/ceza yeniden okunur. | Yeni stale PDF/Excel/ZIP testi, portal guard testi; önceki atomik revizyon, grant, TXT, bağımsız matematik, PDF/Excel testleri korundu; tarayıcı editör/önizleme | Kısmen: bütün portal liste/analiz yollarında eski sonuç uyarısı tekilleştirilmedi. Gerçek PostgreSQL ve istenen 13 adımlı çok kurumlu tam HTTP/PDF/Excel kabulü yapılmadı. Eski/güncel parmak izleri mevcut sıralama filtresinde karıştırılmaz. |
| 21 | `answer-key-management.tsx`, `v187.css`: açık ayrıntıda aktif sınav başlığı ve aynı dış kartta belirgin sınır | Miras yönetim tarayıcı matrisi | Tamamlandı; bütün mevcut alt işlemler korunur. |
| 22 | Mevcut `exports.ts`, `txt-converter.ts`, özgün TXT indirme ve veri silme ağacı incelendi; bu madde için yeni ürün kodu yazılmadı | Mevcut TXT/FMT/kimlik regresyonları çalışır; yeni entegre kabul yok | **Engellendi / uygulanmadı.** Mevcut dönüştürücü satırdan satıra çevirir; güvenilir öğrenci eşleştirmeyi fiziksel kaynak satırı/kitapçık konumlarıyla birlikte hedefe taşıyan bir adaptör yok. Ağaca bağlı kaynak seçimi, ayrı/toplu dönüştürme, kontrollü oturum birleştirme ve güncel veri çıktısı geliştirilmedi. Bu, ek geliştirme gereğidir; canlı DB veya kullanıcı onayı bekleme bahanesi değildir. |
| 23 | `answer-key-management.tsx`, `lib/exam-sort.ts`: tüm yüklenmiş yetkili listeyi sayfalamadan önce Türkçe doğal sıralama; ad/yayınevi/sınıf/sınav/yayın/güncelleme tarihi; boş tarih sonda; tercih saklanır | Doğal 1/2/10 ve boş tarih testi | Kısmen: bağımsız güvenilir sınav sıra numarası alanı mevcut listede yok; uydurulmadı. Çok büyük katalogda mevcut tam liste API’sinin sayfalı sunucu sıralamasına taşınması yapılmadı. |
| 24 | `publisher-management.tsx`; API `publisher-bulk.ts`: 10/25/50/100, seçim/temizleme, ilişkili kayıt önizlemesi ve açık onay. Silme mevcut tekli endpoint’ten, her öğede yeniden FK/ilişki kontrolüyle, kısmi hata raporuyla | Önizleme bağlantı sayıları ve rol kapısı testi; ek panel matrisi | Kısmen: gerçek PostgreSQL eşzamanlı bağlama/silme kabulü yok; uygulama sıralı ve kısmi başarı mümkündür, arayüz bunu bildirir. |
| 25 | `registration-requests.tsx`: tek İşlemler açılır alanı, mevcut bütün eylemler. Sıralama/sayfa boyutu/seçim, Arayüzde 50 hesap üst sınırı ve kapsam onaylı toplu silme/erişim kapatma. Her öğe mevcut yetkili endpoint’i kullanır; korunan yöneticiler API’de reddedilir | Mevcut hesap güvenlik regresyonları; ek panel önizleme matrisi | Kısmen: yeni toplu silme/erişim kapatma işlemlerinin gerçek HTTP/DB uçtan uca kabulü yok. Önizleme silmenin kesin başarılı olacağını iddia etmez; bağlı kayıtlar mevcut endpoint’te engellenir. |
| 26 | `file-management.tsx`, `managed-file-upload.tsx`; API `admin-content.ts`: klasör içinde sunucu arama/sıralama; paylaşım sayısı, tür/tarih; işlemler menüsü. Sürükle-bırak, gerçek byte aktarım ilerlemesi, her dosyada bağımsız hata ve yeniden deneme. Mevcut breadcrumb/taşıma/ZIP/süreli bağlantı aynı | Dosya sorgusunda klasör/sayfa/limit/secrets testi; ek panel matrisi | Kısmen: dosya satırları tam tabloya çevrilmedi. Klasör paylaşımı, kurum/bayi/sınıf/öğrenci ACL kapsamı, güvenli önizleme ve klasör toplu seçimi eklenmedi. Bunlar aşağıdaki model tasarımı/onay çalışmasını gerektirir; mevcut SUPER_ADMIN dosya merkezi yetkisi genişletilmedi. |
| 27 | `schedule-management.tsx`, `schedule-import.tsx`: Excel alanı açılır; seçimsiz toplu kart yok; sürükle-bırak. Mevcut 2.500, eşleştirme/geçmiş/mükerrer/bağlı anahtar kuralları aynı | Mevcut takvim regresyonları, TypeScript | Kısmen: tek sınav ve yükleme geçmişinin tamamını üst araç çubuğuna taşıma ve yeni sürükle-bırak tarayıcı kabulü tamamlanmadı. |
| 28 | `temporary-members.tsx`, `v187.css`: iki sütunlu kısa form, kapsamlar yan yana, aktif/süresi dolmuş/iptal filtresi | Ek panel durum filtresi; mevcut geçici erişim güvenlik testleri | Kısmen: yeni formda beş süre biriminin tamamıyla kod üretim tarayıcı kabulü yok. Mevcut sunucu süre hesabı ve yetkiler değiştirilmedi. |
| 29 | `v187.css`: yalnız `.dashboard-main` başlık/kart/tablo/işlem boşlukları; yazı/düğme erişilebilir boyutlarda; zoom/scale yok | Yönetim viewport matrisi, TypeScript, görsel inceleme | Kısmen: bütün panel sayfalarının yaklaşık %20–25 sıkıştığı ölçülmedi; bütün ekranlar için taşma/klavye kabulü yok. |

## Yıldızların korunması

`login-sky.tsx` ve özgün yıldız parametreleri değiştirilmedi. Giriş kilidine dokunulmadı. `SharedSky` kök yerleşimde tek kopya olarak kalır. Değişiklik öncesi referanslar `test-results/v187/before/`, yeni public referanslar `after/` altındadır; sekiz genişlik/tema koşulunda ana sayfa → giriş → geri akışında aynı gökyüzü ve Animation nesnesi doğrulanır.

Uyarlanmış v1.8.6 tarayıcı kabulü doğal görünür kayan yıldızın `startTime` değerini, ilerleyen `currentTime` değerini ve izin doğal bitişini denetler. 22 öğenin altı genişlik/tema koşulundaki süre/gecikme/isim/boyut/iz CSS değerleri önceki kabul referansıyla karşılaştırılır. Bütün yıldızların mobilde görünür olduğu iddiası yoktur. Geçişte içerikleri erken söndürmek yerine mevcut rota içerikleri hazır hedefe kadar korunur.

## Katsayı ve sonuç güvenliği

Ayrı puanlama motoru veya revizyon tablosu eklenmedi. Mevcut `keyFingerprint`, `snapshotFingerprint`, `batch-reevaluation`, revizyon/Serializable transaction ve grant aktarımı kullanılır. Eski sonuçlar güncel PDF, Excel veya ZIP olarak dışa aktarılırken 409 alınır. Yönetim ekranı aynı uyarıyı gösterir ve seçili anahtarla `/panel?section=reevaluate&keyId=...` açılabilir. Kayıtlı anahtar editörü PATCH sonrasında GET ile katsayı/taban/çoklu işaret/seçenek sayısı/cezayı tekrar karşılaştırır; uyuşmazlık başarı sayılmaz. Yeni sınav yollarının hassasiyet kanıtı önceki izole oluşturma testleridir; canlı kayıt yeniden okuması yapılmadı.

Yeni sentetik regression: 4 katsayı/100 taban ile kayıtlı sonuç eski bulunur; 4,112247/203,05256 anahtarında eski PDF/XLSX/ZIP reddedilir; yeniden değerlendirilmiş snapshot güncel kabul edilir ve tek doğru cevap için **207,164807** bulunur. Bu, resmî GİS-2 puan kabulü değildir. Önceki v186 atomik revizyon testleri eski sonuçların, TXT bağlantılarının ve öğrenci grant’lerinin korunmasını sınar. Tarihsel PDF/Excel testleri aynı snapshot’ı karşılaştırır. Yeni gerçek PostgreSQL çok kurumlu uçtan uca kabul yapılmadı.

Öğrenci numarası/kod/hesap yetkilendirmesi değiştirilmedi. Kodla portal PDF yolu da güncel anahtar kontrolü yapar. Portalın bütün liste/analiz yolları için tam stale durumu UX’i tamamlanmadığı için madde 20 tam kabul sayılmaz.

## Veri indirme ve FMT

Madde 22’nin yeni entegre sistemi bu teslimde yoktur. Mevcut özgün arşiv indirme byte/kodlama davranışı, `convertTxt` satırdan satıra çevirisi, fiziksel FMT ve güvenilir eşleştirme motorları değiştirilmedi. Yeni desteklenen kaynak/hedef format veya güvenli birleşik TXT üretme iddiası yoktur. Farklı kurum/sınav oturumlarını birleştiren yeni kod yazılmadı. Bu çalışmada gerçek öğrenci dosyası kabulü yeniden yapılmadı; önceki raporlardaki gerçek dosya testleri yeni çalışma kanıtı olarak sunulmaz.

Gerekli sonraki uygulama: mevcut sayfalı ağacı indirme amacıyla yeniden kullanmak; yetkili seçimi özgün TXT bağlantılarına çözmek; dönüştürücü önüne fiziksel kayıt ve kitapçık kaynak bilgisini koruyan adaptör eklemek; kaynak/güncel veri ayrımını açıkça modellemek; hedefin taşımadığı alanlarda kayıp engeli ve onay; sözel/sayısal kimlik çelişkisi ve geri okuma kabulleri. Sonuç revizyonu veya orijinal arşiv yazımı bu yola bağlanmamalıdır.

## Güvenlik, kaynaklar ve model sınırı

İstatistik/sayaç mevcut özel atomik ayar mağazalarını kullanır; yeni tablo yoktur. Yayınevi önizlemesi salt okuma, silme mevcut yetkili tekli işlemdir; bağlı sınav, cevap anahtarı, talep, takvim ve FK korumaları atlanmaz. Üye toplu işlemleri arayüzde en fazla 50 hesap için sıralanır; sunucuda her istek mevcut tek hesap SUPER_ADMIN endpoint’ini kullanır; SUPER_ADMIN hesapları sunucu filtresinde kapsam dışıdır. Her toplu işlem açık kullanıcı onayı ister; sıralı işlemlerin kısmi hatası gösterilir.

Dosya arama/sıralama mevcut SUPER_ADMIN merkeziyle sınırlıdır. Liste sayfası 100, klasör listesi 500, mevcut ZIP 2.000 dosya/100 MB; yükleme 100 dosya ve dosya başına 10 MB istemci sınırı, mevcut sunucu doğrulaması ayrıca geçerlidir. Yüklemeler sıralı ve disk tabanlı mevcut endpoint’tedir. İlerleme XHR’nin gerçek aktarım olaylarından gelir; sunucunun kabulü gelmeden başarılı sayılmaz. Başarısız dosya yeniden seçilmeden denenebilir; mevcut dosyalar üzerine yazılmaz. ZIP mimarisi ve gerçek sunucu kapasitesi yeniden ölçülmedi.

Klasör paylaşımı ve kurum/bayi/sınıf/öğrenci kapsamı için mevcut `ManagedFolder` yalnız ad/ebeveyn içerir; yeni ACL davranışı uygulanmadı. Güvenli tasarım, izin verilen hedefi mevcut doğrulanmış hesap/öğrenci erişimine bağlayan açık grant kayıtları ve taşımada yetkinin genişlemediğini denetleyen transaction gerektirir. Şema tasarımı ve migration dosyası yazılmadı; herhangi bir migration uygulamadan önce ayrıca somut tasarım incelemesi ve kullanıcı onayı gerekecektir. İsim, TC veya dosya adına dayalı yetki eklenmedi.

Yeni worker, bağımlılık, harici API, çevre değişkeni veya ücretli depolama yok. Gerçek hosting, PostgreSQL, MFA sağlayıcısı, cihaz klavyesi, uzun süreli bellek/GPU ve alan performansı test edilmedi. %20–25 genel hız/CPU kazancı iddia edilmez.

## Kontroller

Başlangıç **606/606**, son Node paketi **618/618**; yeni test **12**, başarısız/skip/cancel/todo **0**. Eski testler silinmedi/skip edilmedi. İki eski fixture (`reader-portal.test.ts`, `v119.test.ts`) artık okunan güncel anahtarı sağlamak için güncellendi; beklenen başarılı sonuç/izin değerleri değiştirilmedi. Dar lint aracı, bu eski fixture’daki mevcut `import.meta` sözdizimini modül olarak ayrıştıracak şekilde düzeltildi. Bu, tam TypeScript/React ESLint kontrolü değildir.

## Yayın hazırlığı

Sürüm manifestleri/lockfile sürüm alanları 1.8.7. Migration veya yeni ortam değişkeni bu kod değişiklikleri için gerekmez. Quick Publish değiştirilmedi; API ve Web birlikte derlenmelidir. Canlı yayın/commit/push yapılmadı. **Eksik madde 22 ve tabloda belirtilen kısmi kabuller giderilmeden 29 maddelik tamamlanmış yayın olarak kabul edilmemelidir.**

## Tekrar çalıştırma

```sh
npm test
npx tsc -p apps/api/tsconfig.json --noEmit --incremental false
npm run build -w @optik/api
NEXT_PUBLIC_API_URL=http://127.0.0.1:4184 npm run build -w @optik/web
npx tsc -p apps/web/tsconfig.json --noEmit --incremental false
node scripts/lint-v183-changes.cjs
node scripts/help-inventory.cjs --check
node scripts/static-assets-preflight.cjs --with-build
node tests/verify-release.test.cjs
node tests/e2e/v187-run.cjs
node --import tsx tests/e2e/v187-illustrations.cjs
git diff --check
```

Web build ve Web TypeScript aynı anda çalıştırılmaz. 4184 fixture portunu açan tarayıcı testleri sıralıdır. `v187-run.cjs` yalnız yerel Web sunucusunu başlatır/kapatır; tarayıcı yanıtları sentetiktir. Linux ortamında Chrome/Playwright gerekir. Ekran görüntüleri Git dışındaki `test-results/v187/` altında tutulur.

## Son kabul sonuçları

| Kontrol | Sonuç |
|---|---|
| Node otomatik paket | **618/618**; 606 önceki + 12 yeni; başarısız/skip/cancel/todo 0 |
| API TypeScript / production build | Geçti · Node 22.23.5 |
| Web production build / son ayrı TypeScript | Geçti · API adresi yalnız 127.0.0.1:4184 test fixture |
| Release doğrulama | **13/13**, yalnız localhost HTTP fixture'ları |
| Dar lint | 47 değişen/yeni JS/TS dosyası, hata 0; tam React/TypeScript ESLint değildir |
| Public tarayıcı | **8 koşul**, dört boyut × iki tema; kapalı istatistik/sayaç DOM dışında, scroll hero geometrisi sabit, maskot computed position fixed, gökyüzü DOM ve Animation nesnesi aynı |
| Uyarlanmış önceki tarayıcı kabulü | **17 grup**, konsol hatası 0; doğal kayan yıldız/saat/iz, asistan, taslak, tekli/toplu oluşturma, editör ve yeniden puanlama. Asistan yüksekliği bu turda 900 px; yönetim detay tablosu üç genişlikte ayrıca kontrol edilir. |
| Yeni paneller ve rol/MFA | **16 grup**: 8 panel matrisi + 8 rol/MFA matrisi. Paneller: destek, yayınevi, üyeler, dosyalar, geçici üyeler, FMT önerileri. 1920×1080, 1366×768, 768×900, 375×900; iki tema; yatay sayfa taşması ve pageerror 0. 101 dosya seçimi yükleme başlatmaz. MFA geri düğmesi içeride; kartın düğmeden sonraki alt boşluğu en fazla 48 px. |
| SVG | **12 sahne × 4 boyut × 2 tema × 5 an = 480**; metin çakışması/taşma 0 |
| Korunan kaynak | LoginSky, SecurityLock, BrandMark, v180/v181 CSS SHA-256 önce/sonra aynı |
| Statik izinler | Public 126 dosya/15 klasör; derlenmiş static 168 dosya/54 klasör; hata 0 |
| Git diff whitespace | Geçti |

Son ufak görsel düzeltmelerden sonra public ve yeni panel/rol/MFA matrisi yeniden çalıştırıldı. Önceki kapsamlı asistan/oluşturma/yeniden değerlendirme turu aynı işlevsel değişikliklerle geçti; son MFA boşluk/yazı/maskot CSS düzenlemesi için bu uzun tur tekrar edilmedi. Tam fiziksel cihaz, gerçek klavye, gerçek MFA, canlı oturum/DB/hosting, kaynak dosyalı yeni FMT dönüşümü ve alan performansı kabulü yoktur.

Test hazırlığında eksik blog fixture, sandbox'ın localhost portunu engellemesi ve eski yerel Next alt süreci nedeniyle başarısız denemeler oldu; bunlar başarı sayılmadı. Test çalıştırıcısı artık yalnız kendi süreç grubunu kapatır ve port çakışmasında eski sunucuyu kullanmaz. Tarayıcının bulduğu 1366 px üye filtresi taşması, maskot CSS özgüllüğü ve MFA kartının gereksiz esnemesi düzeltilip hedefli matris tekrar geçirildi.

Makine özeti: `test-results/v187/acceptance.json`. Node/build/tip/lint/release logları ve `protected-sources.json` aynı Git dışı dizindedir.

### Görsel örnekler

- [Önce ana sayfa](../test-results/v187/before/home-1366-light.png) · [Sonra ana sayfa](../test-results/v187/after/home-1366-light.png)
- [Üye işlemleri](../test-results/v187/system-users-1366-light.png)
- [Mobil destek tablosu](../test-results/v187/support-inbox-375-dark.png)
- [MFA kartı](../test-results/v187/mfa-1366-dark.png) · [Mobil MFA](../test-results/v187/mfa-375-dark.png)
- [Dosya merkezi](../test-results/v187/files-375-light.png)

**Yayın engeli sürer:** yukarıdaki başarılı kontroller, madde 22'yi veya kısmi kapsam satırlarını tamamlanmış hale getirmez. Üretim yayını yapılmadı.
