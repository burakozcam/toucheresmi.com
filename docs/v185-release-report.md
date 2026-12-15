# KURUMSALSINAV v1.8.5 sürüm raporu

Çalışma tarihi: 15 Aralık 2026, Europe/Istanbul. Başlangıç: v1.8.4. Ana paket, API, Web, lockfile ve HTML sürüm etiketi **1.8.5**.

Dört çalışma uygulandı: karne açıklamasının kaldırılması, öğrenci/oturum eşleştirmesi ve mevcut kayıt onarımı, ortak SVG tanıtımları, girişten sonraki ikinci bekleme görünümünün kaldırılması.

**Canlı veritabanı okunmadı veya değiştirilmedi. Commit, push, deploy ve migration yapılmadı.** Prisma şeması, migration dosyaları, bağımlılıklar, Aiven/cPanel/Passenger ve quick-publish yapılandırması değiştirilmedi.

## 1. Ana sayfadaki karne açıklaması

Örnek karne görseli ve büyütme bağlantısı korunur. El yazısı açıklama, oklar, “Karneyi tanı” düğmesi ve anlatım zaman çizelgesi kaldırıldı. Kullanılmayan `home-scene-player.tsx` silindi; eski karne anlatımına özgü CSS seçicileri temizlendi.

`hero-report.tsx` artık doğrudan bir `figure` üretir. Görselin genişlik/yükseklik ve en-boy oranı önceden ayrılır; masaüstünde en çok 340, mobilde 300 px genişliğinde dengelenir. Arama, navigasyon, renkler ve örnek karnenin içeriği korunur.

Tarayıcı kabulünün nihai sonucu aşağıdaki kontrol tablosundadır. Ölçüm karne, hero ve onu izleyen başlangıç bağlantılarının konum/yüksekliğini karşılaştırır; karne kaynaklı layout-shift girdilerini ayrıca izler. Her ekran/tema kombinasyonunda sabit pencereli 1,8 saniyelik ölçüm alınır; kaldırılan 13 saniyelik anlatımın DOM öğelerinin bulunmadığı ayrıca denetlenir. Sayfanın bütün harici/yavaş içerikleri için evrensel CLS garantisi değildir.

## 2. Öğrenci eşleştirmesi ve sözel/sayısal oturumlar

### Gerçek kaynaklar ve önceki/sonraki sayılar

Masaüstü ve İndirilenler tarandı. İlgili PDF, sözel/sayısal TXT, tek oturum TXT ve Özdebir/7108/8050 FMT/BLDM kaynakları bulundu. Gerçek kimlikler, ham satırlar ve cevap dizileri depoya eklenmedi.

İndirilenler’deki `sinav-sonuclari (17) (1).pdf`, bağımsız Poppler metin dökümüyle yeniden sayıldı: **45 sayfa/karne, 31 farklı tam ad, ikişer kez geçen 14 ad**. Ayrıca **iki farklı ad yazımı çifti aynı geçerli TC’ye** karşılık geliyor. Dolayısıyla ad sayısı öğrenci sayısını belirlemek için kullanılamaz.

PDF kaynak SHA-256: `7d1fe6f1cf7ac9575aa601db7a3e9a93c31d0f2b6235553ea57e0371c8db305c`.

| PDF incelemesi | Sonuç |
|---|---:|
| Düzeltme öncesi PDF sonuç kaydı | **45** |
| Tam adları aynı olan tekrar çiftleri | **14** |
| Bu 14 çiftte aynı geçerli TC ile doğrulanan | **13** |
| Farklı ad yazımıyla, aynı geçerli TC ile doğrulanan ek çift | **2** |
| Toplam güvenilir birleştirme | **15 çift / 30 kaynak kayıt → 15 sonuç** |
| Kimlik uyuşmazlığı nedeniyle otomatik birleşmeyen | **1 çift / 2 kayıt** |
| PDF’de düzeltme öncesi tam / eksik sonuç | **13 / 32** |
| Güvenilir birleşmeler uygulanırsa güvenli sonuç kaydı | **30** |
| Tamamlanacak ek sözel/sayısal çift | **15** |
| Son durumda tam sonuç / inceleme bekleyen eksik kayıt | **28 / 2** |
| Gerçekten katılmadığı kanıtlanan eksik oturum | **Bu kaynaklarla kesinleştirilemedi** |

