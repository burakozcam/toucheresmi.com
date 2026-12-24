# Kurumsal Sınav v2.1.2 — yerel geliştirme ve kabul raporu

Çalışma başlangıcı: 24 Aralık 2026; son kabul: 25 Aralık 2026. Bu rapor yerel kaynakları ve sentetik kabulü kapsar. Commit, push, deploy ve üretim DB işlemi yapılmadı. Başlangıçtaki v2.1.1/SEO çalışmaları üzerine geliştirme yapıldı; bunlar yeni v2.1.2 değişikliği gibi sayılmadı. Kaynak karşılaştırması `test-results/v212/source-final.json` içindedir.

## A. Kritik hatalar

### Toplu erişim kodu

Eski `/student-portal-admin/codes` işlemi sınırsız portal listesini tek varsayılan süreli Prisma interactive transaction içinde, öğrenci başına UPDATE ile işliyordu. Kontrollü sentetik 250 satırlık gecikme testi eski transaction gövdesinde P2028 ve 250 kaydın geri alınmasını üretti. Bu bir kontrollü yeniden üretimdir; bildirilen canlı destek olayının logları mevcut olmadığı için canlı olayın kesin kök nedeni olarak sunulmaz.

Canlı iz için yetkili operatör, gerçek özel STORAGE_DIR yolunda yalnız tanı kaydını arayabilir (bu komut burada çalıştırılmadı):

```sh
rg -n -F 'aff4e2d9-e897-4303-9f85-2a2cb61ecf36' /YETKILI_STORAGE/diagnostics-v210/
```

`requests.jsonl`, `.1` ve `.2` dönüşümlerindeki `timestamp`, `route`, `version`, `code`, `durationMs`, `rssBytes` alanları aynı zaman aralığının Passenger/DB bağlantı ve timeout kayıtlarıyla ilişkilendirilmelidir. Log döndürüldüyse eldeki kayıt olayın kanıtı olmayabilir. İstek gövdesi, açık kod, Authorization, cookie ve `.env` dökümü alınmamalıdır.

İstek başına en çok 250 aday, transaction başına en çok 100 satırlık SQL güncellemesi, mevcut kurum/yıl kilidi, paket başına audit ve gerçek kalan/işlenen/başarısız sayıları kullanıldı. Sonraki paket hatası tamamlanmış paketleri geri almaz. Yeni yıl/profil merkezinde hedef başına savepoint, beklenen sürüm ve idempotent işlem kimliği korunur. Bir hedefin çelişkisi diğer geçerli hedefleri geri almaz. Sadece eksik kodları hazırlama mevcut kodları değiştirmez.

Yeni kodlar mevcut MFA anahtarından ayrı amaçla türetilen anahtarla AES-256-GCM kullanılarak saklanır. Kurum, yıl ve tam numara AAD ile bağlanır; mevcut hash doğrulaması devam eder. Kodlar varsayılan olarak gizlidir. Yetkili gösterme/kopyalama ve PDF/Excel tekrar indirme ayrı yoldur, audit açık kod içermez. Eski yalnız hash içeren kayıttan kod kurtarılmaz ve bunlar sessizce döndürülmez. Şifreli kayıt okunamıyorsa açık hata verilir.

Kabul: 1, 10, 100, 250, 1.000 eski portal; ayrıca 1.000 yıl profili. Kayıp yanıt, aynı anda istek, ikinci SQL paketinde kasıtlı hata, kısmi ilerleme ve eksikleri yeniden deneme, baştaki sıfırlar, yabancı kurum ve izinsiz indirme denendi. `access-http.json` 36 gerçek HTTP kontrolü ve 4 ölçek özeti içerir; bunlar 40 ayrı HTTP isteği diye sayılmaz. Önceki erişim yaşam döngüsünün 85 HTTP kontrolü ve son erişim ekranlarının 14 tarayıcı görünümü de geçti.

### Kişisel öğrenci girişi

