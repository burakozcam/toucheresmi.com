# Kurumsal Sınav — v2.1.0 hedef çalışması sonuç raporu

21 Aralık 2026. Temel HEAD `e457ebc98bbfdf0bd7d9e63da6f0e302be6313aa`. **Yerel geliştirme ve aşağıda belirtilen kabuller tamamlandı; bütün v2.1.0 kapsamı tamamlanmış sayılmıyor. Paket sürümü 2.0.2 olarak bırakıldı ve aday yayına hazır ilan edilmedi.** Genel lise değerlendirme kapsamı, YKS öğrenci gelişim erişimi ve aşağıdaki diğer açık kabuller kapanmadan sürüm numarası artırılmadı.

Commit, push, deploy, canlı DB bağlantısı, migration uygulaması, gerçek öğrenci kaydı silme, Aiven taşıması veya BurakWeb erişimi yapılmadı. Sentetik HTTP modelleri gerçek Prisma Client/DB bağlantısı kurmaz. Önceki SEO çalışmasının 45 dosyalık başlangıç durumu ve 54 migration checksum'u Git dışındaki `test-results/v210-release/baseline.json` ile kaydedildi.

## 1. Aşama kabul tablosu

Durumlar yerel kanıt kapsamındadır; birim testinin geçmesi canlı hizmetin doğrulandığı anlamına gelmez.

