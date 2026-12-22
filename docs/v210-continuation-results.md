# Kurumsal Sınav — v2.1.0 kalan geliştirmeler: son yerel kabul

22 Aralık 2026. Temel HEAD `e457ebc98bbfdf0bd7d9e63da6f0e302be6313aa`. Önceki **712/712** kabulün ardından kalan yerel teknik geliştirmeler ve aşağıdaki kabuller tamamlandı. **Son tam paket 723/723; API ve Web üretim derlemeleri başarılı. Yerel teknik kabul, v2.1.0 sürüm yükseltme onayına hazırdır; paket sürümü 2.0.2 bırakıldı. Üretim yayını onaylanmış veya yapılmış değildir.** Canlı hata nedeni, gerçek sağlayıcı/hosting ve hukuki kabuller bu raporla tamamlanmış sayılmaz.

Commit, push, deploy, canlı DB bağlantısı/migration, gerçek öğrenci verisiyle test, gerçek kişisel veri imhası, Aiven işlemi, gerçek Google girişi veya BurakWeb erişimi yapılmadı. Yeni runtime/npm bağımlılığı yok. Önceki çalışma ağacı, 54 migration, raporlar ve kanıtlar korundu. [Dosya manifesti](v210-continuation-files.txt), [devam planı](v210-continuation-plan.md), [işletim/rollback](v210-continuation-operations.md).

## A. Tamamlanan ve doğrulanan yerel teknik işler

### Genel lise değerlendirmesi

**Tamamlandı ve doğrulandı.** LISE_GENEL, TYT/AYT soru yapısına dönüştürülmeden mevcut FMT/anahtar motorunda değerlendirilir. Değişken test/ders/soru sayısı, sınıf kapsamı ve desteklenen A/B/C/D kitapçıkları; doğru/yanlış/boş/iptal/herkese doğru ve gerçek konu/kazanım verisi korunur. FMT’de açık `wrongPenalty` gerekir: sıfır yanlış götürmez, pozitif bölen için net `doğru − yanlış/bölen`dir. Kesirli net ders toplamından tekrar yuvarlanarak bozulmaz. Eksik net kuralı, eşleşmeyen fiziksel blok, uyumsuz sınıf ve genel liseye YKS puanı/TYT bağı reddedilir.

Matematik kabulünde 1/2/5 testli farklı soru sayıları, 9/10/12. sınıf, 0/3/4 net kuralları ve dört kitapçık sınandı. Uzun PDF örneği ayrıca sekiz test/120 sorudur. Gerçek PostgreSQL üzerinden önizleme, kayıt, tekrar değerlendirme, öğrenci/kurum/sınıf PDF ve Excel kabul edildi. `09`/`9` sınıf, `a`/`A` şube filtresi akademik bağlamda eşdeğerdir; **öğrenci numarası `00001` aynen kalır**. Genel lise için ÖSYM/LGS puanı, OBP veya resmî sıra eklenmedi. Önceki LGS/TYT/AYT/YDT hesaplama regresyonları son pakette geçti.

### Öğrencinin YKS erişimi ve gelişimi

**Tamamlandı ve doğrulandı.** Mevcut öğrenci hesabı veya mevcut kişisel kod oturumu kullanılır. Kurum, doğrulanmış öğrenci ID’sine, portal sürümüne ve güncel sonuç sürümüne açık, süreli/iptal edilebilir izin verir. Öğrenci no/ad erişim parolası değildir. Eski ID’ler, kodlar, LGS izinleri ve foreign key’ler yeniden oluşturulmadı; tarihsel toplu yeniden eşleştirme yapılmadı.

Öğrenci görünümü TYT/AYT/YDT/genel lise tür ve **sonuç kaydı tarihi** filtreleri, 3/5/10 karşılaştırılabilir sonuç, ders bazlı net eğrileri, doğru/yanlış/boş değişimleri, gerçek kazanım başarıları/tekrar hataları, kaynak içi sınıf/kurum ortalamaları, kendi cevap ayrıntısı ve yetkili geçmiş PDF’lerini içerir. Eksik ve negatif grafik verisi sınandı. Ayrı sınav türü, dil, genel lise sınıfı, test/ders kapasitesi, iptal yapısı, net kuralı ve alternatif/din yapıları birlikte karşılaştırılmaz. Yapısal eşitlik soru güçlüğünün eşitliği veya kesin gelişim kanıtı sayılmaz. Öğrenci verisi AI servisine gönderilmez.