Kod üretimi, giriş, oturum, asistan ve karne kapsamı birlikte incelendi. İstemci panelinde prop olarak değişen oturumun `useState(initialToken)` içinde eski değerde kalabilmesi giderildi: panel hesap türü/token/kapsam değişince yeniden kurulur. Çalışma alanının hesaplar arası eski sohbeti taşıması engellenir. Kişisel oturum cevabı ilk adı ve çalışma alanı kimliğini açıkça verir; Türkçe ilk ad gösterimi ortak yardımcıya taşındı. Kimlik eşleştirme normalizasyonu değiştirilmedi.

Gerçek yerel kişisel kodla giriş ve asistan 200 sonucu hem HTTP hem tarayıcıda doğrulandı. Yenileme sonrası kişisel oturum ve sayaç devamı geçti. Eski sınav kodunun dar yetkisi genişletilmedi. Canlıdaki bildirilen mesajı üreten tam oturum/istemci kaydı bulunmadığından tek bir canlı kök neden kanıtlanmış değildir.

### 247 sayfa kontrolü ve ZIP

Genel kontrol onayına ek olarak ayrıntı bölümündeki her sorunlu satırın gizli ek onayı bekleniyordu; bu yüzden genel onay düğmeyi açmıyordu. Kontrol bekleyen sayfaların sayısını belirten açık genel onay eklendi, ayrıntılar görünür açılır, satır bazlı düzenleme sürer. Eşleşmeyen sayfalar kullanıcıdan gizlenerek düşürülmez; ayrı `eslesmeyen-sayfalar.pdf` ve sayım manifestiyle korunur. Sayfa bölümlemesinde toplam ve tekillik kontrolü vardır. Dosya adının eşleşmeyen grup adını ezmesi önlenir.

İşleme, kullanıcı kontrolü, ZIP hazırlama ve sonuç durumları ayrıldı. İptal OCR worker’ını durdurur; canvas/PDF/Object URL kaynakları bırakılır. Host yüzen çubuğu iframe kontrol diyaloğu açıkken gizlenir. İndirme hazır olunca birincil eylem aynı çubuktan indirmeye dönüşür; eski yinelenen düğmeler hostta görünmez.

247/225/22 onay davranışı ve yaklaşık 20 MB büyüklüğünde gerçek 490 sayfalık PDF’nin ZIP çıktısında 490 sayfa korunması doğrulandı. Metin çıkarma, PDF işleme ve indirmelerde sonuç stub’ı kullanılmadı. Ayrı gerçek OCR/247 sayfa denemesinde 225 eşleşen ve 22 eşleşmeyen sayfanın tamamı ZIP içinde doğrulandı; eşleşmeyen PDF tam 22 sayfadır (`pdf-unmatched-browser.json`). Bu testler genel OCR doğruluk yüzdesi veya tüm taranmış belge çeşitleri için garanti değildir.

## B. Aşama durumları

