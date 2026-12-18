# v2.1.0 — Aşama 12: iç bağlantılar ve Search Console hazırlığı

## Uygulama

Yeni beş rehber, Hakkımızda ve yayınevi dizini footer üzerinden bütün ilgili halka açık sayfalardan erişilir. Ana sayfadaki mevcut optik/kurum bölümlerine bağlama uygun rehber bağlantıları eklendi. Mevcut birincil işlem düğmeleri yerinde kaldı. Yeni menü tasarımı, animasyon, logo veya genel CSS değişikliği yapılmadı.

LGS/YKS rehberleri birbirinden farklı iş akışlarını anlatır; cevap anahtarı katalog filtrelerine, optik/FMT rehberine, sonuç analizine ve kurum girişine doğal metinlerle bağlanır. Blog, sözlük, sınav detayları, yayınevi dizini ve PDF araçlarından ilgili adımlara bağlantı vardır. Eski sınav/blog/yayınevi URL'leri değiştirilmedi. Yeni sayfalar sitemap'e dahildir; taslak veya kişisel sonuç bağlantıları sitemap'e alınmaz.

GSC doğrulaması için mevcut `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` build değişkeni korunur ve güvenli token biçimiyle sınırlandırılır. Gerçek token verilmedi; sahte token eklenmedi. Domain property için DNS doğrulaması uygulama kodu gerektirmez. Hesap, DNS veya arama motoruna gönderim işlemi yapılmadı.

## Hesap sahibinin yayın sonrasında yapacağı işlemler

1. Google Search Console'da `kurumsalsinav.com` Domain property mevcutsa onu kullanın; yoksa kendi hesabınızda ekleyin. Google'ın verdiği TXT değerini yetkili DNS paneline girin. URL-prefix doğrulaması tercih edilirse gerçek token'ı Web build ortamındaki `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` değerine koyup sonraki onaylı yayında üretin. Değer bu depo veya rapora yazılmaz.
2. Yalnız onaylı yayın sonrasında `https://kurumsalsinav.com/sitemap.xml` adresini kontrol edip ilgili mülke gönderin. Bu çalışmada sitemap gönderilmedi.
3. Ana sayfa, beş rehber, bir gerçek yayınevi ve gerçek yayımlanmış LGS/YKS detayını URL Inspection ile inceleyin. Kullanıcı tarafından belirtilen canonical ile Google'ın seçtiği canonical'ı karşılaştırın. Canlı test, indekslenmiş sürüm ve sayfanın özel/taslak durumu farklı kavramlardır.
4. `kurumsal sınav`, `kurumsalsınav`, marka+cevap anahtarı ve marka+değerlendirme sorgularını ülke Türkiye ve cihaz türüne göre ayrı izleyin. Yayın tarihini anotasyon olarak saklayın; eşit uzunlukta önce/sonra dönemleri kullanın. Gösterim, tıklama, CTR ve ortalama pozisyonu birlikte değerlendirin. Düşük örneklemde kesin sonuç çıkarmayın.
5. Sayfa indeksleme, sitemap hataları, tarama istatistikleri ve Core Web Vitals raporlarını kontrol edin. İndeks talebi garanti değildir; toplu URL gönderimi veya özel sonuçların indeks talebi yapılmamalıdır.

Google'ın site adı, canonical veya arama açıklamasını aynen kullanacağı garanti edilmez. Bu çalışma görünürlüğün altyapısını hazırlar; henüz yayın, yeniden tarama veya sıralama artışı gerçekleşmiş gibi raporlanmaz. [Search Console doğrulama](https://support.google.com/webmasters/answer/9008080), [sitemap gönderme](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [site adları](https://developers.google.com/search/docs/appearance/site-names).

## cPanel HTTPS hazırlığı

Salt okunur canlı ölçümde `http://kurumsalsinav.com/` ve `https://www.kurumsalsinav.com/` 200 döndü; bunlar onaylı yayın sonrası tek HTTPS/www'siz adrese yönlenmeli. Next'te www ve açık forwarded-http için 308 fallback vardır. Proxy bilgisinin bulunmadığı doğrudan HTTP için web sunucusu kuralı gerekir.

İncelenebilir örnek: [`v210-seo-cpanel-https.conf`](v210-seo-cpanel-https.conf). **Uygulanmadı.** Var olan `.htaccess`, Passenger, statik dosya, ACME ve güvenlik kurallarıyla birleştirme hosting yapısı incelenerek yapılmalı; dosyanın tamamı bununla değiştirilmemeli. TLS proxy başlığının gerçek davranışı doğrulanmadan uygulamak yönlendirme döngüsüne neden olabilir. Canlı yapılandırma değişikliği için ayrıca kullanıcı onayı gerekir; bu görev onayı içermez.

Yayın sonrası HTTPS/www yönlendirmeleri 308/301 ve tek hedefle, query string kaybı/döngü olmadan kontrol edilmeli. API host'u bu Web yönlendirmesinin kapsamına alınmaz. `robots.txt` erişim yetkisi sağlamaz; mevcut yetkilendirme korunur.

## Kabul

Ortak yerel üretim kabulü ayrı SEO sonuç raporuna kaydedilir: bütün sitemap URL'leri, metadata, canonical, JSON-LD, özel sayfa noindex, iç bağlantılar, tema/mobil ve laboratuvar önce/sonra. Search Console'a hesap erişimi olmadığından sahiplik onayı, mülk seçimi, gerçek URL inspection ve sitemap gönderimi **bekleyen hesap sahibi işlemleridir**; tamamlandı sayılmaz.

## Son ortak kabul

680/680 test ve üretim HTML/HTTP/tarayıcı kabulü tamamlandı. Son ölçümler, başarısız ilk denemeler ve canlıya bağlı kalanlar [SEO sonuç raporunda](v210-seo-results.md). Önceki “bekleniyor” ifadeleri bu son kabul kaydıyla güncellenmiştir.