Yetki ve güncellik: kurum, tam numara/normalize ad, öğrenci ID’si, hesap/kod, portal sürümü, grant süresi/iptali, güncel kaynak/anahtar/FMT/puan/TYT bağı kontrol edilir. Uzun geliştirme/PDF üretimi sonunda gerçek oturum ve geçmiş erişimleri tekrar doğrulanır; arada iptal edilen veya değişen geçmiş güvenli biçimde reddedilir. Liste en fazla 200 yetkili kayıt, istemci 25’lik sayfa; sınır aşılırsa eksiklik açıklanır. PDF geçmişi seçili kayda göre gelecekteki kayıtları almaz ve en fazla beş karşılaştırılabilir kayıt içerir.

**Son güvenlik düzeltmesi:** eski `StudentPortal.enrollmentId` ilişkisinde birleşik kurum FK’sı yoktur. Sentetik bir enrollment başka kuruma taşındığında hesap eski portal üzerinden 11 sonuç okuyabiliyor ve ayrıntı 200 dönüyordu. Hesap–portal erişimi artık enrollment kurumu ile portal kurumunu da doğrular. Aynı kontrollü durumda sonuç 0 ve ayrıntı 404; geçerli kişisel kod erişimi ve ilişki geri alınınca hesabın 11 sonucu/PDF’i korunur. Her açık enrollment bağlantısı kendi kurumu içinde doğrulanır; hesabın tek güncel kurumuna bakarak bütün geçmiş kurum erişimleri topluca kapatılmaz. Canlı kayıt değiştirilmedi.

### Eşleştirme ve kişisel veri minimizasyonu

**Önceden tamamlanmış, korundu; ek uyumluluk kabulü tamamlandı.** Kural kurum + **tam öğrenci numarası** + normalize tam addır. Türkçe/Unicode/boşluk ve çok parçalı adlar normalleşir; numaranın sıfırları silinmez. Eksik kimlik, aynı numara/farklı ad, aynı ad/farklı numara ve çakışan aday otomatik birleştirilmez. Eski matchToken/hash değeri yeni kimlik kuralını geçersiz kılamaz; uygun eski öğrenci ID’si korunur. Sınıf/şube kişi kimliği yerine geçmez. Manuel aday inceleme/seçim gerçek tarayıcı önizlemesinde doğrulandı; tarayıcı kabulü yeni öğrenci kaydetmez.

Bilinen FMT hücreleri tarayıcıda öneri ve önizleme isteklerinden önce aynı genişlikte temizlenir. Sunucu tarayıcı kontrolü atlanınca da dolu kimlik sentinel’ini temizler. Boş/dolu alanın akademik sonucu, BOM/CRLF/kodlama/cevap konumları mevcut regresyonlarda korunur. Bilinmeyen düzen tahmin edilmez. Orijinal FMT dosyaları byte eşittir. Yeni telefon talebi, TC eşleştirmesi veya rapor sütunu eklenmedi.

### Gizlilik merkezi ve eski veri aracı

**Tamamlandı ve doğrulandı — teknik kapsamı içinde.** Başvuru sahibi kendi başvuru ve yanıtlarını okuyup yanıtlayabilir; yetkili admin sorumlu/durum yönetir. Kurum yalnız kendi izin verilen denetim metadata’sını görür; sistem genelindeki audit, kişi adı veya başvuru açıklaması açılmaz. Gecikme uyarıları, mevcut düzeltme ekranlarına erişim ve kişisel kod/portal iptali vardır. Farklı paylaşım türlerinin mevcut yönetim yolları korunur; tek portal iptali bütün bağımsız paylaşım türlerinin imhası gibi sunulmaz. Veli/temsil ve kimlik doğrulama insan sürecidir; başvuru açmak otomatik veri teslimi sağlamaz.

Eski veri envanteri tablo/JSON/hash/şifreli alan/arşiv/audit/log/PDF/Excel/yedekleri ve ilişkileri kapsayan güvenli kaldırma planıyla genişletildi. Hash/şifreli TC anonim sayılmadı. Yeni araç varsayılan sayısal dry-run, exact izole DB kapısı, açık sentetik uygulama bayrağı, aktif SUPER_ADMIN ve son beş dakika MFA kontrolü, 1–100’lük transaction, sayısal audit ve idempotans kullanır. Sentetik telefon alanları ve kullanılmayan portal identityHash alanı temizlenirken öğrenci ID/FK/kod/identityKey/grant korunması doğrulandı.