| Aşama | Durum | Sonuç ve kalan sınır |
| --- | --- | --- |
| 1 Teknik envanter | Tamamlandı ve doğrulandı | Kaynak, şema, işletim ve test envanteri aşağıda; canlı durum ayrıca doğrulanmadı. |
| 2 Gizlilik/KVKK | Kısmen tamamlandı | Minimizasyon, kesin eşleştirme, başvuru merkezi ve taslaklar var. Eski verinin imhası yapılmadı; hukuk, aktarım, gerçek saklama ve temsil süreçleri açık. |
| 3 Toplu Excel | Tamamlandı ve doğrulandı | Önceki iki işlik kuyruk/tekilleştirme korundu; yönetim listesi ve yükleme listesi 25'lik sayfalar, sorular ihtiyaç halinde geliyor. Önceki 58/102/250 DB kabulü yeniden yapılmadı. |
| 4 Yayınlama | Tamamlandı ve doğrulandı | Mevcut taslak/yayın/cache ayrımı korundu; gerçek sınav tarihine göre aralık filtresi eklendi, arama ve yenilemede korunuyor. Canlı yayın yapılmadı. |
| 5 Gösterim adları | Önceden tamamlanmış, korundu | Orijinal isim, mevcut gösterim yardımcısı ve slug'lar korunuyor. |
| 6 TYT/AYT/YDT/lise | Kısmen tamamlandı | Mevcut TYT/AYT/YDT net/puan profili motorları korundu, TC'den ayrıldı. LISE_GENEL anahtar yönetimi var; bu tür için bağımsız genel değerlendirme akışı tamamlanmadı. |
| 7 Öğrenci karneleri | Kısmen tamamlandı | TYT ve AYT gerçek motor çıktılarıyla PDF/cevap/kazanım/grafik kabulü var. YDT ve farklı özel profiller için ayrı uçtan uca PDF örnek kabulü yapılmadı. |
| 8 Açık TYT bağı | Tamamlandı ve doğrulandı | Aynı kurum, doğrulanmış öğrenci ID'si ve güncel açık kaynak bağı korunur; rapor ayrıca tam numara/adı doğrular. Arama/tarih/25'lik sayfalama, 126 kaynak ve 6. sayfa kabul edildi. Yeni resmî puan formülü eklenmedi. |
| 9 Kurum/sınıf raporları | Kısmen tamamlandı | Kaynak bazlı PDF, sınıf/şube ortalamaları, net dağılımı, öğrenci listesi, mevcut Excel ve 250 sınırında ZIP var. Kurumun farklı kaynaklarındaki tüm kayıtlarını birleştiren genel rapor/katılım nüfusu ve toplu tarihsel kazanım karşılaştırması tamamlanmadı. |
| 10 Gelişim merkezi | Kısmen tamamlandı | Mevcut LGS öğrenci erişiminde 3/5/10 karşılaştırılabilir sonuç; YKS yönetici PDF'sinde son 5 kayıt ve sentetik demoda 3/5/10. YKS geçmişini mevcut öğrenci hesabına bağlayan yeni self servis yetki modeli kurulmadı. |
| 11 FMT | Tamamlandı ve doğrulandı | Orijinal FMT'ler değişmedi; bilinen hassas hücreler boşlukla temizlenir, konum/kodlama/cevaplar korunur. Bilinmeyen veya çakışan düzen kabul edilmez. |
| 12 Auth/oturum | Kısmen tamamlandı | Mevcut parola/e-posta/MFA/CSRF/iptal/logout kontrolleri korundu; uzun rapor sonunda oturum yeniden doğrulanır. Google giriş kaynakta zaten kapalı hazırlık durumundaydı; çalışan OAuth kabulü yok. |
| 13 Akıllı arama | Önceden tamamlanmış, korundu | Mevcut sıralı SQL arama, alias ve gösterim davranışları korundu; yeni tarih sınırları parametreli SQL'e taşındı. Ham terim geçmişi kaydı kapatıldı. |
| 14 Üyeliksiz demo | Tamamlandı ve doğrulandı | `/demo`: sentetik LGS/TYT/AYT, kurum/sınıf ve gelişim görünümleri, indirilebilir sentetik TYT PDF. Hesap, DB ve öğrenci dosyası gerektirmez. |
| 15 SEO | Harici doğrulama gerekiyor | Önceki 25 URL ve teknik kazanımlar korundu; yeni demo sitemap'te. Yerelde 52 URL kabulü var; Google indeks/organik büyüme ve CGI hosting düzeltmesi açık. |
| 16 Ana sayfa kilidi | Tamamlandı ve doğrulandı | Yalnız ana sayfaya özel metal/mekanik kilit; reduced motion ve mevcut duraklatma davranışı. Giriş kilidi/yıldızlar/kampüs korunur. |
| 17 Sistem sağlığı | Kısmen tamamlandı | Mevcut admin ekranında yayımlanmış anahtar, sınırlı eski yükleme hata/bekleme ve geciken gizlilik başvurusu sayımları eklendi. Otomatik 60 sn yenileme kaldırıldı. Gerçek DB/hosting metrikleri ve bu ekranın tüm yeni durumları için tarayıcı kabulü yapılmadı. |
| 18 Gizlilik analitiği | Harici doğrulama gerekiyor | Kalıcı aylık ziyaretçi UUID'si ve ham arama toplama kaldırıldı; isteğe bağlı sayaçlar yapılandırma onayı ve kullanıcı izni ister. GA4/GTM hesap/container ve gerçek ağ yapılandırması ayrıca doğrulanmalı. |
| 19 Performans | Kısmen tamamlandı | 18 önce/sonra laboratuvar koşumu, sınırlı liste yanıtı ve 24 karne ZIP ölçüldü. Gerçek DB planı/yükü, hosting RAM/CPU ve saha CWV ölçülmedi. |
| 20 UX | Kısmen tamamlandı | Altı temel rota için 48; katalog/yönetim için 16 ek genişlik/tema koşulu geçti. Her değişmiş yönetim/hesap ekranı için tam UX/WCAG denetimi yapılmadı. |
| 21 Test/AGENTS | Tamamlandı ve doğrulandı | Risk bazlı AGENTS, 712/712 test, derlemeler ve aşağıdaki kabul kanıtları. Çelişen eski eşleştirme testleri yeni kesin kurala göre güncellendi. |
| 22 Yayın hazırlığı | Tamamlandı ve doğrulandı | Quick Publish/DB kapısı/rollback için 45 yerel test, 54 migration ve korunan dosya kontrolü; uygulanmamış yayın planı hazır. |
| 23 Son kabul | Kısmen tamamlandı | Rapor ve manifest hazır. Açık teknik/harici maddeler var; v2.1.0 sürüm yükseltmesi ve yayın yapılmadı. |

## 2. Başlangıç envanteri ve korunan işler

Sınıflandırma tüm canlı dağıtımın sertifikası değildir. Eski raporlardaki kazanımlar bu sürüme yeniden yazılmadı.

