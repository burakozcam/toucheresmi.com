# KurumsalSınav v1.7.6 yerel teslim raporu

13 Aralık 2026. **Geliştirme ve yerel doğrulama tamamlandı; kullanıcı 13 Aralık 2026 tarihinde galeri/rapor ve sürüm commit/push işlemini onayladı.** Başlangıç v1.7.5 `59abced0b75e68000ac7df250e8ca4ace9470986`. Geliştirme aşamasında commit/push/yayın yapılmadı. Onay sonrası işlem kapsamı doğrulanmış Aiven yedeği, yalnız manifest dosyalarıyla commit ve GitHub main push işlemidir. cPanel yayınını kullanıcı yapacaktır. Yerel testler üretim kabulü değildir.

## Değişen davranış

Ana sayfada sonuç/sınav araması ve öğrenci/öğretmen/kurum başlangıç yolları öne alındı. Araç kataloğu arama, kategori, favori ve son kullanılanları sunar; yalnız izinli genel araç kimlikleri cihazda saklanır. Ana sayfa vitrini, blog okuması, kurum dizini, sınav arşivi ve öğrenci çalışma alanı farklı bilgi düzenleri kullanır. Ortak tema, tipografi, focus ve 22 özgün yerel SVG kompozisyonu eklendi; harici font/görsel/animasyon bağımlılığı eklenmedi.

Üst ilerleme çubuğu gerçek URL/panel/araç yüklenmesini izler; uydurma yüzde göstermez. Hızlı geçiş/iptal/geç yanıtlar yönetilir. Belge/görsel/ses araçlarında onaylı yeniden başlama dosya/çıktı/geçici kaynakları temizler. Birleştirme ilk sayfaları kontrollü çizer; bütün sayfalar istekle açılır. TXT/FMT ve Excel liste aracı reset akışları tamamlandı. Rebuilder dış CSS derleyicisinden yerel CSS'e geçirildi; gömülü alan 1100px sınırı ve içeride dikey kaydırmayla tüm kontrolleri erişilebilir tutar. Gerçek fareyle aktarma/Excel indirme üç kez geçti.

Mükerrer **Kurum Hesapları** menüsü tek **Kurum Yönetimi** merkezine bağlandı. Eski URL admin sınırını korur; bayi kurum kapsamı genişletilmedi. Kurum kaydı/giriş hesabı/şifre/aktiflik birbirinden ayrıldı; dört sekme, sayfa kapsamlı sayaçlar, gerçek durum filtreleri ve MFA'dan seçili kuruma dönüş eklendi. Şifre oluşturma hesabı kendiliğinden etkinleştirmez.

Sınav listesi sayfa başına 12 satır ve başlangıçta kapalı detaylarla açılır. Yalnız seçilen bir ağır detay bağlıdır; filtre/sayfa değişiminde toplu seçim temizlenir. Soru/kazanım/profil düzenleyicisi mobil genişliği zorlamaz; geniş soru tablosu kendi içinde kayar. Değerlendirme/puan/rapor algoritmaları değiştirilmedi. Öğrenci, veli, üye, kurum, bayi, admin ve geçici erişimde mevcut sunucu yetkileri korunur; öğrenci başarısı veya görev uydurulmaz.

## Gerçek kapsam ve görsel kanıt

| Ölçü | Sonuç |
|---|---:|
| Kullanıcı rotası | 33 |
| Panel anahtarı / canonical çalışma alanı | 59 / 50 |
| Panel JSX bileşeni | 116 (bağımsız ekran sayısı değil) |
| Araç akışı | 21: 16 belge/görsel/ses + 3 dosya/veri + değerlendirme + plan |
| Tasarım sistemi uygulanan ana giriş kapsamı | 33 rota ve 50 panel girişi; aynı panel rotası/uyum yönleri ayrı ürün ekranı gibi toplanmaz |
| Özgün yerel SVG | 22 |
| Galeride önce / sonra senaryosu | 261 / 288 |
| Geçerli önce / sonra görüntüsü | 1044 / 1143 |
| Karşılaştırma galerisinin birleşik senaryosu | 290 (roller, sekmeler ve durumlar dahil; 290 bağımsız sayfa değil) |
| Manuel görsel inceleme | 271 senaryo / 46 temas sayfası + 19 gerçek çıktı senaryosu; kritik tam görüntüler ayrıca |
| Sonra kaydında sayfa yatay taşması | 0 |

