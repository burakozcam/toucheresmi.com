# v2.1.0 — Aşama 11: özgün içerik ve açılış sayfaları

Her anahtar kelimeye ayrı sayfa açmak yerine beş farklı kullanıcı amacı birleştirildi. İçerikler bu çalışma için özgün yazıldı; rakip metinleri, yorumları veya puanları kullanılmadı.

| URL | Karşıladığı amaç |
| --- | --- |
| `/kurumsal-sinav-degerlendirme` | Kurum iş akışı, deneme değerlendirme, kayıt/yayın ayrımı |
| `/lgs-sinav-degerlendirme` | LGS anahtar/kitapçık/önizleme, net ve karne okuma |
| `/yks-sinav-degerlendirme` | TYT/AYT/YDT kapsamı, açık öğrenci bağı ve puan profili |
| `/optik-form-degerlendirme` | Optik TXT, FMT, kodlama, hazır/özel format ve JSON sınırı |
| `/sinav-sonuc-analizi` | Sonuç erişimi, öğrenci karnesi, kazanım, kurum/sınıf karşılaştırması |

`/hakkimizda` gerçek marka/alan adı, ürün yaklaşımı, veri ve yayınevi haklarını anlatır; işletme tarihi/adresi/şirket unvanı uydurmaz. `/yayinevleri` yalnız etkin gerçek katalog kayıtlarından sunucuda alfabetik bağlantı üretir. Logosuz etkin yayınevleri de keşfedilebilir hale gelir; katalogda bulunmak resmî ortaklık diye sunulmaz.

5–12. sınıf ve mezun cevap anahtarı aramaları mevcut katalogdaki filtrelerle karşılanır. LGS/TYT/AYT/YDT için kopya açılış sayfaları oluşturulmadı. Katalogda filtre seçimi ve kitapçık/tarih kontrolü açıklanır. Gerçek yayımlanmış sınav detaylarında mevcut soru/ders sayıları ve kitaba özgü bilgiler gösterilir; öğrenci veya ham cevap kaydı eklenmez. Detaylardan uygun LGS/YKS rehberine ve sonuç analizine bağlantı verilir.

Yeni rehberler server-rendered statik HTML, benzersiz title/description/canonical, görünür içerik yolu, BreadcrumbList ve WebPage verisi üretir. Tarih veya resmî başarı iddiası eklenmez. Hizmetlerin sınırları açık: gerçek YDT/format uyumu, DİL puanı, resmî ÖSYM/MEB puanı veya henüz yapılmamış YKS PDF/toplu rapor teslimi vaat edilmez. İleride bu özellikler tamamlanınca ilgili rehberler gerçek kapsama göre güncellenmelidir.

Mevcut yayınevi sayfalarındaki doğrulanmamış Türkiye geneli sıralama çağrışımı, mevcut katılımcı kapsamını esas alan metinle değiştirildi. İletişim formunun işleyişi ve fiyat/evaluation yönlendirmeleri değişmedi.

Kaynak dosyalar: `lib/service-guides.ts`, `app/[service]/page.tsx`, `app/hakkimizda/page.tsx`, `app/yayinevleri/page.tsx`, katalog ve detay sayfalarındaki metin ekleri. Yeni görsel/animasyon veya genel CSS değişikliği yok; mevcut sayfa sınıfları kullanıldı.

Hedefli 4 SEO testi ve Web TypeScript geçti. Son üretim HTML, link ve mobil kabulü Aşama 12 ortak doğrulamasında raporlanacaktır. Arama görünürlüğünde artış olmuş gibi sonuç çıkarılmaz; yayın yapılmadı.

## Son ortak kabul

680/680 test ve üretim HTML/HTTP/tarayıcı kabulü tamamlandı. Son ölçümler, başarısız ilk denemeler ve canlıya bağlı kalanlar [SEO sonuç raporunda](v210-seo-results.md). Önceki “bekleniyor” ifadeleri bu son kabul kaydıyla güncellenmiştir.