| Alan | Sınıf | Kaynakta doğrulanan durum |
| --- | --- | --- |
| API/Web ve Prisma | Tamamlanmış ve doğrulanmış | Express/Next.js 15.5.29, mevcut şema ve 54 migration; iki uygulama derleniyor. |
| Parola, e-posta, MFA, iptal ve CSRF | Tamamlanmış ve doğrulanmış | Mevcut auth/güvenlik regresyonları geçti. Gerçek SMTP teslimi, TLS topolojisi ve sağlayıcı hesapları harici. |
| Google OAuth | Eksik | `google-auth-policy.ts` açıkça preparation-only; tüm roller için kapalı, OAuth token kabul rotası yok. Bu çalışmada açılmadı. |
| Kurum/bayi/öğrenci yetkileri | Mevcut ancak iyileştirme gerekiyor | Kurum kapsamı ve mevcut capability modeli kullanıldı. YKS self servis öğrenci bağı ve kurumun paylaşım/denetim işlerinin tek merkezden tamamlanması açık. |
| Öğrenci eşleştirme | Hatalı | TC/hash fallback, numara sıfırlarını silme ve bazı eksik kimlik eşleşmeleri vardı; yeni kural aşağıda uygulandı. |
| TXT/DAT, FMT ve arşivler | Mevcut ancak iyileştirme gerekiyor | Güvenilir düzenler var; hassas hücrelerin tarayıcı/parser/yeni arşivde temizlenmesi eklendi. Eski dosya/yedek temizliği yapılmadı. |
| LGS ve TYT/AYT/YDT motorları | Tamamlanmış ve doğrulanmış | Doğru/yanlış/boş/iptal/alternatif ve mevcut puan profilleri korunur. Lise genel değerlendirme ayrı eksik. |
| Toplu cevap anahtarı Excel | Tamamlanmış ve doğrulanmış | Önceki kuyruk, en fazla iki paralel iş, 45 sn süre sınırı, digest/yeniden deneme ve açık yayın onayı korundu. |
| PDF/Excel | Mevcut ancak iyileştirme gerekiyor | Mevcut LGS/Excel korunur; TYT/AYT karne ve kurum PDF/ZIP eklendi. Eksik kapsamlar kabul tablosunda. |
| Paylaşımlar/cache | Tamamlanmış ve doğrulanmış | Mevcut süreli/iptal edilebilir yetki modelleri, özel veri no-store ve public cache bariyerleri korundu. Üretim proxy davranışı harici. |
| SEO | Tamamlanmış ve doğrulanmış | Devralınan teknik/25 içerik URL'sinin yerel kabulü korunur. Search Console ve organik sonuçlar harici. |
| Veri yaşam döngüsü | Mevcut ancak iyileştirme gerekiyor | Eski TC/telefon alanları, arşivler ve log politikaları var; minimizasyon/onay kapıları eklendi, gerçek imha yapılmadı. |
| Quick Publish/rollback | Tamamlanmış ve doğrulanmış | Mevcut kısıtlı build/Client/hosting/kilit/yedek kapıları ve 45 test; gerçek hosting yayını harici. |

Önceki toplu yükleme kanıtı [18 Aralık raporundadır](v210-phase1-report.md); 58/102/250 sentetik senaryoların tarihsel DB kabulü bu görevde yeniden çalıştırılmadı. Şimdiki tam paket ilgili mevcut kuyruk/tekilleştirme birim regresyonlarını içerir. [Önceki SEO sonuçları](seo-2026-12-20-results.md) ayrı tarih ve ölçüm kapsamını korur.

## 3. Yeni özellikler ve düzeltilen akışlar

**Büyük listeler:** yönetim ilk istekte 25 metadata kaydı alır; soru JSON'u düzenleme açılana kadar tarayıcıya gelmez. Liste sorgusu metadata sayfası + toplam + yalnız seçili ID'lerin soru/kitapçık özetini kullanır. Soru içeriği PostgreSQL'de özet hesabında okunabilir; DB'nin hiç soru okumadığı veya sorgu sayısının azaldığı iddia edilmez. Eski parametresiz tam liste API sözleşmesi korunur. Yükleme dosyaları bellekte kalır, 25'er gösterilir; kalıcı tarayıcıya dosya yazılmaz. Sayfa yenilenirse dosya yeniden seçilir, mevcut digest aynı kaydı atlar.

**Tarih:** katalog ve sıralı aramada başlangıç/bitiş gerçek takvim tarihi olarak doğrulanır. Bitiş dahil, ertesi gün hariç sınır kullanılır; aralık ters ise 400. Tarihsiz sınava tahmini tarih eklenmez. Filtreler arama formu ve sayfalamaya taşınır; filtreli URL noindex. TYT kaynak seçiminin tarihi ise açıkça yükleme tarihidir; sınav tarihiyle karıştırılmaz.

**Gizlilik merkezi:** mevcut panel ve `/gizlilik-basvurusu` üzerinden gerçek oturum kontrolü; kurum kapsamlı üç kayıt kaynağında 25'lik arama, güvenli/formül kaçışlı sayfa CSV'si, beş tür başvuru, kendi başvurularını listeleme/özel ayrıntı, admin gelen kutusu/sorumlu üstlenme, 30 gün ve son üç gün uyarısı. Başvuru metni mevcut özel SupportTicket'tadır; yeni audit yalnız işlem/ID/kapsam içerir. Üye başka kişinin başvurusunu okuyamaz. Düzeltme ve paylaşım iptali mevcut yetkili ekranlardan yürür; bu merkez yeni, genel bir toplu silme veya bütün paylaşımları iptal motoru değildir. Mevcut denetim ekranı admin kapsamındadır; kurumlara yeni genel audit görüntüleme yetkisi verilmedi.

