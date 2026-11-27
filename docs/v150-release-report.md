# KurumsalSınav v1.5.0 doğrulama raporu

28 Kasım 2026. v1.5.0 yerelde tamamlandı. Canlı sitede yalnız herkese açık sayfalar okundu; dağıtım ve canlı veritabanı değişikliği yapılmadı.

## Hız ölçümleri

İlk kabulün Next 15.5.28 üretim derlemesi, aynı sentetik PostgreSQL verisi ve Chrome 158 ile üç koşunun ortancası. Next 15.5.29 temiz üretim derlemesi ve 335 test daha sonra ayrıca geçti. Ana sayfa ve giriş süreleri gerçek tarayıcıda; sonuç süreleri HTTP yanıtının tamamında ölçüldü. Yönetici ölçümü mevcut MFA doğrulamasına bağlı güvenilir test cihazını kullanır.

| İşlem | Önce | Sonra |
| --- | ---: | ---: |
| Ana sayfanın kullanılabilir olması | 1672 ms | 391 ms |
| Bayi girişi → kullanılabilir panel | 1336 ms | 828 ms |
| Yönetici girişi → kullanılabilir panel | 1328 ms | 828 ms |
| Numarayla sonuç API isteği | 311 ms | 25 ms |
| 16 karakterli kod API isteği | 16 ms | 16 ms |
| 24 karakterli kod giriş isteği | 6 ms | 6 ms |

| Giriş adımı | Giriş API isteği | Yanıttan yönlendirmeye | İlk hesap verisi |
| --- | ---: | ---: | ---: |
| Bayi | 280 → 274 ms | 652 → 10 ms | 6 → 8 ms |
| Yönetici | 275 → 275 ms | 652 → 10 ms | 6 → 6 ms |

İlk E-Sınav menü açılışı yaklaşık 60–63 ms; sonraki geçişler 43–56 ms. Burada belirgin bir hız farkı ölçülmedi. Öğrenciler ekranı kurum seçildiğinde beş yerine iki veri isteği yapar; diğer ekranların verileri kendi menülerinde yüklenir.

Ana sayfayı örten bir saniyelik açılış katmanı ve girişten sonraki 650 ms sabit bekleme kaldırıldı. Giriş, paneli önceden hazırlayıp istemci yönlendirmesini kullanır; sunucu oturum kontrolü korunur. İki rolde de API yanıtı gelmeden **Giriş yapılıyor…** yazısı doğrulandı. Numarayla sorgu büyük sonuç JSON’larını taşımadan önce PostgreSQL’de eşleşen sınavları seçer.

