# v2.1.0 — Aşama 8: rakip SEO analizi

18 Aralık 2026. Kullanıcının yeni önceliği: 8 → 9 → 10 → 11 → 12, ardından 3–7 ve 13–15. İlk iki aşama korunur. Bu aşama salt okunur araştırmadır; canlı hesap/ayar/içerik değiştirilmedi.

## Yöntem ve doğrulanabilen kapsam

Üç sitenin ana sayfası, robots.txt, sitemap.xml ve en fazla sekiz halka açık iç bağlantısı ham HTTP ile incelendi. Ada'daki bir boşluk/Türkçe karakter içeren bozuk bağlantı istemcide InvalidURL aldı; başarılı sayfa sayılmadı. Kayıtlar UTC zaman, durum, nihai URL, HTML SHA-256, başlık, canonical, heading, JSON-LD, iç bağlantı, kaynak ve süre alanlarını içerir. Betik: `scripts/v210-seo-audit.py`; kanıtlar ignored `test-results/v210-seo/{live-before,aninda,ada,ada-com}/audit.json`.

Ada karşılaştırmasında markanın kendi adı, içerikleri ve iletişim/sosyal bağlantıları bulunan [adasinav.com.tr](https://adasinav.com.tr/) esas alındı; [adasinav.com](https://adasinav.com/) ayrıca kontrol edildi. İki adres aynı marka içeriğini sunuyor; bu gözlem ticaret sicili veya alan adı sahipliği incelemesi değildir. Web araştırma aracının .com için doğrulama ekranı görmesi, normal HTTP istemcisinin içerik alabilmesiyle birlikte kaydedildi. Koruma aşılmadı.

## Ölçülen karşılaştırma

| Ham ana sayfa HTML bulgusu | Kurumsal Sınav | Anında Sınav | Ada Sınav (.com.tr) |
| --- | --- | --- | --- |
| HTTP | 200 | 200 | 200 |
| Title | Deneme Sınavı Cevap Anahtarı ve Sonuçları \| KurumsalSınav | Anında Sınav \| Sınav Seninle Her Yerde | Ada Sınav Merkezi \| Ölçme, Değerlendirme ve Sınav Merkezi |
| H1 / H2 sayısı | 0 / 13 | 1 / 1 | 10 / 2 |
| Canonical | HTTPS, www'siz | bulunmadı | bulunmadı |
| JSON-LD blokları | 0 | 0 | 0 |
| robots/sitemap HTTP | 200 / 200 | 200 / 200 | 200 / 200 |
| Sitemap loc sayısı | 1.334 | 80 | 324 |
| Ayırt edilebilir ön yüz | Next.js kaynakları | Bootstrap/jQuery | Tabler/jQuery |

Kaynaklar: [Kurumsal Sınav](https://kurumsalsinav.com/), [Anında Sınav](https://anindasinav.com.tr/), [Ada Sınav](https://adasinav.com.tr/). Sayılar tek inceleme anındaki HTML'dir; site genelindeki indekslenen sayfa, Google kapsamı veya kalite puanı değildir. Çok H1 veya büyük sitemap otomatik üstünlük sağlamaz.

İki rakibin robots dosyasında boş Disallow gözlendi; Kurumsal Sınav özel yolları sınırlandırıyor ve sitemap adresi bildiriyor. Sitemap sayıları yayımlanmış URL envanteridir; Google indeks sayısı değildir. [Anında robots](https://anindasinav.com.tr/robots.txt), [Ada robots](https://adasinav.com.tr/robots.txt), [kendi robots](https://kurumsalsinav.com/robots.txt), [kendi sitemap](https://kurumsalsinav.com/sitemap.xml).

## Arama görünürlüğü ve içerik

Doğrudan Google `kurumsal sınav` sorgusu doğrulama/JavaScript yanıtı verdi. Araştırma aracıyla sorgular da denendi; bunlar konum, hesap ve Google sonuç sırası ölçümü değildir. **Rakiplerin kesin Google pozisyonu, markamızın gösterim/tıklama sayısı ve arama hacmi ölçülemedi.** Search Console, Analytics, Ahrefs/Semrush veya ücretli backlink hesabına erişilmedi.

Ada'nın kurumsal deneme kavramını açıklayan ayrı bir içeriği arama aracında bulunabildi. Bu, konuyla ilişkili bir sayfası olduğunu gösterir; niçin veya kaçıncı sırada göründüğünün kanıtı değildir. İçeriği kopyalanmadı; sonraki aşamalarda bizim ürünün gerçekten sunduğu değerlendirme akışı anlatılacak. [Ada'nın kurumsal deneme içeriği](https://adasinav.com.tr/blog/kurumsal-deneme-sinavi).

Anında Sınav'ın yayınevi denemelerini anlatan bağlantıları ve cevap anahtarı bölümü var. Markamızda ise cevap anahtarı kataloğu güçlü bir mevcut varlık; kurumsal değerlendirme, optik/FMT ve LGS/YKS kullanım amaçlarını açıklayan birbirinden ayrışmış hizmet rehberleri eksik. Bu tespit trafik veya dönüşüm tahmini içermez. [Anında cevap anahtarları](https://anindasinav.com.tr/cevap_anahtarlari), [Anında blog](https://anindasinav.com.tr/blog), [kendi katalog](https://kurumsalsinav.com/cevap-anahtarlari).

## Aynı altyapı iddiası

Her iki rakipte `/sinav_paketleri`, `/cevap_anahtarlari`, `/onkayit` gibi yollar ve `/kaynak/libs/` dizini var. Inputmask dosyalarının SHA-256 değeri `07878d102963fe4436e8fe24d41f9c34084332d1d6e8eafdf5290005418785a2`; Toastify dosyalarının değeri `582becbb62bba81285347855cf7027db831b23e6419c89c427d05e4c3cea0741` ile eşit. Bunlar ortak açık kaynak kütüphanelerdir. Aynı geliştirici, aynı özel kaynak kodu, ortak veritabanı veya sunucu uygulaması doğrulanmadı. [Anında Inputmask](https://anindasinav.com.tr/kaynak/libs/inputmask/inputmask.js), [Ada Inputmask](https://adasinav.com.tr/kaynak/libs/inputmask/inputmask.js).

Benzer site metni, UI veya dizin şeması ortak bir şablon olasılığını destekleyebilir; özel altyapının aynılığı sonucu çıkarılamaz. Ön yüzlerde Bootstrap/Tabler farkı da vardır. Tasarım, özel JavaScript veya içerik alınmadı.

## Alan adı geçmişi ve backlink sınırları

Verisign'in güncel RDAP kaydı kurumsalsinav.com için kayıt zamanını **25 Mart 2026**, adasinav.com için **30 Ekim 2021** gösterdi. Bu tarihler markanın faaliyete başlama tarihi, kesintisiz site geçmişi veya sıralama nedeni değildir. .com.tr alan adlarının güncel yetkili kayıt geçmişi bu incelemede doğrulanmadı. Eski üçüncü taraf sitelerdeki 2015 tarihli Kurumsal Sınav kaydı güncel sahiplik/yaş bilgisi kabul edilmedi. [Kurumsal Sınav RDAP](https://rdap.verisign.com/com/v1/domain/kurumsalsinav.com), [Ada .com RDAP](https://rdap.verisign.com/com/v1/domain/adasinav.com).

Haricî bağlantı veren birkaç arama sonucu bulundu; doğrulanmış referans alan adı sayısı, otorite metriği veya toplam backlink sayısı çıkarılamaz. Rastlanan dizin/harita kaydı marka dışı bağlantı örneğidir; kaliteli backlink veya trafik kanıtı sayılmadı. Sahte profil veya bağlantı oluşturulmadı.

## Performans, mobil ve teknik öncelikler

HTTP süreleri istemci DNS/TLS/yönlendirme ve gövde aktarımını içerir; tek ağ ölçümü sıralama nedeni veya gerçek kullanıcı TTFB'si değildir. Kayıtlar audit.json içindedir. Yerel üretim Chrome öncesi/sonrası örneklemi 12 koşumdur; LCP/CLS/istek ve kaynak boyutları ayrıca ölçülür. Rakipler için saha Core Web Vitals verisine erişim yok; INP veya Lighthouse puanı uydurulmaz.

En somut kendi site açıkları: ana sayfada H1 ve WebSite/Organization yok; marka başlıklarda bitişik; HTTP ve www adresleri ölçümde 200 ile aynı içeriği sundu. HTTPS canonical var ancak kalıcı yönlendirme eksik. Bunlar sonraki aşamada kod ve yayın hazırlığıyla ele alınacak. Robots erişim kontrolünün yerine kullanılmayacak.

Kurum verisi, öğrenci sonuçları veya özel linkler araştırmaya dahil edilmedi. Bulgular tanımsal, öneriler hipotezdir; SEO değişikliklerinin etkisi ancak yayın ve yeniden tarama sonrasında Search Console'da ölçülebilir.

Mobil/masaüstü ek ölçüm: Her iki rakipte 1366 ve 390 px Chrome tek gezinmesinde viewport meta bulundu ve sayfa genişliği ekranı aşmadı. Anında'da yaklaşık 46/54 ms, Ada'da 60/69 ms Navigation Timing responseStart−requestStart ölçüldü. Bunlar aynı tarayıcı makinesinin tek laboratuvar örnekleridir; kapsamlı erişilebilirlik, Lighthouse puanı veya saha CWV sonucu değildir. `external-browser.json` ve dört ekran görüntüsü kanıttır.