**Saklama:** hukuken onaylanmamış süreler `null`, otomatik kalıcı imha kapalı. Kurumun beş kayıt grubuna ait sayım dry-run'ı silinen kayıt 0 ve imhaya uygunluk bilinmiyor döner; bu önizleme gerçek silme yetkisi vermez. Audit, observability ve ham arama bakımındaki imha davranışları açık onay bayrağı ister. Geçici ZIP iş bitimi/hata/iptalde temizlenir. Eski kalıcı veriler ve yedekler değişmedi.

**Analitik/sağlık:** ham arama terimi kayıt isteği kaldırıldı, sunucu bu kaydı yapmıyor. Aylık ziyaretçi kimliği üretilmiyor, eski tarayıcı anahtarı kaldırılıyor. Birinci taraf sayaç hem istemci hem sunucu yapılandırma onayı ve kullanıcı tercihi ister; GA4/GTM mevcut onay ve özel sayfa dışlama kurallarını korur. İsteğe bağlı hizmet onaylı değilken banner kendiliğinden açılmaz; tercih bağlantısı erişilebilir. Bu çalışma herhangi bir izlemeyi açmadı. Sağlık sayıları kendi kapsamını açıklar; eski UploadBatch son 7 günü, bütün Excel girişimleri gibi sunulmaz. Node/OS RAM bilgisi hosting hesap kotası olarak gösterilmez.

## 4. TC/telefon veri akışı ve kesin öğrenci eşleştirme

| Konu | Önce | Sonra |
| --- | --- | --- |
| Bilinen optik kaynak | Kimlik hücresi parser/arşiv/hash akışına girebiliyordu | Tarayıcı aynı genişlikte boşluk koyar; sunucu/parser/yeni arşiv de temizler. |
| Dosya bütünlüğü | Kişisel hücreler ham kaynakta kalabiliyordu | Doğrulanmış FMT sınırları; BOM, UTF-8/Windows-1254/ISO-8859-9/UTF-16, CRLF ve cevap blokları korunur. |
| Bilinmeyen düzen | Güvenli silinecek konum bilinmiyordu | Tahmin edilmez, özel akış kapalı hata verir; doğrulanmış FMT gerekir. |
| Kalıcı yeni kayıt | TC/hash/şifreli alanlar yeni snapshot'a kopyalanabiliyordu | Yeni parser/merge/revizyon verisinde gereksiz tanımlayıcılar çıkarılır; JSON yanıtlarında adlandırılmış alanlar temizlenir. |
| Eşleştirme | TC/hash, numara tek başına veya sıfır silme fallback'leri | Kurum + tam numara + normalize tam ad; eksik/çakışan kayıt manuel kontrol. |
| Giriş | Numarayla sonuç oturumu yolu vardı | Numara tek başına erişim yolları 403; mevcut hesap/kod/grant yetkisi gerekir. |
| Çıktı | Bazı PDF/Excel yollarında TC çözme/sütun vardı | Bu çıktılardaki TC çözme ve sütunlar kaldırıldı. |
| Telefon | Bazı hesap/iletişim/yönetim formlarında talep ediliyordu | Form talepleri kaldırıldı; yeni JSON yazma istekleri gereksiz adlandırılmış TC/telefonu reddeder. Eski DB alanları silinmedi. |

Yeni normalizasyon Türkçe harfleri, Unicode ve gereksiz boşlukları eşler; baştaki sıfırları korur. Aynı numara/farklı ad, aynı ad/farklı numara veya normalizasyonla birden fazla aday otomatik birleşmez. Kaynak tekrarının aynı satır kimliğiyle idempotent olması kişi eşleştirmesi değildir. Eski öğrenci ID'leri/FK'leri ve kişisel kod/grant ilişkileri yeniden numaralandırılmadı; toplu tarihsel yeniden eşleştirme yapılmadı. Belirsiz eski kayıtlar manuel düzeltme gerektirebilir.

Global JSON filtresi yalnız belirli alan adlarını işler; serbest açıklamadaki bütün kişisel içeriği tespit eden DLP sistemi değildir. Kullanıcıya gereksiz kimlik bilgisi yazmaması açıklanır, açıklamalar özel başvuruda tutulur. Eski arşiv, audit, indirilmiş dosya ve yedeklerin tamamen temizlendiği iddia edilmez. [Veri envanteri ve güvenli kaldırma planı](v210-data-inventory.md) tablo/JSON alanlarını, erişimleri ve geri yükleme riskini listeler.