**Kısmen tamamlandı — gerçek imha ayrı onay bekler.** Immutable YksStudent hash’i, eski immutable snapshot/arşivler, audit/log, indirilmiş kopyalar ve yedekleri bu araç temizlemez. Gerçek silme yolu açılmadı. Saklama süreleri uydurulmadı; fiziksel imha ve geri yüklemenin veriyi geri getirme riski [envanter ekinde](v210-continuation-data-inventory.md). Önceki on hukuki taslak değiştirilmedi veya yayımlanmadı.

### Google girişi

**Tamamlandı ve doğrulandı — teknik altyapı; gerçek sağlayıcı kabulü harici.** OIDC authorization code, state, nonce, PKCE S256, doğrulanmış RS256/JWKS/issuer/audience/süre/email_verified/sub ve tarayıcı bağlı tek tüketim kullanılır. Sabit sağlayıcı adresleri, boyut/zaman sınırları, güvenli callback ve açık yönlendirme engeli vardır. Geçici çerez prod’da Secure/HttpOnly/Lax; protokol on dakika. Tüketilen sırlar temizlenir. İmzalama/doğrulama yerleşik kütüphanelerle yapılır.

Mevcut hesap sahibi şifresini doğrulayarak Google bağlantısını açıkça kurar. Aynı e-posta hesabı otomatik bağlamaz; hesap/rol oluşturulmaz. Mevcut MFA, güvenilir cihaz, parola/rol/oturum kısıtları korunur. Öğrenci hesabı da aynı hesap sahipliği kuralındadır; kişisel öğrenci kodu Google hesabı oluşturmaz. Bağ kaldırma diğer oturumları ve bekleyen Google MFA kanıtını geçersizleştirir.

İstenen asgari izin kümesinden yalnız kullanılan **`openid email`** istenir; kullanılmayan profile ve Gmail/Drive/refresh/offline kapsamı istenmez. Sağlayıcı erişim token’ı, profil veya e-posta kalıcı saklanmaz; mevcut hesap ID’si ve sub bağı tutulur. Gerçek yapılandırma eksikken özellik kapalıdır, girişte çalışır buton gösterilmez. Gerekli ortam değişkenleri, gerçek API HTTPS alanındaki `/api/auth/google/callback`, Console ve aynı site çerez/CORS koşulları [işletim planında](v210-continuation-operations.md).

Gerçek PostgreSQL + süreç içi sahte OIDC sağlayıcısıyla **36 HTTP kontrolü ve dokuz geçersiz claim reddi** geçti: bağlama/parola, email auto-link reddi, replay/cookie/state/nonce/PKCE, imza/issuer/audience/süre/doğrulanmamış e-posta, MFA ve bağ kaldırma yarışları. Gerçek Google hesabına istek gönderilmedi; gerçek Client ID/secret üretilmedi.

### Çoklu kaynak kurum raporu

**Tamamlandı ve doğrulandı.** Kurum açıkça 1–20 güncel kaynak ve evaluation ID’si seçer; toplam sınır 5000 kaynak satırıdır. Kayıt tarihi, tür, sınıf ve şube filtreleri; kaynak revizyonu, kurum/export yetkisi, doğrulanmış öğrenci ID’si ve tam kimlik birlikte kontrol edilir. Aynı kaynak iki kez seçilemez; eski/yeni revizyon iki sınav sayılmaz. Belirsiz/bekletilen/geçersiz/çakışan satır dışlanır ve kapsam açıklanır.

Üç ayrı ortalama vardır: seçili kaynak katılımlarından kurum kapsamı; sınıf/şube; tek kaynağın ders ortalaması. Kurum ortalaması katılım bazlıdır; aynı kişinin farklı kaynağı ayrı gözlemdir. Tekil öğrenci ve kaynak katılımı ayrı sayılır. Farklı tür/dil/yapı/net kuralı/genel lise sınıfı ayrı gruptur. Kurum nüfusu, Türkiye sırası veya katılım yüzdesi üretilmez. Gerçek kazanım tarihçesi/tekrarlı hatalar her karşılaştırılabilir yapıda son on kayda kadar gösterilir.

