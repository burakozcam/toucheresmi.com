# Arayüz ve performans kuralları

v2.1.2. Bu kurallar yeni ve değiştirilen ekranlar için geçerlidir; mevcut marka, maskot ve korunan animasyonlar sürer.

- Tek sayfa başlığı ve belirgin birincil işlem kullanın. Nadir ayarları açıklanabilir bir details/drawer içine taşıyın. İç içe dekoratif kartlar oluşturmayın.
- Mevcut `design-system`, `UiIcon`, `ActionButton`, tema değişkenleri, diyalog ve bildirimlerini geliştirin. Yeni kütüphane veya paralel tasarım sistemi eklemeyin.
- Butonun adı yaptığı işlemi söylesin: PDF Önizle, PDF İndir, ZIP İndir. Geri alma gibi desteklenmeyen eylemleri göstermeyin.
- Tüm kontroller klavye ile kullanılabilsin; odak görünür, ikonun erişilebilir adı olsun. Renk yanında metin/ikon da anlam taşısın.
- Koyu temada açık tema kadar okunabilir metin, kenarlık ve boş durum sağlayın. Mobilde sayfa yatay taşmasın; tablo sütunlarını anlam kaybetmeden önceliklendirin.
- Yüzen araç çubuğu kendi yüksekliğine göre alt boşluk ayırsın. Belgeyi, destek düğmesini ve sayfa kontrollerini örtmesin.
- Başarı yalnız gerçek sunucu/yerel işlemin sonucudur. Gerçek sayım yoksa yüzde üretmeyin; mevcut üst yükleme göstergesini kullanın. İşlenen/toplam değerlerini yalnız tamamlanan paketlerden artırın.
- Normal toast body portalında sağ üstte kompakt, yaklaşık 3–4 saniye ve mobil sınırlar içinde olsun. Kritik hatalar açık kapatma seçeneğiyle kalabilsin.
- Büyük listeleri sunucuda sayfalayın; eski uyumluluk listesinde bile aynı anda yüzlerce DOM satırı oluşturmayın. Sınırsız paralel fetch, worker veya child process açmayın.
- PDF/Excel/grafik/oyun kodunu yalnız kullanılan rotada yükleyin. PDF sayfalarını görünürlük önceliğiyle render edin, canvas/PDF/ObjectURL kaynaklarını iptal ve unmount sırasında bırakın.
- Hesaplama, kimlik ve yetkilendirme için mevcut domain servislerini kullanın. Yeni bir puan motoru, kimlik eşleştirici veya sahte canlı istatistik oluşturmayın.
- Kod/oturum/öğrenci içeriği URL, analytics, hata mesajı ve genel loglara girmesin. Hassas indirmeler no-store, yetki kontrolü ve son yetki doğrulaması kullansın.
- Hareketler hafif, sekme/görünürlük kontrollü ve reduced-motion uyumlu olsun. Süre ölçerler interval sayısına değil gerçek zaman aralığına dayansın.
- Değişiklikte API süresi, sorgu sayısı, paket boyutu ve uygun kaynak ölçümünü kaydedin. Yerel laboratuvar sonucunu hosting/saha garantisi diye sunmayın. Ölçülmeyen değeri bilinmiyor olarak raporlayın.
- Başarılı pahalı testleri kaynak veya risk değişmedikçe tekrarlamayın. Sürüm kabulü, test edilen kaynak hashleri ve açık dış kabul kapılarıyla kaydedilsin.