| Aşama | Durum | Uygulanan kapsam ve açık sınır |
| --- | --- | --- |
| 0 Envanter | Tamamlandı | Git/hafıza/önceki raporlar, başlangıç 134 kirli dosya, 2.282 kaynak ve mevcut JS boyutları kaydedildi. Başlangıç çalışma zamanı performansı ölçülmedi. |
| 1 P0 erişim | Tamamlandı | İki mevcut yüzey geliştirildi; üçüncü erişim sistemi oluşturulmadı. Paketleme, seçim/filtre, gerçek ilerleme, yetkili tekrar indirme, kısmi hata ve retry kabulü var. |
| 2 Öğrenci hesabı | Tamamlandı — yerel kabul | Oturum kapsamı/ilk ad/remount düzeltmesi ve gerçek kodla asistan doğrulandı. Canlı olayın özgün izi mevcut değil. |
| 3 Tasarım | Tamamlandı — değiştirilen ekranlar | Ortak bileşenler, asistan çalışma alanı, kompakt operasyon ekranları, mobil düzeltmeler ve tasarım anayasası. Önceki çıkış toast’ı yeniden kullanılup gerçek tarayıcıda doğrulandı. Bütün eski site ekranları yeniden yazılmadı. |
| 4 PDF/belge | Tamamlandı — uygun mevcut araçlar | Ortak body portalı/klavye/tooltip/ölçülen alt boşluk; ana PDF işlemleri, sayfa ve metin editörü, görsel araçları ve tarama. Desteklenmeyen geri al/ileri al veya zoom işlemi uydurulmadı. |
| 5 LGS rapor | Tamamlandı | Seçim iki alan ve açılır özet; tam genişlikte rapor ayarları; yinelenen başlık eylemleri ve iç scroll kaldırıldı. Gerçek öğrenci/ZIP paket sayıları; mevcut tekil/toplu rapor ve güvenlik kapıları korundu. |
| 6 Yönetim/kurum ana ekranı | Tamamlandı | Mevcut gerçek özet ve kayıtlar, kompakt kısayollar, büyük dekoratif alanların azaltılması. Eksik veri sahte sıfır olarak gösterilmez. |
| 7 Asistan | Kısmen tamamlandı | 46 kök niyet ve bileşimli motor; 1.152 ifade, 500 yazım varyantı, 108 sohbet. En az 20 anlamlı kategori hedefi karşılandı. Yaklaşık 100 bağımsız kök niyet hedefine ulaşıldığı iddia edilmez. |
| 8 Çalışma alanı | Kısmen tamamlandı | Sayfalı yanlış defteri, kişisel not/durum, manuel metin, ders/yayınevi/tarih/kazanım filtreleri; ortak admin/öğrenci not defteri; görevler/renk/arşiv/çöp/geri getirme; 75/45/80 dk sayaç. Fotoğraf eki ve zamanlayıcı sesi açık sınırdır. |
| 9 Ana sayfa demo | Tamamlandı | Yakın görünürlükte yüklenen ortak sohbet/niyet motoru; Ezgi ve altı tutarlı kurgusal sınav; doğru örnek karne/çalışma aracına bağlantılar. Otomatik sohbet kullanıcı girdisine müdahale etmez; zorunlu otomatik sohbet eklenmedi. |
| 10 Öğrenci paneli demo | Tamamlandı — desteklenen işlevler | `/demo/ogrenci`; ortak sohbet/rapor/çalışma bileşenleri, geçici notlar, sonuç grafiği, oyun/araç menüsü, araç akışı önizlemesi ve üyelik diyaloğu. Gerçek hesap, kurum, kod, JWT veya DB demo kaydı yok. |
| 11 Gerçek istatistik | Tamamlandı | Mevcut yayın/görünürlük sistemi ve tek seferlik sayaç; gerçek DB toplamlara geçiş; 5 dk single-flight önbellek. Elle girilmiş büyük değerler gerçek sayıların yerine geçmez. |
| 12 Arama | Tamamlandı — yetkili kapsam | Ctrl/Cmd K, gruplar/klavye/debounce/Türkçe/kısaltma/yazım toleransı. Menü kısayolları, kurum/öğrenci/sonuç kayıtları; kişisel çalışma alt araçları. Açık kod ve başka kurum bilgisi dönmez. |
| 13 İşlem merkezi | Kısmen tamamlandı | Gerçek optik istekler, erişim paketleri, PDF aşamaları ve çoklu rapor indirmeleri; token kapsamlı geçici geçmiş. Kalıcı sunucu kuyruğu, daemon ve teslim sonrası download arşivi değildir. Bütün eski ham fetch işlemleri bu merkeze dönüştürülmedi. |
| 14 Sağlık | Tamamlandı — gerçek tanılar | Mevcut sağlık/60 sn önbellek; gerçek migration/DB, temel asistan motoru ve mevcut servis durumları. Dosya/giriş/PDF/Excel iş akışı otomatik denenmediyse “kontrol edilmedi”; yapılandırılmış olmak “sağlıklı” sayılmaz. |
| 15 Performans | Kısmen tamamlandı | Üretim build, paket boyutları, yerel Chrome LCP/CLS/JS heap, kod üretimi ve PDF süreleri kaydedildi. Önce/sonra saha veya hosting kapasitesi karşılaştırması yapılamaz. |
| 16 Güvenlik/veri | Tamamlandı — yerel kabul | Yetki/izolasyon/iptal/idempotency/ham kod/audit/64 migration/client doğrulaması. Üretim ve gerçek öğrenci verisi kullanılmadı. |
| 17 QA | Tamamlandı — kayıtlı senaryolar | 753 regresyon, 66 yayın/rollback, gerçek PostgreSQL/HTTP, altı çözünürlük ve iki temada Chrome. Fiziksel kamera, farklı tarayıcı motorları ve üretim ortamı denenmedi. |
| 18 Teslim | Tamamlandı | Bu rapor, dosya envanteri, kabul JSON’u ve proje hafızası. Yayın yapılmadı. |