## 5. Hukuki paket ve Aiven

[On taslak belge ve indeks](kvkk-drafts/README.md) hazır: aydınlatma, gizlilik, çerez, başvuru, öğrenci/veli, kurum sözleşmesi, saklama/imha, ihlal, yurt dışı aktarım ve VERBİS. Taslaklar mevcut yayımlanmış politikaların yerine kurulmadı. Şirket unvanı/adres/KEP, hukuki sebepler, temsil yetkisi ve saklama süreleri uydurulmadı. Açık rıza, aydınlatma ve sözleşme kabulü ayrı ele alındı.

Aiven'ın 10 Aralık 2026 tarihli DPA/alt işleyen metinleri ve KVKK resmî kaynakları önceki incelemede okundu; bağlantılar taslaklarda bulunur. AEA barındırma/AB SCC ifadeleri Türkiye KVKK madde 9'u otomatik karşılamaz. Hollanda bölgesi kullanıcı beyanıdır; konsol/DB/yedek konumu bu oturumda doğrulanmadı.

İnsan onayı gereken işler: kurum–işletmeci–Aiven rol zinciri ve çocuk/öğrenci/cevap/sonuç verisinin sözleşme kapsamı; Türkiye aktarım mekanizması ve gerekiyorsa beş iş günlük standart sözleşme bildirimi; destek erişim ülkeleri, replikalar/yedekler, alt işleyenler, TLS/anahtar yönetimi ve imha kanıtı; SMTP/CAPTCHA/harici içerik aktarımı; VERBİS yükümlülüğü; saklama/ihlal sorumluları ve gerçek başvuru kimlik/temsil prosedürü. Aiven'a veya başka kişiye mesaj gönderilmedi, bölge değiştirilmedi. Tam KVKK uyumu beyanı yapılmıyor.

## 6. YKS, PDF/Excel ve gelişim

Mevcut Bilgi Sarmal TYT/Palme AYT fiziksel düzenleri ve TYT/AYT/YDT hesap motorlarının doğru/yanlış/boş/net, alternatif, iptal ve herkese doğru kuralları korundu. TC eşleştirme dışıdır. Yeni puan katsayısı, ÖSYM puanı, OBP, başarı sırası veya Türkiye geneli katılım uydurulmadı; mevcut seçilmiş doğrulanmış profil yoksa puan hesaplanmaz. LISE_GENEL katalog yönetimi genel lise değerlendirme motoru yerine geçmez.

Yeni TYT/AYT karne; marka, öğrenci no/ad/sınıf/şube/kitapçık, toplam/test/ders/alt ders, gerçek cevap–anahtar–durum, gerçek konu/kazanım, kaynak içindeki kurum/sınıf net sırası, karşılaştırılabilir ortalamalar ve betimsel ders gözlemleri içerir. Eksik kazanım/puan/geçmiş açıkça belirtilir. En az beş soruda %80 doğru gibi kurallar açıklanır; psikolojik/sağlık/kişilik çıkarımı veya öğrenci verisini AI'ya gönderme yoktur.

Kurum ve sınıf sırası **aynı kaynaktaki uygun katılımcılar** üzerindedir; bütün kurum nüfusu veya farklı yüklemelerin ortak Türkiye sırası değildir. Kurum PDF'sinde sınıf/şube ders ortalaması, sayısal net aralığı dağılımı ve öğrenci listesi var. Mevcut Excel korunur. Tek PDF en fazla 25 karne, ZIP 250 öğrenci; bir anda bir PDF üretilir, CPU lease/backpressure kullanılır, özel 0700/0600 geçici alan temizlenir. İlerleme çerçeveleri ve son başarı çerçevesi olmadan istemci ZIP'i indirme olarak sunmaz. Yetki başlangıçta ve içerik bırakılmadan önce gerçek oturum üzerinden yeniden kontrol edilir; kaynak revizyonu değişmişse 409/başarısız akış.

Açık TYT kaynağı aynı kurum ve öğrenci ID'siyle doğrulanır; rapor görünümü ayrıca tam numara ve normalize adı ister. Revizyon/format/puan/link güncelliği kontrol edilir. Seçici ilk 100 kayda takılmaz: 25'lik arama/tarih/sayfalama var. Seçili kaynak başka sayfada kalınca sessizce başka kaynak seçilmez.