Gerçek DB’de on kaynak/tek öğrenci → on katılım, bir tekil öğrenci; ayrı kurum/sınıf/on kaynak grubu doğrulandı. Farklı iki şubeli birim kabulünde sınıf ortalamalarının farklılığı ve kurum/kaynak ortalamasının doğru ortak kohortu kullandığı ayrıca sınandı. PDF ve **sekiz sayfalı XLSX** üretildi. Genel lise düz Excel’inde on kayıt, `00001` metin hücresi, iki dinamik test sütunu ve `25/3` toplam net doğrulandı. İki dosyanın OpenXML içeriği bağımsız kontrol edildi: doğru sayfa sayısı, sıfır formül, dış bağlantı ve makro ikilisi. Karşı kurum dışa aktarımı boş, öğrenci yönetim dışa aktarımı 403 döner. Üretim sonunda gerçek oturum ve seçilen sürümler tekrar kontrol edilir.

### Gerçek izole PostgreSQL, sağlık ve sorgular

**Tamamlandı ve doğrulandı — izole ortamda.** Görev etiketli, tmpfs kullanan yeni PostgreSQL 18 konteyneri; yalnız `127.0.0.1:55438`, `ks_v210_continuation`, özel test rolü. Ağ/DB/rol kapısı dışındaki bağlantılar reddedilir. Canlı `.env`, storage veya yedek kopyalanmadı. Önce orijinal 54, sonra üç eklemeli migration uygulandı. İki CPU/1 GiB konteyner sınırı ve üç bağlantılı Prisma havuzu kullanıldı. Hiçbir mevcut DB reset/truncate edilmedi.

Gerçek auth/router/Prisma ile **118 HTTP kontrolü**: değerlendirme/eşleştirme/kurum sınırı/25 metadata ve açık soru detayı/tarih/CSV/gizlilik/öğrenci/grant/anahtar-yayın güncelliği/çoklu rapor/sağlık/transaction/FK/temizlik. Ayrıca altı FMT oluşturma-revizyon-history-yetki-net kuralı-sunucu minimizasyonu kontrolü; Excel/içerik/filtre ve eski enrollment kapsam kabulleri var. Bunlar önceki taklit DB modelleri değildir.

TYT seçici, gerçek hesap motoruyla üretilmiş 126 geçerli kaynak ve şifreli sentetik arşiv üzerinden altıncı sayfaya ve gerçek karneye ulaştı; ilk 100 sınırı yok. Sağlık 57/57 migration/checksum ve gerçek SQL sayımlarını okur. Eksik metrik bilinmiyor kalır; önceki başarılı veri yeni hata sırasında güncelmiş gibi gösterilmez, NaN üretmez. Node/OS RAM bilgisi hosting kotası değildir. Yeni otomatik polling yok.

Pool gerçekten üç `pg_sleep` sorgusuyla dolduruldu: hesap isteği **503 / DATABASE_UNAVAILABLE / Retry-After 15**, sonra **200** toparlandı. Dört `EXPLAIN ANALYZE BUFFERS` planı incelendi; biri gerçek öğrenci tarihçe SQL’inin parametreli biçimidir. Küçük sentetik verinin seq scan seçmesi üretim indeks kararına genellenmedi; gereksiz indeks eklenmedi.

3+5+10 gelişim isteklerinin toplam DB okuması **592 → 285**: tekrar eden grant/oturum kontrolleri birleştirildi, çıktı öncesi taze yetki kontrolü korundu. Son enrollment kurum kontrolü dahil, yeni açılmış API sürecindeki son koşum yaklaşık **719 ms**, önceki yaklaşık **436 ms**; ayrı zamanlı ve farklı ısınma durumundaki küçük laboratuvar örnekleridir. Hız artışı iddia edilmez. Ara aday 259 okuma kullanıyordu; son kurum güvenliği kontrolüyle sayı 285 oldu. Kaynak başına güncellik/rapor okumaları hâlâ vardır; bütün N+1 davranışının kaldırıldığı veya hosting yükünün ölçüldüğü iddia edilmez. İlk analiz edilen grant arada iptal edilince gelişim yanıtı 409 döner. Gerçek production planı/yükü ayrıca doğrulanmalıdır.

### PDF ve ZIP