Fotoğraf için mevcut öğrenci notuna ait özel dosya saklama/sahiplik/yaşam döngüsü altyapısı yoktur. Genel yönetici dosya deposu öğrencilerin özel notlarına açılmadı; güvenli olmayan bir yükleme yolu eklenmedi. Yanlış defterinde gerçek soru görseli yoksa görsel üretilmez. Demo oyun menüsü mevcuttur; kurumun gerçek oyun yetkisi varsayılmaz.

Zamanlayıcı sesi için Sound becerisiyle üretilen kısa efekt uygulamaya aktarılamadı: bu oturumda gerekli yerel dosya indirme aracı bulunmadı. [Sound SKILL.md](/home/burak/.codex/plugins/cache/openai-curated-remote/audiogen/1.0.24/skills/generate-audio/SKILL.md) talimatı: “Never print signed links or send them through shell commands or terminal input.” Bu nedenle imzalı kaynak bağlantısı shell’e taşınmadı; başka üreticiye veya kodla ses sentezine geçilmedi. Uygulamada çalışmayan bir ses anahtarı gösterilmez.

## C. Dosyalar ve veritabanı

Tam fark listesi: [v212-changed-files.md](v212-changed-files.md). Hashler: `test-results/v212/source-final.json`. Bu envanter başlangıç çalışma ağacına göre hesaplanır; Git HEAD’e göre bütün v2.1.1 değişiklikleri v2.1.2’ye mal edilmez.

Başlıca yeni parçalar: `portal-code-vault.ts`, `portal-code-batch.ts`, `student-language.ts`, `student-observations.ts`, `study-notes.ts`, `student-study-hub.tsx`, `note-workspace.tsx`, `study-timer.tsx`, `floating-toolbar.tsx`, `tool-toolbar-bridge.js`, demo veri sağlayıcısı ve fikstürü, `workspace-search.ts`, `workspace-query.ts`, `command-palette.tsx`, `operation-center.ts`, `live-statistics.ts`, tasarım/performance belgesi ve v212 kabul sürücüleri.

İki eklemeli migration:

- `20261224010000_portal_code_vault`: `StudentPortal.codeCiphertext` nullable TEXT.
- `20261224020000_note_workspace`: mevcut `AdminNote` modeline öğrenci portal sahipliği, renk/ders/etiket/görev/sabit/arşiv/çöp/sürüm/kaynak anahtarı; sahiplik XOR ve kaynak tekilliği. Paralel bir not tablosu oluşturulmadı.

Başlangıçta bulunan 62 SQL dosyası byte/hash olarak aynıdır (57 takipli ve 5 mevcut çalışma dosyası). Sentetik PG18 üzerinde 64 migration uygulanmış checksumla eşleşir; Prisma Client kaynak şemayla eşleşir. Paketler `2.1.2`; kurulu Node 22.23.5, Next 15.5.29, React 19.3.1, Express 5.3.0, Prisma Client 6.19.3. Yeni npm bağımlılığı yok. YKS’ye ait başlangıçtaki 32 kaynak dosyası değişmedi; ortak hesap/erişim yollarının mevcut YKS uyumluluk kontrolleri çalıştırıldı.

## D. Asistan kapasitesi