[Canlı ana sayfanın](https://kurumsalsinav.com/) salt okunur beş isteğinde ilk yanıt yaklaşık 1.021 ms, sonraki yanıtlar 458–867 ms idi. İlk istek daha yavaştı; Passenger/Neon uyku durumunu kanıtlayan hosting kaydına erişim yok. Tablodaki iyileşmeler yereldir; canlı sonrası ölçüm değildir. [Ham ölçümler](v150-acceptance/after-perf.json).

## Toplu dosya ve katsayılar

63 gerçek Excel dosyasında önizleme 5,38 sn, katsayı uygulama 6,44 sn, kayıt 8,42 sn sürdü. İşleniyor durumu, dosya adı, tamamlanan sayı ve tahmini süre gösterildi; işlem sonunda yeni dosya seçimi ve yeniden kontrol açıldı. İki yayını tek düğmeyle açma, bir satırın ana sayfa seçimini ve başka satırın değerlendirme seçimini kapatma veritabanıyla eşleşti. Kaydedilmiş satırın tekrar gönderilmesi engellenir.

Kapalı Ayrıntılar 126 gereksiz profil isteği üretebiliyordu. Editör yalnız açıldığında çalışır; toplu katsayı işlemi profilleri bir kez alır. Adrenalin örneğindeki eski arama yalnız yayınevine bakıyordu. Artık uygun yayınevi profili, ardından aynı sınıf ve sınav türündeki genel profil seçilir. Sınav türü alanı eklendi; mevcut profiller korunur. İlgisiz Özdebir katsayıları Adrenalin’e aktarılmaz. Dosya/elle girilen katsayılar korunur; profil yok uyarısı satırda bir kez görünür. Canlı Adrenalin profil kayıtları incelenmedi; uygun genel profil ile sentetik eşdeğeri geçti.

## Sonuç erişimi ve öğrenci ekleme

Paylaşımı açık kurumda numara sorgusu; kapalı kurumda uyarı ve 403; geçerli 16/24 karakterli kodlar ayrı ayrı geçti. Kod, kurumun numara paylaşımı kapalıyken de çalışır. E-Sınav teslimi artık kod indeksini aynı işlemde oluşturur; kişisel kod girişindeki gereksiz ikinci rapor yüklemesi kaldırıldı. Eski canlı kodların indeks durumu ve bildirilen kurumun canlı paylaşım tercihi erişim olmadığı için doğrulanmadı.

Yönetici ve bayi aynı ekrandan kurum oluşturup seçti. Yeni hesap kartında Öğrenci numarası, Giriş e-postası ve Geçici şifre ayrı etiketlidir. E-posta 12 rastgele karakter ve `@ogr.kurumsalsinav.com`, şifre 9 büyük harf/rakamdır. Benzersizlik veritabanında denetlenir. Mevcut hesap/şifreler ve zorunlu ilk şifre değişimi gerçek API testinden geçti.

## Cevap anahtarı SEO ve animasyonlar

Mevcut URL üretimi korunur. Detay HTML’inde sınava özel başlık/açıklama, marka son eki, H1, yayınevi/sınıf/sınav/tarih ve mevcut kitapçıklar vardır. Dosya adından tekrarlanan yayınevi/sınıf başlıkta ayıklanır. Liste normal bağlantı verir; canonical mevcut doğru URL’dir. Aynı tarihli kayıtların sayfalama sırası sabitlendi; site haritası tek hafif sorgu kullanır.

62 yeni açık detay URL’si açıldı; bütün açık URL’ler site haritasında tam bir kez bulundu. Yalnız değerlendirmeye açık kayıt dışarıda kaldı. Yayınla → kaldır → yeniden yayınla → kaldır adımlarının her birinde liste, detay ve harita hemen güncellendi; kaldırılan detay 404/noindex verdi. Yanlış slug doğru URL’ye 308 döndü. Detay/liste/harita `no-store` kullanır. [Canlı robots.txt](https://kurumsalsinav.com/robots.txt), [site haritası](https://kurumsalsinav.com/sitemap.xml) ve canlıdaki 17 cevap URL’si HTML/bağlantı kontrollerinden geçti. **Search Console erişimi yok:** son 28 günün en çok tıklanan beş URL’si, tıklama/gösterim/CTR, dizin durumu ve Google’ın seçtiği canonical doğrulanamadı. [Canlı kontrol kaydı](v150-acceptance/live-public-audit.json).

Kart, ikon ve bölüm hareketleri tema renklerine uyarlandı; içerik gizlenmez. 320/390/1440 px açık/koyu altı görünümde yatay taşma yok, CLS en fazla 0,0053. Azaltılmış hareket açıkken çalışan animasyon kalmadı. Dokunmatik mobil görünüm ve 4× CPU yavaşlatmasında karelerin %95’i 16,8 ms; her 119 karelik koşuda bir 66,6–66,7 ms kare vardı. Fiziksel telefon testi yapılmadı. [Kabul ve ekran görüntüleri](v150-acceptance/acceptance.json), [kaydırma ölçümü](v150-acceptance/motion.json).

## Doğrulama ve geçiş

335/335 test, API/Web üretim derlemeleri, yedi gerçek API kabul grubu, üç mobil sonuç giriş akışı ve yedi v1.5.0 tarayıcı kabul grubu geçti. Statik dosya kontrolü ve `git diff --check` temiz.

Yeni `20261128010000_v150_profile_type` migration’ı yalnız atılabilir yerel veritabanında uygulandı. Canlıya geçişte mevcut yayın akışında migration ve Prisma Client üretimi Web/API etkinleşmeden tamamlanmalıdır. Önceden üretilmiş sonuç kodlarında indeks eksikse mevcut `npm run security:index-public-codes -w @optik/api` komutu, doğru ortam ve mevcut JWT_SECRET ile yayın işleminin parçası olarak çalıştırılmalıdır; bu görev canlıda çalıştırmadı. Eski kodların topluca taranmasını istek yoluna ekleyen bir geri dönüş yoktur.

Başlangıçtaki kullanıcı değişiklikleri korundu. Yeni bağımlılık eklenmedi; sürümler 1.5.0. Ayrı ve temiz kurulumda manifest/lockfile ile Next 15.5.29, @next/env/SWC 15.5.29, Prisma 6.19.3 doğrulandı. API/Web üretim derlemeleri, 335 test, 40 yayın aracı testi ve derlenmiş statik dosya kontrolü geçti. Quick deploy artık kurulu bağımlılıkları lockfile ile, API Client şemasını kaynakla, uygulanan migration checksum’larını da kaynak SQL ile derlemeden önce ve aktarımdan hemen önce karşılaştırır. Gerçek yerel PostgreSQL’de bekleyen migration ve checksum farkı reddedildi. [Temiz derleme kanıtı](v150-acceptance/clean-production-build.json). Canlı geçiş operatör terminal çıktılarıyla adım adım izlenecek; [yayın sırası](v150-manual-deployment.md).