**Tamamlandı ve doğrulandı — belirtilen örnekler.** Mevcut tasarım korunarak uzun YDT İngilizce/Almanca/Fransızca, genel lise sekiz test/120 soru, uzun Türkçe ad/kurum/sınav/kazanım, eksik konu/puan, sıfır net/boş grafik ve çok sayfalı tablolar üretildi. Gerçek DB YDT, altıncı sayfadaki TYT, öğrenci geçmişi ve çoklu kurum PDF’i dahil **14 dosya** kontrol edildi. Sayfalar bbox ile tarandı, ilk/ikinci/orta/son sayfalar PNG’ye çevrildi; seçilmiş görüntüler incelendi. Sayfa dışı metin ve yalnız footer içeren boş gövde sayfası **0**. Genel uzun karne 22, uzun YDT karneleri 12 sayfadır. Bu, bütün olası içerik kombinasyonları için dizgi garantisi değildir.

Tek PDF 25, ZIP 250 sınırı, tek tek üretim, CPU lease/backpressure, özel geçici dizin/dosya izinleri, ilerleme ve indirme öncesi yetki korunur. İstemci son başarı çerçevesi olmadan eksik ZIP’i hazır dosya saymaz. Gerçek tarayıcıda PDF/ZIP/başarı/eksik çerçeve ve hazırlanırken butonun kapanması doğrulandı. Önceki kabulün üretim sırasında oturum iptali/ZIP baytı bırakmama kontrolü son regresyonların güvenlik kapsamıyla korunur; kaynak benchmark’ı bunun yerine geçmez.

Son yerel ölçüm, tek Node süreci/384 MiB heap üst sınırı, sentetik gerçek PDF motoru + sıralı ZIP; DB/hosting ölçümü değildir:

| Karne | Süre | Tepe RSS | Tepe heap | Tepe geçici disk / ZIP | En uzun event loop gecikmesi |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 25 | 2,160 sn | 158,8 MiB | 50,7 MiB | 1.196.999 bayt | 195,8 ms |
| 100 | 7,888 sn | 168,0 MiB | 51,7 MiB | 4.798.505 bayt | 115,3 ms |
| 250 | 20,162 sn | 178,1 MiB | 57,8 MiB | 11.994.705 bayt | 118,8 ms |

İptal ve üretim hatası sonrası geçici dizin temizliği geçti. Sonuçlar tek koşumdur; önceki 24 karne süresiyle aynı veri/ortam ölçümü değildir. 250 kabulü yerelde yapıldı; hosting hız/RAM garantisi verilmez.

### İlk açılış, sürüm geçişi ve SEO

**Tamamlandı ve doğrulandı — kontrollü nedenler.** [İki olayın ayrı neden/kabul raporu](v210-opening-errors.md) vardır. Depolama reddinde yakalanmayan LogoutToast SecurityError ve kamusal sayfayı eski `SESSION_REPLACED` yanıtıyla girişe atan SessionObserver kontrollü olarak üretildi/düzeltildi. Gecikmiş eski bearer yanıtı yeni oturuma dokunmaz; kamusal içerik hesabın yüklenmesini beklemez. Kullanıcının canlıdaki aralıklı olaylarının birebir kök nedeni kanıtlanmadı; NoFallbackError giderildiği iddia edilmez.

Üç rotanın her birinde 20, toplam **60** açılış/gezinme; **15** gerçek geçerli/expired/çok sekmeli logout koşulu; **35** ağ/durum/timeout/kurtarma/eski bearer yarışı; **altı** depolama reddi geçti. Hata ve kamusal zorunlu auth yönlendirmesi 0. Yalnız idempotent public GET için sonlu retry, ayrı 401/403/404/429/500/geçici servis mesajları; hizmet hatasında sahte boş liste yok. İstemci/server tanılaması sınırlı rota/kategori/sürüm/build/durum/request ID/zaman kullanır; kişi/token/query/stack/body toplamaz, analitiği açmaz.

Quick Publish/DB kapısı/rollback ve iki build statik koruması **47/47**. Statikler önce, BUILD_ID en son; yalnız manifestteki değişmemiş eski yönetilen dosyalar temizlenir. Güncel + bir önceki build korunur. Son Web build ile iki gerçek üretim build’i arasında eski sekme/menü/reload/rollback, mobil ve masaüstünde geçti; eksik chunk 0. Bu yerel proxy testi Passenger’ın yerinde runtime kopyalamasını atomik yapmaz; hosting drain/restart/cache kabulü açık yayın kapısıdır.

