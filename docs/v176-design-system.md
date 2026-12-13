# v1.7.6 tasarım sistemi

Sistem yazı tipi kullanılır; harici font veya animasyon paketi eklenmedi. `experience.tsx`, `experience.css` ve mevcut `design-system.tsx` ortak parçaları sağlar. Ana sayfa yönlendirme/vitrin, araç kataloğu işlem kartları, kurum dizini satırları, sınav arşivi tek açık detay, blog okuma düzeni ve öğrenci çalışma alanı farklı bilgi düzenleri kullanır.

## Renk ve hiyerarşi

| Anlam | Açık tema | Koyu tema |
|---|---|---|
| Metin | `#1a2c46` | `#edf2fc` |
| Yardımcı metin | `#53627a` | `#bdcbe0` |
| Ana işlem / bağlantı | `#245aca` | `#aac4ff` |
| Zemin | `#f7f8fc` | `#111b2b` |
| PDF / belge | `#bd433c` | `#ffb6a7` |

Yeşil başarı/Excel, amber bekleme/eksik, kırmızı hata/risk, nötr pasif durum için mevcut semantik tokenlar korunur. Durumlar renk yanında açık metin taşır. Kurum kaydı ve giriş hesabı ayrı durum olarak gösterilir; toplam sayaç ve bu sayfadaki sayaçlar açıkça adlandırılır.

Başlık, kısa amaç, ana işlem ve gelişmiş ayarlar farklı ağırlıktadır. Teknik kimlikler sınav detayında katlanır. Kurum konum/durum filtreleri gelişmiş ayrıntıda bulunur. Metinler veri üretmez: boş öğrenci sonucu, eksik ortalama ve henüz şifresi olmayan hesap açıkça belirtilir.

## Ortak etkileşim

`NavigationProgress`, URL/panel/araç yaşam döngülerine bağlıdır. Yüzde uydurmaz. Görünür yükleme durumları tamamlanmadan panel geçişi bitmez; eski araç yanıtları aktif olmayan akışı tamamlayamaz. Hızlı/cancel/error durumları ve güvenlik zaman aşımı ele alınır. İskeletler mevcut erişim ve oturum kapılarından sonra gerçek içerik yüklemesinde görünür.

Ana/ikincil/kaydet/indir/riskli eylem ayrımı mevcut ActionButton niyetleriyle sürer. Görünür focus, kısa hover/basma geçişleri, disabled/busy durumları ve reduced-motion desteği vardır. Önemli kontrol hedefleri 44px yönündedir; tüm küçük tablo/iç ikonların 44px olduğu iddia edilmez.

Erişim seçimi ve karne büyütme native dialog kullanır. Ortak modal klavye yardımcısı Tab/Shift+Tab döngüsünü korur; panel menüsü açık modalın Escape tuşunu yakalamaz. Kurum sekmeleri ok/Home/End ile gezilir. Gerçek sistem confirm'i yalnız dosya/draft kaybı için kullanılır.

## Görseller ve araç akışı

`public/illustrations/v176` altında 22 özgün, yerel SVG kompozisyonu bulunur. Hero, çalışma, asistan, kurum, rapor, sınav, boş durum ve her mevcut belge/görsel/ses aracı amaçlarına göre çizilmiştir. Kullanılmayan sıkıştırma/döndürme gibi işlevler vaat edilmez.

Araç kataloğu arama, kategori, favori ve son kullanılanları sunar. Kalıcı tercihler yalnız izinli herkese açık araç kimliklerini tutar; dosya, öğrenci bilgisi veya oturum saklamaz. İş akışı dosya → ayar → hazırlama → indirmedir. Gerçek sonuç adı, byte/sayfa bilgisi ve indirme bağlantısı kullanılır.

Araç host'u onaydan sonra ilgili çalışma alanını yeniden kurar. Dosya girdileri, işlem sonuçları ve geçici kaynaklar temizlenir; hesap/tema/favoriler korunur. Gömülü reset isteği origin, source ve aktif iframe doğrulamasından geçer; sandbox izinleri genişletilmez. PDF birleştirmede ilk sayfalar otomatik ve görünür oldukça çizilir, bütün sayfalar isteğe bağlıdır.

## Sınırlar

Görsel kanıt, erişilebilirlik ve cihaz doğrulaması sonuçları ayrı kabul belgesinde bulunur. Yerel Chromium denetimi fiziksel cihaz/ekran okuyucu veya bütün tarayıcı sertifikası değildir. PDF hesaplama ve sayfa motoru bu tasarım katmanında değiştirilmez. Rebuilder gömülü çalışma alanı 1100px ile sınırlıdır; uzun form içeride dikey kayar, geniş tablo kendi alanında yatay kayar. Bu sınır büyük iframe koordinatları yüzünden kaçan fare tıklamalarını da giderir. İçerik yüksekliği viewport yerine gövdeden ölçülür; reset yüksekliği günceller.