Gelişimde yalnız aynı sınav türü, test/ders soru ve iptal sayısı ile din/alternatif yapısı karşılaştırılır. Bu yapısal eşitlik soru güçlüğü eşitliği değildir; net farkı kesin gelişim kanıtı sayılmaz. LGS mevcut erişiminde 3/5/10; YKS yönetici PDF'sinde 5 geçmiş; demoda 3/5/10 var. YKS öğrenci hesabı için yeni self servis tarihçe bağlantısı ve bütün sınav türlerini tek yerde yetkili filtreleme açık iştir.

Tamamen üretilmiş [indirilebilir demo PDF](../apps/web/public/downloads/kurumsal-sinav-sentetik-demo.pdf), `/demo` ve `scripts/v210-generate-demo.cjs` gerçek öğrenci gerektirmez. TYT örneği 8 sayfa / 47.828 bayt; AYT örneği 10 sayfa / 53.306 bayt. Türkçe font gömülü, A4; TYT/AYT ve kurum örnekleri PNG'ye çevrilip incelendi, footer-only boş sayfa ve grafik metni çakışması düzeltildi. Bu görsel kabul, bütün olası uzun ad/kazanım/özel profil kombinasyonlarının dizgi garantisi değildir.

## 7. SEO ve görsel koruma

Önceki 25 yeni URL, gerçek 404/503/noindex, canonical ve iç bağlantı, sitemap bütünlüğü/lastmod kuralları korundu. `/demo` eklenince sentetik sitemap 52 URL; önceki 25 yeni sayfanın tümü 200 ve iç bağlantılı. `/gizlilik-basvurusu` sitemap dışında, üretim yanıtı `private, no-store` ve `noindex, nofollow`. Bu 52, canlı katalog URL sayısı değildir.

Önceki rakip/1375 canlı sitemap ölçümü ve 7 indeks/1322 keşfedilmiş bildirimi [20 Aralık raporunda](seo-2026-12-20-results.md) kendi kapsamıyla korunur. Bu görevde Search Console hesabı, Google indeks artışı veya organik büyüme ölçülmedi; önceki kazanımlar yeni artış sayılmadı. Eski CGI'nin hosting katmanında 200 dönmesi uygulamadaki 410 ile canlıda düzeltilmiş sayılmaz.

Ana sayfa kilidi ayrı SVG/CSS Module ile koyu metal, fırçalı yüzey ve mekanik kapanma hareketi kullanır. Reduced motion ve mevcut ana sayfa pause davranışı korunur. Orijinal giriş/güvenlik kilitleri, yıldız/gökyüzü/kampüs/watermark ve eski global CSS hash eşit. Yeni görsel yalnız ana sayfa privacy sahnesine bağlandı.

## 8. Performans ve kaynak ölçümleri

Önce: devralınan SEO kabulünün üretim ölçümü. Sonra: bu aday. Her birinde 18 koşum: üç rota × 1366/390 × üç soğuk Chrome bağlamı, açık tema, 900 px yükseklik, aynı sentetik API, 1,5 sn gözlem, yavaşlatma yok. Medyanlar aşağıda. Ölçümler farklı zamanda alındı; saha/INP veya istatistiksel anlamlılık iddiası değildir. HTML gezinmesi kaynak istek sayısına dahil değil.

| Sayfa / genişlik | LCP ms önce → sonra | TTFB ms önce → sonra | JS aktarım baytı önce → sonra | Kaynak isteği önce → sonra | Uzun görev ms önce → sonra |
| --- | ---: | ---: | ---: | ---: | ---: |
| `/` / 1366 | 236 → 208 | 32,6 → 13,5 | 146013 → 146423 | 33 → 33 | 62 → 66 |
| `/cevap-anahtarlari` / 1366 | 104 → 96 | 15,1 → 10,4 | 210802 → 211268 | 33 → 33 | 0 → 0 |
| `/sinav-sozlugu` / 1366 | 112 → 92 | 5,5 → 4,7 | 127577 → 127552 | 25 → 25 | 0 → 0 |
| `/` / 390 | 180 → 164 | 20 → 14,1 | 146013 → 146423 | 33 → 33 | 62 → 58 |
| `/cevap-anahtarlari` / 390 | 96 → 88 | 12,8 → 9,1 | 210802 → 211268 | 33 → 33 | 0 → 0 |
| `/sinav-sozlugu` / 390 | 84 → 76 | 4,6 → 4,4 | 127577 → 127552 | 25 → 25 | 0 → 0 |

CLS: masaüstü katalog 0,000514 → 0,000514; diğer ölçümler sıfır veya yaklaşık milyonda düzeyde. Sözlük arama+güncelleme medyanı masaüstünde 28,35 → 23,73 ms, mobilde 26,59 → 25,26 ms; Playwright masrafını içerir. Ana sayfa JS aktarımı **410 bayt**, katalog **466 bayt arttı**. LCP düşüşü bütün sistemin hızlandığını kanıtlamaz; gerçek kullanıcı INP/CrUX/CWV ölçülmedi.