46 kök niyet: ilk/son/yüksek/düşük/ortalama sonuç, sınav sayısı, puan/net/doğru/yanlış/boş/toplamlar, karşılaştırma, iyi/zayıf ders, iyileşme/gerileme, kazanım/tekrar/yanlış konuları, analiz, sonuç/karne/dosya/ödev/durum/duyuru, çalışma/plan/not/yanlış defteri/kronometre/simülatör, LGS bilgi/takvim, site yardımı, video/hava/sıralama, selamlama/hal hatır/teşekkür/veda/motivasyon/bağlam takibi. Ders, ölçü, sınav adı/yayınevi, önceki mesaj ve sınav sayısı bileşenleri birlikte değerlendirilir. Bunların kombinasyonları ayrı kök niyet diye sayılmaz.

`language-matrix.json`: 1.152/1.152 doğal ifade, 500/500 sistematik yazım/kısaltma varyantı, 108 çok mesajlı sohbet ve 4 olumsuz/belirsiz kontrolü. Kabul kümesinde yanlış eşleşme örneği kalmadı. Bu oran gerçek kullanıcıların bütün Türkçe ifadelerine genellenmez. Son motor p50/p95: 0.728/0.933 ms; bunlar HTTP/DB süresi değildir.

Uydurma sıralama/katılım, bilinmeyen tarih, erişilmeyen yayınevi, olmayan soru görseli, eşdeğerliği doğrulanmamış sınavlarda kesin gelişim yorumu, tıbbi teşhis, başarı garantisi ve öğrenci adına onaysız kalıcı plan yoktur. Not özetleme paylaşılan metinden sınırlı cümle seçer; harici LLM veya uydurma açıklama üretmez. Hava gibi mevcut dış servislerin doğruluğu bu dil testleriyle kanıtlanmaz.

Puan/net hesabı mevcut domain servislerinden gelir. Karşılaştırmada kronoloji ve fark yönü düzeltildi. Farklı sınavlarda ham gözlemler gösterilebilir; bunlar kesin öğrenme farkı sayılmaz. Sütun/çizgi, puan/net seçimi, ölçü kartları, tablo ve yetkili karne/çalışma bağlantıları ortak cevap arayüzündedir.

## E. Performans ve bağımlılıklar

Başlangıç regresyonu 745/745, yaklaşık 52,19 sn; son paket 753/753, yaklaşık 38,24 sn. Ortam ve yük değişebileceğinden bu iki süre ürün hızlanma yüzdesi değildir. Son API üretim derlemesi 12.25 sn, Web üretim derlemesi 33.40 sn; ayrıntı `build-results.json` içindedir. Paylaşılan First Load JS yaklaşık 106 kB; demo panelinin ilk yükü yaklaşık 140 kB. Bunlar Next raporunun route tahminleridir, sayfanın toplam ağ yükü değildir.

Başlangıçta diskteki statik JS chunk’ları 4.308.458 byte idi; son değer 4.555.629 byte (yerel gzip 1.318.926 byte. 200 chunk). Tüm route chunk toplamı ile ilk sayfa yükü birbirinin yerine kullanılmaz. Önceki çalışma zamanı LCP/CLS/RSS/CPU ölçümü yok; fark yüzdesi üretilmedi.

`performance.json`: 1440 ve 390 genişlikte yerel loopback üretim Web’i, headless Chrome, CPU/ağ yavaşlatma yok, reduced-motion, sıcak yerel dosya sistemi. LCP/CLS, ilk JS encoded byte, uzun görev, demo cevabı ve JS heap kaydı vardır. Bu sonuç saha CWV, hukuki uygunluk, Aiven kotası veya cPanel eşzamanlı kullanıcı kapasitesi değildir.


| Yerel Chrome genişliği | LCP | CLS | İlk JS encoded | Demo yanıtı, lazy yük dahil | JS heap |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1440 px | 308 ms | 0 | 152,810 byte | 150 ms | 8.44 MiB |
| 390 px | 164 ms | 0 | 152,810 byte | 133 ms | 8.40 MiB |