**30, canlı veritabanında uygulanmış bir onarımın sonucu değildir.** PDF sayfalarının oturum durumu ile özgün TXT kimlikleri karşılaştırılarak çıkarılmış güvenli onarım sonucudur. Mutlak benzersiz kişi sayısı, kalan kimlik uyuşmazlığı çözülmeden kesinleştirilemez. 31 adına ulaşmak için kayıt birleştirilmedi.

Kalan çiftin sözel kaydındaki TC geçersiz, sayısal kaydındaki TC geçerlidir; ikisinde de güvenilir öğrenci numarası yoktur. Aynı ad otomatik birleştirme için yeterli sayılmadı. Kurum listesinden doğrulama gerekir. Bu iki kayda “gerçekten sınava girmemiş iki öğrenci” denemez.

Asıl hatayı yeniden üreten gerçek dosyalar `ayhan abi özdebir lgs sözel.txt` ve `ayhan abi özdevir lgs.txt`: **21 + 21 fiziksel kayıt**. Sayısal dosyanın `(1)` kopyası da aynı içerik açısından kontrol edildi. Diğer sekiz tam PDF kaydının tamamı bu iki TXT’ye aitmiş gibi gösterilmedi.

| Aynı gerçek 42 kaynak kaydı | v1.8.4 | v1.8.5 |
|---|---:|---:|
| Önce sözel, sonra sayısal | 37 kayıt / 5 tam | **22 kayıt / 20 tam** |
| Önce sayısal, sonra sözel | 38 kayıt / 4 tam | **22 kayıt / 20 tam** |
| Tek yüklemede iki oturum | 22 kayıt / 20 tam | **22 kayıt / 20 tam** |
| Birleşmiş sonuca sözel dosyayı tekrar yükleme | 54 kayıt / 5 tam | **22 kayıt / 20 tam** |

22 kaydın ikisi kimlik kontrolü bekleyen ayrı oturumlardır. Kaynak sayıları, cevaplar ve kitapçıklar değiştirilmedi. **1.890/1.890 cevap konumu**, hem kaynak kayıt → birleşmiş kayıt karşılaştırmasında hem bağımsız sabit sütun referansında korundu. Boş konumlar sayıya dahildir.

Bu gerçek kabulde **yapısal prob anahtar** kullanılır. GİS-2’nin doğrulanmış özgün cevap/kitapçık çapraz anahtarı bulunmadığından bu ölçüm resmî GİS-2 doğru/yanlış veya puan kabulü değildir. Üretim kodu sınavın mevcut geçerli profilini kullanır; anahtar/profil değiştirilmedi. Sentetik 90 soruluk kabulde mevcut 500’lük profil, özel profil, eksik oturum ve gerçek boş cevap ayrımı testlidir.

### Teknik kök neden ve akış

Sorun PDF üretiminden başlamıyor. FMT okuyucusu fiziksel alanları doğru ayırıyor; aynı dosyadaki 1/2 Özdebir kayıtları birleştirilebiliyor. Hata, **ayrı zamanlarda yüklenen veya önceden kaydedilmiş veriler `mergeStudentData`/`studentMatcher` üzerinden birleştirilirken** oluşuyor.

TC’si bulunan fakat numarası bulunmayan öğrencide `studentNo: ""` saklanıyor. `studentNo ?? id`, boş metni seçiyor. Önceki numara anahtarı bu kayıtları ortak `8:` kovasına alıyordu. Aynı geçerli TC adayı bulunmasına rağmen bu kovadaki başka bir öğrencinin TC’si “numara ve TC farklı kişileri gösteriyor” kontrolünü tetikliyordu. Böylece güvenilir eşleşme engelleniyor, sıra bağımlı mükerrer snapshot’lar oluşuyordu. Puan, sıralama, katılım ve PDF bu ayrılmış sonuçları kullanıyordu. Geçersiz TC ve boş numaralı fiziksel kayıtların tekrar yüklenmesinde de güvenilir bir tekrar kanıtı yoktu.

Akış yerinde düzeltildi:

