# v2.1.0 — Aşama 9: Kurumsal Sınav marka kullanımı

Markanın görünen adı **Kurumsal Sınav**, alan adı `kurumsalsinav.com` olarak korunur. Bitişik eski yazımın tek başına görünürlük kaybına neden olduğu kanıtlanmadı. Google site adı için WebSite verisi, ana sayfa ve diğer görünür marka işaretlerinin tutarlı olmasını önerir; istenen adın gösterileceği garantisi vermez. [Google site adları](https://developers.google.com/search/docs/appearance/site-names).

Ana sayfa title'ında marka başa alındı, description doğal bir ürün açıklamasıyla yazıldı. Genel title template, Open Graph ve Twitter marka yazımı düzeltildi. Ana sayfaya aynı alan adı ve mevcut SVG logo ile Organization ve WebSite eklendi. Eski `KurumsalSınav` yazımı WebSite alternateName içinde korunur. Sahte şirket adresi, kuruluş tarihi, yorum, puan, sosyal hesap veya başarı sayısı eklenmedi. WebSite arama eylemi/gösterimi vaadi eklenmedi.

Ana sayfadaki mevcut “Optik Değerlendirme” başlığı H2'den H1'e yükseltildi. Metni, konumu ve mevcut tipografisi korunur: aynı 27–35 px clamp, 800 ağırlık, 1,2 satır yüksekliği, −1,1 px harf aralığı ve 16 px alt boşluk yalnız ilgili başlıkta inline stil ile verilir. Yeni bir kahraman alanı, görsel veya animasyon eklenmedi. Mevcut yıldız, SharedSky, logo ve geri sayım kaynakları değiştirilmedi. Aynı bölümün açıklamasına doğal marka adı eklendi.

Cevap anahtarı, yayınevi, blog, PDF araçları ve kullanım koşulları metadatasındaki bitişik marka yazımları düzenlendi. Footer'da zaten mevcut olan “Kurumsal Sınav” yazımı korunur. Marka/hizmet açıklaması ve Hakkımızda bağlantıları Aşama 11–12'de tamamlanır; bunlar bu aşamada bitmiş sayılmaz.

Değişiklikler: `site-identity.ts`, `page.tsx`, `layout.tsx`, `home-scenes.tsx`, başlıkta koruyucu stil ve yukarıdaki beş halka açık sayfa. Test: `tests/v210-seo.test.ts` marka/schema/XSS güvenli JSON kontrolü; Web TypeScript. Bu iki kontrol geçti. Üretim HTML ve başlık görsel ölçümleri, diğer SEO değişikliklerinin ardından ortak kabulde tekrar yapılacak; bu rapor son kabul sonuçlarına bağlantıyla güncellenecek.

Bitişik/ayrı yazım sıralama etkisi ölçülmüş gibi sunulmaz. Yayın veya Search Console işlemi yapılmadı.

## Son ortak kabul

680/680 test ve üretim HTML/HTTP/tarayıcı kabulü tamamlandı. Son ölçümler, başarısız ilk denemeler ve canlıya bağlı kalanlar [SEO sonuç raporunda](v210-seo-results.md). Önceki “bekleniyor” ifadeleri bu son kabul kaydıyla güncellenmiştir.