Toplu kod ve profil hazırlama çağrı süreleri `access-http.json`; 1.000 profil 10 sınırlı pakette işlenir. PDF 490 sayfa gerçek okuma/ZIP/sayfa doğrulama süresi `pdf-browser.json`; PDF/Excel tekrar kod indirme çağrıları aynı HTTP kaydındadır. `compiled-api.json` derlenmiş API’nin gerçek HTTP kabulünü ve test sürücüsüyle paylaşılan süreçte tek RSS/heap/CPU anlık ölçümünü içerir; bu bir hosting veya tepe kullanım ölçümü değildir.

Bir yerel son Web derlemesi tip kontrolünde 768 MiB V8 heap sınırına ulaştı; başarısız logu `web-build-768-oom.log` olarak korundu. Tip kontrolü kapatılmadan yalnız kabul sürücüsünün Web heap tavanı 1.024 MiB yapıldı; uygulama runtime ve hosting ayarları değiştirilmedi. Son derleme kendi child süreç ağacının 500 ms aralıklı RSS/thread örneklerini `build-results.json` içine kaydeder: tepe toplam RSS 1.72 GiB, en çok 35 thread. Heap tavanı toplam RAM kullanımı değildir. Toplanmış RSS paylaşılan sayfaları iki kez sayabilir; bu bir LVE ölçümü değildir.

Ana sayfa istatistikleri mevcut görünürlük yayınına bağlıdır. Etkin yayın için süreç başına en çok beş dakikada bir ortak yenilemede üç toplama sorgusu kullanılır; kapalı yayında toplam sorgusu çalışmaz. Kurum aktif kurumdur; öğrenci, arşivlenmemiş yıl profillerindeki tekil kanonik öğrenci kimliğidir; organizasyon mevcut optik anahtar/yıl grubudur; kâğıt, güncel ve silinmemiş optik sonuç öğrenci satırıdır. Eski profilsiz öğrenciler ve ayrı YKS sonuçları bu tanıma katılmış gibi sunulmaz. Aynı öğrenci her sınav için yeniden öğrenci sayılmaz; kâğıt sayımı bir sınav işleme gözlemidir.

## F. Güvenlik ve veri bütünlüğü

- Kurum + tam öğrenci numarası + normalize ad/soyad kuralı korundu. Baştaki sıfırlar korunur; T.C./telefon eşleştirme ölçütü yapılmadı. Arama yazım toleransı kimlik bağlama için kullanılmaz.
- Kod görüntüleme/indirme super admin veya yetkili kurum yöneticisi ile sınırlıdır. Kurum yetenekleri, dışa aktarma yetkisi, yıl kapanması, arşiv/kapalı portal ve son yetki/sürüm kontrolü sürer. No-store ve kod içermeyen audit kullanılır.
- Öğrenci not sahibi sunucuda doğrulanmış hesap/portal üzerinden atanır; istemciden sahip atama reddedilir. Başka öğrenci yazması, eski sürüm, iptal edilmiş portal oturumu, yabancı kurum araması, yinelenen kaynak ve çöp/geri getirme testleri var.
- Yeni yanlış defteri sayfalaması aynı yayımlanmış ve yetkili sonuç okuma servislerini kullanır. Her sayfa en çok 10 sınav; UI en çok 25 soru kartı. Kişisel notlar sonuç düzeltmesi nedeniyle silinmez. Hesapta 10.000 hafif grant metadata kaydı sınırı vardır; sınır aşımında açık hata verilir.
- Demo kendi kurgusal veri sağlayıcısıdır; gerçek öğrenci API’si/JWT/hesabı/kodu/DB kaydı yoktur. Kısıtlı araç önizlemesi dosya işlemini başlatmaz. Gerçek araç API’lerinin auth/CSRF/origin kapıları korunur.
- PDF güvenli araç oturumu ve işlem anında yetki kontrolü sürer. İframe mesajlarında origin/source ve eylem whitelist’i vardır. Dosya sınırları/worker iptali korunur; genel dosya veya öğrenci özel görsel yükleme kapısı açılmadı.
- İşlem geçmişi hesap/token kapsamına bağlıdır; hesap değişiminde temizlenir, eski hesaptan geç gelen ilerleme reddedilir. Token veya kod satırlara kaydedilmez.
- Gece/gökyüzü/yıldız/kampüs/K marka animasyonları ve giriş kilidi değiştirilmedi. BurakWeb’e dokunulmadı. `.env`, üretim yedeği, gerçek oturum veya gerçek öğrenci verisi rapora/Git’e taşınmadı.