1. FMT/BLDM çözümleme ve fiziksel cevap alanları korunur. Özdebir oturum belirteci, kitapçık, TC, numara, sınıf/şube ve kurum kodu ayrı okunur.
2. Boş, sıfır dolgu, maskeli ve üretilmiş `tc-`/`row-` kimlikleri öğrenci numarası eşleştirme anahtarı olamaz. Gerçek numaraların başındaki sıfırlar mevcut ortak kuralla normalleştirilir.
3. Aynı geçerli TC farklı numaraları bağlayabilir. TC’siz kayıt güvenilir kurum numarası ve destekleyici ad bilgisiyle eşleşebilir. Yalnız TC / yalnız numara arasındaki köprü, yetkilendirilmiş kurum/yıl kayıtlarından gelir; adla köprü uydurulmaz.
4. Türkçe/boşluk farkları, ad-soyad sırası ve bağımsız kısaltılmış ad alanları destekleyici kanıt olarak ele alınır. Şubesi boş kayıt, eşleşen oturumun şubesiyle tamamlanabilir. Çelişen geçerli TC, farklı kurum/sınav, farklı dolu kurum kodu ve belirsiz numara çakışmaları zorla birleşmez.
5. Tam fiziksel satırın sunucu anahtarıyla HMAC izi, aynı kaydın tekrarını tanır. Bu bir öğrenci kimliği veya portal yetkisi değildir. Ham satır tutulmaz; izler public DTO ve kurum yanıtlarından çıkarılır. Kontrollü manuel onarım sonrası aynı özgün dosyanın tekrarı da yeni öğrenci oluşturmaz.
6. Kayıt işçisi eski snapshot’taki güvenilir tekrarları yeni yüklemeyi kaydetmeden önce normalleştirir. Sonuç okuma/toplama yolu aynı eşleştirme kurallarını kullanır.
7. Mevcut `opticalSummary`, sıralama, kıyas/istatistik ve PDF/Excel akışı tek sonuç kaydını kullanır. Dersler kendi kitapçıklarıyla kalır; eksik oturuma cevap üretilmez. Aynı oturumun çelişkili cevapları açık kontrollü güncelleme dışında değiştirilmez.

Her yüklemede **tek FMT** seçimi korunur. FMT adı kimliğe eklenmedi. Özdebir/7108/8050 çapraz yüklemeleri, ters sıralama, tek/parçalı oturum ve tekrar yükleme regresyonları vardır.

### Önceden kaydedilmiş hatalı sonuçları yönetim panelinden düzeltme

1. **Sonuç Verisi Düzenle** ekranında kurum, yayınevi ve sınavı seçip **Verileri aç** düğmesini kullanın.
2. **Güvenilir oturum eşleşmeleri**, kaynak/sonuç sayısını ve hangi öğrencinin kaç kaynak kayıttan birleştiğini gösterir. **Güvenilir birleştirmeleri önizlemeye ekle** ile değişikliği hazırlayın.
3. **Otomatik birleştirilmeyen eşleşme adayları** bölümünde geçerli TC çelişkileri ve kimlik kanıtı yetersiz kayıtlar ayrı açıklanır. Bu liste otomatik eşleştirme yapmaz.
4. Kurum listesinden doğrulanan belirsiz çift için mevcut **Manuel öğrenci / oturum eşleştirme** bölümünü kullanın. Geçerli TC, kurum, sınıf veya cevap çelişkisi varsa işlem reddedilir. Geçersiz optik kimlik için yalnız açıkça incelenmiş manuel eşleştirme mümkündür.
5. **Değişiklikleri önizle** ve ardından **Onayla ve yeni revizyona kaydet** kullanılır. Önizleme yazmaz; süreli HMAC onayı kullanıcı, kurum, sınav, değişiklik ve snapshot sürümüne bağlıdır. Eski veri değişmişse yeniden önizleme gerekir.

Kayıt işlemi seri hale getirilebilir transaction içinde yeni revizyonlar üretir; eski snapshot’lar ve TXT arşivleri silinmez. Geçmiş revizyonlara ve kaynak sonuç kimliklerine bağlantı korunur. Hesap erişim grant’leri ve mevcut StudentPortal grant’leri doğrulanmış hedefe taşınır; portalın oturum/kimlik anahtarı yeniden yazılmaz. Kurum/yıl veya kimlik çelişkisinde işlem durur. Öğrenci yayını kontrol için kapanır; yönetici sonucu inceleyerek mevcut yayın mekanizmasını kullanır.