270 sentetik yönetim kaydının bir metadata sayfası **7.636 bayt / 25 kayıt**; tek sınav açık soru detayı **29.137 bayt**. Tarayıcı ilk sayfada sıfır detay isteği, bir düzenleme açınca bir detay isteği doğruladı. Bu ölçüm gerçek DB sorgu süresi/egress'i değildir. Yeni liste sorgusu üç DB okuması kullanır; soru sayfalarının tümünü istemciye alma zorunluluğunu kaldırır. Gerçek PostgreSQL planı, indeks seçimi ve canlı RAM/CPU ölçülmedi.

24 öğrencinin sıralı PDF ZIP'i yerel gerçek router üzerinden yaklaşık **1.720 ms**, ilerleme çerçeveleri dahil **1.138.312 bayt** üretti. Bu tek sentetik koşum, 250 öğrencinin veya hosting'in hız/RAM garantisi değildir. Her PDF'den sonra event loop'a dönülür; aynı anda tek PDF tamponu tutulur. 250 üst sınırı, iptal temizliği ve 24 karne tamamlanması test edildi; bu görevde 250 PDF'lik kaynak benchmark'ı yapılmadı.

## 9. Kabul kanıtları

- Başlangıçta devralınan **689** test; yeni **23** test ile son tam paket **712/712**, 0 başarısız/atlanan/iptal, **62,1 sn**. Kanıt `regression-accepted.log`. Önceki tamamlanmış koşumlar sayıya eklenmedi.
- API üretim derlemesi `build-api-accepted.log`; Web üretim derlemesi `build-web-final.log` geçti. Web build TypeScript kontrolünü içerir; ayrı API/Web tip kontrolleri de önceki adayda geçti. Son API tipi final build ile doğrulandı. Yeni bağımlılık yok.
- **25** gerçek auth/router sentetik HTTP kontrolü: anonim/iptal/üye/PDF yetkisi reddi, karşı kurum 404, sayfalama/CSV, başvuru sahipliği ve metnin audit'e girmemesi, dry-run, gerçek PDF, eski revizyon 409, geçersiz satır 404 ve 100 üstü TYT seçimi.
- **8** ek HTTP grubu: 270 kayıt/25 özet, 2. sayfa, açık detay, admin yetkisi, başvuru sorumlusu/audit, üretim sırasında iptal edilen oturuma ZIP baytı gönderilmemesi, 24 karne ilerleme+son çerçeve ve geçici dizin temizliği. Beklenmeyen sentetik model sorgusu 0. Bu fixture, SQL'in gerçek PostgreSQL üzerinde çalıştırılması değildir.
- **48** görünüm: `/demo`, `/gizlilik-basvurusu`, `/login`, `/`, YKS yükleme ve gizlilik paneli × 320/390/768/1366 × açık/koyu. Sayfa hatası ve yatay taşma 0; demo filtre/3-5-10/PDF, başvuru veri listesi/dry-run, TYT sayfalama/arama ve reduced motion kontrolleri var.
- **16** ek görünüm: tarihli katalog ve admin büyük liste/detay × dört genişlik × iki tema; sayfa hatası/taşma 0. Ek bir gerçek tarayıcı yüklemesinde TC sentinel'i öneri ve önizleme olmak üzere **iki** istekten önce temizlendi; gerçek preview 200.
- Son üretim SEO kabulü: **52/52** sentetik sitemap URL'si 200, benzersiz başlık/açıklama/tek H1/canonical/parse edilebilir JSON-LD; **25/25** önceki yeni içeriğin iç bağlantısı, **11** özel yol, **10** eksik URL, **7** kesinti 503, iki 308 ve yerel CGI 410. Önceki kapsamlı SEO raporuyla karıştırılmamalı.
- Quick Publish/DB kontrolü/rollback **45/45** yerel test geçti. Gerçek yayın komutu veya canlı DB kapısı çalıştırılmadı.
- Statik ön kontrol: **136 dosya / 18 dizin**, 0 hata. Yardım envanteri 1400 kararlı kontrol; mevcut otomatik etiket inceleme kuyruğu 4. Bu sayı tam erişilebilirlik kabulü değildir.
- **54/54 migration** başlangıç checksum'uyla aynı. Ek **36** korunan dosya (şema, paket/lock, orijinal FMT, global CSS, animasyonlar/giriş kilitleri) HEAD ile byte eşit. Devralınan 45 SEO dosyasının 39'u başlangıçla birebir; 6'sı yeni rota/demo/başvuru/test entegrasyonu için genişletildi, kazanımlar HTTP kabulüyle korundu.
- `git diff --check` temiz. İlk tarayıcı sürücüsü seçicisi/debounce beklentisi ve test servisinin yeniden başlatılması düzeltildi; başarısız denemeler kabul sayısına eklenmedi. Bir API tip daraltma hatası düzeltildikten sonra derleme geçti.

