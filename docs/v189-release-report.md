# KURUMSALSINAV v1.8.9 çalışma raporu

16–17 Aralık 2026 · Başlangıç: temiz v1.8.8. Commit, push, deploy, migration ve canlı DB işlemi yapılmadı. Yeni bağımlılık yok.

## Beş düzeltme

1. **Üst menü:** Tek sticky menü, merkezden simetrik daralır; iki temada da mavi ve yarı saydamdır. İnce cam kenarı ve daralma tamamlandıktan sonra bir kez geçen yansıma bulunur. Yukarı dönüş aynı öğede gerçekleşir. Reduced motion geçişleri kapatır.
2. **Kayan yıldız:** Mevcut 23/31/37/43 saniyelik döngülerin her birine aynı uçuş ikinci kez eklendi. Uçuş süresi, hız, şekil, iz, yön, sabit yıldızlar ve DOM değişmedi. Ortak gökyüzü ana sayfa/giriş arasında aynı kalır.
3. **LGS:** Ayar kaydı bulunmadığında sayaç açık, kullanıcı tarafından istenen tarih **13 Haziran 2027 09.30 Europe/Istanbul** (`2027-06-13T06:30:00Z`). Resmî tarih bayrağı kapalı, kaynak boş. Mevcut yönetici kayıtları bu varsayılanla ezilmez. Yönetim düğmesi doğrudan yapılan yayını “Kaydet ve yayınla” olarak açıklar. Cam sayaç tasarımı korunur.
4. **Veri Güvenliği:** Sade iki belge, korunan alana hareket, derinlikli metal gövde, fiziksel mandal dönüşü/kapanışı ve kapanıştan sonra metal yansıması. İki hesap türü sade biçimde temsil edilir. Bu sahnenin beyaz dikdörtgen zemini kaldırıldı. Şifreleme veya yeni güvenlik özelliği iddiası yok.
5. **Kurum İşlemleri:** 28 saniyelik yedi sahne: 5–8. sınıflar/şubeler → dört deneme geçmişi → farklı öğrenci eğilimleri → %80/%70/%75 şube karşılaştırması → ders/kazanım ve tekrar alanı → tek öğrencinin geçmişi → raporlar. Veriler anonim ve temsilidir. Grafiklerde düşüşler de vardır. Beyaz dış zemin kaldırıldı; yönetim ekranının kendi yüzeyi korunur.

## Menünün gerçek nedenleri

- v186/v188 cam yüzeyi açık temada `--ks-surface` ile %78–88 beyaza karışıyordu.
- Eski `::before` tam genişlikte ve menüden bağımsızdı; genişlik/padding/top geçişleriyle farklı davranıyordu.
- `stabilization.css` içindeki `::after {content:none}` kenar yansımasını kapatıyordu.
- v188'in daha güçlü scrolled seçicisi, genel yazı rengi kuralına rağmen metinleri koyulaştırıyordu.
- Sticky menü daralırken normal akışta kapladığı ilk 84/76 pikselin yanları sayfa zeminini gösteriyordu. Bu başlangıç alanı gece mavisiyle boyandı. Daha güçlü eski `background:transparent` kuralı da hesaba katıldı. Ayrı bir sabit şerit eklenmedi.

`v189.css` bu davranışların tamamını açık seçicilerle tanımlar; eski açılış pseudo katmanı kullanılmaz. Hero boyutu ve anlık SharedSky kırpması korunur. Genel overflow gizleme kullanılmaz. İlk denemeler kabul sayılmadı: görsel inceleme koyu metni, açık yan alanları ve aynı yüksekliğe daralan şube sütunlarını yakaladı. Sütunlar gerçek gösterilen oranlara göre düzeltildi ve oran testi eklendi.

## Sayaç veri akışı ve yayın sonrası işlem

Sayaç ayarı Prisma/veritabanı tablosunda değildir. `CountdownStore`, `STORAGE_DIR/settings/lgs-countdown.json` dosyasını kullanır. Yönetim GET/PUT ve halka açık GET aynı dosyayı okur. PUT atomik dosya değişimi ve revision kontrolüyle doğrudan yayınlar. Halka açık rota `no-store` döner ve disk yanıt önbelleği kapsamına girmez; ana sayfa da `no-store` kullanır. Ayrı bir yayın taslağı yoktur. Önceki boş başlangıç ayarı `enabled:false/date:''` olduğundan sayaç hiç render edilmiyordu. İncelemede ayrıca bir kaydetme API arızası yeniden üretilemedi; mevcut kayıt ve varsayılan davranışı ayrıldı.

İzole tarayıcı testi gerçek yönetim bileşeni → üretim route handler'ları → geçici ayar dosyası → production ana sayfa akışını çalıştırır. Yalnız fixture içinde kimlik doğrulama atlanır; gerçek hesap/DB kullanılmaz. Tarih/saat değişimi, boş kaynakla kaydetme/yayınlama, yönetim ve ana sayfa yenileme, saniyelik değişim, kapatmada DOM'un tamamen kalkması ve kapalı tercihin korunması geçti. UTC hesabı ve süre birimleri ayrıca Node testinde sınandı.