[Yerel HTML galeri](../test-results/v176/index.html) arama, rol/ekran başlığı, önce/sonra, mobil ve iki tema seçimi içerir. Tarayıcıda 290 kaydın görünmesi, arama ve mobil/koyu seçimi doğrulandı. Galeri ve büyük dosyalar ignored; canlıya/GitHub'a gönderilmez. [Envanter](v176-page-inventory.md) kaynak ve alt durumları bağlar. Tam görüntüler galeriden açılır. [Manuel inceleme kaydı](../test-results/v176/visual-review.json), temas sayfalarının ilk 1300 pikselini ve ayrıca incelenen kritik tam görüntüleri açıklar; her uzun görüntünün bütün pikselleri incelenmiş gibi sunulmaz.

Kurum mobil filtre/rozetleri, arama ve işlem kaydı filtre taşmaları, tablet çıkış hedefi, yayınevi kapak dekorasyonu, mobil soru/profil editörü, rapor modal Escape/focus ve gömülü Excel alanı düzeltildi. İlk CLS ölçümü yükleme geçişlerinde sorun buldu; sabit iskelet/liste yerleşimiyle giderildi. Dinamik mağaza görüntüleri için yalnız QA mağazası geçici açılıp özgün ayar/tarih aynen geri yüklendi. Kampüs açık yayını değiştirilmeden mevcut admin önizleme kapısı kullanıldı. Geçersiz bağlantı/404 ve geçerli içerik ayrı kayıtlardır.

## Test ve paket sonucu

| Kontrol | Sonuç |
|---|---|
| Genel Node | **473/473 geçti**, 0 başarısız/atlanan/çalıştırılmayan |
| Deployment | **52/52 geçti** |
| Cache | 10 çok süreçli kilit + 5 HTTP kilit + 3 mutasyon/disconnect yarışı geçti |
| Mevcut HTTP | v174 14 grup + v175 5 grup geçti |
| Dosya araçları | 19 araç × 3 = **57 gerçek çıktı/önizleme ve reset** |
| Roller | 7 gerçek rol / sınıflar dahil 11 kimlik; kurum izolasyonu geçti |
| Rapor | 7 şablon ve gerçek PDF motorunda 9 veri/mahremiyet/matematik kontrolü geçti |
| Kırılımlar | 112 ana ekran + 28 son editör genişlik/tema kontrolü geçti |
| Erişilebilirlik | 55 görünür DOM ekranı: 0 adsız alan/düğme; 16 metin token çifti ≥4.5:1; klavye/focus/Escape/reduced-motion geçti |
| Web production build | Geçti; son yerel build `y4lVfhIP4pZV2pMyA1zQg` |
| API build / paket smoke | Geçti: gerçek XLS/XLSX 90’ar soru, PDF/font, live 200, sahte DB health 503, gerçek QA health 200; Passenger dinleyici sözleşmesi (gerçek Passenger değil) |
| Statik varlık ön kontrolü | Public 107 dosya / 13 dizin, build static 162 dosya / 53 dizin, 0 hata |
| Diff whitespace | `git diff --check` temiz |

İlk genel Node koşumunda 467/473 geçti; altı roster testi VM'in `window.addEventListener` taklidinin eksikliğiyle durdu. Test düzeneği tarayıcı olayını destekleyecek şekilde güncellendi; veri/kapasite/assertion'lar korunarak 7/7 ilgili test ve ardından 473/473 genel test geçti. Diğer ilk başarısız koşumların sebepleri [kabul belgesinde](v176-acceptance-tests.md) kayıtlıdır; başarısız ilk ölçümler kanıtlardan saklanmadı. Paket smoke betiğinin eski sağlık beklentisi de güncellendi: sahte DB için doğru health sonucu 503, live 200; gerçek derlenmiş QA API health 200 ayrıca doğrulandı. Bu ayrı test betiği değişimi uygulama veya 473 Node testinin kaynağını değiştirmediğinden Node paketi üçüncü kez çalıştırılmadı; ek doğrulama ve kaynak özeti Test Merkezi raporuna işlendi. Detaylı T01–T17 eşlemesi aynı belgededir.

## Performans ve altyapı