## G. Görsel denetim

170 kabul görünümü `test-results/v212/` altındadır. Keşif/hata PNG’leri bu sayıya katılmaz. Ana örnekler: `access-390-dark.png`, `demo-assistant-welcome-1440-light.png`, `student-notes-390-dark.png`, `admin-notes-1440-dark.png`, `lgs-report-workspace-390-light.png`, `admin-overview-1440-light.png`, `institution-overview-390-dark.png`, `pdf-toolbar-390-dark.png`, `pdf-page-editor-1440-light.png`, `pdf-text-edit-390-dark.png`, `image-toolbar-390-dark.png`, `scanner-toolbar-390-dark.png`, `home-assistant-demo.png`.

Boyutlar: 1920×1080, 1440×900, 1366×768, 1024×768, 768×1024, 390×844. Her matriste açık/koyu tema vardır. Sayfa yatay taşması ve toolbar viewport sınırı ölçülür; geniş sonuç tablosunun kendi yatay kaydırması sayfa taşması sayılmaz. Seçilmiş masaüstü/mobil örnekler görsel olarak açılıp incelendi. Bütün PNG’lerin insan tarafından tek tek incelendiği iddia edilmez.

Giderilenler: mobil öğrenci başlık markasının kontrollerin altına girmesi, LGS başlığının negatif kenar boşluğu kaynaklı 6 px sayfa taşması, fazla asistan çerçevesi, iframe içi çubuğun görünmemesi, parent toolbar’ın kontrol diyaloğuna tıklamayı örtmesi, yinelenen indirme eylemleri. PDF ölçek değişiminden sonra ekran görüntüsü almadan gerçek yeniden çizim beklenir.

## H. Test sonuçları ve kanıt sınırları

Son sayımlar/ölçümler ve dosya hashleri `test-results/v212/acceptance.json` içindedir. Birim, HTTP, dil matrisi alt örnekleri ve ekran görüntüleri birbirine eklenerek tek bir şişirilmiş “test toplamı” üretilmez.

- Tam mevcut paket: 753 başarılı, 0 başarısız, 0 atlanan.
- Yayın/rollback/DB gate/static/build bütçesi: 66 başarılı, 0 başarısız.
- Önceki gerçek HTTP paketi: 537 başarılı (59 bağlantı, 85 LGS, 11 kota, 41 personel, 45 öğrenci listesi/yıl, 85 erişim, 93 rapor çalışma alanı, 118 mevcut akış).
- v212 erişim: 36 HTTP + 4 ölçek özeti; öğrenci not/sayfalama/arama: 44 HTTP; derlenmiş API: 7 HTTP. Böylece doğrudan HTTP kabul toplamı 624’tür. Tarayıcıların yaptığı ek HTTP istekleri bu toplama yeniden eklenmez.
- Dil matrisi: 1.152 doğal ifade, 500 yazım varyantı, 108 sohbet. Bu matris tam paketteki testlerin içinde çalışır; 753’e ikinci kez eklenmez.
- Tarayıcılar: çalışma alanları 72 görünüm + 4 işlev kontrolü; erişim 14 görünüm; PDF 36 görünüm + gerçek dosya senaryoları; ek yönetim/görsel/tarama 48 görünüm + 3 işlev kontrolü. Son kabul dosyaları başarının kaynağıdır.

Geliştirme sırasında bulunan başarısızlıklar gizlenmedi veya assertion silinerek geçirilmedi. Düzeltilen örnekler: eski asistan öncelikleri, yeni not sekmesi başlangıcının kullanıcı seçimini geri alması, yardım envanteri, yüzen çubuğun iframe diyaloğunu örtmesi. Test sürücüsünde ayrıca eksik `sourceLines`, yayımlanmamış fixture, aynı adlı eski fixture seçimi, rastgele bozuk eski snapshot seçimi, migration sayısının 62’ye sabitlenmesi ve asenkron UI’nin tamamlanmadan sayılması düzeltildi. Ürünün yayın/veri doğrulama kapıları gevşetilmedi. Sandbox’ın loopback/child process sınırladığı kontroller gerekli yerel izinle yeniden çalıştırıldı; üretim işlemi yapılmadı.