Aynı güvenilir onarım tekrar istendiğinde yeni bir birleştirme bulunmaz. Sonraki TXT yüklemeleri için normal okuyucu grant aktarımı da portal bağlantısını korur. Gerçek DB transaction/hosting kabulü yapılmadı; bu yollar bellek içi Prisma double’ları ve gerçek worker ile test edildi.

## 3. Ortak hareketli SVG illüstrasyonları

`promo-illustration.tsx` içinde KurumsalSınav’a özgü 12 çizim türü vardır. Stok görsel, harici servis veya yeni animasyon bağımlılığı kullanılmadı. Ortak marka işareti, sınırlı mavi/altın paleti, kâğıt yüzeyler, çizgi kalınlıkları ve tipografi kullanılır.

| Envanter | Son durum |
|---|---|
| Ana sayfa Optik Değerlendirme / karne | Cevap formu → FMT/anahtar denetimi → tek SVG karne; `75%` tek metin öğesi |
| Ana sayfa Öğrenci Asistanı | Kişisel sonuçlardan tekrar önerisine bağlantı |
| Ana sayfa Veri Güvenliği | Kurum → yetki kalkanı → öğrencinin kendi karnesi |
| Ana sayfa Kurum İşlemleri | Kayıt → değerlendirme → analiz → karne |
| Ana sayfa PDF/Görsel Araçları | Kaynak belge → düzenleme → cihazdaki çıktı |
| `home-demos.tsx` alternatif yerleşimleri | Karne, güvenlik, FMT, sınav analizi, toplu raporlama, açık uçlu örnek ve asistan ortak SVG’lere bağlandı |
| `feature-discovery.tsx` alternatif yerleşimleri | Duyuru, rehber, zamanlanmış paylaşım ve belge tanıtımları ortak SVG’lere bağlandı |
| Kullanılmayan el yazısı oynatıcı | Kaldırıldı |
| İşlevsel eğitim denemeleri / gerçek panel ve karne | Yeniden tasarlanmadı; mevcut işlevler korunur |
| Özel yıldızlı giriş, yıldız/kayan yıldız ve kilit çizimi | Tasarımı ve animasyon kodu korunur |

Ana sayfa beş illüstrasyon kullanır; 12 türün tamamı ayrıca yerel tarayıcı fixture’ıyla kontrol edilir. `640 × 440` SVG koordinat alanı ve sürekli ayrılan kontrol satırı, grafik/yazı/kontrol üst üste binmesini önler. Animasyonlar yükseklik değiştirmez. Yeniden izleme ve durdurma düğmeleri vardır. IntersectionObserver, gizli sekme ve `prefers-reduced-motion` animasyonları durdurur. Açık/koyu renkler mevcut tema değişkenlerinden gelir.

## 4. Girişten sonraki ikinci bekleme ekranı

İkinci görünüm, `panel/page.tsx` yetkilendirme tamamlanmadan çıplak `.panel-session-screen > SessionGate` döndürdüğünde oluşuyordu. Bu yapı yıldızlı giriş bağlamının dışında açık renk kart, kilit ve karakter dizisini yeniden gösteriyordu. Genel rota `loading.tsx` iskeleti de geçişte ayrı bir görünüm oluşturabiliyordu.

Panel yetki kontrolü, panel rota yükleyicisi ve girişten panel hazırlığı sırasındaki genel rota yükleyicisi artık aynı **LoginSessionScreen + LoginSky + SessionGate** bileşenlerini kullanır. Yıldızlar, kayan yıldızlar ve özel kilit tasarımı değiştirilmedi. Yıldızsız ikinci kart hiç oluşturulmaz; önceki özel geçiş, panel yetkisi doğrulanana kadar sürer. Panel hazırlık mesajı tekrar eden ikinci “Panel hazırlanıyor…” ekranı olarak sunulmaz.

