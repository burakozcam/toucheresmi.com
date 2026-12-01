# v1.6.3 teslim raporu

## Değişiklikler

- Öğrenci panelinde sınıfı güvenilir sonuç verisinden gösteren, taşmayan kimlik satırı ve Ana Sayfa / Sınavlarım / Oyunlar menüsü. Sınav kartları karne, PDF ve sınav bazlı eksik konu eylemlerini aynı oturumla sunar.
- Asistan sohbeti sınırlı kart içinde kayar; yeni yanıt geçmişi zorla aşağı çekmez. Beş örnek soru ve kategori başlıklarıyla kaydırılabilir 100 soruluk seçici eklendi.
- Türkçe soru eşleştirmesi, tek sınav çalışma önerileri, sonuç ve kazanım bağlamı ile bugün/yarın hava tahmini güncellendi. Hava tahmini yalnız öğrenci istediğinde, seçilmiş il/ilçe veya koordinatlarla sunucu tarafından alınır.
- Yanlış sorular seçilen sınava ve gerçek soru numarasına göre gruplanır. Doğrulanmış video yoksa rastgele video araması yapılmaz. Ortak giriş geçişi, hareket tercihi ve Noel Baba masaüstü takibi güncellendi.
- Paket sürümleri ve statik sürüm etiketi v1.6.3. Şema değişikliği, migration veya yeni bağımlılık yok.

## Doğrulama

- Tam test paketi: **375/375 geçti**.
- API ve Web TypeScript kontrolleri geçti; üretim derlemesi başarıyla tamamlandı.
- Tek tabloda 100 soru niyet eşleştirmesi ve temsilî sonuç, sınav, video ve hava senaryoları geçti.
- Masaüstü ve 390px mobil tarayıcı kabulinde sentetik API yanıtlarıyla soru seçici kaydırması, odak dönüşü, uzun cevapta sabit sohbet kartı, okuma konumunu koruma ve sınav eylemleri doğrulandı.
- Gerçek veritabanı/API ile giriş, PDF indirme ve yönetici geçişi bu ortamda doğrulanamadı; ayrılmış test veritabanı ve API hizmeti kullanılabilir değildi. Tarayıcı kabul testi gerçek öğrenci verisi kullanmadı.

## Yayın öncesi

Open-Meteo için API anahtarı veya yeni yayın ayarı gerekmez; sunucunun dış ağa erişebilmesi gerekir. Canlı sağlayıcı çağrısı bu ortamda doğrulanamadı; ağ veya sağlayıcı yanıtı yoksa hava tahmini hata olarak bildirilir. Doğrulanmış video kataloğunda eşleşme olmayan kazanımlar videoyu açmaz ve “Video henüz eklenmedi” gösterir. Commit, push ve canlı yayın yapılmadı.