**Önceden tamamlanmış, korundu; yeni kabul yapıldı.** 52/52 sentetik sitemap URL’si 200; benzersiz başlık/açıklama, tek H1/canonical/JSON-LD; önceki 25 içeriğin iç bağlantısı; 13 özel noindex rota, on 404, yedi 503 ve gerçek Retry-After:15, iki 308 ve yerel CGI 410 geçti. Bu sayı canlı katalog/Google indeks sayısı değildir. Önceki organik büyüme/1375 URL/indeks raporu kendi tarihsel kapsamındadır. Ham arama, aylık ziyaretçi UUID’si veya izinsiz GA4/GTM açılmadı.

### UX, kilit ve koruma

**Tamamlandı ve doğrulandı — belirtilen ekran/durum kapsamı.** 320/390/768/1366, açık/koyu tema: sekiz yeni ekranın **64** görünümü; beş ekranda **40** yükleniyor/boş/hata/eksik ölçüm/toparlanma grubu; genel lise/YDT **16** gerçek dosya önizlemesi; **sekiz** manuel eşleştirme; **sekiz** demo/PDF/ZIP; son değişen öğrenci/paylaşım ekranları için **16**, kurum filtreleri için **sekiz** hedefli kabul. Sayfa exception/yatay taşma 0. Klavye erişimi, seçili durumların korunması, gerçek yetki, okunabilirlik ve son öğrenci butonlarının ≥40 px/≥4,5 kontrastı hedefli doğrulandı. Bunlar farklı kapsamların kayıtlarıdır; her küçük CSS değişikliğinde tam matris tekrarı değildir. Tam WCAG veya fiziksel cihaz sertifikası sayılmaz.

Ana sayfa kilidi açık/koyu × mobil/masaüstü dört görüntüyle ve reduced motion ile incelendi; görsel onay kullanıcıya aittir. [Yerel görsel inceleme dosyası](../test-results/v210-continuation/lock-review.html) dış ağ gerektirmez. Yıldız/gökyüzü/kayan yıldız/tıklama/giriş kilidi/K watermark/kampüs ve global CSS korunur. Orijinal 54 SQL checksum’u eşit; 36 korunan dosyanın **35’i HEAD ile aynı**, yalnız schema yeni modeller için bilinçli değişti. Paket/lock/FMT/animasyon değişmedi. Önceki sonuç raporları, manifest ve on KVKK taslağı başlangıç hash’iyle aynı.

### Son kabul ve kanıt dosyaları

- **723/723**, başarısız/atlanan/iptal **0**, **62,63 sn**: `regression-accepted.log`. Önceki 712 ve ara başarılı koşumlar yeni sayıya eklenmedi.
- API `api-build-final.log`, Web `web-build-final.log` başarılı. API build tsc, Web build TypeScript kontrolünü içerir; yeni API yetki düzeltmesinden sonra API ve tam regresyon tekrar geçti.
- Gerçek DB: `postgres-http.json` (118), `google-postgres.json` (36 + dokuz claim), `format-http.json` (altı), `excel-acceptance.json`, `legacy-enrollment-{before,accepted}.json`, `postgres-pool.json` (dört plan), `privacy-cleanup.json` ve `development-resources*.json`.
- Tarayıcı: `browser.json`, `ux-states.json`, `evaluation-browser.json`, `matching-browser.json`, `report-demo-browser.json`, `browser-target-final.json`, `institution-target-final.json`; P0 dosyaları ayrı hata raporunda listelidir.
- PDF/performans: `pdf-bounds.json`, `pdf-render-final.log`, 14 PDF/PNG, `institution-multi.xlsx`, `general-flat.xlsx`, `zip-resources.json`.
- Yayın/SEO/koruma: `deploy-accepted.log`, `build-transition.json`, `seo/http.json`, `static-preflight-final.log` (**136 dosya/18 dizin/0 hata**), `preservation-final.json`, `diff-check.log`. `git diff --check` temiz.

Bütün yeni kanıtlar Git dışındaki `test-results/v210-continuation/` içindedir. Oturum fixture’ı yalnız sentetiktir, 0600 ve Git dışıdır; log/rapora token taşınmaz. Uzun kabul sırasında standart oturum süreleri dolduğunda yalnız test oturumları normal süreleriyle yenilendi; production TTL değiştirilmedi. Başarısız sürücü/fixture denemeleri kabul sayılarına katılmadı. Önceki `test-results/v210-release/` ve `test-results/seo-growth/` değiştirilmedi. Testleri yeşile çevirmek için assertion veya güvenlik kontrolü kaldırılmadı.