Hazırlık sırasında eski v211 final sürücüsü `test-results/v211-final` altındaki bazı migration/build hazırlık dosyalarını yeniden yazdı. Bunlar yeni bir v2.1.1 kabulü diye kullanılmaz. Önceki uzlaştırma kanıtının `/home/burak/ks-v211-uzlastirma/2026-12-24-vaww9hm2/evidence` kopyası değiştirilmedi. Son v212 kanıtları kendi dizinindedir. Son uyumluluk turlarında önceki v211-continuation sonuç dizini korunup yerine geri kondu.

Test edilmeyenler: fiziksel kamera/mikrofon, farklı tarayıcı motorları, geniş gerçek taranmış OCR korpusu, canlı olayın özgün logu, hedef cPanel/Passenger/Aiven yükü, SMTP gerçek teslimi, hukuki onay ve saha CWV. Sentetik test verisi bu onayların yerini tutmaz.

## I. Yayınlama hazırlığı — uygulanmadı

Sürüm yerel inceleme adayıdır; açık kapsamlar B tablosundadır. Commit/push/deploy ve canlı DB değişikliği ayrı açık kullanıcı yetkisi ister.

1. Kullanıcı v2.1.1 çalışma ağacıyla v2.1.2 farklarını birlikte inceler; kaynak manifesti ve kabul dosyasıyla somut sürüm seçilir. Kopya çalışma ağacı/branch, commit ve push ancak açık yetkiyle yapılır.
2. Yetkili yayın öncesi DB ve özel STORAGE_DIR yedeği alınır; mevcut şifreleme anahtarları güvenli ayrı saklanır. Bu çalışma üretim yedeği almadı veya anahtarları okumadı.
3. Mevcut `MFA_ENCRYPTION_KEY` doğru yapılandırılmış olmalıdır; yeni environment değişkeni yok. Anahtar kaybı/değişimi yeni kodların tekrar gösterilmesini etkiler; hashli giriş verisiyle anahtar/kod kurtarma yapılmaz.
4. İki yeni migration yetkili operatörce doğru DB üzerinde uygulanır; mevcut SQL düzenlenmez. Gerçek API kökünde Client üretilir; Quick Publish DB gate ile 64 checksum/şema uyumu doğrulanır. Buradaki sentetik migrate/generate üretim işlemi değildir.
5. Mevcut API/Web build, retained-static aktarım sırası, `.htaccess`/Passenger güvenliği, Quick Publish doğrulaması ve geri alma kapıları kullanılır. Daemon/Redis/yeni hosting servisi gerekmez; yeni kalıcı kuyruk varsayılmaz.
6. Yayın sonrası sürüm/commit, DB sağlık, gerçek panel JS/CSS, kişisel kodla giriş/asistan, yetkili PDF/Excel indirme, kurum izolasyonu ve bir küçük kod paketi yetkili sentetik kurumla doğrulanır. Gerçek öğrenci verisi QA amacıyla kopyalanmaz.
7. Sorunda mevcut geri alma mekanizmasıyla uygulama/static sürümü geri alınır. Eklemeli DB kolonları otomatik düşürülmez; restore kararı kullanıcı/operatördedir. Kod hazırlama/döndürme sonrası DB ve anahtarlar korunur; eski uygulamanın döndürdüğü hash ile önceki şifreli kod uyuşmuyorsa yeni sürüm açık hata verir, kendiliğinden kod üretmez.

Temizlik durumu `cleanup.json` içindedir. Yalnız bu çalışma için oluşturulmuş `ks-v212-qa` sentetik konteyneri ve kendi loopback test servisleri durdurulur; başka proje/süreçler durdurulmaz.