**Canlıda önceden kaydedilmiş kapalı veya boş bir ayar varsa:** yayın sonrasında süper yönetici panelinde tarihi **13.06.2027**, saati **09.30** seçip gösterimi açarak **Kaydet ve yayınla** işlemi yapmalıdır. Kaynak boş kalabilir; resmî doğrulama seçilmemelidir. Bu çalışma canlı ayar dosyasını okumadı/değiştirmedi. Yeni varsayılan mevcut kaydı zorla açmaz.

## Korunan kapsam ve görsel çıktılar

`protected-sources.json`: PDF/Asistan/Optik sahne işlevleri, ortak Sheet/Stage/Exports, LoginSky, giriş SecurityLock, BrandMark, HeroReport, ana sayfa ve v180/v181 CSS kaynakları HEAD ile birebir aynı. v189 CSS yalnız menü, uçuş sıklığı ve iki hedef sahneyi değiştirir. Optik format, eşleştirme, puanlama ve öneri uygulama kodu değişmedi.

Mevcut `optical-analysis.ts`, `exam-analysis-pdf.ts`, kurum öğrenci/sonuç ekranları ve `student-insights.ts` incelendi. Temsil; mevcut sınav geçmişi, ders/kazanım/şube sonuçları, öğrenci incelemesi ve raporlama verileriyle sınırlıdır. Yeni analiz motoru veya canlı kurumsal dashboard eklenmedi; minyatür ekran temsili kompozisyondur.

- [İki animasyonun doğal hızda tam döngüleri](../test-results/v189/institution-and-security-cycles.webm) · kurum 28 s, güvenlik 15 s.
- [Doğal video ara kareleri](../test-results/v189/natural-cycles-contact.png).
- [Kurum gelişim grafikleri](../test-results/v189/films/institution-640-light-9500.png).
- [Güvenlik kompozisyonu](../test-results/v189/films/privacy-640-light-7000.png).
- [Sayaç yayında](../test-results/v189/countdown/enabled.png).

İki tema × iki genişlikte 48 sahne karesi ve reduced motion kontrolü geçti; doğal video ara kareleri görsel olarak incelendi. Şube sütunlarının oranları ayrıca sınanır. Kullanıcı görsel onayı yerine geçmez.

## Kontroller

Node **628/628**, fail/skip/cancel/todo **0**. API production build, Web production build ve Web ayrı TypeScript başarılı. Release HTTP fixture **13/13** başarılı. Öneri etkileşimleri **4/4**, önceki film regresyonu **100 kare**, korunan üç filmin yeni v189 CSS ile regresyonu **60 kare** ve reduced motion başarılı. Dar lint 9 takipli JS/TS dosyasında 0 hata (tam React ESLint değildir); yeni dosyalar build/TypeScript ve doğrudan Node/tarayıcı kontrollerinden geçti. Yardım envanteri 1.230 kontrol. Statik public/build izin kontrolleri hatasız. `git diff --check` başarılı.

Mobilde eski iki satır düzeninin düğmeleri 76/84 px cam yüzeyin dışına taşıyordu; yalnız menü içinde satır yükseklikleri ve boşluklar düzenlendi. Tüm görünür menü bağlantıları/düğmeleri için her karede sınır kontrolü eklendi; hero yüksekliği değiştirilmedi.

Menü kabulü: **3.719 kare**, **8 koşul**, yatay taşma/gökyüzü kaçışı/menü düğmesi taşması **0**; 24 açılış karesinde sol ve sağ kenar pikselleri de gece mavisi. [Menü ara kareleri](../test-results/v189/menu-contact.png). Makine çıktısı `test-results/v189/acceptance.json` içindedir. 1920×1080, 1366×768, 768 ve 375 px; açık/koyu temada yavaş/hızlı aşağı-yukarı hareketler, eşik tekrarları, wheel ve mobil Chrome touch gesture kullanılır. Ara karelerde merkezleme, sabit menü yüksekliği, mavi yüzey, açık yazı rengi, başlangıç zemini, hero geometrisi, gökyüzü sınırı ve yatay taşma ölçülür. Aynı sky DOM/Animation nesnesi ve pageerror kontrolü vardır. Menü geçişleri video olarak da kaydedilir.

```sh
npm test
npm run build -w @optik/api
NEXT_PUBLIC_API_URL=http://127.0.0.1:4184 npm run build -w @optik/web
npx tsc -p apps/web/tsconfig.json --noEmit --incremental false
node tests/e2e/v189-countdown.cjs
node tests/e2e/v189-scroll.cjs
node tests/e2e/v189-films.cjs
node tests/e2e/v189-films.cjs --protected --frames-only
node tests/e2e/v188-suggestions.cjs
node tests/e2e/v188-films.cjs --frames-only
node tests/verify-release.test.cjs
node scripts/lint-v183-changes.cjs
node scripts/help-inventory.cjs --check
node scripts/static-assets-preflight.cjs --with-build
git diff --check
```

Web testleri son build sonrasında yeniden başlatılan yerel 3185 sunucusunu kullanır; countdown ve scroll testleri aynı anda çalıştırılmaz (4184 fixture portunu paylaşırlar). Chrome/Playwright gerekir. Sandbox'ın tarayıcı/socket kısıtına takılan ilk koşular başarı sayılmadı; yerel izinle yeniden çalıştırıldı. Canlı hosting/DB ve gerçek telefon donanımı kabulü yapılmadı. Commit/push/yayın yapılmadı.