Mevcut 15 saniyelik gerçek istek zaman aşımı, yeniden deneme, MFA, parola değiştirme zorunluluğu ve canlı hesap/rol denetimi korunur. Yapay bir başarı gecikmesi eklenmedi. `authorized` yalnız mevcut hesap kontrolünden sonra açılır; bu görsel değişiklik yetki kanıtı değildir.

Tarayıcıda normal giriş, MFA sonrası giriş, 5 saniye geciken hesap yanıtı, doğrudan panel/yenileme ve 401 ile reddedilen oturum test edilir. RAF/DOM takibi yıldızsız kart, genel iskelet, boş ekran ve yetki yanıtından önce panel içeriğini sayar. API yanıtları kontrollü localhost fixture’larıdır; canlı MFA sağlayıcısı veya kurum hesabıyla doğrulama yapılmadı.

## Kontroller ve v1.8.4 regresyon kabulü

| Kontrol | Sonuç |
|---|---|
| Başlangıç `npm test` | **555/555** |
| Nihai `npm test` | **579/579; fail/skipped/cancelled/todo 0** |
| Yeni regresyonlar | **24/24**, tam pakete dahil |
| API TypeScript | Geçti: `npx tsc -p apps/api/tsconfig.json --noEmit --incremental false` |
| Web TypeScript | Geçti: `npx tsc -p apps/web/tsconfig.json --noEmit --incremental false` |
| API production build | Geçti: `npm run build -w @optik/api` |
| Web production build | Geçti: `NEXT_PUBLIC_API_URL=http://127.0.0.1:4184 npm run build -w @optik/web`; Node **22.23.5** |
| GİS-2 gerçek kaynakları | **45 karne / 31 ad / 14 tekrar; 15 güvenilir çift; 42 TXT satırı → 22 güvenli kayıt; 1.890/1.890 bağımsız fiziksel cevap konumu** |
| Ek Özdebir yapısal kabulü | Yedi dosyada **1.452** satır; 5/6/7/8. sınıf sırası ve tekrar kararlılığı; ayrıca tek oturum **1 kayıt**, ret 0 |
| Önceki üç gerçek PDF, yerel okuyucu döngüsü | **75/75 öğrenci, 6.735/6.735 cevap**; AKBİM **67/67** |
| Nihai üretim Chrome / ana sayfa | **1366/768/375 px × açık/koyu**; karne kaynaklı CLS **0**, ölçülen konum/yükseklik farkı **0 px**, taşma **0**; yeniden izleme/durdurma, ekran dışı durma ve azaltılmış hareket geçti |
| Tüm SVG türleri | **12 × 3 boyut × 2 tema = 72 kontrol; taşma ve metin çakışması 0** |
| Nihai giriş geçişi | **5 senaryo geçti**; yıldızsız kart **0**, rota iskeleti **0**, boş ekran **0**, yetkisiz panel karesi **0**, pageerror **0** |
| Gerçek PDF.js worker / üretim Chrome | **11 gerçek worker oturumu**; 75/75 indirme/okuyucu döngüsü, tam TC gösterim/düzenleme, dışlama iptal/kabul, sıfır kayıt engeli; pageerror **0**, öğrenci verili ağ isteği **0** |
| Dar değişiklik lint kontrolü | Geçti; tam TypeScript/React lint paketi değildir |
| Statik izinler | Public **126 dosya / 15 klasör**, derlenmiş static **165 dosya / 54 klasör**; hata **0** |
| `git diff --check` | **Geçti** |

Mevcut 555 testin beklentileri değiştirilmedi; test silinmedi, skip/only eklenmedi. Eski handler testlerinin `unit-security-fixtures.ts` dosyasına yalnız yeni portal-grant okuması için boş liste double’ı eklendi. Yeni anonim fixture gerçek dosyalardaki boş/dolu alanları ve kimlik eşitliği yapısını korur; ad, numara ve TC içermez. Cevaplar sentetik üretilir. Gerçek cevap kabulü yalnız yerel harici kaynakları okuyup toplamları yazan betikte yapılır.

Ek 1.452 satır kabulü de yapısal prob anahtar kullanır. Gerçek tek oturum dosyası mevcut anonim O8126 karne referansıyla eşleşmedi (**cardMatches 0**); gerçek puan doğruluğu doğrulanmış gibi raporlanmadı. Bu eksiklik GİS-2 eşleştirme kök nedeninin ve fiziksel sütun korumasının doğrulanmasını engellemez.