Çelişen eski testler yeni kullanıcı kararına göre değişti: TC veya numara tek başına olumlu eşleştirme yerine ret; baştaki sıfırları atma yerine koruma; eksik kimliklerde manuel durum. Pozitif testlere tam numara/ad verilmiş sentetik fixture eklendi, eski fixture'lar negatif testlerde korundu. Eski optik ve YKS matematik toplamları, kitapçıklar ve izin/karşı kurum retleri sınanmaya devam ediyor. Assertion'lar yalnız yeşil sonuç almak için kaldırılmadı.

Kanıtlar Git dışındaki `test-results/v210-release/` içinde: `baseline.json`, `regression-accepted.log`, `build-api-accepted.log`, `build-web-final.log`, `http.json`, `http-extra.json`, `browser.json`, `browser-lists.json`, `performance-{before,after,summary}.json`, `quick-publish.log`, `static-preflight.log`, `preservation.json`, PDF ve ekran görüntüleri. Önceki SEO HTTP ayrıntısı `test-results/seo-growth/http.json` ve bu çalışmanın `seo-http-final.log` dosyasında. Sentetik fixture token'ları da Git dışındadır; gerçek oturum veya gerçek öğrenci verisi kabul kanıtına eklenmedi.

## 10. Dosyalar, migration ve kalan kabul işleri

[Değişen/eklenen/silinen tam manifest](v210-release-files.txt). Mevcut kullanıcı değişiklikleri geri alınmadı. Yeni npm/runtime bağımlılığı ve yeni migration yok; şema ve 54 SQL değişmedi. Yeni kod mevcut Express/Prisma/PDFKit/ZIP/React ve yetki altyapısını kullanır.

Yayın kabulünden önce açık teknik işler:

1. LISE_GENEL için açık fiziksel düzen/akademik profil kurallarıyla değerlendirme akışını tamamlamak ve sentetik matematik kabulü yapmak; mevcut anahtar katalog desteğini motor desteği gibi sunmamak.
2. YKS geçmişi için mevcut öğrenci hesabı/grant modeliyle güvenli erişim tasarımı ve kabulü; farklı tür/numara/ad/kurum/revizyon retleri. Numara veya adla hesapsız erişim açılmamalı.
3. YDT/özel profil PDF örnekleri, kurumun çoklu kaynak/kazanım tarihçesi ve tüm değişen hesap/yönetim/sağlık ekranlarının eksik UX kabulleri. Kurum nüfusu ve doğrulanmış ortak katılım modeli olmadan katılım yüzdesi üretilmemeli.
4. Kaynakta kapalı Google hazırlığıyla istenen çalışan Google giriş arasındaki kapsamı netleştirmek; uygulanacaksa gerçek OAuth yapılandırması, minimum kapsam, hesap bağlama/CSRF/iptal testleri gerekir. Bu sürüm Google girişini çalışır diye sunamaz.
5. Onaylı izole PostgreSQL ve hosting koşullarında yeni SQL/listeler/sağlık sorguları, kaynak tüketimi ve bütünlük kabulü. Sentetik modeller gerçek query planının yerine geçmez.

Harici/insan işleri: KVKK metinleri/şirket alanları/roller, Aiven ve diğer aktarımlar, saklama/VERBİS/temsil prosedürü; eski TC/telefon ve yedekler için onaylı kademeli kaldırma; gerçek SMTP/OAuth/GA4/GTM; hosting CGI 410, özel cache/TLS/Node 22/Passenger/LiteSpeed ve güvenlik bloğu; Search Console/indeks/CWV. Geçmiş NoFallbackError sunucu log gözlemi önceki SEO raporunda açık kaldı; framework sürümü değiştirilmedi, giderildiği iddia edilmez.

[Yayın ve rollback planı](v210-release-cpanel.md) komutları hazırlar; çalıştırmaz. Açık işler kapandıktan sonra teknik kabul ve paket/lock sürüm tutarlılığı tekrar kontrol edilerek hedef v2.1.0 hazırlanabilir. Kullanıcının ayrı commit/push/yayın onayı beklenir. Bu raporun varlığı böyle bir onay veya tüm kapsamın kabulü değildir.
