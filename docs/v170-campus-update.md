# v1.7.0 — geliştirilmiş kampüs

Kullanıcı yön değişikliği uygulandı: `/biz-kimiz`, menü/footer/sitemap bağlantıları ve özel kod/test/görselleri kaldırıldı; rota 404 verir. [Önceki rapor](v170-release-report.md) tarihsel kayıt olarak ek notla korundu. Sürüm **1.7.0**; önceki 1.6.9 hero/asistan/giriş çalışması ve ilgisiz kullanıcı dosyaları korunur.

- Ortak **100×100** dünya; 7 birim geniş ana döngü, uzun sürüş yolu, yan patika/meydan ve yeni bina/durak konumları. Duraklar arası52–56birim: sabit normal hızda yaklaşık12–14sn yürüyüş,6–7sn sürüş (viraj/ivme hariç). Model, renderer, çarpışma, heap A* ve mini harita aynı kaynağı kullanır. NPC’ler dağınık durumlarda başlar, rota hesapları dağıtılır; dört görev/örnek karne ve hayvan tepkileri korunur.
- 4×4 gaz/fren/dönüş/tekerlek/süspansiyon; kısa koltuğa geçiş, güvenli durarak iniş, projekte **[F] Araca bin**, kompakt HUD/dock ve Kontroller paneli. Wheel dünyayı döndürmez. Ağaç gövdesi çarpışır; taç görünmez duvar değildir. Darbede gövde/taç tepki verir, sınırlı yaprak pool’u dökülür. Yerde bulunan yapraklar önceki/güncel araç segmenti ve lastik/hava iziyle itilir; duran araç üflemez. Üst sınır220/80, düşük kalite100/60; reduced-motion’da saçılma azaltılır.
- Kullanıcı MP3’ü **değiştirilmeden** `/campus/audio/background.mp3` içine kopyalandı (5.122.560bayt, hash eşit). Downloads çalışma zamanı bağımlılığı yok. Yalnız “Sesi aç” eylemiyle yüklenen düşük seviyeli tek loop; ayrı **Müzik / Efektler** ayarı ve ortak mute. Motor çift harmonik/filtreli noise; ahşap, sert zemin/curb, yaprak, iniş/lastik ve sinyal efektleri sentezdir. Darbe eşiği/cooldown ve en fazla4 kısa efekt kanalı vardır. Pause, yardım, karne, gizli sekme ve rota çıkışı durdurur/temizler. **İşitsel kalite dinlenerek ve fiziksel cihazda doğrulanmadı.** Müzik kaynağı kullanıcı dosyasıdır; harici lisans/artist iddiası yapılmadı.

Yalnız bu kapsam: **9 hedefli model kontrolü**, gerçek Chromium’da6 akış grubu; Web tip/üretim build ve statik/diff kontrolü. Rota/engeller/görevler, güvenli bin/in, gerçek lastik-yaprak teması, ağaç darbesi, müzik niyeti/loop/miks/pause/hidden/cleanup,390px dokunmatik/iptal, hata/tekrar ve yayın kapısı kontrol edildi. Ana sayfa tek ağ kontrolünde kampüs motoru/müzik isteği0; hız artışı iddiası yok. Önceki auth/MFA/öğrenci/SMTP matrisi yeniden çalıştırılmış sayılmaz. Ham kayıtlar `test-results/campus-upgrade`.

**Yeni ekran görüntüsü0 / çekim0; bu görevin toplam sınırı2.** Ek müzik yeni kota açmadı. Video/GIF/kolaj/galeri yok.

Yerel, DB’siz sentetik önizleme:

```sh
npm run preview:campus
```

**http://127.0.0.1:3147/kampus** · Önizleme başlatılıp tek canvas, sessiz başlangıç ve binme akışıyla doğrulandı; incelemeniz için açık bırakıldı. Ctrl+C ile kapanır. Fixture yalnız loopback public durumunu açık döndürür; uygulamanın yayın kapısı ve süper admin doğrulaması aynen kalır. Üretim ayarı açılmadı. Yeni bağımlılık, migration veya sır yok; commit/push/merge/canlı dağıtım/üretim DB işlemi yapılmadı.