Üç PDF kabulünde kurum kodu isteğe bağlı, tam TC dönüştürücüde açık/düzenlenebilir, yardımcı alan eksiklikleri engelleyici değildir. 7108 satırı 171 karakter, UTF-8 ve CRLF olarak kalır; kaynak cevaplara ve 7108/FMT yerleşimine değişiklik yoktur.

## Dosyalar

- API: `optical-core.ts`, `optical-student-matching.ts`, `result-data.ts`, `cpu-worker.ts`, `result-edit-core.ts`, `result-edit.ts`, `reader-grants.ts`, `institution-privacy.ts`.
- Web: `hero-report.tsx`, `home-scenes.tsx`, `home-demos.tsx`, `feature-discovery.tsx`, yeni `promo-illustration.tsx` ve `v185.css`, `layout.tsx`, genel `loading.tsx`, yeni `panel/loading.tsx`, `panel/page.tsx`, `panel/result-editor.tsx`.
- Eski anlatım CSS temizliği: `styles.css`, `home-campus.css`, `stabilization.css`, `v161.css`, `v169.css`, `v177.css`, `v178.css`; kaldırılan `home-scene-player.tsx`.
- Yardım envanteri: `apps/web/app/panel/help-controls.json`, `docs/v139-help-inventory.json`; mevcut kontrol kimlikleri korunur.
- Test/kabul: yeni `tests/v185.test.ts`, `tests/fixtures/v185/anonymous-source-shape.json`, `tests/fixtures/v185/source-baseline.json`, `scripts/verify-v185-local.cjs`, `tests/e2e/v185-browser.cjs`, `tests/e2e/v185-illustrations.cjs`; `tests/run.ts`, `tests/unit-security-fixtures.ts`.
- Sürüm: kök/API/Web `package.json`, `package-lock.json`, `index.html`; mevcut Web sürüm gösterimleri ana manifestten gelir.
- Teslim: bu rapor. Yerel sentetik ekran görüntüleri ve kabul JSON’ları Git dışındaki `test-results/v185/` içindedir. Gerçek öğrenci ekran görüntüsü saklanmaz.

## Tekrar çalıştırma

```sh
npm test
npx tsc -p apps/api/tsconfig.json --noEmit --incremental false
npm run build -w @optik/api
NEXT_PUBLIC_API_URL=http://127.0.0.1:4184 npm run build -w @optik/web
npx tsc -p apps/web/tsconfig.json --noEmit --incremental false
node --import tsx scripts/verify-v184-local.cjs /home/burak/Masaüstü
node --import tsx scripts/verify-v182-local.cjs /home/burak/İndirilenler
pdftotext -layout '/home/burak/İndirilenler/sinav-sonuclari (17) (1).pdf' /tmp/v185-report-source.txt
node --import tsx scripts/verify-v185-local.cjs /home/burak/İndirilenler /tmp/v185-report-source.txt
node scripts/lint-v183-changes.cjs
node scripts/static-assets-preflight.cjs --with-build
git diff --check
```

Web TypeScript kontrolünü build ile aynı anda çalıştırmayın; Next’in yeniden oluşturduğu `.next/types` ağacıyla yarışır. Kontroller nihai derlemeden sonra ayrı çalıştırıldı.

Tarayıcı kabulü için üretim Web’i `NEXT_PUBLIC_API_URL=http://127.0.0.1:4184 npm run start -w @optik/web -- --hostname 127.0.0.1 --port 3184` ile açın. `node tests/e2e/v185-browser.cjs`, ardından `node tests/e2e/v185-illustrations.cjs`, ardından `node --import tsx tests/e2e/v184-browser.cjs /home/burak/Masaüstü` çalıştırın. İlk ve son test 4184’te kendi izole localhost fixture’ını açar; eşzamanlı çalıştırılmaz. Playwright ve Chrome gerekir. Kaynak PDF/TXT referansları aynı SHA-256 ile bulunmalıdır. Poppler metin referansı da ayrıca hash ile kontrol edilir; sürüm/çıktı farkı varsa gerçek kaynak yeniden incelenmelidir.