Aynı yerel koşulda medyan hazır süre ana sayfa 236 → 215ms, sınav 904 → 912ms, katalog 297 → 308ms. Sınav DOM'u 7060 → 822; ilk ağır detay 123 → 0; liste API isteği 1 → 1. Son CLS ana sayfa 0, sınav 0.0635, katalog 0.0174. Katalog LCP 76 → 260ms yükseldi; yeni SVG'lerin istek/görsel maliyeti açıkça [performans raporunda](v176-performance-report.md) yer alır. Bütün statik JS yaklaşık +%1.22, bağımsız gzip toplamı +%1.22. 50 sayfalık aynı PDF'de ilk canvas sayısı 50 → 1. Saha INP, canlı Aiven/Cloudflare ve yavaş fiziksel cihaz sonucu ölçülmedi.

**48 migration dosyasının tamamı başlangıç commit'iyle byte düzeyinde aynı**, schema değişmedi. Kurulu Prisma **6.19.3**. Yeni dependency, tablo ve migration **0**. Lock diff'i yalnız dört sürüm alanıdır. API değişimi yalnız admin kurum listesinin mevcut findMany/count filtresi ve private/no-store başlığıdır; yeni görsel sayaç sorgusu veya polling eklenmedi. Aiven bağlantı/CA/limit ayarları, cache motoru ve güvenli delivery.lock kurtarma korunur. Canlı sahip/writer.lock otomatik silinmez. DATABASE_URL ve canlı veritabanı ayarlarına dokunulmadı; Neon silinmedi.

## Sınırlar ve sonraki karar

Yerel Chromium/DOM/token denetimi tam WCAG sertifikası değildir. Safari/Firefox, fiziksel telefon, ekran okuyucu, canlı CAPTCHA/e-posta, cPanel gerçek Passenger, Cloudflare ve gerçek kullanıcı saha ölçümleri bu oturumda çalıştırılmadı. Kampüs/oyunların bütün hareketli oturumu yeniden oynatılmadı. Eski sürüm E2E betikleri topluca tekrar edilmedi; etkilenen HTTP/cache/rapor ve v176 akışları çalıştırıldı. Tek kullanımlık gerçek e-posta/şifre kurulum bağlantıları gönderilmedi; geçersiz giriş kabuğu ve mevcut HTTP güvenlik kapıları test edildi.

Kaynakta bazı yerleşik yardımcı/detay düzenleri korunup ortak tasarım sistemine uyarlandı; 116 bileşenin tamamı sıfırdan yeniden yazılmış gibi raporlanmaz. Görsel kalite son kararı kullanıcıya aittir. Uzun sınav listesinin ilk payload'ı mevcut API'den gelir; bu sürüm render sayfalaması yapar. 13 Aralık yayın onayı sonrasında güncel Aiven yedeği alındı ve aşağıdaki kayıtla doğrulandı.

[Kaynak manifesti](v176-release-files.txt) ilgisiz `docs/v149-page-stage.patch`, `.env`, CA, storage, fixture, build ve görselleri dışlar. [cPanel komutları](v176-cpanel-release.md) yalnız gelecekteki onaylı commit/push sonrasına hazırdır. Kullanıcı galeri/rapor ve commit/push onayını verdi; cPanel deploy işlemi bu oturumun kapsamında değildir.

## Onay sonrası güncel Aiven yedeği

13 Aralık 2026, 18:30 İstanbul. Özel referans: `v176-aiven-20261213T153031Z/backup-20261213T153032Z-dee235`. Dump ve gerçek veriler Git/HTTP kökü dışındaki özel işletim dizinindedir (0700/0600). SHA-256: `0ce8f691c0a77fa11debcfc18311d2a1ed13bd61d81d731604d3605846c5830e`.

Mevcut application-credentials TLS `verify-full` / mevcut CA profili salt okunur kullanıldı; bağlantı veya sertifika değiştirilmedi. Tutarlı snapshot üzerinden custom-format dump ayrı ağsız yerel PG18'e geri yüklendi. 80 tablo, tablo satır sayıları ve içerik SHA-256 özetleri, 48 migration/checksum, kısıtlar, indeksler ve sequence arşiv durumu eşleşti; `pg_amcheck` geçti. Doğrulama konteyneri durduruldu. Üretime veri yazılmadı; Neon'a dokunulmadı. Kimlik bilgileri/dump/restore verileri sürüm manifestinin dışındadır.