Kabul sonunda yalnız bu göreve ait test API/Web süreçleri ve etiketi doğrulanmış atılabilir PostgreSQL konteyneri durduruldu (`cleanup.json`). Tmpfs test verisi kalıcı yedek değildir; tekrar kabul yeni sentetik fixture gerektirir. Diğer servisler değiştirilmedi.

## B. Harici doğrulama gereken işler

| İş | Gerçek durum / yayın etkisi |
| --- | --- |
| Canlı ilk açılış olayları | **Harici doğrulama gerekiyor.** İki kontrollü neden düzeldi; kullanıcının aralıklı canlı olayının aynı neden olduğu kanıtlanmadı. Hafif/sanitized tanılama ve hosting gözlemi gerekir. |
| Hosting/DB işletimi | **Harici doğrulama gerekiyor.** Node22/Passenger/LiteSpeed, istek kesme/yeniden başlatma, CGI410,TLS/özel cache,gerçek bağlantı limiti/yük/plan/RAM/CPU ve yedek-geri yükleme. Onaylı üretim yayını öncesi teknik kapıdır. |
| Google | **Harici doğrulama gerekiyor.** Gerçek Console/consent/domain/callback/secret ve sağlayıcı kabulü. Bunlar tamamlanana kadar özellik kapalıdır; diğer mevcut giriş yöntemlerinin yayınına otomatik engel değildir. |
| Aiven ve aktarımlar | **Harici doğrulama gerekiyor.** Türkiye KVKK madde9 mekanizması,DPA öğrenci/çocuk kapsamı,kurum–işletmeci–alt işleyen rolleri;yedek/replika/destek/alt sağlayıcı ülkeleri ve gerekiyorsa bildirim. Bölge kullanıcı beyanından ayrıca doğrulanmalı. Yeni aktarım/hukuki uygunluk beyanı için kapıdır. |
| Hukuk/veri yaşam döngüsü | **Harici doğrulama gerekiyor.** Şirket alanları,hukuki sebep,VERBİS,temsil/veli/başvuru doğrulama,saklama/ihlal sorumluları ve gerçek imha planı. Taslaklar nihai değildir; tam KVKK uyumu beyanı yapılmaz. |
| SMTP/CAPTCHA/analitik | **Harici doğrulama gerekiyor.** Gerçek teslim/sağlayıcı yapılandırması ve GA4/GTM ağ/hesap onayları. İsteğe bağlı takip yeni çalışmayla açılmadı. |
| Google indeks/organik büyüme/CWV | **Harici doğrulama gerekiyor.** SearchConsole/CrUX/saha/indeks ve yayın sonrası ölçüm;laboratuvar SEO/PDF benchmark’ı bunların yerine geçmez. |

Yerel kabulde bilinen açık kritik sınav doğruluğu, yetki veya veri bütünlüğü arızası kalmadı. Bu ifade bütün canlı verinin/hosting’in sertifikası değildir. Google’ın kapalı kalması, gerçek imha ve hukuki kararlar ayrı etkinleştirme/operasyon süreçleridir; hosting/yedek/migration ve canlı kabul kapıları kapatılmadan üretim için koşulsuz “hazır” denmez.

## C. Kullanıcı onayı bekleyen işler

**Kullanıcı onayı gerekiyor; yapılmadı:** gerçek TC/telefon ve eski kopyaların imhası; saklama süreleri; hukuk metni/kurum sözleşmesi yayını ve Aiven sözleşme işlemleri; üç yeni migration’ın canlı uygulanması; ana sayfa kilidinin görsel onayı; sürümü 2.1.0 yapma, commit, push ve deploy.

Yeni migration’lar: `20261221010000_yks_student_grants`, `20261221020000_yks_general_and_grant_scope`, `20261221030000_google_identity_flows`. Yalnız izole test DB’sine uygulandı. Onaylı yayın sırasında şema, Prisma Client ve 57 migration sağlık manifesti birlikte kontrol edilmeli; DB kapısı migration’ı kendisi uygulamaz. Rollback tabloları düşürmez veya kullanıcı storage’ını silmez.

Önceki 23 aşamalı görevin kabul edilmiş kararları korunur. Bu teslim kalan yerel teknik işleri kapatır; B/C maddelerini tamamlanmış gibi göstermez ve hiçbir yayın/onay işlemini kendiliğinden başlatmaz.
